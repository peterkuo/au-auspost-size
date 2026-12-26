// Minimalist AusPost parcel-box & ruler-tick icon (#f5f3ec on #a63429 crimson).
import { deflateSync, crc32 } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';

function number(n) {
  const b = Buffer.alloc(4);
  b.writeUInt32BE(n);
  return b;
}

function chunk(type, data) {
  const input = Buffer.concat([Buffer.from(type), data]);
  return Buffer.concat([number(data.length), input, number(crc32(input))]);
}

function distToSegment(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len2 = dx * dx + dy * dy;
  if (len2 === 0) return Math.hypot(px - x1, py - y1);
  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / len2));
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}

mkdirSync('icons', { recursive: true });
for (const n of [180, 192, 512]) {
  const data = Buffer.alloc((n * 3 + 1) * n);
  const stroke = n * 0.038;
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const u = x + 0.5;
      const v = y + 0.5;
      // Isometric-style clean parcel outline (hexagon + Y seams)
      const cx = n * 0.5;
      const cy = n * 0.51;
      const r = n * 0.28;
      const dx = r * 0.866;
      const dy = r * 0.5;
      const top = [cx, cy - r];
      const tr = [cx + dx, cy - dy];
      const br = [cx + dx, cy + dy];
      const bot = [cx, cy + r];
      const bl = [cx - dx, cy + dy];
      const tl = [cx - dx, cy - dy];
      const center = [cx, cy];

      const edges = [
        [top, tr], [tr, br], [br, bot], [bot, bl], [bl, tl], [tl, top],
        [tl, center], [tr, center], [center, bot]
      ];
      let minDist = Infinity;
      for (const [p1, p2] of edges) {
        minDist = Math.min(minDist, distToSegment(u, v, p1[0], p1[1], p2[0], p2[1]));
      }
      // Subtle ruler ticks along the bottom edge
      const tickY1 = n * 0.86;
      const tickY2 = n * 0.89;
      for (let i = -2; i <= 2; i++) {
        const tx = cx + i * n * 0.09;
        minDist = Math.min(minDist, distToSegment(u, v, tx, tickY1, tx, i === 0 ? tickY2 + n * 0.015 : tickY2));
      }
      const isLine = minDist < stroke;
      const color = isLine ? 0xf5f3ec : 0xa63429;
      data.writeUIntBE(color, y * (n * 3 + 1) + 1 + x * 3, 3);
    }
  }
  const png = Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'),
    chunk('IHDR', Buffer.concat([number(n), number(n), Buffer.from([8, 2, 0, 0, 0])])),
    chunk('IDAT', deflateSync(data)),
    chunk('IEND', Buffer.alloc(0))
  ]);
  writeFileSync('icons/app-' + n + '.png', png);
}
