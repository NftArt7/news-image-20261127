// news-image-20261127 — "The World in One Day: Friday 27 November 2026"
// Node 22, standard library only. Draws a 1024x1024 newspaper front page
// from scratch into a raw RGB buffer, then encodes a deterministic PNG with
// node:zlib. No network, no randomness, no time dependence: the same input
// always produces the same bytes.
//
// Five stories, all verified as happened or first reported on 27 Nov 2026:
//   1. EU summit ends after 12+ hours with NO deal on the 2028-2034 budget
//      or the 45bn EUR Ukraine loan (24 states backed the loan; December).
//   2. Chinese stocks historic rally: Shanghai +3.73%, ChiNext +11.61%
//      (largest 1-day gain since 8 Oct 2024), ~4.1tn yuan added.
//   3. New Zealand final election results: coalition 65/130, one seat short
//      of a majority; Opportunity Party (7 seats) holds the balance.
//   4. Russia fires 155 drones at Ukraine overnight; 110 downed, and
//      Ukraine's Blysk laser downs a jet-powered drone for the first time.
//   5. Karachi building-collapse toll rises to 7 on Friday; 14 still missing.
// Ticker: Brent $97.71, first weekly gain in four weeks; gold near $3,565.
// (Dark Eagle, the UK reservist letters and the $622m F-16 deal were checked
// live and EXCLUDED: first reported 25-26 Nov, not 27 Nov.)
//
// Usage: mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { deflateSync } from 'node:zlib';

const W = 1024;
const H = 1024;

// Palette: warm newsprint, ink, and flat accent colours.
const PAPER: RGB = [246, 241, 229];
const PANEL: RGB = [238, 231, 214];
const INK: RGB = [25, 25, 25];
const RED: RGB = [179, 39, 30];
const BLUE: RGB = [29, 78, 137];
const GOLD: RGB = [201, 162, 39];
const GREEN: RGB = [46, 125, 50];
const GREY: RGB = [107, 107, 107];
const LIGHTGREY: RGB = [196, 192, 180];
const WHITE: RGB = [250, 248, 242];

type RGB = [number, number, number];

// ---------------------------------------------------------------------------
// PNG encoding (deterministic: filter 0 on every scanline, zlib level 9,
// no timestamps anywhere, fixed chunk order)
// ---------------------------------------------------------------------------

const CRC_TABLE: number[] = (() => {
  const table: number[] = [];
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table.push(c >>> 0);
  }
  return table;
})();

function crc32(buf: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type: string, data: Uint8Array): Uint8Array {
  const out = new Uint8Array(12 + data.length);
  const view = new DataView(out.buffer);
  view.setUint32(0, data.length);
  for (let i = 0; i < 4; i++) out[4 + i] = type.charCodeAt(i);
  out.set(data, 8);
  view.setUint32(8 + data.length, crc32(out.subarray(4, 8 + data.length)));
  return out;
}

function encodePng(rgb: Uint8Array, width: number, height: number): Uint8Array {
  const ihdr = new Uint8Array(13);
  const v = new DataView(ihdr.buffer);
  v.setUint32(0, width);
  v.setUint32(4, height);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // colour type 2 = truecolour RGB
  ihdr[10] = 0; // compression
  ihdr[11] = 0; // filter
  ihdr[12] = 0; // interlace
  const raw = new Uint8Array(height * (1 + width * 3));
  for (let y = 0; y < height; y++) {
    raw[y * (1 + width * 3)] = 0; // filter byte 0
    raw.set(rgb.subarray(y * width * 3, (y + 1) * width * 3), y * (1 + width * 3) + 1);
  }
  const idat = deflateSync(raw, { level: 9 });
  const sig = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]);
  const parts = [sig, pngChunk('IHDR', ihdr), pngChunk('IDAT', idat), pngChunk('IEND', new Uint8Array(0))];
  const total = parts.reduce((s, p) => s + p.length, 0);
  const out = new Uint8Array(total);
  let off = 0;
  for (const p of parts) {
    out.set(p, off);
    off += p.length;
  }
  return out;
}

// ---------------------------------------------------------------------------
// Canvas: a flat RGB buffer with filled rectangles, lines, circles and
// scanline-filled polygons. All coordinates are integers; every draw is
// clipped to the canvas.
// ---------------------------------------------------------------------------

const buf = new Uint8Array(W * H * 3);

