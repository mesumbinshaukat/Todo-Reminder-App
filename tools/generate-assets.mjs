// Generates all raster assets for Remindo: app icons, notification icon, splash,
// and bundled notification sound presets. No external deps — PNG encoding via
// zlib, WAV via raw PCM.
//
// Run: node tools/generate-assets.mjs

import { deflateSync } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = {
  icon: join(ROOT, 'assets', 'icon.png'),
  adaptiveFg: join(ROOT, 'assets', 'android-icon-foreground.png'),
  adaptiveBg: join(ROOT, 'assets', 'android-icon-background.png'),
  monochrome: join(ROOT, 'assets', 'android-icon-monochrome.png'),
  favicon: join(ROOT, 'assets', 'favicon.png'),
  splash: join(ROOT, 'assets', 'splash-icon.png'),
  notifIcon: join(ROOT, 'assets', 'notification-icon.png'),
  sounds: join(ROOT, 'assets', 'notification-sounds'),
};

// ---------- PNG encoder (RGBA8, filter 0) ----------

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
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, 'ascii');
  data.copy(out, 8);
  out.writeUInt32BE(crc32(out.subarray(4, 8 + data.length)), 8 + data.length);
  return out;
}

function encodePNG(width, height, rgba) {
  const sig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  const raw = Buffer.alloc(height * (1 + width * 4));
  for (let y = 0; y < height; y++) {
    raw[y * (1 + width * 4)] = 0;
    rgba.copy(raw, y * (1 + width * 4) + 1, y * width * 4, (y + 1) * width * 4);
  }
  return Buffer.concat([
    sig,
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

// ---------- SDF rendering ----------

// distance to segment ab
function segDist(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay;
  const len2 = dx * dx + dy * dy;
  let t = len2 === 0 ? 0 : ((px - ax) * dx + (py - ay) * dy) / len2;
  t = Math.max(0, Math.min(1, t));
  const cx = ax + t * dx, cy = ay + t * dy;
  return Math.hypot(px - cx, py - cy);
}

function roundedBoxDist(px, py, cx, cy, hw, hh, r) {
  const qx = Math.abs(px - cx) - (hw - r);
  const qy = Math.abs(py - cy) - (hh - r);
  const ax = Math.max(qx, 0), ay = Math.max(qy, 0);
  return Math.hypot(ax, ay) + Math.min(Math.max(qx, qy), 0) - r;
}

// Checkmark SDF in normalized coords centered at 0,0, roughly [-0.5,0.5]
function checkDist(x, y) {
  // thick check: two strokes
  const d1 = segDist(x, y, -0.34, 0.02, -0.1, 0.28);
  const d2 = segDist(x, y, -0.1, 0.28, 0.38, -0.3);
  return Math.min(d1, d2);
}

function ringDist(x, y, radius, thickness) {
  return Math.abs(Math.hypot(x, y) - radius) - thickness / 2;
}

const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (e0, e1, x) => {
  const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
};

// Render one pixel into rgba buffer. coord in [0,size)
function render(size, pixelFn) {
  const rgba = Buffer.alloc(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const [r, g, b, a] = pixelFn(x / size, y / size);
      const i = (y * size + x) * 4;
      rgba[i] = r; rgba[i + 1] = g; rgba[i + 2] = b; rgba[i + 3] = a;
    }
  }
  return rgba;
}

const CLAY = [240, 138, 93];    // #F08A5D terracotta clay
const CLAY_DEEP = [198, 96, 58];
const INK = [16, 13, 12];       // near-black warm
const WHITE = [255, 255, 255];

function hex(c) { return `#${c.map((v) => v.toString(16).padStart(2, '0')).join('')}`; }

// ---------- asset painters ----------

function paintIcon(size) {
  return render(size, (u, v) => {
    const cx = u - 0.5, cy = v - 0.5;
    // rounded square, slight margin for legacy mask
    const d = roundedBoxDist(cx * 2, cy * 2, 0, 0, 0.92, 0.92, 0.22);
    const bgA = 1 - smooth(-0.002, 0.002, d);
    if (bgA <= 0) return [0, 0, 0, 0];
    // subtle vertical clay gradient
    const t = smooth(0.2, -0.6, cy);
    const r = lerp(CLAY[0], CLAY_DEEP[0], t * 0.55);
    const g = lerp(CLAY[1], CLAY_DEEP[1], t * 0.55);
    const b = lerp(CLAY[2], CLAY_DEEP[2], t * 0.55);
    // checkmark cut into the clay — dark ink
    const cd = checkDist(cx * 1.15, cy * 1.15);
    const inkA = 1 - smooth(0.044, 0.052, cd);
    const R = lerp(r, INK[0], inkA);
    const G = lerp(g, INK[1], inkA);
    const B = lerp(b, INK[2], inkA);
    // soft top-light edge
    const edge = smooth(0.9, 0.86, d) * (1 - smooth(0.86, 0.9, d));
    const lift = 1 + edge * 0.08;
    return [Math.min(255, R * lift), Math.min(255, G * lift), Math.min(255, B * lift), Math.round(bgA * 255)];
  });
}

function paintAdaptiveFg(size) {
  // transparent bg; centered check inside thin ring, inside 66% safe zone
  return render(size, (u, v) => {
    const cx = u - 0.5, cy = v - 0.5;
    const s = 1.5; // glyph scale
    const cd = checkDist(cx * s * 1.05, cy * s * 1.05);
    const checkA = 1 - smooth(0.044, 0.05, cd);
    const rd = ringDist(cx * s * 1.05, cy * s * 1.05, 0.34, 0.055);
    const ringA = 1 - smooth(-0.004, 0.004, rd);
    const a = Math.max(checkA, ringA);
    return [WHITE[0], WHITE[1], WHITE[2], Math.round(a * 255)];
  });
}

function paintAdaptiveBg(size) {
  return render(size, () => [20, 18, 17, 255]); // warm near-black
}

function paintMonochrome(size) {
  return render(size, (u, v) => {
    const cx = u - 0.5, cy = v - 0.5;
    const s = 1.5;
    const cd = checkDist(cx * s * 1.05, cy * s * 1.05);
    const a = 1 - smooth(0.05, 0.044, cd);
    return [255, 255, 255, Math.round(a * 255)];
  });
}

function paintNotifIcon(size) {
  // bold white check, no ring — Android masks to a silhouette
  return render(size, (u, v) => {
    const cx = u - 0.5, cy = v - 0.5;
    const cd = checkDist(cx * 1.5, cy * 1.5);
    const a = 1 - smooth(0.068, 0.075, cd);
    return [255, 255, 255, Math.round(a * 255)];
  });
}

// ---------- WAV writer ----------

function encodeWav(samples, sampleRate = 22050) {
  const n = samples.length;
  const buf = Buffer.alloc(44 + n * 2);
  buf.write('RIFF', 0); buf.writeUInt32LE(36 + n * 2, 4); buf.write('WAVE', 8);
  buf.write('fmt ', 12); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20);
  buf.writeUInt16LE(1, 22); buf.writeUInt32LE(sampleRate, 24);
  buf.writeUInt32LE(sampleRate * 2, 28); buf.writeUInt16LE(2, 32); buf.writeUInt16LE(16, 34);
  buf.write('data', 36); buf.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    buf.writeInt16LE(Math.round(s * 32767), 44 + i * 2);
  }
  return buf;
}

