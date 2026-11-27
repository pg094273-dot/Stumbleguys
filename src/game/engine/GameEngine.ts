import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { computeBotInput, createBotProfile } from '../ai/BotAI';
import { soundEngine } from '../audio/SoundEngine';
import { ThirdPersonCamera } from '../camera/ThirdPersonCamera';
import { BOT_NAMES, COSMETIC_CATALOG } from '../characters/characterCatalog';
import { animateCharacterRig, buildCharacterRig, CharacterRig } from '../characters/CharacterMeshBuilder';
import { InputManager } from '../controls/InputManager';
import { createSurfaceTexture } from '../effects/EnvironmentTextures';
import { ParticleSystem } from '../effects/ParticleSystem';
import { ActorPhysicsState, PhysicsWorld } from '../physics/PhysicsEngine';
import {
  CharacterAnimState,
  CharacterLoadout,
  ControlMode,
  GameMode,
  GameSettings,
  MapConfig,
  MatchHudState,
  MatchResult,
  PlayerHudSnapshot,
  QualityLevel,
} from '../types';

export interface GameEngineOptions {
  container: HTMLElement;
  map: MapConfig;
  mode: GameMode;
  playerName: string;
  playerLoadout: CharacterLoadout;
  botNamesPool?: string[];
  settings: GameSettings;
  isTournamentFinal?: boolean;
  onHudUpdate: (hud: MatchHudState) => void;
  onMatchEnd: (result: MatchResult) => void;
  onPauseRequest: () => void;
}

