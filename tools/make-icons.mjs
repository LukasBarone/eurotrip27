// Gera os ícones PNG do app sem dependências: node tools/make-icons.mjs
import { writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';

const PTS = [[0.22, 0.74], [0.40, 0.50], [0.58, 0.62], [0.78, 0.28]];
const BG1 = [15, 42, 68], BG2 = [31, 79, 128], WHITE = [255, 255, 255], ORANGE = [255, 179, 71];

function segDist(px, py, [ax, ay], [bx, by]) {
  const dx = bx - ax, dy = by - ay;
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy)));
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}

function sample(x, y) {
  // fundo em gradiente diagonal
  const g = (x + y) / 2;
  let c = BG1.map((v, i) => v + (BG2[i] - v) * g);
  let d = Infinity;
  for (let i = 0; i < PTS.length - 1; i++) d = Math.min(d, segDist(x, y, PTS[i], PTS[i + 1]));
  if (d < 0.028) c = WHITE;
  PTS.forEach((p, i) => {
    const r = Math.hypot(x - p[0], y - p[1]);
    const last = i === PTS.length - 1;
    if (r < (last ? 0.085 : 0.06)) c = last ? ORANGE : WHITE;
    if (!last && r < 0.03) c = BG1;
  });
  return c;
}

function png(size) {
  const SS = 4, raw = Buffer.alloc(size * (size * 3 + 1));
  for (let y = 0; y < size; y++) {
    raw[y * (size * 3 + 1)] = 0;
    for (let x = 0; x < size; x++) {
      const acc = [0, 0, 0];
      for (let sy = 0; sy < SS; sy++) for (let sx = 0; sx < SS; sx++) {
        const c = sample((x + (sx + 0.5) / SS) / size, (y + (sy + 0.5) / SS) / size);
        acc[0] += c[0]; acc[1] += c[1]; acc[2] += c[2];
      }
      const o = y * (size * 3 + 1) + 1 + x * 3;
      for (let k = 0; k < 3; k++) raw[o + k] = Math.round(acc[k] / (SS * SS));
    }
  }
  const crcT = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
  const crc = (b) => { let c = 0xffffffff; for (const v of b) c = crcT[(c ^ v) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  const chunk = (type, data) => {
    const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
    const td = Buffer.concat([Buffer.from(type), data]);
    const cr = Buffer.alloc(4); cr.writeUInt32BE(crc(td));
    return Buffer.concat([len, td, cr]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4); ihdr[8] = 8; ihdr[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}

const out = new URL('../icons/', import.meta.url);
for (const [name, size] of [['icon-192.png', 192], ['icon-512.png', 512], ['apple-touch-icon.png', 180]]) {
  writeFileSync(new URL(name, out), png(size));
}
const p = PTS.map(([x, y]) => `${x * 512},${y * 512}`).join(' ');
writeFileSync(new URL('icon.svg', out), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0f2a44"/><stop offset="1" stop-color="#1f4f80"/></linearGradient></defs>
<rect width="512" height="512" fill="url(#g)"/>
<polyline points="${p}" fill="none" stroke="#fff" stroke-width="28.7" stroke-linejoin="round"/>
${PTS.slice(0, -1).map(([x, y]) => `<circle cx="${x * 512}" cy="${y * 512}" r="30.7" fill="#fff"/><circle cx="${x * 512}" cy="${y * 512}" r="15.4" fill="#0f2a44"/>`).join('')}
<circle cx="${PTS.at(-1)[0] * 512}" cy="${PTS.at(-1)[1] * 512}" r="43.5" fill="#ffb347"/>
</svg>
`);
console.log('ícones gerados');
