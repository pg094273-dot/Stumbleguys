import React, { useEffect, useRef, useState } from 'react';
import { ZoomIn, ZoomOut, RotateCcw } from 'lucide-react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { ALL_ANIMATION_STATES } from '../game/characters/AnimationLibrary';
import { animateCharacterRig, buildCharacterRig, CharacterRig } from '../game/characters/CharacterMeshBuilder';
import { CharacterAnimState, CharacterLoadout } from '../game/types';

interface CharacterPreviewCanvasProps {
  loadout: CharacterLoadout;
  celebrating?: boolean;
  animState?: CharacterAnimState;
  showAnimationBar?: boolean;
  showZoomControls?: boolean;
  className?: string;
}

function detectSoftwareGL(): boolean {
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

export const CharacterPreviewCanvas: React.FC<CharacterPreviewCanvasProps> = ({
  loadout,
  celebrating = false,
  animState,
  showAnimationBar = false,
  showZoomControls = true,
  className = '',
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const rigRef = useRef<CharacterRig | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);

  const [localAnim, setLocalAnim] = useState<CharacterAnimState>('idle');
  const activeAnim: CharacterAnimState = celebrating ? 'celebrate' : animState ?? localAnim;
  const activeAnimRef = useRef<CharacterAnimState>(activeAnim);
  activeAnimRef.current = activeAnim;

  const userYawRef = useRef(0.32);
  const zoomDistRef = useRef(3.25);
  const draggingRef = useRef(false);
  const lastXRef = useRef(0);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const isSoftwareGl = detectSoftwareGL();
    const w = el.clientWidth || 320;
    const h = el.clientHeight || 360;

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setSize(w, h);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    el.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    sceneRef.current = scene;

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(40, w / h, 0.1, 40);
    camera.position.set(0, 1.35, zoomDistRef.current);
    camera.lookAt(0, 0.78, 0);
    cameraRef.current = camera;

    const hemi = new THREE.HemisphereLight(0xe0f2fe, 0x1e293b, 0.95);
    scene.add(hemi);
    const key = new THREE.DirectionalLight(0xfffbeb, 1.65);
    key.position.set(3, 5, 4);
    scene.add(key);
    const rim = new THREE.DirectionalLight(0x60a5fa, 0.7);
    rim.position.set(-3, 3, -3.5);
    scene.add(rim);

    // Pedestal 3D
    const pedGeo = new THREE.CylinderGeometry(0.88, 0.98, 0.22, 28);
    const pedMat = new THREE.MeshStandardMaterial({
      color: '#1e293b',
      roughness: 0.32,
      metalness: 0.48,
    });
    const ringGeo = new THREE.TorusGeometry(0.89, 0.036, 8, 32);
    const ringMat = new THREE.MeshStandardMaterial({
      color: '#fbbf24',
      roughness: 0.2,
      metalness: 0.72,
    });
    const pedestal = new THREE.Mesh(pedGeo, pedMat);
    pedestal.position.y = -0.11;
    const pedRing = new THREE.Mesh(ringGeo, ringMat);
    pedRing.rotation.x = Math.PI / 2;
    pedRing.position.y = 0.0;
    scene.add(pedestal, pedRing);

    const rig = buildCharacterRig(loadout, true);
    scene.add(rig.root);
    rigRef.current = rig;

    const onResize = () => {
      if (!el) return;
      const nw = el.clientWidth || 320;
      const nh = el.clientHeight || 360;
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
    };
    window.addEventListener('resize', onResize);

    let frameId = 0;
    let destroyed = false;
    let lastTime = performance.now();
    let elapsed = 0;

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
      gl.flush();
      const poll = () => {
        if (destroyed) return;
        const st = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (st === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const tick = () => {
      if (destroyed) return;
      const now = performance.now();
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      elapsed += dt;

      if (!draggingRef.current) {
        userYawRef.current += dt * 0.35;
      }

      // Actualizar zoom suave de cámara
      const zTarget = zoomDistRef.current;
      camera.position.z += (zTarget - camera.position.z) * Math.min(1, 10 * dt);
      camera.position.y += (0.85 + (zTarget - 1.8) * 0.34 - camera.position.y) * Math.min(1, 10 * dt);
      camera.lookAt(0, 0.78, 0);

      if (rigRef.current) {
        rigRef.current.root.rotation.y = userYawRef.current;
        const speedRatio =
          activeAnimRef.current === 'run' ? 1.0 : activeAnimRef.current === 'walk' ? 0.5 : 0;
        animateCharacterRig(rigRef.current, activeAnimRef.current, elapsed, speedRatio, dt);
      }

      renderer.render(scene, camera);
      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    };
    tick();

    return () => {
      destroyed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', onResize);
      rigRef.current?.dispose();
      pedGeo.dispose();
      pedMat.dispose();
      ringGeo.dispose();
      ringMat.dispose();
      envTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentElement === el) {
        el.removeChild(renderer.domElement);
      }
      sceneRef.current = null;
      rigRef.current = null;
      cameraRef.current = null;
    };
  }, []);

  // Actualizar personaje en tiempo real cuando cambia el loadout
  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;
    if (rigRef.current) {
      scene.remove(rigRef.current.root);
      rigRef.current.dispose();
    }
    const nextRig = buildCharacterRig(loadout, true);
    nextRig.root.rotation.y = userYawRef.current;
    scene.add(nextRig.root);
    rigRef.current = nextRig;
  }, [loadout]);

  const adjustZoom = (delta: number) => {
    zoomDistRef.current = THREE.MathUtils.clamp(zoomDistRef.current + delta, 1.85, 5.2);
  };

  return (
    <div className={`relative flex flex-col ${className}`}>
      <div
        ref={containerRef}
        className="relative flex-1 cursor-grab active:cursor-grabbing touch-none"
        onPointerDown={(e) => {
          draggingRef.current = true;
          lastXRef.current = e.clientX;
        }}
        onPointerMove={(e) => {
          if (!draggingRef.current) return;
          const dx = e.clientX - lastXRef.current;
          lastXRef.current = e.clientX;
          userYawRef.current += dx * 0.012;
        }}
        onPointerUp={() => {
          draggingRef.current = false;
        }}
        onPointerLeave={() => {
          draggingRef.current = false;
        }}
        onWheel={(e) => {
          adjustZoom(e.deltaY * 0.0025);
        }}
      />

      {showZoomControls && (
        <div className="absolute top-3 right-3 flex flex-col gap-1.5 z-10">
          <button
            type="button"
            onClick={() => adjustZoom(-0.45)}
            aria-label="Acercar cámara"
            className="w-8 h-8 rounded-lg bg-slate-900/90 border border-white/15 flex items-center justify-center text-slate-200 hover:bg-slate-800 cursor-pointer"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => adjustZoom(0.45)}
            aria-label="Alejar cámara"
            className="w-8 h-8 rounded-lg bg-slate-900/90 border border-white/15 flex items-center justify-center text-slate-200 hover:bg-slate-800 cursor-pointer"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              zoomDistRef.current = 3.25;
              userYawRef.current = 0.32;
            }}
            aria-label="Restablecer vista"
            className="w-8 h-8 rounded-lg bg-slate-900/90 border border-white/15 flex items-center justify-center text-slate-200 hover:bg-slate-800 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {showAnimationBar && !celebrating && !animState && (
        <div className="px-2.5 py-2 border-t border-slate-800/80 bg-slate-950/90 flex items-center gap-1.5 overflow-x-auto">
          {ALL_ANIMATION_STATES.map((st) => (
            <button
              key={st.id}
              type="button"
              onClick={() => setLocalAnim(st.id)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold whitespace-nowrap shrink-0 cursor-pointer transition ${
                localAnim === st.id
                  ? 'bg-amber-400 text-slate-950'
                  : 'bg-slate-800 text-slate-300 hover:text-white'
              }`}
            >
              {st.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