function detectSoftwareWebGL(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

function createCheckeredTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const size = 32;
  for (let y = 0; y < 4; y++) {
    for (let x = 0; x < 4; x++) {
      ctx.fillStyle = (x + y) % 2 === 0 ? '#ffffff' : '#111827';
      ctx.fillRect(x * size, y * size, size, size);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 4);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createConveyorTexture(baseHex: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 128, 128);
  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  ctx.beginPath();
  ctx.moveTo(20, 90);
  ctx.lineTo(64, 34);
  ctx.lineTo(108, 90);
  ctx.lineTo(88, 90);
  ctx.lineTo(64, 58);
  ctx.lineTo(40, 90);
  ctx.closePath();
  ctx.fill();
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 6);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createBounceTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#ec4899';
  ctx.fillRect(0, 0, 128, 128);
  ctx.strokeStyle = '#fde047';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(64, 64, 42, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(64, 64, 18, 0, Math.PI * 2);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const _camTarget = new THREE.Vector3();

export class GameEngine {
  private opts: GameEngineOptions;
  private isSoftwareGl: boolean;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private thirdPersonCam = new ThirdPersonCamera();
  public input = new InputManager();

  private physics: PhysicsWorld;
  private actors: ActorPhysicsState[] = [];
  private rigs = new Map<string, CharacterRig>();
  private finishOrder: string[] = [];
  private eliminationOrder: string[] = [];

  private phase: 'countdown' | 'playing' | 'finished' = 'countdown';
  private countdownTimer = 3.2;
  private lastBeepSec = 4;
  private elapsedTime = 0;
  private paused = false;
  private destroyed = false;
  private matchEndedNotified = false;
  private finishDelayTimer = 0;

  private frameId = 0;
  private lastTimestamp = 0;
  private hudThrottle = 0;
  private fpsSamples: number[] = [];
  private currentFps = 60;
  private activeQuality: QualityLevel;
  private settings: GameSettings;

  private disposables: Array<{ dispose: () => void }> = [];
  private particles: ParticleSystem;
  private dustAccum = 0;
  private bannerText: string | null = '¡PREPÁRATE!';
  private bannerTimer = 1.5;

  constructor(opts: GameEngineOptions) {
    this.opts = opts;
    this.settings = { ...opts.settings };
    this.activeQuality = opts.settings.quality;
    this.isSoftwareGl = detectSoftwareWebGL();

    const w = opts.container.clientWidth || window.innerWidth;
    const h = opts.container.clientHeight || window.innerHeight;

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl && this.activeQuality !== 'baja',
      powerPreference: 'high-performance',
    });
    this.renderer.setSize(w, h);
    this.applyQualitySettings(this.activeQuality);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.shadowMap.enabled = !this.isSoftwareGl && this.activeQuality !== 'baja';
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    opts.container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(opts.map.skyColor);
    this.scene.fog = new THREE.FogExp2(opts.map.fogColor, 0.0042);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environment = envTex;
    this.disposables.push(envTex);
    pmrem.dispose();

    this.camera = new THREE.PerspectiveCamera(58, w / h, 0.2, 320);

    this.setupLights();
    this.physics = new PhysicsWorld(opts.map);
    this.buildEnvironment();
    this.buildSceneryProps();
    this.particles = new ParticleSystem(this.scene);
    this.spawnActors();

    const human = this.actors[0];
    this.thirdPersonCam.reset(human.pos);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.input.attach();
    window.addEventListener('resize', this.handleResize);
    this.renderer.domElement.addEventListener('webglcontextlost', this.handleContextLost);

    this.lastTimestamp = performance.now();
    this.tick();
  }

  private setupLights(): void {
    const hemi = new THREE.HemisphereLight(0xe0f2fe, 0x334155, 0.85);
    this.scene.add(hemi);

    const key = new THREE.DirectionalLight(0xfffbeb, 1.55);
    key.position.set(28, 46, 24);
    key.castShadow = !this.isSoftwareGl;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.camera.near = 2;
    key.shadow.camera.far = 160;
    const d = 55;
    key.shadow.camera.left = -d;
    key.shadow.camera.right = d;
    key.shadow.camera.top = d;
    key.shadow.camera.bottom = -d;
    key.shadow.bias = -0.0005;
    key.shadow.normalBias = 0.02;
    this.scene.add(key);

    const rim = new THREE.DirectionalLight(0x93c5fd, 0.55);
    rim.position.set(-25, 22, -45);
    this.scene.add(rim);
  }

  private buildEnvironment(): void {
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    const goalTex = createCheckeredTexture();
    goalTex.anisotropy = maxAniso;
    const bounceTex = createBounceTexture();
    bounceTex.anisotropy = maxAniso;
    this.disposables.push(goalTex, bounceTex);

    // 1. Plataformas 3D
    for (const p of this.physics.platforms) {
      const def = p.def;
      const geo = new THREE.BoxGeometry(def.w, def.h, def.d);
      this.disposables.push(geo);

      let mat: THREE.MeshStandardMaterial;
      if (def.isGoal) {
        mat = new THREE.MeshStandardMaterial({ map: goalTex, roughness: 0.35, metalness: 0.1 });
      } else if (def.surface === 'bounce') {
        mat = new THREE.MeshStandardMaterial({ map: bounceTex, roughness: 0.3, metalness: 0.05 });
      } else if (def.surface === 'conveyor') {
        const convTex = createConveyorTexture(def.color);
        convTex.anisotropy = maxAniso;
        this.disposables.push(convTex);
        mat = new THREE.MeshStandardMaterial({ map: convTex, roughness: 0.45, metalness: 0.15 });
      } else if (def.surface === 'ice') {
        const iceTex = createSurfaceTexture(def.color, 'ice', this.opts.map.theme);
        if (iceTex) {
          iceTex.anisotropy = maxAniso;
          this.disposables.push(iceTex);
        }
        mat = new THREE.MeshStandardMaterial({
          map: iceTex ?? undefined,
          color: iceTex ? '#ffffff' : new THREE.Color(def.color),
          roughness: 0.14,
          metalness: 0.16,
        });
      } else if (def.surface === 'water') {
        const watTex = createSurfaceTexture(def.color, 'water', this.opts.map.theme);
        if (watTex) {
          watTex.anisotropy = maxAniso;
          this.disposables.push(watTex);
        }
        mat = new THREE.MeshStandardMaterial({
          map: watTex ?? undefined,
          color: watTex ? '#ffffff' : new THREE.Color(def.color),
          roughness: 0.18,
          metalness: 0.1,
          transparent: true,
          opacity: 0.9,
        });
      } else {
        const surfTex = createSurfaceTexture(def.color, def.surface, this.opts.map.theme);
        if (surfTex) {
          surfTex.anisotropy = maxAniso;
          this.disposables.push(surfTex);
        }
        mat = new THREE.MeshStandardMaterial({
          map: surfTex ?? undefined,
          color: surfTex ? '#ffffff' : new THREE.Color(def.color),
          roughness: 0.52,
          metalness: 0.08,
        });
      }
      this.disposables.push(mat);

      const group = new THREE.Group();
      const mesh = new THREE.Mesh(geo, mat);
      mesh.receiveShadow = true;
      mesh.castShadow = true;
      group.add(mesh);

      // Borde inferior decorativo cartoon en plataformas principales
      if (!def.disappearing && def.h >= 1.0) {
        const trimGeo = new THREE.BoxGeometry(def.w + 0.24, 0.22, def.d + 0.24);
        const trimMat = new THREE.MeshStandardMaterial({
          color: new THREE.Color('#ffffff'),
          roughness: 0.4,
          metalness: 0.1,
        });
        this.disposables.push(trimGeo, trimMat);
        const trim = new THREE.Mesh(trimGeo, trimMat);
        trim.position.y = def.h * 0.5 - 0.12;
        group.add(trim);
      }

      // Arco de Meta 3D si isGoal
      if (def.isGoal) {
        const pillarGeo = new THREE.CylinderGeometry(0.45, 0.45, 6, 12);
        const archGeo = new THREE.BoxGeometry(def.w * 0.85, 1.3, 0.9);
        const archMat = new THREE.MeshStandardMaterial({ color: '#fbbf24', roughness: 0.25, metalness: 0.5 });
        const postMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.3 });
        this.disposables.push(pillarGeo, archGeo, archMat, postMat);

        const pL = new THREE.Mesh(pillarGeo, postMat);
        pL.position.set(-def.w * 0.4, 3.2, 0);
        const pR = new THREE.Mesh(pillarGeo, postMat);
        pR.position.set(def.w * 0.4, 3.2, 0);
        const top = new THREE.Mesh(archGeo, archMat);
        top.position.set(0, 6.2, 0);
        group.add(pL, pR, top);
      }

      // Banderines en Checkpoints
      if (def.checkpointIndex) {
        const flagPoleGeo = new THREE.CylinderGeometry(0.1, 0.1, 3.2, 8);
        const flagGeo = new THREE.BoxGeometry(1.1, 0.7, 0.1);
        const flagMat = new THREE.MeshStandardMaterial({ color: '#22c55e', roughness: 0.4 });
        const poleMat = new THREE.MeshStandardMaterial({ color: '#e2e8f0', metalness: 0.4, roughness: 0.3 });
        this.disposables.push(flagPoleGeo, flagGeo, flagMat, poleMat);

        for (const side of [-1, 1]) {
          const pole = new THREE.Mesh(flagPoleGeo, poleMat);
          pole.position.set(side * (def.w * 0.46), def.h * 0.5 + 1.6, 0);
          const flag = new THREE.Mesh(flagGeo, flagMat);
          flag.position.set(side * (def.w * 0.46) - side * 0.5, def.h * 0.5 + 2.7, 0);
          group.add(pole, flag);
        }
      }

      group.position.copy(p.pos);
      if (def.tiltX) group.rotation.x = def.tiltX;
      this.scene.add(group);
      p.mesh = group;
    }

    // 2. Obstáculos 3D animados
    for (const o of this.physics.obstacles) {
      const d = o.def;
      const mat = new THREE.MeshStandardMaterial({
        color: new THREE.Color(d.color),
        roughness: 0.32,
        metalness: 0.22,
      });
      const accentMat = new THREE.MeshStandardMaterial({
        color: new THREE.Color(d.accentColor ?? '#fbbf24'),
        roughness: 0.25,
        metalness: 0.45,
      });
      this.disposables.push(mat, accentMat);

      if (d.type === 'sweeper' || d.type === 'spinner_cross') {
        const group = new THREE.Group();
        const hubGeo = new THREE.CylinderGeometry(0.7, 0.85, 1.4, 14);
        const barGeo = new THREE.CylinderGeometry((d.thickness ?? 0.7) * 0.5, (d.thickness ?? 0.7) * 0.5, d.length ?? 10, 12);
        this.disposables.push(hubGeo, barGeo);

        const hub = new THREE.Mesh(hubGeo, accentMat);
        hub.castShadow = true;
        group.add(hub);

        const bar1 = new THREE.Mesh(barGeo, mat);
        bar1.rotation.z = Math.PI / 2;
        bar1.castShadow = true;
        group.add(bar1);

        if (d.type === 'spinner_cross') {
          const bar2 = new THREE.Mesh(barGeo, mat);
          bar2.rotation.x = Math.PI / 2;
          bar2.castShadow = true;
          group.add(bar2);
        }

        group.position.copy(o.pos);
        this.scene.add(group);
        o.mesh = group;
      } else if (d.type === 'roller') {
        const geo = new THREE.CylinderGeometry(d.radius ?? 0.85, d.radius ?? 0.85, d.length ?? 9, 16);
        this.disposables.push(geo);
        const mesh = new THREE.Mesh(geo, mat);
        mesh.rotation.z = Math.PI / 2;
        mesh.castShadow = true;
        mesh.position.copy(o.pos);
        this.scene.add(mesh);
        o.mesh = mesh;
      } else if (d.type === 'hammer_pendulum') {
        const pivotGroup = new THREE.Group();
        const shaftLen = d.length ?? 5.5;
        const shaftGeo = new THREE.CylinderGeometry(0.18, 0.18, shaftLen, 10);
        const headGeo = new THREE.CylinderGeometry(d.radius ?? 1.25, d.radius ?? 1.25, 2.2, 14);
        this.disposables.push(shaftGeo, headGeo);

        const shaft = new THREE.Mesh(shaftGeo, accentMat);
        shaft.position.y = -shaftLen * 0.5;
        const head = new THREE.Mesh(headGeo, mat);
        head.rotation.z = Math.PI / 2;
        head.position.y = -shaftLen;
        head.castShadow = true;
        pivotGroup.add(shaft, head);
        pivotGroup.position.copy(o.pos);
        this.scene.add(pivotGroup);
        o.mesh = pivotGroup;
      } else if (d.type === 'rolling_ball') {
        const geo = new THREE.SphereGeometry(d.radius ?? 1.5, 18, 14);
        this.disposables.push(geo);
        const ball = new THREE.Mesh(geo, mat);
        ball.castShadow = true;
        ball.position.copy(o.pos);
        this.scene.add(ball);
        o.mesh = ball;
      } else if (d.type === 'piston_wall' || d.type === 'destroyer_wall') {
        const geo = new THREE.BoxGeometry(d.width ?? 4, d.height ?? 2, d.depth ?? 2);
        this.disposables.push(geo);
        const wall = new THREE.Mesh(geo, mat);
        wall.castShadow = true;
        wall.position.copy(o.pos);
        this.scene.add(wall);
        o.mesh = wall;
      } else if (d.type === 'meteor_zone') {
        const ringGeo = new THREE.RingGeometry((d.radius ?? 3) * 0.72, d.radius ?? 3, 24);
        const ringMat = new THREE.MeshBasicMaterial({
          color: d.color,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.75,
        });
        const meteorGeo = new THREE.DodecahedronGeometry((d.radius ?? 3) * 0.55, 0);
        const meteorMat = new THREE.MeshStandardMaterial({
          color: '#7c2d12',
          emissive: '#ef4444',
          emissiveIntensity: 0.8,
          roughness: 0.6,
        });
        this.disposables.push(ringGeo, ringMat, meteorGeo, meteorMat);

        const ring = new THREE.Mesh(ringGeo, ringMat);
        ring.rotation.x = -Math.PI / 2;
        ring.position.set(o.pos.x, o.pos.y + 0.06, o.pos.z);
        this.scene.add(ring);

        const meteor = new THREE.Mesh(meteorGeo, meteorMat);
        meteor.position.set(o.pos.x, o.pos.y + 18, o.pos.z);
        this.scene.add(meteor);
        o.mesh = ring;
        o.secondaryMesh = meteor;
      } else if (d.type === 'rising_lava') {
        const lavaGeo = new THREE.PlaneGeometry(d.width ?? 64, d.depth ?? 64);
        const lavaMat = new THREE.MeshStandardMaterial({
          color: '#ea580c',
          emissive: '#dc2626',
          emissiveIntensity: 0.85,
          roughness: 0.35,
        });
        this.disposables.push(lavaGeo, lavaMat);
        const lava = new THREE.Mesh(lavaGeo, lavaMat);
        lava.rotation.x = -Math.PI / 2;
        lava.position.copy(o.pos);
        this.scene.add(lava);
        o.mesh = lava;
      }
    }
  }

  private buildSceneryProps(): void {
    const theme = this.opts.map.theme;
    const dummy = new THREE.Object3D();

    // Nubes / elementos atmosféricos flotantes
    const cloudColor =
      theme === 'volcano_lava'
        ? '#7f1d1d'
        : theme === 'neon_tunnel' || theme === 'cyber_grid' || theme === 'meteor_crater'
        ? '#312e81'
        : '#ffffff';
    const cloudGeo = new THREE.SphereGeometry(3.2, 10, 8);
    const cloudMat = new THREE.MeshStandardMaterial({
      color: cloudColor,
      roughness: 0.9,
      metalness: 0.0,
      transparent: true,
      opacity: 0.82,
    });
    this.disposables.push(cloudGeo, cloudMat);

    const cloudCount = 26;
    const clouds = new THREE.InstancedMesh(cloudGeo, cloudMat, cloudCount);
    for (let i = 0; i < cloudCount; i++) {
      const side = i % 2 === 0 ? 1 : -1;
      dummy.position.set(
        side * (28 + (i % 5) * 9),
        8 + (i % 4) * 5,
        15 - i * 6.5
      );
      dummy.scale.set(1.5 + (i % 3) * 0.5, 0.7, 1.2 + (i % 2) * 0.5);
      dummy.updateMatrix();
      clouds.setMatrixAt(i, dummy.matrix);
    }
    clouds.computeBoundingSphere();
    this.scene.add(clouds);

    // Columnas / picos / palmeras ambientales según temática del mapa
    const isConeTheme = theme === 'mountain' || theme === 'ice_glacier' || theme === 'volcano_lava';
    const pillarGeo = isConeTheme
      ? new THREE.ConeGeometry(4.2, 18, 7)
      : new THREE.CylinderGeometry(3.5, 1.4, 14, 7);
    const pillarColor =
      theme === 'ice_glacier'
        ? '#bae6fd'
        : theme === 'mountain'
        ? '#166534'
        : theme === 'volcano_lava'
        ? '#450a0a'
        : theme === 'ancient_ruins'
        ? '#b45309'
        : theme === 'neon_tunnel' || theme === 'cyber_grid'
        ? '#0ea5e9'
        : '#334155';
    const pillarMat = new THREE.MeshStandardMaterial({
      color: pillarColor,
      roughness: theme === 'ice_glacier' ? 0.25 : 0.75,
      metalness: theme === 'cyber_grid' ? 0.45 : 0.05,
    });
    this.disposables.push(pillarGeo, pillarMat);
    const pillars = new THREE.InstancedMesh(pillarGeo, pillarMat, 16);
    for (let i = 0; i < 16; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      dummy.position.set(side * (27 + (i % 3) * 8), -8, 12 - i * 10.5);
      dummy.scale.set(1, 0.85 + (i % 3) * 0.35, 1);
      dummy.updateMatrix();
      pillars.setMatrixAt(i, dummy.matrix);
    }
    pillars.computeBoundingSphere();
    this.scene.add(pillars);
  }

  private spawnActors(): void {
    const [cx, cy, cz] = this.opts.map.spawnCenter;
    const [sx, sz] = this.opts.map.spawnSpread;

    // 1. Jugador humano
    const human: ActorPhysicsState = {
      id: 'human',
      name: this.opts.playerName || 'Tú',
      isHuman: true,
      pos: new THREE.Vector3(cx, cy, cz + sz * 0.5),
      vel: new THREE.Vector3(),
      yaw: Math.PI,
      radius: 0.44,
      grounded: false,
      groundSurface: 'normal',
      nearLedge: false,
      coyoteTimer: 0,
      jumpBufferTimer: 0,
      doubleBoostUsed: false,
      slideTimer: 0,
      slideCooldown: 0,
      stumbleTimer: 0,
      hitTimer: 0,
      unbalancedTimer: 0,
      getUpTimer: 0,
      eliminated: false,
      finished: false,
      finishTime: 0,
      checkpointIndex: 0,
      respawnPos: new THREE.Vector3(cx, cy + 1, cz),
      progress: 0,
      aiTier: 'experto',
      aiSkill: 1,
      aiSpeedMult: 1,
      aiJumpSkill: 1,
      aiRecoverySkill: 1,
      aiPersonality: 'oportunista',
      aiWaypointIdx: 0,
      aiLaneOffset: 0,
      aiReactionCooldown: 0,
      aiStuckTimer: 0,
      aiStuckCheckClock: 0,
      aiLastCheckPos: new THREE.Vector3(cx, cy, cz),
      aiRecoverTimer: 0,
      aiRecoverDir: 1,
    };
    this.actors.push(human);

    const humanRig = buildCharacterRig(this.opts.playerLoadout, true);
    humanRig.root.position.copy(human.pos);
    humanRig.root.rotation.y = human.yaw;
    this.scene.add(humanRig.root);
    this.rigs.set(human.id, humanRig);

    // 2. 12 Rivales controlados por Inteligencia Artificial
    const characters = COSMETIC_CATALOG.filter((c) => c.category === 'character');
    const cels = COSMETIC_CATALOG.filter((c) => c.category === 'celebration');

    const botNames = this.opts.botNamesPool?.length
      ? this.opts.botNamesPool.slice(0, 12)
      : BOT_NAMES.slice(0, 12);

    const charOffset = Math.floor(Math.random() * characters.length);

    for (let i = 0; i < 12; i++) {
      const col = (i + 1) % 5;
      const row = Math.floor((i + 1) / 5);
      const px = cx + (col - 2) * (sx / 4.0);
      const pz = cz + (row - 1) * (sz / 2.2);

      const profile = createBotProfile(i, this.settings.difficulty ?? 'normal');

      const bot: ActorPhysicsState = {
        id: `bot_${i}`,
        name: botNames[i] ?? `Bot_${i + 1}`,
        isHuman: false,
        pos: new THREE.Vector3(px, cy, pz),
        vel: new THREE.Vector3(),
        yaw: Math.PI,
        radius: 0.44,
        grounded: false,
        groundSurface: 'normal',
        nearLedge: false,
        coyoteTimer: 0,
        jumpBufferTimer: 0,
        doubleBoostUsed: false,
        slideTimer: 0,
        slideCooldown: 0,
        stumbleTimer: 0,
        hitTimer: 0,
        unbalancedTimer: 0,
        getUpTimer: 0,
        eliminated: false,
        finished: false,
        finishTime: 0,
        checkpointIndex: 0,
        respawnPos: new THREE.Vector3(px, cy + 1, pz),
        progress: 0,
        aiTier: profile.tier,
        aiSkill: profile.skill,
        aiSpeedMult: profile.speedMult,
        aiJumpSkill: profile.jumpSkill,
        aiRecoverySkill: profile.recoverySkill,
        aiPersonality: profile.personality,
        aiWaypointIdx: 0,
        aiLaneOffset: ((i % 5) - 2) * 1.5,
        aiReactionCooldown: Math.random() * 0.35,
        aiStuckTimer: 0,
        aiStuckCheckClock: 0,
        aiLastCheckPos: new THREE.Vector3(px, cy, pz),
        aiRecoverTimer: 0,
        aiRecoverDir: i % 2 === 0 ? 1 : -1,
      };
      this.actors.push(bot);

      const chosenChar = characters[(charOffset + i * 3) % characters.length];
      const botLoadout: CharacterLoadout = {
        characterId: chosenChar.id,
        colorId: 'col_original',
        suitId: null,
        hatId: null,
        glassesId: null,
        backpackId: null,
        celebrationId: cels[i % cels.length].id,
      };

      const rig = buildCharacterRig(botLoadout, !this.isSoftwareGl && this.activeQuality !== 'baja');
      rig.root.position.copy(bot.pos);
      rig.root.rotation.y = bot.yaw;
      this.scene.add(rig.root);
      this.rigs.set(bot.id, rig);
    }
  }

  public setPaused(paused: boolean): void {
    this.paused = paused;
  }

  public updateSettings(settings: GameSettings): void {
    this.settings = { ...settings };
    this.activeQuality = settings.quality;
    this.applyQualitySettings(this.activeQuality);
  }

  private applyQualitySettings(q: QualityLevel): void {
    const resolved = q === 'auto' ? (this.isSoftwareGl ? 'baja' : 'alta') : q;
    const dpr =
      this.isSoftwareGl
        ? 1
        : resolved === 'alta'
        ? Math.min(window.devicePixelRatio, 2)
        : resolved === 'media'
        ? Math.min(window.devicePixelRatio, 1.35)
        : 1;
    this.renderer.setPixelRatio(dpr);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl && resolved === 'alta';
  }

  private handleResize = (): void => {
    if (this.destroyed) return;
    const w = this.opts.container.clientWidth || window.innerWidth;
    const h = this.opts.container.clientHeight || window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  private handleContextLost = (e: Event): void => {
    e.preventDefault();
  };

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
    gl.flush();
    const poll = () => {
      if (this.destroyed) return;
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private tick = (): void => {
    if (this.destroyed) return;

    const now = performance.now();
    const rawDt = (now - this.lastTimestamp) / 1000;
    this.lastTimestamp = now;
    const dt = Math.min(0.05, Math.max(0.001, rawDt));

    // Medir FPS y autoajustar calidad si es necesario
    if (rawDt > 0.001) {
      this.fpsSamples.push(1 / rawDt);
      if (this.fpsSamples.length > 30) this.fpsSamples.shift();
      this.currentFps = Math.round(
        this.fpsSamples.reduce((a, b) => a + b, 0) / this.fpsSamples.length
      );
      if (
        this.settings.quality === 'auto' &&
        !this.isSoftwareGl &&
        this.fpsSamples.length === 30 &&
        this.currentFps < 36 &&
        this.activeQuality !== 'baja'
      ) {
        this.activeQuality = 'baja';
        this.applyQualitySettings('baja');
      }
    }

    const inputState = this.input.poll(
      this.settings.controlMode as ControlMode,
      dt,
      this.settings.cameraSensitivity
    );
    if (inputState.pausePressed && this.phase === 'playing') {
      this.opts.onPauseRequest();
    }

    if (!this.paused) {
      this.stepSimulation(dt, inputState);
    }

    this.renderer.render(this.scene, this.camera);

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  private stepSimulation(
    dt: number,
    inputState: ReturnType<InputManager['poll']>
  ): void {
    if (this.bannerTimer > 0) {
      this.bannerTimer -= dt;
      if (this.bannerTimer <= 0) this.bannerText = null;
    }

    if (this.phase === 'countdown') {
      this.countdownTimer -= dt;
      const ceilSec = Math.ceil(this.countdownTimer);
      if (ceilSec < this.lastBeepSec && ceilSec >= 1) {
        this.lastBeepSec = ceilSec;
        soundEngine.playCountdown(false);
        this.bannerText = String(ceilSec);
        this.bannerTimer = 0.85;
      }
      if (this.countdownTimer <= 0) {
        this.phase = 'playing';
        soundEngine.playCountdown(true);
        this.bannerText = '¡CORRE!';
        this.bannerTimer = 1.1;
      }
      this.physics.stepEnvironment(dt * 0.4);
      this.syncMeshes(dt);
      this.updateCamera(dt, inputState.camYawDelta, inputState.camPitchDelta, 0);
      this.emitHud(inputState.detectedMode, dt);
      return;
    }

    if (this.phase === 'playing') {
      this.elapsedTime += dt;
      this.physics.stepEnvironment(dt);

      const human = this.actors[0];
      // Transformar direccion de pantalla a mundo usando yaw de la camara
      const sinY = Math.sin(this.thirdPersonCam.yaw);
      const cosY = Math.cos(this.thirdPersonCam.yaw);
      const worldMoveX = inputState.moveX * cosY + inputState.moveY * sinY;
      const worldMoveZ = -inputState.moveX * sinY + inputState.moveY * cosY;

      const humanEvents = this.physics.stepActor(
        human,
        {
          moveX: worldMoveX,
          moveZ: worldMoveZ,
          jumpPressed: inputState.jumpPressed,
          slidePressed: inputState.slidePressed,
        },
        dt
      );

      if (humanEvents.jumped) {
        soundEngine.playJump();
        this.particles.emitJump(human.pos, '#ffffff');
      }
      if (humanEvents.bounced) {
        soundEngine.playBounce();
        this.particles.emitJump(human.pos, '#facc15');
      }
      if (humanEvents.slid) {
        soundEngine.playSlide();
        this.particles.emitSlide(human.pos);
      }
      if (humanEvents.hit) {
        soundEngine.playHit();
        this.particles.emitHit(human.pos);
      }
      if (humanEvents.checkpoint) {
        soundEngine.playCheckpoint();
        this.particles.emitConfetti(human.pos);
        this.bannerText = '¡PUNTO DE CONTROL!';
        this.bannerTimer = 1.2;
      }
      if (humanEvents.eliminated) {
        soundEngine.playElimination();
        this.particles.emitHit(human.pos);
        this.eliminationOrder.push(human.id);
        this.bannerText = '¡ELIMINADO!';
        this.bannerTimer = 2.0;
      }
      if (human.finished && !this.finishOrder.includes(human.id)) {
        this.finishOrder.push(human.id);
        soundEngine.playVictory();
        this.particles.emitConfetti(human.pos);
        this.bannerText = `¡CLASIFICADO #${this.finishOrder.length}!`;
        this.bannerTimer = 2.4;
      }

      // Polvo de pisadas al correr
      this.dustAccum += dt;
      if (human.grounded && Math.hypot(human.vel.x, human.vel.z) > 5.2 && this.dustAccum > 0.14) {
        this.dustAccum = 0;
        this.particles.emitDust(human.pos);
      }

      // Actualizar los 12 bots de IA
      for (let i = 1; i < this.actors.length; i++) {
        const bot = this.actors[i];
        const botCmd = computeBotInput(bot, this.physics, this.actors, dt);
        const ev = this.physics.stepActor(bot, botCmd, dt);
        if (ev.hit) this.particles.emitHit(bot.pos);
        if (ev.eliminated && !this.eliminationOrder.includes(bot.id)) {
          this.eliminationOrder.push(bot.id);
        }
        if (bot.finished && !this.finishOrder.includes(bot.id)) {
          this.finishOrder.push(bot.id);
        }
      }

      // Colisiones jugador-contra-jugador
      this.physics.resolveActorPairCollisions(this.actors);

      // Comprobar fin de partida
      this.checkMatchCompletion();
    } else if (this.phase === 'finished') {
      this.finishDelayTimer += dt;
      this.physics.stepEnvironment(dt * 0.5);
      if (this.finishDelayTimer >= 1.35 && !this.matchEndedNotified) {
        this.matchEndedNotified = true;
        this.opts.onMatchEnd(this.buildMatchResult());
      }
    }

    this.particles.update(dt);
    this.syncMeshes(dt);
    const human = this.actors[0];
    const speedRatio = Math.hypot(human.vel.x, human.vel.z) / 9.4;
    this.updateCamera(dt, inputState.camYawDelta, inputState.camPitchDelta, speedRatio);
    this.emitHud(inputState.detectedMode, dt);
  }

  private checkMatchCompletion(): void {
    const map = this.opts.map;
    const human = this.actors[0];
    const timeUp = this.elapsedTime >= map.durationSeconds;

    if (map.category === 'race') {
      const qualifyLimit = this.opts.mode === 'tournament' && this.opts.isTournamentFinal ? 1 : map.qualifyCount;
      const allDone =
        this.finishOrder.length >= qualifyLimit ||
        human.finished ||
        timeUp;

      if (allDone) {
        this.phase = 'finished';
        this.finishDelayTimer = 0;
      }
    } else {
      const alive = this.actors.filter((a) => !a.eliminated);
      if (human.eliminated || alive.length <= 1 || timeUp) {
        this.phase = 'finished';
        this.finishDelayTimer = 0;
        if (alive.length === 1 && alive[0].isHuman) {
          soundEngine.playVictory();
          this.bannerText = '¡ÚLTIMO SUPERVIVIENTE!';
          this.bannerTimer = 2.5;
        }
      }
    }
  }

  private getSortedLeaderboard(): ActorPhysicsState[] {
    return [...this.actors].sort((a, b) => {
      if (this.opts.map.category === 'race') {
        if (a.finished && b.finished) return a.finishTime - b.finishTime;
        if (a.finished) return -1;
        if (b.finished) return 1;
        return b.progress - a.progress;
      } else {
        if (!a.eliminated && b.eliminated) return -1;
        if (a.eliminated && !b.eliminated) return 1;
        if (a.eliminated && b.eliminated) {
          return this.eliminationOrder.indexOf(b.id) - this.eliminationOrder.indexOf(a.id);
        }
        return b.pos.y - a.pos.y;
      }
    });
  }

  private buildMatchResult(): MatchResult {
    const sorted = this.getSortedLeaderboard();
    const humanIdx = sorted.findIndex((a) => a.isHuman);
    const placement = humanIdx >= 0 ? humanIdx + 1 : 13;
    const map = this.opts.map;

    let qualified = false;
    let won = false;

    if (map.category === 'race') {
      const human = this.actors[0];
      const qualifyCap = this.opts.mode === 'tournament' && this.opts.isTournamentFinal ? 1 : map.qualifyCount;
      qualified = human.finished && placement <= qualifyCap;
      won = placement === 1 && human.finished;
    } else {
      const aliveCount = this.actors.filter((a) => !a.eliminated).length;
      const human = this.actors[0];
      won = !human.eliminated && (placement === 1 || aliveCount === 1);
      qualified = won || (!human.eliminated && placement <= 4);
    }

    return {
      matchUid: `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      mode: this.opts.mode,
      mapId: map.id,
      mapName: map.name,
      category: map.category,
      placement,
      totalPlayers: this.actors.length,
      qualified,
      won,
      reachedFinal: this.opts.mode === 'tournament' && Boolean(this.opts.isTournamentFinal),
      completedTournament: this.opts.mode === 'tournament' && Boolean(this.opts.isTournamentFinal) && won,
      finishTime: Math.round(this.elapsedTime * 100) / 100,
      coinsEarned: 0,
      xpEarned: 0,
      isNewRecord: false,
    };
  }

  private syncMeshes(dt: number): void {
    // Sincronizar plataformas
    for (const p of this.physics.platforms) {
      if (!p.mesh) continue;
      p.mesh.visible = p.active;
      p.mesh.position.copy(p.pos);
      p.mesh.rotation.y = p.rotY;
      if (p.warning) {
        p.mesh.scale.setScalar(0.95 + Math.sin(this.physics.time * 24) * 0.04);
      } else {
        p.mesh.scale.setScalar(1);
      }
    }

    // Sincronizar obstáculos
    for (const o of this.physics.obstacles) {
      if (!o.mesh) continue;
      const d = o.def;
      if (d.type === 'sweeper' || d.type === 'spinner_cross') {
        o.mesh.rotation.y = -o.angle;
      } else if (d.type === 'roller') {
        o.mesh.rotation.x = o.angle;
      } else if (d.type === 'hammer_pendulum') {
        o.mesh.rotation.z = o.angle;
      } else if (d.type === 'rolling_ball') {
        o.mesh.position.copy(o.pos);
        o.mesh.rotation.x = o.angle;
      } else if (d.type === 'piston_wall' || d.type === 'destroyer_wall' || d.type === 'rising_lava') {
        o.mesh.position.copy(o.pos);
      } else if (d.type === 'meteor_zone' && o.secondaryMesh) {
        const phase = o.cycleTimer % 3.2;
        const warnScale = THREE.MathUtils.clamp(phase / 2.2, 0.25, 1.15);
        o.mesh.scale.setScalar(warnScale);
        const dropY = phase < 2.2 ? 18 - (phase / 2.2) * 16.5 : 1.2;
        o.secondaryMesh.position.set(o.pos.x, o.pos.y + dropY, o.pos.z);
        o.secondaryMesh.visible = phase < 2.6;
        o.secondaryMesh.rotation.y += dt * 3;
      }
    }

    // Sincronizar personajes y sus 12 estados de animación esquelética
    for (const actor of this.actors) {
      const rig = this.rigs.get(actor.id);
      if (!rig) continue;

      rig.root.visible = !actor.eliminated;
      if (actor.eliminated) continue;

      rig.root.position.copy(actor.pos);
      rig.root.rotation.y = actor.yaw;

      const speed = Math.hypot(actor.vel.x, actor.vel.z);
      const speedRatio = speed / 9.4;

      let anim: CharacterAnimState = 'idle';
      if (actor.finished) {
        anim = 'celebrate';
      } else if (this.phase === 'finished') {
        anim = !actor.eliminated && actor.isHuman ? 'celebrate' : 'lose';
      } else if (actor.hitTimer > 0) {
        anim = 'hit';
      } else if (actor.stumbleTimer > 0) {
        anim = 'stumble';
      } else if (actor.getUpTimer > 0) {
        anim = 'get_up';
      } else if (actor.slideTimer > 0) {
        anim = 'slide';
      } else if (!actor.grounded) {
        anim = actor.vel.y < -7.5 ? 'fall' : 'jump';
      } else if (actor.unbalancedTimer > 0 && speed < 3.5) {
        anim = 'unbalanced';
      } else if (speed > 4.6) {
        anim = 'run';
      } else if (speed > 0.45) {
        anim = 'walk';
      }

      animateCharacterRig(rig, anim, this.physics.time, speedRatio, dt);
      rig.shadowDisc.visible = actor.grounded && !this.isSoftwareGl && this.activeQuality !== 'baja';
    }
  }

  private updateCamera(dt: number, yawDelta: number, pitchDelta: number, speedRatio: number): void {
    const human = this.actors[0];
    let target = human;
    if (human.eliminated) {
      const alive = this.actors.find((a) => !a.eliminated);
      if (alive) target = alive;
    }
    _camTarget.copy(target.pos);
    const celebrateCam = this.phase === 'finished' && !human.eliminated;
    this.thirdPersonCam.update(
      this.camera,
      _camTarget,
      yawDelta,
      pitchDelta,
      speedRatio,
      celebrateCam,
      dt
    );
  }

  private emitHud(detectedMode: 'touch' | 'gamepad', dt: number): void {
    this.hudThrottle += dt;
    if (this.hudThrottle < 0.065) return;
    this.hudThrottle = 0;

    const sorted = this.getSortedLeaderboard();
    const leaderboard: PlayerHudSnapshot[] = sorted.map((a, idx) => ({
      id: a.id,
      name: a.name,
      isHuman: a.isHuman,
      rank: idx + 1,
      finished: a.finished,
      eliminated: a.eliminated,
      progress: a.progress,
      checkpoint: a.checkpointIndex,
    }));

    const human = this.actors[0];
    const humanSnap = leaderboard.find((l) => l.isHuman);
    const totalAlive = this.actors.filter((a) => !a.eliminated).length;

    this.opts.onHudUpdate({
      phase: this.phase,
      countdownValue: Math.max(0, Math.ceil(this.countdownTimer)),
      timeRemaining: Math.max(0, Math.ceil(this.opts.map.durationSeconds - this.elapsedTime)),
      elapsedTime: this.elapsedTime,
      qualifiedCount: this.finishOrder.length,
      totalAlive,
      qualifyTarget:
        this.opts.map.category === 'race'
          ? this.opts.mode === 'tournament' && this.opts.isTournamentFinal
            ? 1
            : this.opts.map.qualifyCount
          : 1,
      humanRank: humanSnap?.rank ?? 1,
      humanFinished: human.finished,
      humanEliminated: human.eliminated,
      humanSpeed: Math.round(Math.hypot(human.vel.x, human.vel.z) * 10) / 10,
      canDoubleBoost: Boolean(this.opts.map.allowDoubleBoost) && !human.doubleBoostUsed,
      fps: this.currentFps,
      activeControlMode: detectedMode,
      leaderboard: leaderboard.slice(0, 5),
      bannerText: this.bannerText,
    });
  }

  public destroy(): void {
    this.destroyed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    this.input.detach();
    window.removeEventListener('resize', this.handleResize);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.handleContextLost);

    for (const rig of this.rigs.values()) rig.dispose();
    this.rigs.clear();
    this.particles.dispose();
    for (const d of this.disposables) d.dispose();
    this.disposables = [];

    this.renderer.dispose();
    if (this.renderer.domElement.parentElement === this.opts.container) {
      this.opts.container.removeChild(this.renderer.domElement);
    }
  }
}