function setPx(x: number, y: number, c: RGB): void {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = (y * W + x) * 3;
  buf[i] = c[0];
  buf[i + 1] = c[1];
  buf[i + 2] = c[2];
}

function fillRect(x: number, y: number, w: number, h: number, c: RGB): void {
  const x0 = Math.max(0, x);
  const y0 = Math.max(0, y);
  const x1 = Math.min(W, x + w);
  const y1 = Math.min(H, y + h);
  for (let yy = y0; yy < y1; yy++) {
    for (let xx = x0; xx < x1; xx++) setPx(xx, yy, c);
  }
}

function frameRect(x: number, y: number, w: number, h: number, t: number, c: RGB): void {
  fillRect(x, y, w, t, c);
  fillRect(x, y + h - t, w, t, c);
  fillRect(x, y, t, h, c);
  fillRect(x + w - t, y, t, h, c);
}

function hline(x0: number, x1: number, y: number, t: number, c: RGB): void {
  fillRect(Math.min(x0, x1), y, Math.abs(x1 - x0) + 1, t, c);
}

function vline(x: number, y0: number, y1: number, t: number, c: RGB): void {
  fillRect(x, Math.min(y0, y1), t, Math.abs(y1 - y0) + 1, c);
}

// Bresenham line, t pixels thick.
function line(x0: number, y0: number, x1: number, y1: number, t: number, c: RGB): void {
  const dx = Math.abs(x1 - x0);
  const dy = -Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1;
  const sy = y0 < y1 ? 1 : -1;
  let err = dx + dy;
  let x = x0;
  let y = y0;
  const half = Math.floor(t / 2);
  for (;;) {
    fillRect(x - half, y - half, t, t, c);
    if (x === x1 && y === y1) break;
    const e2 = 2 * err;
    if (e2 >= dy) {
      err += dy;
      x += sx;
    }
    if (e2 <= dx) {
      err += dx;
      y += sy;
    }
  }
}

function fillCircle(cx: number, cy: number, r: number, c: RGB): void {
  for (let y = -r; y <= r; y++) {
    const half = Math.floor(Math.sqrt(r * r - y * y));
    for (let x = -half; x <= half; x++) setPx(cx + x, cy + y, c);
  }
}

function circleOutline(cx: number, cy: number, r: number, t: number, c: RGB): void {
  for (let a = 0; a < 360; a += 1) {
    const rad = (a * Math.PI) / 180;
    const x = Math.round(cx + r * Math.cos(rad));
    const y = Math.round(cy + r * Math.sin(rad));
    fillRect(x - Math.floor(t / 2), y - Math.floor(t / 2), t, t, c);
  }
}

// Even-odd scanline fill for a simple polygon given as [x, y] pairs.
function fillPolygon(pts: Array<[number, number]>, c: RGB): void {
  let minY = H;
  let maxY = 0;
  for (const [, y] of pts) {
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }
  for (let y = Math.max(0, minY); y <= Math.min(H - 1, maxY); y++) {
    const xs: number[] = [];
    for (let i = 0; i < pts.length; i++) {
      const [x0, y0] = pts[i];
      const [x1, y1] = pts[(i + 1) % pts.length];
      if ((y0 <= y && y1 > y) || (y1 <= y && y0 > y)) {
        xs.push(Math.round(x0 + ((y - y0) * (x1 - x0)) / (y1 - y0)));
      }
    }
    xs.sort((a, b) => a - b);
    for (let i = 0; i + 1 < xs.length; i += 2) {
      for (let x = Math.max(0, xs[i]); x <= Math.min(W - 1, xs[i + 1]); x++) setPx(x, y, c);
    }
  }
}

// Five-point star, outer radius ro, inner radius ri, one point up.
function star(cx: number, cy: number, ro: number, ri: number, c: RGB): void {
  const pts: Array<[number, number]> = [];
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? ro : ri;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    pts.push([Math.round(cx + r * Math.cos(a)), Math.round(cy + r * Math.sin(a))]);
  }
  fillPolygon(pts, c);
}

// ---------------------------------------------------------------------------
// Bitmap font: an authored 5x7 glyph set. Each glyph is 7 rows; each row is
// a 5-bit value, bit 4 = leftmost column. Only capitals, digits and the
// punctuation the headlines need. Text is drawn at integer scales.
// ---------------------------------------------------------------------------

