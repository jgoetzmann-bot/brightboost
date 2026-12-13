import { brush, ink, W, H, mark } from "./pixels";
type Brush = ReturnType<typeof brush>;
type Colors = string[];
const palettes = [
  {
    grass: ["#9bd968", "#80c75c", "#c2e96f", "#599f59"],
    tree: ["#174849", "#16604c", "#238553", "#43ab50", "#76cf4d", "#bae762"],
    river: ["#3286b3", "#39b6d0", "#7fe3e3", "#cefff1"],
    sky: ["#70cded", "#a1e6f7", "#fff2c4"],
    road: ["#bfa157", "#eaba6c", "#f7d889", "#ffeba4"],
  },
  {
    grass: ["#e4ac62", "#d1965b", "#ffcc66", "#b46648"],
    tree: ["#503353", "#78394b", "#ac4747", "#da6041", "#f58f39", "#ffcd59"],
    river: ["#5265a3", "#619ec6", "#99cad5", "#ffefa9"],
    sky: ["#d48caf", "#f8af91", "#ffe697"],
    road: ["#b36850", "#d58456", "#ffc780", "#ffe5ae"],
  },
  {
    grass: ["#5f93a6", "#507ba0", "#84b7ba", "#455783"],
    tree: ["#142f50", "#154767", "#186181", "#247d8d", "#3fa2a5", "#86dbc2"],
    river: ["#2c4388", "#3f6db6", "#7bbaef", "#bcedff"],
    sky: ["#262e67", "#544e9b", "#f6aabb"],
    road: ["#755e84", "#967397", "#c694aa", "#f4bbc1"],
  },
];
function tree(b: Brush, x: number, y: number, h: number, t: Colors) {
  const { rect: r, oval: o, rand: n } = b,
    w = Math.floor(h * 0.46);
  o(x, y, w + 1, 4, "#19384740");
  r(x - 4, y - 11, 9, 12, ink);
  r(x - 3, y - 9, 7, 9, "#8a5042");
  r(x - 2, y - 5, 2, 4, "#c48252");
  r(x - 5, y, 11, 1, ink);
  const my = y - Math.round(h * 0.59);
  o(x, my + 2, w, Math.floor(h * 0.39), t[0]);
  for (let j = 0; j < 3; j++) {
    const cy = my + Math.round(h * (0.2 - j * 0.21)),
      ww = w - j * 3;
    for (const dir of [-1, 1, 0]) {
      const cx = x + dir * Math.floor(ww * 0.49),
        yy = cy + Math.abs(dir) * 2,
        rad = Math.max(4, Math.floor(ww * 0.59));
      o(cx, yy, rad + 1, rad, t[j ? 1 : 0]);
      o(cx, yy - 1, rad, rad - 1, t[1 + j]);
      o(cx - 1, yy - 3, rad - 1, rad - 2, t[2 + j]);
      for (let i = 0; i < rad; i++) {
        const rx = cx + n(2 * rad - 3) - rad + 1;
        const ry =
          yy -
          3 -
          Math.floor(Math.sqrt(Math.max(0, (rad - 2) ** 2 - (rx - cx) ** 2))) +
          n(3);
        r(rx, ry, 2 + n(3), 2, t[j + 3]);
        if (n(3) === 0) r(rx, ry - 1, 2, 1, t[j + 3]);
      }
    }
  }
}
function fence(b: Brush, x: number, y: number, l: number) {
  const { rect: r } = b;
  r(x, y, l, 5, "#663d39");
  r(x, y + 1, l, 2, "#e7a860");
  for (let i = 0; i <= l; i += 12) {
    r(x + i - 2, y - 4, 5, 12, ink);
    r(x + i - 1, y - 3, 3, 10, "#a75a38");
    r(x + i - 1, y - 3, 3, 2, "#ffdf8a");
    r(x + i - 1, y, 1, 6, "#ed9b54");
  }
}
function cabin(b: Brush, x: number, y: number, zone: number) {
  const { rect: r, oval: o, dot: d } = b;
  const roof = [
    ["#933c3d", "#da5040", "#ed7040", "#ffad57"],
    ["#514380", "#71549c", "#b37db2", "#ffc0ac"],
    ["#273679", "#4650ad", "#7370cd", "#97bde3"],
  ][zone];
  const wood = "#884441";
  o(x, y, 32, 5, "#36322c44");
  r(x - 26, y - 28, 53, 29, ink);
  r(x - 24, y - 26, 49, 25, "#f5b876");
  r(x - 23, y - 22, 47, 18, "#ffdc90");
  for (let i = -23; i <= 23; i += 5) r(x + i, y - 21, 1, 17, "#ebae68");
  for (const a of [-1, 1]) {
    const X = x + a * 16;
    r(X - 6, y - 18, 12, 12, wood);
    r(X - 5, y - 17, 10, 10, ink);
    for (const dx of [-4, 1])
      for (const dy of [-16, -11])
        r(X + dx, y + dy, 3, 4, zone === 2 ? "#fff187" : "#71cbdf");
    r(X - 7, y - 6, 14, 2, wood);
    r(X - 7, y - 6, 14, 1, "#ffa148");
    r(X + 8 * a, y - 25, 3, 26, ink);
  }
  r(x - 7, y - 19, 15, 20, ink);
  r(x - 5, y - 18, 11, 18, "#904842");
  r(x - 4, y - 17, 9, 16, "#cc6640");
  r(x - 3, y - 15, 7, 6, ink);
  r(x - 2, y - 14, 5, 4, "#ffe878");
  d(x + 3, y - 6, "#fff998");
  r(x - 10, y, 21, 3, ink);
  r(x - 9, y, 19, 2, "#e5a263");
  r(x + 13, y - 49, 10, 17, ink);
  r(x + 14, y - 48, 8, 14, "#ba694f");
  r(x + 12, y - 50, 12, 4, ink);
  r(x + 13, y - 49, 10, 2, "#fac179");
  for (let j = 0; j < 25; j++) {
    const a = 21 + Math.floor(j * 0.5);
    r(x - a, y - 46 + j, 2 * a + 1, 1, ink);
    if (j > 1 && j < 23) {
      r(
        x - a + 2,
        y - 46 + j,
        2 * a - 3,
        1,
        roof[j % 5 === 2 ? 0 : j % 5 === 3 ? 2 : 1],
      );
      for (let i = -17 - Math.floor(j / 3); i <= a - 4; i += 7) {
        d(x + i, y - 46 + j, roof[0]);
        d(x + i + 1, y - 46 + j, roof[2]);
      }
      r(x - a + 1, y - 46 + j, 2, 1, roof[3]);
    }
  }
  r(x - 22, y - 46, 45, 4, ink);
  r(x - 21, y - 45, 43, 2, roof[3]);
  for (let i = 0; i < 13; i++) {
    r(x - i - 1, y - 38 + i, 2 * i + 3, 1, ink);
    if (i > 1) r(x - i + 1, y - 38 + i, 2 * i - 1, 1, "#ffc878");
  }
  r(x - 12, y - 25, 25, 5, "#ffcd7e");
  o(x, y - 27, 4, 4, ink);
  o(x, y - 27, 3, 3, "#6edcf5");
  r(x - 3, y - 27, 7, 1, ink);
  r(x, y - 30, 1, 7, ink);
}
function blooms(b: Brush, x: number, y: number, zone: number) {
  const { rect: r, rand: n, dot: d } = b;
  for (let j = 0; j < 4; j++) {
    const a = x + n(14) - 7,
      k = y + n(6) - 3;
    const color = [
      "#fff6d8",
      "#ff6d67",
      "#ffe444",
      "#ffe889",
      "#fff5ed",
      "#ef8ded",
    ][zone * 2 + n(2)];
    r(a, k, 1, 4, "#307758");
    d(a + 1, k + 2, "#19695a");
    r(a - 1, k, 3, 1, color);
    r(a, k - 1, 1, 3, color);
    d(a, k, "#df7b38");
  }
}
const stream = (y: number) =>
  Math.round(212 + 13 * Math.sin((y + 16) / 27) + 8 * Math.cos(y / 15));
