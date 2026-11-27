import fs from 'fs';
import path from 'path';
import zlib from 'zlib';

function crc32(buf) {
  let c = -1;
  for (let i = 0; i < buf.length; i++) {
    c = (c >>> 8) ^ CRC_TABLE[(c ^ buf[i]) & 0xff];
  }
  return (c ^ -1) >>> 0;
}

const CRC_TABLE = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) {
    c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  }
  CRC_TABLE[n] = c;
}

function makeChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

function encodePNG(width, height, rgba) {
  const raw = Buffer.alloc(height * (1 + width * 4));
  for (let y = 0; y < height; y++) {
    const rowStart = y * (1 + width * 4);
    raw[rowStart] = 0;
    rgba.copy(raw, rowStart + 1, y * width * 4, (y + 1) * width * 4);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const idat = zlib.deflateSync(raw, { level: 6 });
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    makeChunk('IHDR', ihdr),
    makeChunk('IDAT', idat),
    makeChunk('IEND', Buffer.alloc(0)),
  ]);
}

function drawEmblem(width, height, maskable = false) {
  const buf = Buffer.alloc(width * height * 4);
  const scale = maskable ? 0.72 : 0.86;
  const cx = width / 2;
  const cy = height / 2;
  const minDim = Math.min(width, height);

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = (y * width + x) * 4;
      const t = (x / width + y / height) * 0.5;
      let r = Math.round(30 * (1 - t) + 15 * t);
      let g = Math.round(58 * (1 - t) + 23 * t);
      let b = Math.round(138 * (1 - t) + 42 * t);
      const a = 255;

      const nx = (x - cx) / (minDim * 0.5 * scale);
      const ny = (y - cy) / (minDim * 0.5 * scale);
      const dCenter = Math.hypot(nx, ny);

      if (dCenter < 0.92) {
        r = 29; g = 78; b = 216;
      }
      const bodyD = Math.hypot(nx / 0.48, (ny - 0.28) / 0.52);
      if (bodyD < 1.0) {
        r = 59; g = 130; b = 246;
        if (bodyD > 0.86) { r = 255; g = 255; b = 255; }
      }
      const headD = Math.hypot(nx, ny + 0.28);
      if (headD < 0.36) {
        r = 96; g = 165; b = 250;
        if (headD > 0.29) { r = 255; g = 255; b = 255; }
      }
      const e1 = Math.hypot(nx + 0.12, ny + 0.28);
      const e2 = Math.hypot(nx - 0.12, ny + 0.28);
      if (e1 < 0.068 || e2 < 0.068) {
        r = 255; g = 255; b = 255;
      }
      const p1 = Math.hypot(nx + 0.11, ny + 0.28);
      const p2 = Math.hypot(nx - 0.13, ny + 0.28);
      if (p1 < 0.034 || p2 < 0.034) {
        r = 15; g = 23; b = 42;
      }
      if (ny > -0.78 && ny < -0.54 && Math.abs(nx) < 0.28) {
        r = 251; g = 191; b = 36;
      }

      buf[idx] = r;
      buf[idx + 1] = g;
      buf[idx + 2] = b;
      buf[idx + 3] = a;
    }
  }
  return encodePNG(width, height, buf);
}

fs.mkdirSync('public', { recursive: true });
fs.writeFileSync(path.join('public', 'apple-touch-icon.png'), drawEmblem(180, 180, false));
fs.writeFileSync(path.join('public', 'pwa-192x192.png'), drawEmblem(192, 192, false));
fs.writeFileSync(path.join('public', 'pwa-512x512.png'), drawEmblem(512, 512, false));
fs.writeFileSync(path.join('public', 'pwa-maskable-512x512.png'), drawEmblem(512, 512, true));

const androidRes = path.join('android', 'app', 'src', 'main', 'res');
if (fs.existsSync(androidRes)) {
  fs.mkdirSync(path.join(androidRes, 'drawable'), { recursive: true });
  fs.writeFileSync(path.join(androidRes, 'drawable', 'tv_banner.png'), drawEmblem(320, 180, false));

  const mipmaps = [
    ['mipmap-mdpi', 48],
    ['mipmap-hdpi', 72],
    ['mipmap-xhdpi', 96],
    ['mipmap-xxhdpi', 144],
    ['mipmap-xxxhdpi', 192],
  ];
  for (const [dir, sz] of mipmaps) {
    const outDir = path.join(androidRes, dir);
    if (fs.existsSync(outDir)) {
      const png = drawEmblem(sz, sz, false);
      fs.writeFileSync(path.join(outDir, 'ic_launcher.png'), png);
      fs.writeFileSync(path.join(outDir, 'ic_launcher_round.png'), png);
    }
  }
}
console.log('Generated all PWA and Android launcher/TV banner icons.');
