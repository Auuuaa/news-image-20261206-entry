// THE WORLD TODAY — Sunday 6 December 2026.
// A one-page newspaper front page summing up the world's news of 6 December 2026,
// drawn entirely in code: a 1024x1024 pixel canvas, a built-in 5x7 bitmap font,
// flat-colour shapes and a hand-rolled PNG encoder (Node 22 stdlib only).
//
// The program reads nothing from disk and writes exactly one file:
//   <MAKEFUN_OUTPUT_DIR or /output>/entry.png
// It is deterministic: two runs write byte-identical output.
//
// Run locally:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { deflateSync } from 'node:zlib';

const W = 1024;
const H = 1024;

// ---- palette: newsprint ----
const PAPER = [247, 243, 232];
const INK = [18, 18, 18];
const GREY = [110, 105, 92];
const RED = [178, 34, 28];
const BLUE = [28, 68, 128];
const LIGHT = [232, 226, 210];
const SKY = [198, 214, 228];
const GOLD = [196, 148, 44];

// ---- pixel canvas ----
const px = new Uint8Array(W * H * 3);
for (let i = 0; i < W * H; i++) {
  px[i * 3] = PAPER[0];
  px[i * 3 + 1] = PAPER[1];
  px[i * 3 + 2] = PAPER[2];
}

function setPixel(x: number, y: number, c: number[]): void {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const o = (y * W + x) * 3;
  px[o] = c[0]!;
  px[o + 1] = c[1]!;
  px[o + 2] = c[2]!;
}

function rect(x: number, y: number, w: number, h: number, c: number[]): void {
  const x0 = Math.max(0, x);
  const y0 = Math.max(0, y);
  const x1 = Math.min(W, x + w);
  const y1 = Math.min(H, y + h);
  for (let yy = y0; yy < y1; yy++) {
    let o = (yy * W + x0) * 3;
    for (let xx = x0; xx < x1; xx++) {
      px[o] = c[0]!;
      px[o + 1] = c[1]!;
      px[o + 2] = c[2]!;
      o += 3;
    }
  }
}

function hline(x: number, y: number, w: number, c: number[], t = 1): void {
  rect(x, y, w, t, c);
}

function vline(x: number, y: number, h: number, c: number[], t = 1): void {
  rect(x, y, t, h, c);
}

function frame(x: number, y: number, w: number, h: number, c: number[], t = 1): void {
  hline(x, y, w, c, t);
  hline(x, y + h - t, w, c, t);
  vline(x, y, h, c, t);
  vline(x + w - t, y, h, c, t);
}

