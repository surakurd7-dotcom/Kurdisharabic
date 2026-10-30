import fs from 'fs';
import path from 'path';
import zlib from 'zlib';

function createPNG(size, bgR, bgG, bgB, fgR, fgG, fgB) {
  const width = size;
  const height = size;

  // Each scanline: 1 filter byte (0) + width * 4 bytes (RGBA)
  const rowSize = 1 + width * 4;
  const rawData = Buffer.alloc(height * rowSize);

  const radius = size * 0.46;
  const centerX = size / 2;
  const centerY = size / 2;
  const innerRadius = size * 0.43;

  for (let y = 0; y < height; y++) {
    const rowOffset = y * rowSize;
    rawData[rowOffset] = 0; // Filter byte none

    for (let x = 0; x < width; x++) {
      const pixelOffset = rowOffset + 1 + x * 4;
      const dx = x - centerX;
      const dy = y - centerY;
      const dist = Math.sqrt(dx * dx + dy * dy);

      // Rounded squircle / circular badge
      const cornerR = size * 0.22;
      const clampedX = Math.max(cornerR, Math.min(width - cornerR, x));
      const clampedY = Math.max(cornerR, Math.min(height - cornerR, y));
      const boxDist = Math.hypot(x - clampedX, y - clampedY);

      if (boxDist <= cornerR) {
        // Gradient from emerald-600 to teal-500
        const factor = (x + y) / (width + height);
        const r = Math.round(16 * (1 - factor) + 13 * factor);
        const g = Math.round(185 * (1 - factor) + 148 * factor);
        const b = Math.round(129 * (1 - factor) + 136 * factor);

        // Center emblem symbol: draw a clean book / stylized letter geometry
        const inCenterBox = Math.abs(dx) < size * 0.24 && Math.abs(dy) < size * 0.22;
        const isSpine = Math.abs(dx) < size * 0.03 && Math.abs(dy) < size * 0.22;
        const isBorder = boxDist > cornerR - 3;

        if (isBorder) {
          rawData[pixelOffset] = 52;
          rawData[pixelOffset + 1] = 211;
          rawData[pixelOffset + 2] = 153;
          rawData[pixelOffset + 3] = 255;
        } else if (inCenterBox && !isSpine && Math.abs(dy) < size * 0.18) {
          rawData[pixelOffset] = fgR;
          rawData[pixelOffset + 1] = fgG;
          rawData[pixelOffset + 2] = fgB;
          rawData[pixelOffset + 3] = 255;
        } else {
          rawData[pixelOffset] = r;
          rawData[pixelOffset + 1] = g;
          rawData[pixelOffset + 2] = b;
          rawData[pixelOffset + 3] = 255;
        }
      } else {
        // Transparent outside squircle
        rawData[pixelOffset] = 0;
        rawData[pixelOffset + 1] = 0;
        rawData[pixelOffset + 2] = 0;
        rawData[pixelOffset + 3] = 0;
      }
    }
  }

  const deflated = zlib.deflateSync(rawData);

  function crc32(buf) {
    let crc = 0xffffffff;
    for (let i = 0; i < buf.length; i++) {
      let c = (crc ^ buf[i]) & 0xff;
      for (let k = 0; k < 8; k++) {
        c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
      }
      crc = (crc >>> 8) ^ c;
    }
    return (crc ^ 0xffffffff) >>> 0;
  }

  function makeChunk(type, data) {
    const len = data.length;
    const buf = Buffer.alloc(12 + len);
    buf.writeUInt32BE(len, 0);
    buf.write(type, 4, 4, 'ascii');
    data.copy(buf, 8);
    const crcVal = crc32(buf.subarray(4, 8 + len));
    buf.writeUInt32BE(crcVal, 8 + len);
    return buf;
  }

  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

  const ihdrData = Buffer.alloc(13);
  ihdrData.writeUInt32BE(width, 0);
  ihdrData.writeUInt32BE(height, 4);
  ihdrData[8] = 8; // Bit depth
  ihdrData[9] = 6; // Color type RGBA
  ihdrData[10] = 0; // Compression
  ihdrData[11] = 0; // Filter
  ihdrData[12] = 0; // Interlace
  const ihdrChunk = makeChunk('IHDR', ihdrData);

  const idatChunk = makeChunk('IDAT', deflated);
  const iendChunk = makeChunk('IEND', Buffer.alloc(0));

  return Buffer.concat([sig, ihdrChunk, idatChunk, iendChunk]);
}

const publicDir = path.resolve('public');
if (!fs.existsSync(publicDir)) {
  fs.mkdirSync(publicDir, { recursive: true });
}

// Generate PNGs
fs.writeFileSync(path.join(publicDir, 'pwa-192x192.png'), createPNG(192, 16, 185, 129, 255, 255, 255));
fs.writeFileSync(path.join(publicDir, 'pwa-512x512.png'), createPNG(512, 16, 185, 129, 255, 255, 255));
fs.writeFileSync(path.join(publicDir, 'pwa-maskable-512x512.png'), createPNG(512, 16, 185, 129, 255, 255, 255));
fs.writeFileSync(path.join(publicDir, 'apple-touch-icon.png'), createPNG(180, 16, 185, 129, 255, 255, 255));

// SVG Icon
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
  <defs>
    <linearGradient id="bgGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#10b981" />
      <stop offset="100%" stop-color="#0d9488" />
    </linearGradient>
  </defs>
  <rect width="512" height="512" rx="112" fill="url(#bgGrad)" />
  <rect x="16" y="16" width="480" height="480" rx="96" fill="none" stroke="#34d399" stroke-width="8" opacity="0.4" />
  <text x="256" y="320" font-family="'Cairo', sans-serif" font-size="200" font-weight="900" fill="#ffffff" text-anchor="middle" dominant-baseline="middle">ع|ك</text>
</svg>`;
fs.writeFileSync(path.join(publicDir, 'icon.svg'), svg, 'utf8');

console.log('Icons successfully generated!');
