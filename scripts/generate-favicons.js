// Renders the Zorbi logo (public/logo.svg design) to PNG/ICO at multiple sizes.
// Pure Node: no deps. Math mirrors the SVG exactly:
//   bg circle c(32,32) r32, radial #7ea2ff -> #4a6fd6
//   sphere   c(32,34) r22, radial #fff/#f6f9ff/#dbe5f8, stroke rgba(90,120,190,.45) w1.5
//   eyes     (26.5,33) & (37.5,33) r3 #23262f
//   smile    M27,40.5 C30,43 34,43 37,40.5 stroke #23262f w2.4 round caps
//   highlight ellipse (24,24) rx4 ry2.2 #fff a.9
import fs from "fs";
import zlib from "zlib";

// ---------- color helpers ----------
const lerp = (a, b, t) => a + (b - a) * t;
const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);

function hexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
const C = {
  bg0: hexToRgb("#7ea2ff"),
  bg1: hexToRgb("#4a6fd6"),
  white: hexToRgb("#ffffff"),
  sph1: hexToRgb("#f6f9ff"),
  sph2: hexToRgb("#dbe5f8"),
  stroke: [90, 120, 190],
  ink: hexToRgb("#23262f"),
};

// ---------- math ----------
const dist = (x, y, cx, cy) => Math.hypot(x - cx, y - cy);

// radial gradient stops
function bgGrad(d) {
  const t = clamp01(d / 64); // center (22.4,19.2), r=64
  return [lerp(C.bg0[0], C.bg1[0], t), lerp(C.bg0[1], C.bg1[1], t), lerp(C.bg0[2], C.bg1[2], t)];
}
function sphGrad(d) {
  const t = clamp01(d / 39.6); // center (24.96,24.32), r=39.6
  let r, g, b;
  if (t <= 0.6) {
    const s = t / 0.6;
    r = lerp(C.white[0], C.sph1[0], s); g = lerp(C.white[1], C.sph1[1], s); b = lerp(C.white[2], C.sph1[2], s);
  } else {
    const s = (t - 0.6) / 0.4;
    r = lerp(C.sph1[0], C.sph2[0], s); g = lerp(C.sph1[1], C.sph2[1], s); b = lerp(C.sph1[2], C.sph2[2], s);
  }
  return [r, g, b];
}

// cubic bezier sampling for the smile
function bezierPoint(t) {
  const u = 1 - t;
  const x = u*u*u*27 + 3*u*u*t*30 + 3*u*t*t*34 + t*t*t*37;
  const y = u*u*u*40.5 + 3*u*u*t*43 + 3*u*t*t*43 + t*t*t*40.5;
  return [x, y];
}

// ---------- per-pixel render ----------
function renderPixel(x, y, k) {
  // x,y in SVG units; k = pixels per unit
  let outR = 0, outG = 0, outB = 0, outA = 0;
  const over = (r, g, b, a) => {
    // straight-alpha src-over
    const na = a + outA * (1 - a);
    if (na <= 0) return;
    outR = (r * a + outR * outA * (1 - a)) / na;
    outG = (g * a + outG * outA * (1 - a)) / na;
    outB = (b * a + outB * outA * (1 - a)) / na;
    outA = na;
  };
  const aa = (dScreen) => clamp01(0.5 - dScreen); // 1px AA ramp

  // 1) background circle
  const dBg = dist(x, y, 32, 32);
  const aBg = aa((dBg - 32) * k);
  if (aBg > 0) {
    const c = bgGrad(dBg);
    over(c[0], c[1], c[2], aBg);
  }

  // 2) sphere (fill + stroke)
  const dSph = dist(x, y, 32, 34);
  const aSph = aa((dSph - 22) * k);
  if (aSph > 0) {
    let c = sphGrad(dSph);
    // stroke band at |d-22| <= 0.75
    const dStroke = (Math.abs(dSph - 22) - 0.75) * k;
    const aStr = aa(dStroke);
    if (aStr > 0) {
      const sa = 0.45 * aStr;
      // blend stroke over fill
      const na = sa + aSph * (1 - sa);
      const r = (C.stroke[0] * sa + c[0] * aSph * (1 - sa)) / na;
      const g = (C.stroke[1] * sa + c[1] * aSph * (1 - sa)) / na;
      const b = (C.stroke[2] * sa + c[2] * aSph * (1 - sa)) / na;
      c = [r, g, b];
      over(r, g, b, na);
    } else {
      over(c[0], c[1], c[2], aSph);
    }
  }

  // 3) eyes
  const eyes = [[26.5, 33], [37.5, 33]];
  for (const [ex, ey] of eyes) {
    const de = dist(x, y, ex, ey);
    const ae = aa((de - 3) * k);
    if (ae > 0) over(C.ink[0], C.ink[1], C.ink[2], ae);
  }

  // 4) smile (stroke w2.4, round caps via dense sampling)
  const N = 384;
  let minD = Infinity;
  for (let i = 0; i <= N; i++) {
    const [bx, by] = bezierPoint(i / N);
    const d = Math.hypot(x - bx, y - by);
    if (d < minD) minD = d;
  }
  const aSm = aa((minD - 1.2) * k);
  if (aSm > 0) over(C.ink[0], C.ink[1], C.ink[2], aSm);

  // 5) highlight ellipse
  const dH = Math.hypot((x - 24) / 4, (y - 24) / 2.2);
  const aH = aa((dH - 1) * 4 * k) * 0.9;
  if (aH > 0) over(255, 255, 255, aH);

  const b8 = (v) => Math.max(0, Math.min(255, Math.round(v)));
  return [b8(outR), b8(outG), b8(outB), b8(outA * 255)];
}

