import type { Shape } from "./model";

export const ink = "#172840";
export const W = 384,
  H = 192;
// Hand-drawn sprites and tiles on a low resolution grid. Rounded runs keep the
// silhouettes crisp at any zoom. All scenery variation is deterministic.
export function brush(c: CanvasRenderingContext2D, seed = 391) {
  const rect = (x: number, y: number, w: number, h: number, color: string) => {
    c.fillStyle = color;
    c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  };
  function oval(x: number, y: number, rx: number, ry: number, color: string) {
    for (let dy = -ry; dy <= ry; dy++) {
      const dx = Math.round(rx * Math.sqrt(1 - (dy * dy) / (ry + 0.25) ** 2));
      rect(x - dx, y + dy, 2 * dx + 1, 1, color);
    }
  }
  const dot = (x: number, y: number, color: string) => rect(x, y, 1, 1, color);
  const rand = (n: number) => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return Math.floor((n * seed) / 4294967296);
  };
  function sprite(
    x: number,
    y: number,
    rows: string[],
    colors: Record<string, string>,
  ) {
    rows.forEach((s, j) =>
      [...s].forEach((k, i) => {
        if (colors[k]) dot(x + i, y + j, colors[k]);
      }),
    );
  }
  return { rect, oval, dot, rand, sprite };
}
type Brush = ReturnType<typeof brush>;
const gold = "#ffc34a",
  light = "#fffaab",
  snow = "#fff7dc",
  dark = "#24304a",
  red = "#df4743";
