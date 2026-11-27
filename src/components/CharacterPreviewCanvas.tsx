import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { animateCharacterRig, buildCharacterRig, CharacterRig } from '../game/characters/CharacterMeshBuilder';
import { CharacterLoadout } from '../game/types';

interface CharacterPreviewCanvasProps {
  loadout: CharacterLoadout;
  celebrating?: boolean;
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
  className = '',
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const rigRef = useRef<CharacterRig | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const celebratingRef = useRef(celebrating);
  celebratingRef.current = celebrating;

  const userYawRef = useRef(0.3);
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
    renderer.toneMappingExposure = 1.1;
    el.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    sceneRef.current = scene;

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(40, w / h, 0.1, 40);
    camera.position.set(0, 1.45, 3.6);
    camera.lookAt(0, 0.85, 0);

    const hemi = new THREE.HemisphereLight(0xe0f2fe, 0x1e293b, 0.9);
    scene.add(hemi);
    const key = new THREE.DirectionalLight(0xfffbeb, 1.6);
    key.position.set(3, 5, 4);
    scene.add(key);

    // Pedestal 3D
    const pedGeo = new THREE.CylinderGeometry(0.95, 1.05, 0.24, 28);
    const pedMat = new THREE.MeshStandardMaterial({
      color: '#1e293b',
      roughness: 0.35,
      metalness: 0.45,
    });
    const ringGeo = new THREE.TorusGeometry(0.96, 0.04, 8, 32);
    const ringMat = new THREE.MeshStandardMaterial({
      color: '#fbbf24',
      roughness: 0.2,
      metalness: 0.7,
    });
    const pedestal = new THREE.Mesh(pedGeo, pedMat);
    pedestal.position.y = -0.12;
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
        userYawRef.current += dt * 0.45;
      }
      if (rigRef.current) {
        rigRef.current.root.rotation.y = userYawRef.current;
        animateCharacterRig(
          rigRef.current,
          celebratingRef.current ? 'celebrate' : 'idle',
          elapsed,
          0,
          dt
        );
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

  return (
    <div
      ref={containerRef}
      className={`relative cursor-grab active:cursor-grabbing ${className}`}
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
    />
  );
};