const GLYPHS: Record<string, number[]> = {
  A: [0x0e, 0x11, 0x11, 0x1f, 0x11, 0x11, 0x11],
  B: [0x1e, 0x11, 0x11, 0x1e, 0x11, 0x11, 0x1e],
  C: [0x0e, 0x11, 0x10, 0x10, 0x10, 0x11, 0x0e],
  D: [0x1e, 0x11, 0x11, 0x11, 0x11, 0x11, 0x1e],
  E: [0x1f, 0x10, 0x10, 0x1e, 0x10, 0x10, 0x1f],
  F: [0x1f, 0x10, 0x10, 0x1e, 0x10, 0x10, 0x10],
  G: [0x0e, 0x11, 0x10, 0x17, 0x11, 0x11, 0x0f],
  H: [0x11, 0x11, 0x11, 0x1f, 0x11, 0x11, 0x11],
  I: [0x0e, 0x04, 0x04, 0x04, 0x04, 0x04, 0x0e],
  J: [0x07, 0x02, 0x02, 0x02, 0x02, 0x12, 0x0c],
  K: [0x11, 0x12, 0x14, 0x18, 0x14, 0x12, 0x11],
  L: [0x10, 0x10, 0x10, 0x10, 0x10, 0x10, 0x1f],
  M: [0x11, 0x1b, 0x15, 0x15, 0x11, 0x11, 0x11],
  N: [0x11, 0x19, 0x15, 0x13, 0x11, 0x11, 0x11],
  O: [0x0e, 0x11, 0x11, 0x11, 0x11, 0x11, 0x0e],
  P: [0x1e, 0x11, 0x11, 0x1e, 0x10, 0x10, 0x10],
  Q: [0x0e, 0x11, 0x11, 0x11, 0x15, 0x12, 0x0d],
  R: [0x1e, 0x11, 0x11, 0x1e, 0x14, 0x12, 0x11],
  S: [0x0f, 0x10, 0x10, 0x0e, 0x01, 0x01, 0x1e],
  T: [0x1f, 0x04, 0x04, 0x04, 0x04, 0x04, 0x04],
  U: [0x11, 0x11, 0x11, 0x11, 0x11, 0x11, 0x0e],
  V: [0x11, 0x11, 0x11, 0x11, 0x11, 0x0a, 0x04],
  W: [0x11, 0x11, 0x11, 0x15, 0x15, 0x1b, 0x11],
  X: [0x11, 0x11, 0x0a, 0x04, 0x0a, 0x11, 0x11],
  Y: [0x11, 0x11, 0x0a, 0x04, 0x04, 0x04, 0x04],
  Z: [0x1f, 0x01, 0x02, 0x04, 0x08, 0x10, 0x1f],
  '0': [0x0e, 0x11, 0x13, 0x15, 0x19, 0x11, 0x0e],
  '1': [0x04, 0x0c, 0x04, 0x04, 0x04, 0x04, 0x0e],
  '2': [0x0e, 0x11, 0x01, 0x02, 0x04, 0x08, 0x1f],
  '3': [0x1f, 0x02, 0x04, 0x02, 0x01, 0x11, 0x0e],
  '4': [0x02, 0x06, 0x0a, 0x12, 0x1f, 0x02, 0x02],
  '5': [0x1f, 0x10, 0x1e, 0x01, 0x01, 0x11, 0x0e],
  '6': [0x06, 0x08, 0x10, 0x1e, 0x11, 0x11, 0x0e],
  '7': [0x1f, 0x01, 0x02, 0x04, 0x08, 0x08, 0x08],
  '8': [0x0e, 0x11, 0x11, 0x0e, 0x11, 0x11, 0x0e],
  '9': [0x0e, 0x11, 0x11, 0x0f, 0x01, 0x02, 0x0c],
  ' ': [0, 0, 0, 0, 0, 0, 0],
  '.': [0, 0, 0, 0, 0, 0x0c, 0x0c],
  ',': [0, 0, 0, 0, 0x0c, 0x04, 0x08],
  ':': [0, 0x0c, 0x0c, 0, 0x0c, 0x0c, 0],
  ';': [0, 0x0c, 0x0c, 0, 0x0c, 0x04, 0x08],
  '!': [0x04, 0x04, 0x04, 0x04, 0x04, 0x00, 0x04],
  '?': [0x0e, 0x11, 0x01, 0x02, 0x04, 0x00, 0x04],
  "'": [0x04, 0x04, 0x08, 0, 0, 0, 0],
  '-': [0, 0, 0, 0x1f, 0, 0, 0],
  '+': [0, 0x04, 0x04, 0x1f, 0x04, 0x04, 0],
  '/': [0x01, 0x01, 0x02, 0x04, 0x08, 0x10, 0x10],
  '%': [0x19, 0x19, 0x02, 0x04, 0x08, 0x13, 0x13],
  '(': [0x02, 0x04, 0x08, 0x08, 0x08, 0x04, 0x02],
  ')': [0x08, 0x04, 0x02, 0x02, 0x02, 0x04, 0x08],
  '&': [0x0c, 0x12, 0x14, 0x08, 0x15, 0x12, 0x0d],
  $: [0x04, 0x0f, 0x14, 0x0e, 0x05, 0x1e, 0x04],
  '=': [0, 0, 0x1f, 0, 0x1f, 0, 0],
  '>': [0x08, 0x04, 0x02, 0x01, 0x02, 0x04, 0x08],
  '<': [0x02, 0x04, 0x08, 0x10, 0x08, 0x04, 0x02],
  '\u00b7': [0, 0, 0, 0x0c, 0x0c, 0, 0],
  '\u20ac': [0x0e, 0x10, 0x1e, 0x10, 0x1e, 0x10, 0x0e],
};

