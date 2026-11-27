import * as THREE from 'three';

const textureCache = new Map<string, THREE.CanvasTexture>();

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] | null {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  return [c, ctx];
}

function finalizeTexture(canvas: HTMLCanvasElement, repeatX = 1, repeatY = 1): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Crea texturas procedurales de tela, uniformes, dorsales, pelaje, escamas y paneles técnicos.
 * Se cachean por clave para reutilización con 0 asignaciones por frame.
 */
export function getCharacterTorsoTexture(
  key: string,
  primary: string,
  secondary: string,
  accent: string
): THREE.CanvasTexture | null {
  const cacheKey = `torso_${key}_${primary}_${secondary}_${accent}`;
  const cached = textureCache.get(cacheKey);
  if (cached) return cached;

  const pair = makeCanvas(256, 256);
  if (!pair) return null;
  const [canvas, ctx] = pair;

  // Fondo base con sutil trama textil
  ctx.fillStyle = primary;
  ctx.fillRect(0, 0, 256, 256);
  ctx.fillStyle = 'rgba(255,255,255,0.04)';
  for (let y = 0; y < 256; y += 6) {
    ctx.fillRect(0, y, 256, 2);
  }
  ctx.fillStyle = 'rgba(0,0,0,0.05)';
  for (let x = 0; x < 256; x += 6) {
    ctx.fillRect(x, 0, 2, 256);
  }

  // En CylinderGeometry UV, u=0.5 es +Z (frente) y u=0/1 es -Z (espalda)
  // Frente centrado alrededor de x=128, espalda alrededor de x=0 y x=256
  if (key === 'futbolista' || key === 'portero') {
    // Franja vertical deportiva en pecho y hombros
    ctx.fillStyle = secondary;
    ctx.fillRect(108, 0, 40, 256);
    ctx.fillStyle = accent;
    ctx.fillRect(104, 0, 4, 256);
    ctx.fillRect(148, 0, 4, 256);
    // Cuello en V frontal
    ctx.fillStyle = secondary;
    ctx.beginPath();
    ctx.moveTo(106, 0);
    ctx.lineTo(128, 36);
    ctx.lineTo(150, 0);
    ctx.closePath();
    ctx.fill();
    // Escudo en pecho izquierdo
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.arc(146, 76, 12, 0, Math.PI * 2);
    ctx.fill();
    // Número dorsal en la espalda (x=0 / x=256)
    ctx.fillStyle = secondary;
    ctx.font = 'bold 74px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const num = key === 'portero' ? '1' : '10';
    ctx.fillText(num, 0, 120);
    ctx.fillText(num, 256, 120);
  } else if (key === 'cocinero') {
    // Chaquetilla blanca doble botonadura
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(126, 16, 4, 240);
    ctx.fillStyle = secondary;
    for (let row = 0; row < 4; row++) {
      const y = 52 + row * 40;
      ctx.beginPath();
      ctx.arc(110, y, 7, 0, Math.PI * 2);
      ctx.arc(146, y, 7, 0, Math.PI * 2);
      ctx.fill();
    }
    // Cuello rojo pañuelo
    ctx.fillStyle = accent;
    ctx.fillRect(90, 0, 76, 22);
  } else if (key === 'perro' || key === 'gato') {
    // Pelaje moteado / atigrado y pecho claro
    ctx.fillStyle = secondary;
    ctx.beginPath();
    ctx.ellipse(128, 138, 42, 92, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(0,0,0,0.16)';
    if (key === 'gato') {
      for (let i = 0; i < 6; i++) {
        ctx.fillRect(15 + i * 42, 40 + (i % 2) * 30, 14, 48);
      }
    } else {
      const spots = [
        [40, 70, 22],
        [210, 160, 26],
        [68, 180, 18],
        [195, 78, 20],
      ];
      for (const [sx, sy, sr] of spots) {
        ctx.beginPath();
        ctx.arc(sx, sy, sr, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (key === 'bombero') {
    // Bandas reflectantes amarillo flúor y plata
    ctx.fillStyle = secondary;
    ctx.fillRect(0, 150, 256, 28);
    ctx.fillRect(0, 66, 256, 18);
    ctx.fillStyle = accent;
    ctx.fillRect(0, 158, 256, 10);
    ctx.fillRect(0, 71, 256, 8);
  } else if (key === 'policia') {
    // Corbata y bolsillos con placa
    ctx.fillStyle = secondary;
    ctx.fillRect(120, 18, 16, 128);
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.arc(154, 72, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(88, 68, 26, 28);
    ctx.fillRect(142, 68, 26, 28);
  } else if (key === 'astronauta' || key === 'piloto') {
    // Paneles técnicos / bandas de competición
    ctx.fillStyle = secondary;
    ctx.fillRect(92, 54, 72, 54);
    ctx.fillStyle = accent;
    ctx.fillRect(92, 0, 12, 256);
    ctx.fillRect(152, 0, 12, 256);
    ctx.fillStyle = '#22d3ee';
    ctx.fillRect(102, 66, 20, 14);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(132, 66, 18, 14);
  } else if (key === 'dinosaurio') {
    // Escamas hexagonales / manchas + vientre claro
    ctx.fillStyle = secondary;
    ctx.beginPath();
    ctx.ellipse(128, 138, 44, 96, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.18)';
    ctx.lineWidth = 3;
    for (let y = 24; y < 240; y += 26) {
      ctx.beginPath();
      ctx.moveTo(88, y);
      ctx.lineTo(168, y);
      ctx.stroke();
    }
  } else if (key === 'robot') {
    // Rejillas, remaches y núcleo luminoso
    ctx.strokeStyle = secondary;
    ctx.lineWidth = 4;
    ctx.strokeRect(84, 34, 88, 130);
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.arc(128, 92, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(128, 92, 10, 0, Math.PI * 2);
    ctx.fill();
  } else if (key === 'superheroe') {
    // Emblema geométrico estelar en el pecho
    ctx.fillStyle = secondary;
    ctx.beginPath();
    ctx.moveTo(128, 44);
    ctx.lineTo(166, 84);
    ctx.lineTo(128, 132);
    ctx.lineTo(90, 84);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.moveTo(128, 56);
    ctx.lineTo(152, 84);
    ctx.lineTo(128, 118);
    ctx.lineTo(104, 84);
    ctx.closePath();
    ctx.fill();
  } else if (key === 'tiburon') {
    // Vientre blanco y branquias laterales
    ctx.fillStyle = secondary;
    ctx.beginPath();
    ctx.ellipse(128, 134, 46, 98, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = accent;
    for (let i = 0; i < 3; i++) {
      ctx.fillRect(46, 65 + i * 22, 24, 6);
      ctx.fillRect(186, 65 + i * 22, 24, 6);
    }
  } else if (key === 'mago') {
    // Estrellas y lunas arcanas
    ctx.fillStyle = accent;
    const stars = [
      [128, 86],
      [60, 140],
      [196, 140],
      [128, 196],
      [40, 56],
      [212, 56],
    ];
    for (const [sx, sy] of stars) {
      ctx.beginPath();
      ctx.arc(sx, sy, 8, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (key === 'caballero') {
    // Placas metálicas y remaches + cruz heráldica
    ctx.fillStyle = accent;
    ctx.fillRect(120, 26, 16, 170);
    ctx.fillRect(88, 72, 80, 16);
    ctx.fillStyle = secondary;
    for (let y = 30; y < 220; y += 44) {
      ctx.beginPath();
      ctx.arc(76, y, 4, 0, Math.PI * 2);
      ctx.arc(180, y, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (key === 'pirata' || key === 'vikingo' || key === 'explorador' || key === 'ninja' || key === 'alien') {
    // Bandolera / solapas / faja
    ctx.fillStyle = secondary;
    ctx.beginPath();
    ctx.moveTo(86, 0);
    ctx.lineTo(170, 220);
    ctx.lineTo(150, 232);
    ctx.lineTo(68, 12);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = accent;
    ctx.fillRect(0, 188, 256, 26);
  }

  const tex = finalizeTexture(canvas);
  textureCache.set(cacheKey, tex);
  return tex;
}

export function getCharacterPantsTexture(
  key: string,
  color: string,
  stripeColor: string
): THREE.CanvasTexture | null {
  const cacheKey = `pants_${key}_${color}_${stripeColor}`;
  const cached = textureCache.get(cacheKey);
  if (cached) return cached;

  const pair = makeCanvas(128, 128);
  if (!pair) return null;
  const [canvas, ctx] = pair;

  ctx.fillStyle = color;
  ctx.fillRect(0, 0, 128, 128);

  if (key === 'cocinero') {
    // Cuadros clásicos de pantalón de chef
    ctx.fillStyle = '#334155';
    for (let y = 0; y < 128; y += 16) {
      for (let x = 0; x < 128; x += 16) {
        if (((x + y) / 16) % 2 === 0) ctx.fillRect(x, y, 16, 16);
      }
    }
  } else {
    // Franja lateral deportiva / táctica
    ctx.fillStyle = stripeColor;
    ctx.fillRect(0, 0, 14, 128);
    ctx.fillRect(114, 0, 14, 128);
  }

  const tex = finalizeTexture(canvas);
  textureCache.set(cacheKey, tex);
  return tex;
}