// ---------- PNG encoding ----------
const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();
function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const typeBuf = Buffer.from(type, "ascii");
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])));
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}
function pngEncode(w, h, rgba) {
  const sig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  const raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) {
    raw[y * (w * 4 + 1)] = 0; // filter none
    rgba.copy(raw, y * (w * 4 + 1) + 1, y * w * 4, (y + 1) * w * 4);
  }
  const idat = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([sig, chunk("IHDR", ihdr), chunk("IDAT", idat), chunk("IEND", Buffer.alloc(0))]);
}

// ---------- ICO encoding (embeds a PNG) ----------
function icoEncode(pngBuf, size) {
  const header = Buffer.alloc(22);
  header.writeUInt16LE(0, 0); // reserved
  header.writeUInt16LE(1, 2); // type: icon
  header.writeUInt16LE(1, 4); // count
  header[6] = size >= 256 ? 0 : size; // width
  header[7] = size >= 256 ? 0 : size; // height
  header[8] = 0; // colors
  header[9] = 0; // reserved
  header.writeUInt16LE(1, 10); // planes
  header.writeUInt16LE(32, 12); // bpp
  header.writeUInt32LE(pngBuf.length, 14); // size
  header.writeUInt32LE(22, 18); // offset
  return Buffer.concat([header, pngBuf]);
}

// ---------- render + write ----------
function render(size) {
  const k = size / 64;
  const rgba = Buffer.alloc(size * size * 4);
  for (let py = 0; py < size; py++) {
    for (let px = 0; px < size; px++) {
      const [r, g, b, a] = renderPixel((px + 0.5) / k, (py + 0.5) / k, k);
      const o = (py * size + px) * 4;
      rgba[o] = r; rgba[o + 1] = g; rgba[o + 2] = b; rgba[o + 3] = a;
    }
  }
  return pngEncode(size, size, rgba);
}

const outDir = process.argv[2] || "public";
if (process.env.DEBUG_PIXEL) {
  const [x, y, k] = process.env.DEBUG_PIXEL.split(",").map(Number);
  console.log("debug", x, y, k, "=>", renderPixel(x, y, k));
  process.exit(0);
}
fs.mkdirSync(outDir, { recursive: true });

const favicon192 = render(192);
fs.writeFileSync(outDir + "/favicon.png", favicon192);
console.log("favicon.png 192x192", favicon192.length, "bytes");

fs.writeFileSync(outDir + "/apple-touch-icon.png", render(180));
console.log("apple-touch-icon.png 180x180 written");

fs.writeFileSync(outDir + "/icon-512.png", render(512));
console.log("icon-512.png 512x512 written");

fs.writeFileSync(outDir + "/favicon.ico", icoEncode(render(32), 32));
console.log("favicon.ico 32x32 written");
console.log("DONE");