const CHAR_W = 6; // glyph 5 + 1 spacing, in font units
const CHAR_H = 7;

function textWidth(text: string, scale: number): number {
  return text.length * CHAR_W * scale - scale;
}

function drawText(text: string, x: number, y: number, scale: number, c: RGB): void {
  let cx = x;
  for (const ch of text) {
    const g = GLYPHS[ch] ?? GLYPHS['?'];
    for (let row = 0; row < 7; row++) {
      const bits = g[row];
      for (let col = 0; col < 5; col++) {
        if (bits & (1 << (4 - col))) {
          fillRect(cx + col * scale, y + row * scale, scale, scale, c);
        }
      }
    }
    cx += CHAR_W * scale;
  }
}

function drawTextCentered(text: string, cx: number, y: number, scale: number, c: RGB): void {
  drawText(text, cx - Math.floor(textWidth(text, scale) / 2), y, scale, c);
}

// Greedy word wrap to a pixel width; returns lines of at most maxW pixels.
function wrapText(text: string, maxW: number, scale: number): string[] {
  const words = text.split(' ');
  const lines: string[] = [];
  let cur = '';
  for (const w of words) {
    const next = cur === '' ? w : cur + ' ' + w;
    if (textWidth(next, scale) <= maxW) {
      cur = next;
    } else {
      if (cur !== '') lines.push(cur);
      cur = w;
    }
  }
  if (cur !== '') lines.push(cur);
  return lines;
}

// ---------------------------------------------------------------------------
// Pictograms: flat, hand-drawn shapes inside a (bx, by, bw, bh) box.
// ---------------------------------------------------------------------------

// EU flag disc with a ring of twelve gold stars.
function drawEuDisc(cx: number, cy: number): void {
  fillCircle(cx, cy, 66, BLUE);
  for (let i = 0; i < 12; i++) {
    const a = (-90 + i * 30) * (Math.PI / 180);
    star(Math.round(cx + 44 * Math.cos(a)), Math.round(cy + 44 * Math.sin(a)), 9, 4, GOLD);
  }
}

// Rising bar chart with a red arrow.
function drawChart(bx: number, by: number, bw: number, bh: number): void {
  const base = by + bh - 10;
  const heights = [35, 62, 88, 112];
  for (let i = 0; i < 4; i++) {
    const x = bx + 14 + i * 30;
    fillRect(x, base - heights[i], 20, heights[i], GREEN);
  }
  hline(bx + 6, bx + bw - 6, base, 3, INK);
  vline(bx + 6, by + 8, base, 3, INK);
  line(bx + 24, base - 35, bx + 122, base - 118, 4, RED);
  fillPolygon(
    [
      [bx + 122, base - 118],
      [bx + 106, base - 116],
      [bx + 118, base - 100],
    ],
    RED,
  );
}

