// Original Siltglass Dock vector art. All markup is assembled from authored geometry and numeric readings.
export const sigil =
  '<svg aria-hidden="true" viewBox="0 0 40 44" fill="none"><path d="M20 2 37 11v21L20 42 3 32V11z" stroke="currentColor" stroke-width="1.6"/><path d="M11 31q12-4 18 0M20 30V15m0 7-6-8m6 12 7-10" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><path d="m20 9 3 5-3 3-3-3z" fill="currentColor"/></svg>';
export function sym(n: string) {
  const p: Record<string, string> = {
    mesh: '<rect x="5" y="5" width="22" height="22" rx="3"/><path d="M6 12h20M6 19h20M12 6v20M19 6v20"/>',
    reed: '<path d="M16 28V7M16 22 8 11m8 16 8-15M16 17l5-9"/><path d="M8 12 6 8m18 4 2-5M16 8V4"/>',
    map: '<path d="m3 8 9-4 8 4 9-4v20l-9 4-8-4-9 4zM12 4v20m8-16v20"/>',
    eye: '<path d="M2 16s5-9 14-9 14 9 14 9-5 9-14 9S2 16 2 16z"/><circle cx="16" cy="16" r="4"/>',
    book: '<path d="M5 5h18a3 3 0 0 1 3 3v20H8a3 3 0 0 1-3-3zm0 19q0-3 3-3h18M10 9h10m-10 5h7"/>',
    drop: '<path d="M16 3C12 10 6 16 6 21a10 10 0 0 0 20 0c0-5-6-11-10-18z"/><path d="M11 21q0 4 4 5"/>',
    gear: '<path d="m16 4 3 4 5-1 1 5 4 3-3 4 1 5-5 1-4 4-4-3-5 1-1-5-4-4 3-4-1-5 5-1z"/><circle cx="16" cy="16" r="4"/>',
    check: '<path d="m5 17 7 7L27 8"/>',
    wave: '<path d="M2 12q4-5 8 0t8 0 10 0M2 20q4-5 8 0t8 0 10 0"/>',
    flag: '<path d="M7 29V4m0 2q5-3 10 0t9 0v12q-4 3-9 0t-10 0"/>',
    sun: '<circle cx="16" cy="16" r="6"/><path d="M16 2v5m0 18v5M2 16h5m18 0h5M6 6l3 3m14 14 3 3M6 26l3-3M23 9l3-3"/>',
    question: '<path d="M10 11a6 6 0 1 1 9 5q-3 1-3 5m0 4v1"/>',
    arrow: '<path d="M4 16h23M19 8l8 8-8 8"/>',
    replay: '<path d="M7 13a10 10 0 1 1 0 9m0-17v9h9"/>',
    leaf: '<path d="M4 25Q3 6 27 5q1 21-19 20m-2 3 14-16"/>',
    pin: '<path d="M16 29s10-11 10-17a10 10 0 0 0-20 0c0 6 10 17 10 17z"/><circle cx="16" cy="12" r="3"/>',
  };
  return (
    '<svg aria-hidden="true" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linejoin="round" stroke-linecap="round">' +
    (p[n] || p.leaf) +
    "</svg>"
  );
}
export function avatar(n: number, x = 0, y = 0, scale = 1) {
  const k =
    n === 0
      ? ["#edbb79", "#71462f", "#f7bb5d", "#233a43"]
      : n === 1
        ? ["#e7a180", "#402f3a", "#e68462", "#35485a"]
        : ["#a87151", "#2c3440", "#8bcdb8", "#334651"];
  return (
    '<g transform="translate(' +
    x +
    " " +
    y +
    ") scale(" +
    scale +
    ')"><ellipse cx="0" cy="1" rx="10" ry="2.3" fill="#263f43" opacity=".45"/><path d="m-5-12-1 10m9-10 2 10" stroke="' +
    k[3] +
    '" stroke-width="4" stroke-linecap="round"/><path d="m-6-25-3 15 16 0-2-14z" fill="' +
    k[2] +
    '"/><path d="m-5-21-5 7m14-7 5 5" fill="none" stroke="' +
    k[0] +
    '" stroke-width="3.4" stroke-linecap="round"/><path d="M-3-27v4l4 1v-5z" fill="' +
    k[0] +
    '"/><ellipse cx="0" cy="-31" rx="6.4" ry="7" fill="' +
    k[0] +
    '"/><path d="M-7-30q-1-11 8-10 7 1 6 9l-3-3-7-1-3 6z" fill="' +
    k[1] +
    '"/>' +
    (n === 0
      ? '<path d="m-8-33 2-7 7-2 5 6 5 2-19 2z" fill="#dfb56f"/><path d="m-3-23 5 2-2 7-4-2z" fill="#37776f"/>'
      : n === 1
        ? '<path d="M-7-36q5-9 12 0l1 3H-7z" fill="#4d8b87"/><path d="m-5-23 4 3 6-3v12h-9z" fill="#87513e"/>'
        : '<path d="M-6-32h5v3h-5zm7 0h5v3H1zm-2 0h2" fill="none" stroke="#2c4348"/><path d="m-4-24 9 10-2 2-9-10z" fill="#edc779"/><path d="M2-18h7v8H2z" fill="#725541"/>') +
    "</g>"
  );
}
function bird(x: number, y: number) {
  return (
    '<g transform="translate(' +
    x +
    " " +
    y +
    ')"><path d="M0 8 1 23m3-15 3 15m-8 0h5m0 0h6" fill="none" stroke="#bf955e" stroke-width="1.5"/><path d="M-13 9q9-9 18-9 5-3 3-9-2-7 4-8 5 1 4 4l-4 1q-2 0 0 5 4 11-9 17z" fill="#deede0"/><path d="m-10 8 12-7 3 2-9 6z" fill="#8da7a3"/><path d="m15-16 12 2-12 2z" fill="#e4ac56"/><circle cx="13" cy="-15" r="1" fill="#2d4243"/></g>'
  );
}
export function marsh(pos = 0, restored = false, storm = false) {
  const px = [162, 338, 545, 755][pos] || 162;
  const mountains = [
    "M0 165 39 153 73 159 142 118 176 133 222 108 274 138 317 114 365 147 398 134 451 158 490 124 542 143 588 105 637 130 704 82 749 102 821 53 884 92 919 74 1000 135V220H0Z",
    "M0 180 63 169 105 145 160 157 208 138 274 153 340 139 391 159 465 141 511 156 570 130 617 150 689 120 731 136 798 115 862 142 923 120 1000 153V225H0Z",
  ];
  let trees = "";
  for (let i = 0; i < 63; i++) {
    const x = ((i * 127 + 43) % 1060) - 30;
    const h = 9 + ((i * 7) % 21);
    const y = 174 + ((i * 17) % 18);
    trees +=
      '<path d="M' +
      (x - 8) +
      " " +
      y +
      "q5-3 3-8 4 0 6-" +
      h +
      " 3 10 6 " +
      h +
      ' 0 5 5 8z" fill="' +
      (i % 3 === 0 ? "#557b79" : "#537675") +
      '"/>';
  }
  let glints = "";
  for (let i = 0; i < 54; i++) {
    const x = (i * 167) % 1020,
      y = 199 + ((i * 29) % 93),
      width = 6 + ((i * 7) % 28);
    glints +=
      '<path d="M' +
      x +
      " " +
      y +
      "q" +
      width * 0.65 +
      " -1.5 " +
      width +
      ' 0" stroke="' +
      (i % 4 === 0 ? "#f6da96" : "#afd5c1") +
      '" stroke-width="1.5" opacity=".47"/>';
  }
  let reeds = "";
  for (let i = 0; i < 62; i++) {
    const x = (i % 2 ? 810 : 0) + ((i * 43) % 200),
      y = 321 + ((i * 3) % 15),
      h = 19 + ((i * 13) % 45);
    reeds +=
      '<g stroke="' +
      (i % 3 ? "#315958" : "#517469") +
      '" stroke-width="' +
      (i % 2 ? 2 : 2.5) +
      '" fill="none"><path d="M' +
      x +
      " " +
      y +
      "q8-" +
      h * 0.5 +
      " 4-" +
      h +
      "m-4 " +
      h +
      "q-2-" +
      h * 0.6 +
      " -12-" +
      h * 0.82 +
      '"/></g>' +
      (i % 4
        ? ""
        : '<path d="m' +
          (x + 4) +
          " " +
          (y - h + 1) +
          ' -1-7" stroke="#9b7254" stroke-width="4" stroke-linecap="round"/>');
  }
  let tadpoles = "";
  if (restored) {
    for (let i = 0; i < 4; i++) {
      const xx = 602 + i * 13,
        yy = 248 + (i % 2) * 4;
      tadpoles +=
        '<g class="tadpole" style="animation-delay:' +
        i * 0.16 +
        's" fill="#395a53" stroke="#395a53"><ellipse cx="' +
        xx +
        '" cy="' +
        yy +
        '" rx="2.4" ry="1.25"/><path d="m' +
        (xx + 2) +
        " " +
        yy +
        'q3 2 6-1" fill="none" stroke-width="1"/></g>';
    }
  }
  let planks = "";
  for (let i = 0; i < 31; i++)
    planks +=
      '<path d="m' +
      (i * 34 - 18) +
      " " +
      (285 - i * 0.77) +
      ' 14 17" stroke="#705744" stroke-width="1.1" opacity=".8"/>';
  const poles = [43, 261, 490, 712, 927];
  let rail = "";
  for (const x of poles) {
    const yy = 287 - x * 0.021;
    rail +=
      '<path d="m' +
      x +
      " " +
      (yy + 9) +
      ' 0-37" stroke="#684e3b" stroke-width="5"/><path d="m' +
      (x - 2) +
      " " +
      (yy - 29) +
      ' 5-.5" stroke="#f2c384" stroke-width="2"/>';
  }
  return (
    '<svg class="marsh" aria-hidden="true" viewBox="0 0 1000 320" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="sky" x2=".25" y2="1" gradientUnits="objectBoundingBox"><stop stop-color="' +
    (storm ? "#828f9b" : "#9cbbc1") +
    '"/><stop offset=".66" stop-color="#e8c7a3"/><stop offset="1" stop-color="#f3d79e"/></linearGradient><linearGradient id="lake" x2="0" y2="1"><stop stop-color="#81aaa0"/><stop offset="1" stop-color="#396d70"/></linearGradient><linearGradient id="dock" x2="0" y2="1"><stop stop-color="#e6b477"/><stop offset="1" stop-color="#b98453"/></linearGradient></defs><rect width="1000" height="320" fill="url(#sky)"/><circle cx="686" cy="78" r="34" fill="#ffe2a0" opacity=".82"/><path d="M132 72q36-13 64-5 22-13 57-6l43 5-26 5zm610-33q20-8 43-4l26 4z" fill="#fff0d4" opacity=".52"/><path d="' +
    mountains[0] +
    '" fill="#8e9e9d"/><path d="' +
    mountains[1] +
    '" fill="#6d8b86"/>' +
    trees +
    '<path d="M0 186q152-17 247 2 77 13 188-5 89-16 159-7 131 16 243-2 76-11 163 7v35H0Z" fill="#597c70"/><path d="M0 194q150-13 276 6 97 14 206-11 71-11 143 3 156 16 242-5 58-8 133 1v132H0Z" fill="url(#lake)"/>' +
    glints +
    tadpoles +
    '<g fill="none" stroke="#506a67" stroke-width="2" stroke-linecap="round"><path d="M514 83q5-3 10 3 4-7 11-6m9-5q4-2 8 2 3-5 8-5m-61 20q3-2 6 1 2-4 6-4"/></g><path d="m61 208 56-13 49 3 27-5 50 5-18 6-75 3z" fill="#78907b"/><g transform="translate(273 190)"><path d="M-20-8v-23l20-16 25 14v27z" fill="#9c754f"/><path d="m-28-29 27-23 33 16-6 6-25-14-24 20z" fill="#47655f"/><path d="M3-26h12v12H3z" fill="#f1c47d"/><path d="M-12-14h8V0h-8z" fill="#4b5956"/></g><g><path d="M725 246v-65l48-37 62 25v74z" fill="#567975"/><path d="m710 182 61-49 77 28-7 12-67-23-53 42z" fill="#3c5959"/><path d="m714 181 59-45 71 26" fill="none" stroke="#d9af71" stroke-width="4"/><path d="m739 190 28-15v48l-28 8zm39-15 42 12v44l-42-8z" fill="' +
    (restored ? "#a9d9c8" : "#9da99a") +
    '"/><path d="m780 174 0 50m18-44v49m-53-39v36" stroke="#57736c" stroke-width="3"/><path d="M843 233v-30m-6 1 7-8 7 8-7 6z" fill="#f6d788" stroke="#6d684b" stroke-width="2"/></g><path d="M0 288 1000 266l0 18L0 310Z" fill="url(#dock)"/>' +
    planks +
    '<path d="m0 309 1000-26v6L0 318z" fill="#654e3c"/><path d="m0 263 999-24" stroke="#99734f" stroke-width="3"/>' +
    rail +
    '<g class="walkparty" style="transform:translate(' +
    px +
    "px," +
    (286 - px * 0.022) +
    'px)">' +
    avatar(2, -26, 0, 0.85) +
    avatar(1, -13, 1, 0.96) +
    avatar(0, 3, 0, 1.03) +
    "</g>" +
    (restored ? bird(873, 246) : "") +
    reeds +
    "</svg>"
  );
}
export function glass(v: number | null, index = 0) {
  const val = v == null ? 6 : v;
  const ticks = Math.min(4, Math.max(0, 6 - val));
  let part = "",
    waves = "";
  for (let i = 0; i < 4 + val * 8; i++) {
    const x = 12 + ((i * 67 + index * 31) % 232),
      y = 27 + ((i * 19) % 58);
    part +=
      '<circle cx="' +
      x +
      '" cy="' +
      y +
      '" r="' +
      (0.8 + (i % 3) * 0.4) +
      '" fill="#6b6c4f" opacity=".47"/>';
  }
  for (let i = 4 - ticks; i < 4; i++)
    waves +=
      '<path d="M155 ' +
      (42 + i * 10) +
      "h" +
      (i >= 4 - ticks ? 14 : 8) +
      '" stroke="' +
      (i >= 4 - ticks ? "#263f3d" : "#96a89a") +
      '" stroke-width="2.8"/>';
  return (
    '<svg class="glassart" aria-hidden="true" viewBox="0 0 260 100" preserveAspectRatio="none"><rect width="260" height="100" fill="#e6ead7"/><path d="M0 24q30-4 55 0t57 0 60 0 88 0v76H0z" fill="' +
    [
      "#9fd5c8",
      "#a1d2c6",
      "#a7d0b9",
      "#b1c7a6",
      "#b6c3a2",
      "#b8b99c",
      "#a9ab8f",
    ][val] +
    '"/><path d="M0 90q48-14 83-3 67 10 115-2 28-5 62 4v11H0z" fill="#839582" opacity=".5"/>' +
    part +
    '<path d="M155 18v69" stroke="#66796b" stroke-width="3"/>' +
    waves +
    '<g class="floatmark" opacity="' +
    [1, 1, 0.99, 0.88, 0.66, 0.38, 0.17][val] +
    '"><path d="M77 31v23" stroke="#6b5844" stroke-width="2"/><path d="m67 31 3-7h12l4 7-3 5H70z" fill="#edbe65" stroke="#886a44"/><path d="m72 33 11 0" stroke="#faf2d4" stroke-width="2"/></g><path d="M12 13h14m-14 0v9m222 65h14v-8" fill="none" stroke="#45635a" stroke-width="1.6"/></svg>'
  );
}
export function mapArt() {
  return '<svg aria-hidden="true" viewBox="0 0 700 180" class="mapart" preserveAspectRatio="xMidYMid slice"><rect width="700" height="180" fill="#d5dfbf"/><g fill="none" stroke="#a6b398" stroke-width="1.2"><path d="M-5 20Q125 72 186 10t160 5 170 9 193 20M-8 31q143 62 202-10t150 6 157 9 207 27M-6 52q151 58 208-12t158 8 140 12 210 20M-1 154q111-24 180 2t168-19 189-3 166 9m-707 20q112-19 179 0t179-16 184-2 163 10"/></g><path d="M-20 31q100 1 164 45 81 49 151 16 86-42 159 6 73 50 138 15 56-31 126-14" fill="none" stroke="#8dac9b" stroke-width="37"/><path d="M-20 31q100 1 164 45 81 49 151 16 86-42 159 6 73 50 138 15 56-31 126-14" fill="none" stroke="#a9c8b6" stroke-width="30"/><path d="m98 112 55 12 63-20 61 6 83-55 59 17 59-22 64-8 44 6" fill="none" stroke="#886b50" stroke-width="2.5" stroke-dasharray="6 5"/><g fill="#f4e8ca" stroke="#527265" stroke-width="2.5"><circle cx="98" cy="112" r="12"/><circle cx="360" cy="55" r="10"/><circle cx="586" cy="48" r="10"/></g><circle cx="98" cy="112" r="6" fill="#ac633b"/><g fill="#587666"><path d="m180 42 6-14 6 14h-4l4 7h-11l4-7zm12 4 4-10 4 10h-2l4 6h-10l4-6zM472 149l5-17 6 17h-3l4 7h-13l4-7z"/></g><g transform="translate(654 43)" stroke="#536b5c" stroke-width="1.5" fill="#edf0d9"><circle r="18"/><path d="m0-19 4 16 12 3-11 4-5 15-4-15-11-4 11-3z"/></g></svg>';
}
