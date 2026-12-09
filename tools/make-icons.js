// Draws the app icon (crescent moon + stars on blue) as PNG and SVG.
// Usage: node tools/make-icons.js
const fs = require("fs");
const path = require("path");
const zlib = require("zlib");
const root = path.join(__dirname, "..");

const BG = [47, 93, 138];     // #2f5d8a
const FG = [255, 244, 214];   // warm moon

// shapes in unit coordinates (0..1); safe zone for maskable is the middle 80%
const moon = (x, y) => {
  const inA = (x - 0.47) ** 2 + (y - 0.5) ** 2 < 0.25 ** 2;
  const inB = (x - 0.57) ** 2 + (y - 0.42) ** 2 < 0.215 ** 2;
  return inA && !inB;
};
const stars = [[0.69, 0.63, 0.032], [0.76, 0.42, 0.022], [0.63, 0.29, 0.016]];
const star = (x, y) => stars.some(([cx, cy, r]) => Math.abs(x - cx) + Math.abs(y - cy) < r * 1.6 && (x - cx) ** 2 + (y - cy) ** 2 < (r * 1.25) ** 2 || (Math.abs(x - cx) < r * 0.28 && Math.abs(y - cy) < r * 1.9) || (Math.abs(y - cy) < r * 0.28 && Math.abs(x - cx) < r * 1.9));

function crcTable() {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; }
  return t;
}
const CRC = crcTable();
const crc32 = buf => { let c = 0xffffffff; for (const b of buf) c = CRC[(c ^ b) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}

function png(size) {
  const ss = 4;
  const raw = Buffer.alloc(size * (size * 3 + 1));
  for (let y = 0; y < size; y++) {
    raw[y * (size * 3 + 1)] = 0;
    for (let x = 0; x < size; x++) {
      let cover = 0;
      for (let sy = 0; sy < ss; sy++) for (let sx = 0; sx < ss; sx++) {
        const u = (x + (sx + 0.5) / ss) / size, v = (y + (sy + 0.5) / ss) / size;
        if (moon(u, v) || star(u, v)) cover++;
      }
      const a = cover / (ss * ss);
      const o = y * (size * 3 + 1) + 1 + x * 3;
      for (let k = 0; k < 3; k++) raw[o + k] = Math.round(BG[k] * (1 - a) + FG[k] * a);
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; ihdr[9] = 2; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", ihdr), chunk("IDAT", zlib.deflateSync(raw, { level: 9 })), chunk("IEND", Buffer.alloc(0))]);
}

for (const s of [180, 192, 512]) fs.writeFileSync(path.join(root, `icon-${s}.png`), png(s));

const starPath = ([cx, cy, r]) => {
  const a = r * 1.9 * 100, b = r * 0.28 * 100, X = cx * 100, Y = cy * 100;
  return `<path d="M${X - a} ${Y - b}H${X + a}V${Y + b}H${X - a}ZM${X - b} ${Y - a}H${X + b}V${Y + a}H${X - b}Z"/><circle cx="${X}" cy="${Y}" r="${r * 125}"/>`;
};
fs.writeFileSync(path.join(root, "icon.svg"),
`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" rx="22" fill="#2f5d8a"/><mask id="m"><rect width="100" height="100" fill="#fff"/><circle cx="57" cy="42" r="21.5" fill="#000"/></mask><g fill="#fff4d6"><circle cx="47" cy="50" r="25" mask="url(#m)"/>${stars.map(starPath).join("")}</g></svg>
`);
console.log("icons written");