// Drone firing a laser at a smaller drone below.
function drawDrone(bx: number, by: number, bw: number, bh: number): void {
  // Main drone, top of the box.
  fillRect(bx + 30, by + 34, 76, 20, INK);
  fillPolygon(
    [
      [bx + 106, by + 38],
      [bx + 126, by + 44],
      [bx + 106, by + 50],
    ],
    INK,
  );
  fillPolygon(
    [
      [bx + 30, by + 38],
      [bx + 16, by + 30],
      [bx + 16, by + 58],
    ],
    INK,
  );
  line(bx + 44, by + 34, bx + 44, by + 20, 3, INK);
  line(bx + 92, by + 34, bx + 92, by + 20, 3, INK);
  hline(bx + 24, bx + 64, by + 18, 3, INK);
  hline(bx + 72, bx + 112, by + 18, 3, INK);
  fillCircle(bx + 68, by + 44, 5, PAPER);
  // Laser beam down to the target drone.
  line(bx + 68, by + 56, bx + 44, by + 128, 4, RED);
  fillRect(bx + 30, by + 128, 28, 9, INK);
  hline(bx + 22, bx + 66, by + 126, 2, INK);
  star(bx + 44, by + 132, 13, 5, RED);
  star(bx + 44, by + 132, 7, 3, GOLD);
}

// Parliament seat chart: 130 seats, 65 blue, 7 gold, the rest grey.
function drawSeats(bx: number, by: number, bw: number, bh: number): void {
  const ox = bx + Math.floor((bw - 130) / 2);
  const oy = by + Math.floor((bh - 100) / 2);
  for (let i = 0; i < 130; i++) {
    const row = Math.floor(i / 13);
    const col = i % 13;
    const c = i < 65 ? BLUE : i < 72 ? GOLD : LIGHTGREY;
    fillRect(ox + col * 10, oy + row * 10, 8, 8, c);
  }
}

// Collapsed building: cracked wall, fallen slab, rubble, dust.
function drawRubble(bx: number, by: number, bw: number, bh: number): void {
  fillRect(bx + 34, by + 24, 68, 104, LIGHTGREY);
  // Crack down the standing wall.
  line(bx + 60, by + 24, bx + 52, by + 60, 3, INK);
  line(bx + 52, by + 60, bx + 66, by + 92, 3, INK);
  line(bx + 66, by + 92, bx + 58, by + 128, 3, INK);
  // Fallen slabs, leaning against each other.
  fillPolygon(
    [
      [bx + 26, by + 92],
      [bx + 96, by + 84],
      [bx + 106, by + 102],
      [bx + 36, by + 110],
    ],
    LIGHTGREY,
  );
  fillPolygon(
    [
      [bx + 8, by + 112],
      [bx + 122, by + 106],
      [bx + 128, by + 130],
      [bx + 16, by + 140],
    ],
    GREY,
  );
  // Rubble triangles.
  fillPolygon(
    [
      [bx + 18, by + 148],
      [bx + 34, by + 126],
      [bx + 52, by + 148],
    ],
    INK,
  );
  fillPolygon(
    [
      [bx + 84, by + 148],
      [bx + 102, by + 130],
      [bx + 120, by + 148],
    ],
    INK,
  );
  // Dust puffs.
  fillCircle(bx + 22, by + 136, 6, LIGHTGREY);
  fillCircle(bx + 112, by + 140, 5, LIGHTGREY);
  fillCircle(bx + 68, by + 146, 4, LIGHTGREY);
}

// ---------------------------------------------------------------------------
// Layout
// ---------------------------------------------------------------------------

function drawMasthead(): void {
  drawTextCentered('THE WORLD IN ONE DAY', 512, 22, 4, INK);
  hline(40, 984, 58, 2, INK);
  drawTextCentered('FRIDAY 27 NOVEMBER 2026', 512, 68, 2, RED);
  drawTextCentered('FIVE STORIES FROM AROUND THE WORLD', 512, 88, 2, INK);
  hline(40, 984, 110, 3, INK);
}

function drawLead(): void {
  const x = 16;
  const y = 122;
  const w = 992;
  const h = 208;
  fillRect(x, y, w, h, PANEL);
  frameRect(x, y, w, h, 3, INK);
  drawText('BRUSSELS - EUROPE', 36, 138, 2, RED);
  drawText('EU SUMMIT ENDS', 36, 166, 3, INK);
  drawText('WITH NO DEAL', 36, 194, 3, INK);
  const body = [
    '12+ HOURS OF TALKS, NO DEAL ON',
    'THE 2028-2034 BUDGET OR THE',
    '45BN EUR UKRAINE LOAN. 24',
    'STATES BACKED THE LOAN.',
    'LEADERS RETURN IN DECEMBER.',
  ];
  body.forEach((ln, i) => drawText(ln, 36, 228 + i * 18, 2, INK));
  drawEuDisc(830, 212);
  frameRect(730, 288, 200, 34, 3, RED);
  drawTextCentered('NO DEAL', 830, 297, 2, RED);
}