export function mark(b: Brush, x: number, y: number, id: string) {
  const pictures: Record<string, string[]> = {
    leaf: [
      ".####.......",
      "#aaaa#..###.",
      "#hhaaa##aaa#",
      ".#hhba#baa#.",
      "..###bbb##..",
      ".....#b#....",
      ".....###....",
    ],
    gem: [
      ".....##.....",
      "....#ha#....",
      "...#hhaa#...",
      "..#hhaaab#..",
      "..#haabbb#..",
      "...#aabb#...",
      "....#bb#....",
      ".....##.....",
    ],
    star: [
      ".....##.....",
      "....#hh#....",
      "....#ha#....",
      ".####aa####.",
      "#haaaaaaaab#",
      ".#haaaaaab#.",
      "..#aaabab#..",
      "..#aabbab#..",
      "..#ab##ab#..",
      "..##....##..",
    ],
    sun: [
      ".....##.....",
      "..#..##..#..",
      "...######...",
      "..#hhaaaa#..",
      "..#haaaaa#..",
      "##haaaaaab##",
      "##haaaaaab##",
      "..#aaaaab#..",
      "..#aabbbb#..",
      "...######...",
      "..#..##..#..",
      ".....##.....",
    ],
    moon: [
      "....#####...",
      "..##hhha#...",
      ".#hhaa##....",
      ".#haa#......",
      "#haaab#.....",
      "#haaaab#....",
      "#aaaaaab####",
      "#aaaaaaabbb#",
      ".#baaaaaab#.",
      ".#bbaaaabb#.",
      "..##bbbb##..",
      "....####....",
    ],
    lantern: [
      "....####....",
      "...#....#...",
      "...######...",
      "..#rrrrrr#..",
      ".##########.",
      "..#abaaba#..",
      "..#ahhhaa#..",
      "..#ahhhaa#..",
      "..#ahhhaa#..",
      "..#abaaba#..",
      ".##########.",
      "..#rrrrrr#..",
      "...######...",
      ".....##.....",
      "....#rr#....",
    ],
    plain: [
      "..########..",
      ".#hhhhhhhh#.",
      ".#hhhhhhhh#.",
      ".#hhhhhhhh#.",
      ".#hhhhhhhh#.",
      "..########..",
    ],
    spots: [
      "............",
      "..###..###..",
      ".#hhh##hhh#.",
      ".#hhh##hhh#.",
      "..###..###..",
      "....###.....",
      "...#hhh#....",
      "...#hhh#....",
      "....###.....",
    ],
    stripes: [
      "............",
      "..########..",
      ".#hhhhhhhh#.",
      "..########..",
      "............",
      "..########..",
      ".#hhhhhhhh#.",
      "..########..",
    ],
  };
  const colors =
    id === "leaf"
      ? ["#86e95e", "#218458", "#deff89"]
      : id === "gem" || id === "moon"
        ? ["#89e4ff", "#6684ed", "#f1ffff"]
        : [gold, "#ef8133", light];
  b.sprite(x - 6, y, pictures[id] ?? [], {
    "#": ink,
    a: colors[0],
    b: colors[1],
    h: colors[2],
    r: red,
  });
}
export function robot(b: Brush, x: number, y: number) {
  const colors = {
    "#": ink,
    b: "#91afbe",
    w: snow,
    r: red,
    y: gold,
    f: "#fc9248",
    g: "#6fede3",
    h: "#ffffff",
    d: "#30485c",
  };
  b.sprite(
    x - 11,
    y - 23,
    [
      "..........###.........",
      ".........#fyh#........",
      ".........#ryf#........",
      "..........###.........",
      "......###########.....",
      ".....#hhwwwwwwwww#....",
      "....#hwwwwwwwwwwwb#...",
      "...#hww#########wwb#..",
      "..##ww#ddddddddd#wb##.",
      ".#ybww#dggdddggd#wby#.",
      ".#fbww#dggdddggd#wbf#.",
      ".#rbww#ddddddddd#wbr#.",
      "..##bw###########bb##.",
      "....#bbbbwwwwwbbbb#...",
      ".....#############....",
      "..####rrffffrrrrr#....",
      ".#frfr###########.....",
      "#rr##ww#wy#yww#ww#....",
      "###.#bb#w###wb#bb#....",
      "....####bbbbbb####....",
      ".......########.......",
      "......#bb#..#bb#......",
      "......####..####......",
    ],
    colors,
  );
}
const fur = [
  ["#ff9f41", "#d75a2a", "#ffe47d"],
  ["#76d8ff", "#4574ca", "#c0fbff"],
  ["#fb91b5", "#be547c", "#ffd8cf"],
  ["#b79aff", "#7258c1", "#f8ccff"],
  ["#84e2a4", "#2a9a7a", "#ceff94"],
  ["#ff7963", "#be4353", "#ffca81"],
  ["#95cfff", "#6877ce", "#defaff"],
  ["#f1bd59", "#b16e38", "#fff197"],
  ["#95eed9", "#399fa7", "#e3fff3"],
  ["#f8aff3", "#a565be", "#fff0dc"],
];
export function creature(b: Brush, x: number, y: number, id: number, s: Shape) {
  const { oval: o, rect: r, dot: d } = b;
  const [base, shade, hi] = fur[id];
  const tall = id === 2 || id === 6,
    wing = id === 4 || id === 8,
    long = id === 5 || id === 7,
    cat = id === 0 || id === 3 || id === 9;
  const mid = y - 12;
  const blob = (cx: number, cy: number, w: number, h: number) => {
    o(cx, cy, w, h, ink);
    o(cx, cy, w - 1, h - 1, shade);
    o(cx, cy - 1, w - 1, h - 2, base);
  };
  for (const a of [-1, 1]) {
    if (tall) {
      blob(x + 8 * a, mid - 8, 3, 8);
      o(x + 8 * a, mid - 8, 1, 5, hi);
    } else if (wing) {
      blob(x + 10 * a, mid - 2, 6, 5);
      blob(x + 11 * a, mid + 4, 4, 4);
      o(x + 12 * a, mid - 3, 2, 2, hi);
      d(x + 12 * a, mid + 3, hi);
    } else if (cat) {
      for (let j = 0; j < 9; j++) {
        const wid = 1 + Math.floor(j * 0.95),
          start = x + (a === -1 ? -9 : 10 - wid);
        r(start, mid - 11 + j, wid, 1, ink);
        if (wid > 2) r(start + 1, mid - 11 + j, wid - 2, 1, j < 5 ? hi : shade);
      }
    } else {
      blob(x + 8 * a, mid - 6, long ? 3 : 4, long ? 5 : 4);
      o(x + 8 * a, mid - 6, 2, 2, hi);
    }
    if (!wing) {
      blob(x + 9 * a, mid + 5, 2, 3);
    }
    blob(x + 5 * a, y - 2, 3, 2);
  }
  if (long) {
    blob(x - 10, mid + 5, 5, 3);
    blob(x - 13, mid + 2, 3, 3);
  }
  blob(x, mid + 4, 9, 7);
  o(x, mid + 5, 6, 4, snow);
  if (s.coat === "spots") {
    o(x - 3, mid + 5, 1, 1, dark);
    o(x + 3, mid + 5, 1, 1, dark);
    o(x, mid + 7, 1, 1, dark);
  } else if (s.coat === "stripes") {
    r(x - 4, mid + 5, 9, 1, dark);
    r(x - 3, mid + 7, 7, 1, dark);
  }
  blob(x, mid - 2, 10, 6);
  o(x, mid - 4, 7, 3, hi);
  o(x, mid - 3, 8, 3, base);
  o(x, mid + 1, 4, 2, snow);
  for (const a of [-1, 1]) {
    const ex = x + 5 * a;
    o(ex, mid - 2, 1, 2, ink);
    d(ex, mid - 3, "white");
    r(ex + (a === 1 ? 1 : -3), mid + 1, 3, 1, "#f77877");
  }
  r(x - 1, mid, 3, 1, dark);
  d(x, mid + 1, dark);
  if (id === 9)
    for (const a of [-1, 1]) {
      o(x + 10 * a, mid + 2, 2, 2, gold);
      d(x + 10 * a, mid + 1, light);
    }
  mark(b, x, mid - (s.crown === "star" ? 17 : 14), s.crown);
}
export function drawIcon(
  c: CanvasRenderingContext2D,
  id: string | number,
  s?: Shape,
) {
  c.clearRect(0, 0, 36, 36);
  const b = brush(c);
  if (typeof id === "number" && s) creature(b, 18, 32, id, s);
  else if (id === "pip") robot(b, 17, 30);
  else if (typeof id === "string") {
    c.save();
    c.scale(2, 2);
    mark(
      b,
      9,
      id === "lantern" ? 1 : id === "leaf" || id === "gem" ? 5 : 3,
      id,
    );
    c.restore();
  }
}