export const sites = [
  [95, 122],
  [306, 78],
  [265, 155],
];
export const camp = [149, 111];
export function paintMap(c: CanvasRenderingContext2D, zone: number) {
  const b = brush(c, 481 + zone),
    { rect: r, oval: o, dot: d, rand: n } = b;
  const { tree: t, grass: g, river: w, road: p } = palettes[zone];
  r(0, 0, W, H, g[0]);
  for (let i = 0; i < 120; i++) o(n(W), n(H), n(16) + 4, n(6) + 1, g[n(2)]);
  for (let i = 0; i < 1280; i++) {
    const x = n(W),
      y = n(H);
    r(x, y, 1 + n(3), 1, g[1 + n(2)]);
    if (n(6) === 0) {
      r(x, y - 2, 1, 3, g[3]);
      d(x - 1, y - 1, g[3]);
      d(x + 2, y - 1, g[3]);
    }
  }
  for (let y = 0; y < H; y++) {
    const a = stream(y),
      width = 17 + Math.round(3 * Math.sin(y / 10));
    for (const [add, col] of [
      [5, g[1]],
      [4, g[3]],
      [3, "#855657"],
      [2, "#d29464"],
      [1, w[3]],
      [0, w[2]],
      [-2, w[1]],
      [-8, w[0]],
    ] as [number, string][])
      r(a - width - add, y, 2 * (width + add) + 1, 1, col);
    r(a + n(24) - 14, y, n(6) + 1, 1, w[1 + n(2)]);
    if (n(5) === 0) r(a + n(24) - 12, y, n(6) + 2, 1, w[3]);
    if (n(10) === 0) {
      o(a + width + 3, y, 4, 2, g[3]);
      r(a + width + 1, y - 1, 6, 1, g[2]);
    }
  }
  // A continuous, walkable fork. Draw each edge in three passes for a soft rim.
  const lines = [
    [62, 77, 62, 110],
    [62, 110, 149, 110],
    [95, 110, 95, 122],
    [149, 110, 149, 200],
    [149, 110, 306, 110],
    [306, 110, 306, 78],
    [265, 110, 265, 155],
    [265, 155, 387, 155],
  ];
  for (let rad = 12; rad >= 9; rad--) {
    for (const [x, y, a, h] of lines) {
      const len = Math.max(Math.abs(a - x), Math.abs(h - y));
      for (let j = 0; j <= len; j += 2) {
        const px = x + ((a - x) * j) / len,
          py = y + ((h - y) * j) / len;
        if (px > 169 && px < 233) continue;
        o(px, py, rad + n(2), rad - 3 + n(2), p[Math.min(2, 12 - rad)]);
        if (rad === 9) {
          r(px + n(12) - 6, py + n(12) - 6, 2 + n(3), 1, p[1]);
          r(px + n(12) - 6, py + n(12) - 6, 3, 1, p[3]);
        }
      }
    }
  }
  // Headwater falls.
  for (let x = 191; x <= 262; x += 7) {
    r(x, 0, 7, 30 + n(5), "#585466");
    r(x + 1, 0, 5, 28 + n(5), "#878480");
    r(x + 1, 0, 2, 26 + n(5), "#b6be93");
  }
  for (let x = 210; x <= 236; x += 2) r(x, 0, 2, 36 + n(5), w[1 + n(3)]);
  for (let i = 0; i < 22; i++)
    o(209 + n(28), 35 + n(7), 2 + n(3), 2, w[2 + n(2)]);
  for (let i = 0; i < 4; i++) {
    const x = stream(65 + i * 33) + (i % 2 === 0 ? -6 : 7),
      y = 65 + i * 34;
    o(x, y, 4, 2, t[1]);
    o(x, y - 1, 4, 2, t[4]);
    d(x, y - 3, "#ffffff");
  }
  r(164, 99, 76, 27, ink);
  for (let x = 165; x < 239; x += 6) {
    r(x, 100, 5, 23, "#c77743");
    r(x, 101, 4, 19, "#eea85b");
    r(x, 102, 1, 17, "#ffd377");
    r(x + 2, 104 + n(13), 1, 4, "#a45c3b");
  }
  fence(b, 165, 97, 72);
  fence(b, 165, 119, 72);
  for (let i = 0; i < 2; i++) {
    for (let x = -3; x < W + 22; x += 21 + n(10))
      if (x < 194 || x > 254) tree(b, x, 15 + n(10) + i * 12, 32 + n(13), t);
  }
  for (let i = 0; i < 9; i++) {
    tree(b, 5 + n(22), 48 + i * 19, 35 + n(10), t);
    if (i !== 5 && i !== 6) tree(b, 366 + n(20), 45 + i * 21, 40 + n(9), t);
  }
  for (let x = 25; x < 370; x += 24 + n(7))
    if ((x < 121 || x > 170) && (x < 178 || x > 233))
      tree(b, x, 198 + n(11), 35 + n(6), t);
  fence(b, 109, 68, 48);
  fence(b, 283, 135, 60);
  fence(b, 31, 147, 36);
  for (const [x, y, h] of [
    [126, 63, 37],
    [159, 62, 41],
    [170, 82, 30],
    [250, 56, 36],
    [346, 91, 40],
    [315, 185, 37],
    [53, 171, 36],
    [99, 183, 36],
    [39, 99, 30],
  ])
    tree(b, x, y, h, t);
  cabin(b, 64, 77, zone);
  for (const [x, y] of [
    [43, 88],
    [123, 88],
    [166, 156],
    [67, 134],
    [114, 147],
    [124, 159],
    [258, 81],
    [277, 53],
    [330, 108],
    [314, 148],
    [281, 179],
    [258, 172],
    [38, 124],
    [247, 137],
    [91, 91],
    [345, 169],
    [330, 58],
    [139, 77],
    [171, 178],
  ])
    blooms(b, x, y, zone);
  for (const [x, y] of [
    [118, 119],
    [247, 97],
    [332, 140],
    [75, 94],
  ]) {
    r(x - 1, y - 15, 3, 16, ink);
    r(x, y - 13, 1, 12, "#db8758");
    mark(b, x, y - 23, "lantern");
  }
}
export function landscape(c: CanvasRenderingContext2D, zone: number) {
  const b = brush(c, 72 + zone),
    { rect: r, oval: o, rand: n } = b;
  const { sky, tree: t, grass: g, river: w } = palettes[zone];
  for (let i = 0; i < 3; i++) r(0, i * 25, W, 26, sky[i]);
  o(272, 29, 18, 18, "#fff9bb");
  if (zone === 2) o(278, 23, 15, 15, sky[0]);
  for (let i = 0; i < 14; i++) {
    const x = n(W),
      y = n(56);
    o(x, y, 19, 3, "#ffffff66");
    o(x + 3, y - 3, 9, 4, "#ffffff66");
    if (zone === 2) r(n(W), n(42), 1, 2, "#fff3ad");
  }
  for (let layer = 0; layer < 2; layer++)
    for (let x = 0; x < W; x++) {
      const y = Math.floor(
        63 +
          layer * 17 +
          10 * Math.cos(x / 21 + layer * 2) +
          7 * Math.sin(x / 16 + 4) +
          5 * Math.sin(x / 7 + layer),
      );
      r(x, y, 1, 112 - y, layer ? t[2] : t[3]);
    }
  for (let x = 0; x < W; x += 6) tree(b, x, 105 + n(9), 17 + n(11), t);
  r(0, 109, W, 36, w[1]);
  for (let i = 0; i < 240; i++) r(n(W), 110 + n(31), n(14), 1, w[n(4)]);
  o(63, 150, 100, 24, g[3]);
  o(63, 147, 100, 23, g[1]);
  o(298, 137, 101, 18, g[3]);
  o(298, 133, 101, 18, g[0]);
  r(0, 157, W, 40, g[1]);
  for (let i = 0; i < 150; i++)
    o(n(W), 160 + n(30), 4 + n(18), 2 + n(3), g[n(3)]);
  for (const x of [3, 34, 360, 384]) tree(b, x, 131 + n(10), 68 + n(25), t);
  for (const [x, y] of [
    [31, 149],
    [130, 158],
    [236, 142],
    [341, 142],
    [371, 155],
    [71, 174],
    [192, 178],
    [249, 168],
  ])
    blooms(b, x, y, zone);
}