// A straight line between two points (Bresenham), for the market chart.
function line(x0: number, y0: number, x1: number, y1: number, c: number[], t = 1): void {
  const dx = Math.abs(x1 - x0);
  const dy = -Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1;
  const sy = y0 < y1 ? 1 : -1;
  let err = dx + dy;
  let x = x0;
  let y = y0;
  for (;;) {
    rect(x - Math.floor(t / 2), y - Math.floor(t / 2), t, t, c);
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

// A filled five-pointed star centred at (cx, cy) with outer radius r.
function star(cx: number, cy: number, r: number, c: number[]): void {
  const inner = r * 0.42;
  for (let y = -r; y <= r; y++) {
    for (let x = -r; x <= r; x++) {
      const d = Math.hypot(x, y);
      if (d > r) continue;
      if (insideStar(x, y, r, inner)) setPixel(cx + x, cy + y, c);
    }
  }
}

function insideStar(x: number, y: number, r: number, inner: number): boolean {
  // Point-in-polygon test against the 10 star vertices.
  const verts: Array<[number, number]> = [];
  for (let i = 0; i < 10; i++) {
    const ang = -Math.PI / 2 + (i * Math.PI) / 5;
    const rad = i % 2 === 0 ? r : inner;
    verts.push([Math.cos(ang) * rad, Math.sin(ang) * rad]);
  }
  let inside = false;
  for (let i = 0, j = verts.length - 1; i < verts.length; j = i++) {
    const [xi, yi] = verts[i]!;
    const [xj, yj] = verts[j]!;
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

// ---- 5x7 bitmap font (capitals, digits, punctuation) ----
// Each glyph is 7 rows; each row is a 5-bit number, leftmost bit first.
const FONT: Record<string, number[]> = {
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
  '2': [0x0e, 0x11, 0x01, 0x06, 0x08, 0x10, 0x1f],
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
  '!': [0x04, 0x04, 0x04, 0x04, 0x04, 0, 0x04],
  '?': [0x0e, 0x11, 0x01, 0x02, 0x04, 0, 0x04],
  '-': [0, 0, 0, 0x0e, 0, 0, 0],
  "'": [0x04, 0x04, 0x08, 0, 0, 0, 0],
  '"': [0x0a, 0x0a, 0, 0, 0, 0, 0],
  '(': [0x02, 0x04, 0x08, 0x08, 0x08, 0x04, 0x02],
  ')': [0x08, 0x04, 0x02, 0x02, 0x02, 0x04, 0x08],
  '/': [0x01, 0x02, 0x02, 0x04, 0x08, 0x08, 0x10],
  '%': [0x19, 0x1a, 0x02, 0x04, 0x08, 0x0b, 0x13],
  $: [0x04, 0x0f, 0x14, 0x0e, 0x05, 0x1e, 0x04],
  '&': [0x0c, 0x12, 0x14, 0x08, 0x15, 0x12, 0x0d],
  '+': [0, 0x04, 0x04, 0x0e, 0x04, 0x04, 0],
  '=': [0, 0, 0x1f, 0, 0x1f, 0, 0],
  '*': [0, 0x15, 0x0e, 0x15, 0, 0, 0],
  '\u2022': [0, 0, 0x0c, 0x0c, 0x0c, 0, 0],
  '\u2014': [0, 0, 0, 0x1f, 0, 0, 0],
  '\u2019': [0x04, 0x04, 0x08, 0, 0, 0, 0],
  '\u2018': [0x04, 0x04, 0x08, 0, 0, 0, 0],
  '\u2013': [0, 0, 0, 0x0e, 0, 0, 0],
};

const CHAR_W = 6; // 5 pixels of glyph + 1 of spacing, per scale unit

function textWidth(text: string, scale: number): number {
  return text.length * CHAR_W * scale - scale;
}

function drawText(x: number, y: number, text: string, scale: number, c: number[]): void {
  const up = text.toUpperCase();
  let cx = x;
  for (const ch of up) {
    const glyph = FONT[ch] ?? FONT['?']!;
    for (let row = 0; row < 7; row++) {
      const bits = glyph[row]!;
      for (let col = 0; col < 5; col++) {
        if (bits & (1 << (4 - col))) {
          rect(cx + col * scale, y + row * scale, scale, scale, c);
        }
      }
    }
    cx += CHAR_W * scale;
  }
}

function drawTextCentred(cx: number, y: number, text: string, scale: number, c: number[]): void {
  drawText(cx - Math.floor(textWidth(text, scale) / 2), y, text, scale, c);
}

// Word-wrap plain text to lines of at most maxChars characters.
function wrap(text: string, maxChars: number): string[] {
  const words = text.split(' ');
  const lines: string[] = [];
  let cur = '';
  for (const w of words) {
    if (cur === '') {
      cur = w;
    } else if (cur.length + 1 + w.length <= maxChars) {
      cur += ' ' + w;
    } else {
      lines.push(cur);
      cur = w;
    }
  }
  if (cur !== '') lines.push(cur);
  return lines;
}

// Draw wrapped text inside a column; returns the y just below the last line.
function paragraph(x: number, y: number, width: number, text: string, scale: number, c: number[], leading?: number): number {
  const maxChars = Math.max(1, Math.floor((width + scale) / (CHAR_W * scale)));
  const lh = leading ?? 7 * scale + 4;
  let yy = y;
  for (const ln of wrap(text, maxChars)) {
    drawText(x, yy, ln, scale, c);
    yy += lh;
  }
  return yy;
}

// A headline of one or two lines, centred in a column, scale s.
function headline(x: number, y: number, width: number, lines: string[], scale: number, c: number[]): number {
  let yy = y;
  for (const ln of lines) {
    drawTextCentred(x + Math.floor(width / 2), yy, ln, scale, c);
    yy += 7 * scale + 6;
  }
  return yy;
}

// ---- page layout ----
// Margins and columns of a 1024x1024 broadsheet front page.
const M = 28; // outer margin
const CW = W - 2 * M; // 968 content width

// ---- top line ----
drawText(M, 14, 'SUNDAY 6 DECEMBER 2026', 2, INK);
drawTextCentred(M + CW / 2, 14, 'THE WORLD IN ONE PAGE', 2, GREY);
const noText = 'NO. 340  •  PRICE $1.20';
drawText(W - M - textWidth(noText, 2), 14, noText, 2, INK);
hline(M, 34, CW, INK, 2);

// ---- masthead ----
drawTextCentred(M + CW / 2, 46, 'THE WORLD TODAY', 9, INK);
drawTextCentred(
  M + CW / 2,
  121,
  "THE WORLD'S NEWS OF SUNDAY 6 DECEMBER 2026",
  2,
  INK,
);
hline(M, 145, CW, INK, 4);
hline(M, 152, CW, INK, 1);

// ---- lead story (left) + markets (right) ----
const LEAD_X = M;
const LEAD_W = 600;
const SIDE_X = M + LEAD_W + 16;
const SIDE_W = W - M - SIDE_X;
const ROW_Y = 169;

drawText(LEAD_X, ROW_Y, 'UNITED STATES  •  FORT HOOD, TEXAS', 2, RED);
let ly = headline(LEAD_X, ROW_Y + 22, LEAD_W, ['FIRING SQUAD', 'AT FORT HOOD'], 5, INK);
ly += 4;
ly = paragraph(
  LEAD_X,
  ly,
  LEAD_W,
  'Nidal Hasan, the former Army major who killed 13 people in 2009, is executed by a 14-soldier firing squad — the first US military execution since 1961, and its first by firing squad since the Second World War.',
  2,
  INK,
);
ly += 6;
ly = paragraph(
  LEAD_X,
  ly,
  LEAD_W,
  'Hasan, 56, was pronounced dead at 1.17 p.m. on Saturday, two minutes after the volley. Four soldiers fired live rounds and nine fired blanks. The Supreme Court had refused a last request to halt it an hour earlier.',
  2,
  INK,
);
ly += 8;

// Lead illustration: a Texas flag panel with a lone star, over a gate silhouette.
const ILL_Y = ly;
const ILL_H = 88;
rect(LEAD_X, ILL_Y, LEAD_W, ILL_H, SKY);
rect(LEAD_X, ILL_Y, 220, ILL_H, BLUE);
star(LEAD_X + 110, ILL_Y + Math.floor(ILL_H / 2), 52, PAPER);
rect(LEAD_X + 220, ILL_Y, LEAD_W - 220, Math.floor(ILL_H / 2), PAPER);
rect(LEAD_X + 220, ILL_Y + Math.floor(ILL_H / 2), LEAD_W - 220, ILL_H - Math.floor(ILL_H / 2), RED);
// Gate silhouette along the bottom edge.
rect(LEAD_X, ILL_Y + ILL_H - 22, LEAD_W, 22, INK);
for (let gx = LEAD_X + 30; gx < LEAD_X + LEAD_W - 40; gx += 64) {
  rect(gx, ILL_Y + ILL_H - 44, 10, 22, INK);
}
frame(LEAD_X, ILL_Y, LEAD_W, ILL_H, INK, 2);
drawText(
  LEAD_X,
  ILL_Y + ILL_H + 8,
  'THE EXECUTION TOOK PLACE AT FORT HOOD, TEXAS, WHERE HASAN KILLED 13 IN 2009.',
  1,
  GREY,
);
const LEAD_BOTTOM = ILL_Y + ILL_H + 8 + 10;

// ---- markets column ----
let sy = ROW_Y;
drawText(SIDE_X, sy, 'MARKETS', 2, RED);
sy += 22;
sy = headline(SIDE_X, sy, SIDE_W, ['BITCOIN CRASHES', 'BELOW $41,000'], 3, INK);
sy += 4;
sy = paragraph(
  SIDE_X,
  sy,
  SIDE_W,
  'Bitcoin fell below $41,000 on Saturday, about half its value of a month ago, after the NSA’s encryption warning.',
  2,
  INK,
);
sy += 4;

// Chart: the week’s slide from about $60,000 to about $41,000.
const CH_X = SIDE_X;
const CH_Y = sy;
const CH_W = SIDE_W;
const CH_H = 84;
frame(CH_X, CH_Y, CH_W, CH_H, INK, 1);
drawText(CH_X + CH_W - 52, CH_Y + 4, '$60,000', 1, GREY);
drawText(CH_X + 4, CH_Y + CH_H - 12, '$41,000', 1, GREY);
const week: Array<[number, number]> = [
  [0, 0.08],
  [0.14, 0.12],
  [0.28, 0.22],
  [0.42, 0.3],
  [0.55, 0.48],
  [0.68, 0.62],
  [0.8, 0.78],
  [0.92, 0.92],
  [1, 0.97],
];
for (let i = 0; i < week.length - 1; i++) {
  const [fx0, fy0] = week[i]!;
  const [fx1, fy1] = week[i + 1]!;
  line(
    CH_X + 8 + Math.round(fx0 * (CH_W - 16)),
    CH_Y + 10 + Math.round(fy0 * (CH_H - 24)),
    CH_X + 8 + Math.round(fx1 * (CH_W - 16)),
    CH_Y + 10 + Math.round(fy1 * (CH_H - 24)),
    RED,
    3,
  );
}
sy = CH_Y + CH_H + 8;
sy = paragraph(
  SIDE_X,
  sy,
  SIDE_W,
  'Record $6.2bn left bitcoin funds in November; $3.6bn of bets were wiped out in a day.',
  2,
  INK,
);
sy += 6;
hline(SIDE_X, sy, SIDE_W, INK, 1);
sy += 8;
drawText(SIDE_X, sy, 'UKRAINE', 2, RED);
sy += 20;
sy = headline(SIDE_X, sy, SIDE_W, ['600,000 RUSSIAN TROOPS KILLED'], 2, INK);
sy += 2;
sy = paragraph(
  SIDE_X,
  sy,
  SIDE_W,
  'More than 600,000 Russian troops have been killed in Ukraine, Britain’s spy chief says.',
  2,
  INK,
);
const SIDE_BOTTOM = sy;

const MID_Y = Math.max(LEAD_BOTTOM, SIDE_BOTTOM) + 10;
hline(M, MID_Y, CW, INK, 2);

// ---- story grid: six boxes, three columns by two rows ----
const GRID_Y = MID_Y + 12;
const GAP = 12;
const BOX_W = Math.floor((CW - 2 * GAP) / 3);
const BOX_H = 140;

interface Story {
  kicker: string;
  head: string[];
  body: string;
}

const stories: Story[] = [
  {
    kicker: 'CHINA',
    head: ['TUNNEL FIRE', 'KILLS 26'],
    body: 'A lorry fire in a Fujian expressway tunnel late on Friday killed 26.',
  },
  {
    kicker: 'PAKISTAN',
    head: ['EIGHT KILLED', 'IN MINE ATTACK'],
    body: 'Militants stormed the Reko Diq mine in Pakistan, killing eight people.',
  },
  {
    kicker: 'MIDDLE EAST',
    head: ['COALITION HITS', 'BACK AT HOUTHIS'],
    body: 'The Saudi-led coalition hit back at Houthi threats against Riyadh.',
  },
  {
    kicker: 'WASHINGTON',
    head: ['WALTZ TO BE', 'PRESS SECRETARY'],
    body: 'Trump picked Mike Waltz, the UN ambassador, as his next press secretary.',
  },
  {
    kicker: 'LONDON',
    head: ['KING SETS OUT', 'TEN AI RULES'],
    body: 'King Charles set out ten voluntary AI principles at Buckingham Palace.',
  },
  {
    kicker: 'ASIA',
    head: ['INDONESIA', 'PITCHES $194BN'],
    body: 'Indonesia pitched a $194bn pipeline at the New Asia Forum in Bali.',
  },
];

for (let i = 0; i < stories.length; i++) {
  const s = stories[i]!;
  const col = i % 3;
  const row = Math.floor(i / 3);
  const bx = M + col * (BOX_W + GAP);
  const by = GRID_Y + row * (BOX_H + GAP);
  frame(bx, by, BOX_W, BOX_H, INK, 1);
  let yy = by + 10;
  drawText(bx + 10, yy, s.kicker, 2, RED);
  yy += 20;
  yy = headline(bx + 10, yy, BOX_W - 20, s.head, 2, INK);
  yy += 2;
  paragraph(bx + 10, yy, BOX_W - 20, s.body, 2, INK);
}

const GRID_BOTTOM = GRID_Y + 2 * BOX_H + GAP;
hline(M, GRID_BOTTOM + 8, CW, INK, 2);

// ---- sport & culture strip ----
let fy = GRID_BOTTOM + 16;
drawText(M, fy, 'SPORT & CULTURE', 2, RED);
fy += 20;
fy = paragraph(
  M,
  fy,
  CW,
  'CHESS: Gukesh draws Game 8 with Sindarov.  •  MARATHONS: Shanghai and Valencia host elite fields today.  •  FOOTBALL: Euro 2028 draw in Belfast.',
  2,
  INK,
);
fy += 6;
hline(M, fy, CW, INK, 2);
drawTextCentred(M + CW / 2, fy + 10, 'THE WORLD TODAY  •  SUNDAY 6 DECEMBER 2026', 2, GREY);

// ---- PNG encoder (truecolour, filter 0, zlib level 6) ----
function encodePng(): Buffer {
  const raw = Buffer.alloc(H * (1 + W * 3));
  for (let y = 0; y < H; y++) {
    raw[y * (1 + W * 3)] = 0; // filter: none
    raw.set(px.subarray(y * W * 3, (y + 1) * W * 3), y * (1 + W * 3) + 1);
  }
  const idat = deflateSync(raw, { level: 6 });
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0);
  ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // colour type: truecolour
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;
  const chunks: Buffer[] = [Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])];
  for (const [type, data] of [
    ['IHDR', ihdr],
    ['IDAT', idat],
    ['IEND', Buffer.alloc(0)],
  ] as const) {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length, 0);
    const typeBuf = Buffer.from(type, 'ascii');
    const crc = crc32(Buffer.concat([typeBuf, data]));
    const crcBuf = Buffer.alloc(4);
    crcBuf.writeUInt32BE(crc, 0);
    chunks.push(len, typeBuf, data, crcBuf);
  }
  return Buffer.concat(chunks);
}

// Standard CRC-32 (IEEE 802.3), table built once at start-up.
const CRC_TABLE: Uint32Array = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = CRC_TABLE[(c ^ buf[i]!) & 0xff]! ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

// ---- entrypoint ----
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
mkdirSync(outDir, { recursive: true });
const png = encodePng();
const outPath = join(outDir, 'entry.png');
writeFileSync(outPath, png);
if (png.length > 1048576) {
  console.error(`picture cap: entry.png is ${png.length.toLocaleString('en-US')} bytes (max 1,048,576)`);
  process.exit(1);
}
console.error(`wrote ${outPath} (${png.length.toLocaleString('en-US')} bytes, ${W}x${H})`);