type PicFn = (bx: number, by: number, bw: number, bh: number) => void;

function drawPanel(
  px: number,
  py: number,
  kicker: string,
  head1: string,
  head2: string,
  body: string,
  strip: string,
  stripColor: RGB,
  pic: PicFn,
): void {
  const w = 488;
  const h = 238;
  fillRect(px, py, w, h, PANEL);
  frameRect(px, py, w, h, 3, INK);
  drawText(kicker, px + 18, py + 14, 2, RED);
  drawText(head1, px + 18, py + 38, 3, INK);
  drawText(head2, px + 18, py + 66, 3, INK);
  const lines = wrapText(body, 302, 2);
  lines.forEach((ln, i) => drawText(ln, px + 18, py + 98 + i * 17, 2, INK));
  pic(px + 336, py + 38, 136, 158);
  fillRect(px + 8, py + 204, w - 16, 26, stripColor);
  drawTextCentered(strip, px + w / 2, py + 211, 2, WHITE);
}

function drawTicker(): void {
  const x = 16;
  const y = 842;
  const w = 992;
  const h = 118;
  fillRect(x, y, w, h, INK);
  drawText('ALSO ON 27 NOVEMBER', 36, 856, 2, GOLD);
  drawText('BRENT $97.71 - FIRST WEEKLY GAIN IN FOUR WEEKS - GOLD NEAR $3,565', 36, 884, 2, WHITE);
  drawText('EU LEADERS RETURN IN DECEMBER - LUXON MUST WIN OVER OPPORTUNITY', 36, 908, 2, WHITE);
  drawText('KARACHI RESCUE CONTINUES AS TOLL RISES TO 7', 36, 932, 2, WHITE);
}

function drawFooter(): void {
  drawTextCentered('FIVE STORIES FROM FRIDAY 27 NOVEMBER 2026', 512, 978, 2, GREY);
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

function main(): void {
  fillRect(0, 0, W, H, PAPER);
  frameRect(0, 0, W, H, 8, INK);
  drawMasthead();
  drawLead();
  drawPanel(
    16,
    342,
    'SHANGHAI - MARKETS',
    'CHINA STOCKS',
    'SOAR +11.6%',
    'SHANGHAI +3.73%, CHINEXT +11.61% - BIGGEST 1-DAY GAIN IN TWO YEARS. 4.1TN YUAN ADDED AS BEIJING BACKS THE MARKET.',
    'CHINEXT +11.61%: BEST DAY IN 2 YEARS',
    GREEN,
    drawChart,
  );
  drawPanel(
    520,
    342,
    'KYIV - WAR IN UKRAINE',
    '155 DRONES',
    'ONE LASER KILL',
    "RUSSIA FIRES 155 DRONES OVERNIGHT. 110 ARE DOWNED BY 08:00. UKRAINE'S LASER DOWNS A JET DRONE - A FIRST.",
    '110 OF 155 DRONES DOWNED BY 08:00',
    RED,
    drawDrone,
  );
  drawPanel(
    16,
    592,
    'WELLINGTON - ELECTION',
    'NZ COALITION',
    '65 OF 130 SEATS',
    'FINAL COUNT: ONE SEAT SHORT OF A MAJORITY. NATIONAL 40, ACT 13, NZ FIRST 12. OPPORTUNITY, WITH 7 SEATS, HOLDS THE BALANCE.',
    'OPPORTUNITY PARTY: 7 SEATS, KINGMAKER',
    BLUE,
    drawSeats,
  );
  drawPanel(
    520,
    592,
    'KARACHI - DISASTER',
    'COLLAPSE TOLL',
    'RISES TO 7',
    'RESCUERS PULL MORE BODIES FROM THE RUBBLE. MORE ARE FEARED TRAPPED AFTER THE SIX-STOREY BUILDING FELL ON WEDNESDAY.',
    'RESCUE CONTINUES IN KARACHI',
    INK,
    drawRubble,
  );
  drawTicker();
  drawFooter();

  const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? 'out';
  mkdirSync(outDir, { recursive: true });
  writeFileSync(join(outDir, 'entry.png'), encodePng(buf, W, H));
}

main();