function synth(duration, fn) {
  const sr = 22050;
  const n = Math.floor(duration * sr);
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) out[i] = fn(i / sr);
  return { samples: out, sr };
}

const env = (t, attack, decay) =>
  t < attack ? t / attack : Math.exp(-(t - attack) / decay);

function makeSounds() {
  const defs = {
    // soft two-note chime
    chime: () => {
      const { samples, sr } = synth(0.9, (t) => {
        const f = t < 0.18 ? 659.25 : 987.77; // E5 -> B5
        const e = env(t < 0.18 ? t : t - 0.18, 0.008, 0.35);
        return (Math.sin(2 * Math.PI * f * t) * 0.7 + Math.sin(2 * Math.PI * f * 2 * t) * 0.15) * e * 0.5;
      });
      return { samples, sr };
    },
    // warm bell
    bell: () => {
      const { samples, sr } = synth(1.1, (t) => {
        const e = env(t, 0.005, 0.5);
        const s =
          Math.sin(2 * Math.PI * 523.25 * t) * 0.6 +
          Math.sin(2 * Math.PI * 523.25 * 2.76 * t) * 0.25 +
          Math.sin(2 * Math.PI * 523.25 * 5.4 * t) * 0.1;
        return s * e * 0.45;
      });
      return { samples, sr };
    },
    // quick pop
    pop: () => {
      const { samples, sr } = synth(0.35, (t) => {
        const f0 = 700 - t * 1600;
        const e = env(t, 0.004, 0.12);
        return Math.sin(2 * Math.PI * f0 * t) * e * 0.55;
      });
      return { samples, sr };
    },
    // marimba-like pluck
    marimba: () => {
      const { samples, sr } = synth(0.8, (t) => {
        const e = env(t, 0.003, 0.22);
        const s =
          Math.sin(2 * Math.PI * 783.99 * t) * Math.exp(-t * 9) +
          Math.sin(2 * Math.PI * 1567.98 * t) * Math.exp(-t * 14) * 0.4;
        return s * e * 0.5;
      });
      return { samples, sr };
    },
  };
  mkdirSync(OUT.sounds, { recursive: true });
  for (const [name, fn] of Object.entries(defs)) {
    const { samples, sr } = fn();
    writeFileSync(join(OUT.sounds, `${name}.wav`), encodeWav(samples, sr));
    console.log(`wrote assets/notification-sounds/${name}.wav`);
  }
}

// ---------- run ----------

mkdirSync(dirname(OUT.icon), { recursive: true });

const jobs = [
  [OUT.icon, paintIcon(1024)],
  [OUT.splash, paintIcon(1024)],
  [OUT.favicon, paintIcon(64)],
  [OUT.adaptiveFg, paintAdaptiveFg(1024)],
  [OUT.adaptiveBg, paintAdaptiveBg(1024)],
  [OUT.monochrome, paintMonochrome(1024)],
  [OUT.notifIcon, paintNotifIcon(96)],
];

for (const [path, rgba] of jobs) {
  const size = Math.sqrt(rgba.length / 4);
  writeFileSync(path, encodePNG(size, size, rgba));
  console.log(`wrote ${path.replace(ROOT + '\\', '').replace(ROOT + '/', '')}`);
}

makeSounds();
console.log('accent:', hex(CLAY));
