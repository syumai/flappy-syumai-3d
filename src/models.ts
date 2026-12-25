import { mesh, TAU } from "./mesh";
const { sin, cos, abs } = Math;
const gold = 0xffb421,
  yellow = 0xffd32b,
  red = 0xf44225,
  dark = 0x53203b;

export function lantern(hanging = true) {
  const m = mesh();
  m.surface(
    red,
    72,
    36,
    (u, v) => {
      const t = u * TAU,
        a = (v - 0.5) * 2.44;
      const r = cos(a) ** 0.7 * (1 - 0.018 * cos(12 * t)) * (1 - 0.01 * cos(24 * Math.PI * v));
      return [
        sin(t) * r,
        sin(a) * 1.08,
        cos(t) * r,
        1 - 0.18 * cos(12 * t) ** 8 - 0.14 * abs(sin(a)),
      ];
    },
    0.23,
  );
  for (const s of [-1, 1]) {
    for (const h of [0.79, 0.86]) {
      const r = (1 - (h / 1.08) ** 2) ** 0.35 + 0.025;
      m.drum(gold, h * s - 0.018, r, 0.036, 0, 0, 48);
    }
    m.drum(dark, s * 1.05 - 0.1, 0.49, 0.2);
    m.drum(gold, s * 1.05 - 0.055, 0.505, 0.11);
  }
  if (hanging) m.drum(dark, 1.1, 0.027, 13, 0, 0, 8);
  m.drum(red, -1.54, 0.043, 0.49);
  m.ball(gold, 0, -1.32, 0, 0.14);
  m.lathe(red, [
    [0.14, -2.25],
    [0.16, -2.22],
    [0.105, -1.66],
    [0.12, -1.54],
    [0.01, -1.48],
  ]);
  m.drum(gold, -1.71, 0.123, 0.092);
  return m;
}

export function cloud(seed: number) {
  const m = mesh();
  for (let i = 0; i < 13; i++) {
    const x = (i - 6) * 0.44;
    const s = 0.6 + 0.45 * (1 + sin(seed + 4 * i)) * (1 - abs(x) / 3);
    m.ball(0xe1f3ff, x, 0.33 * s - 0.18, -0.65 + 0.51 * sin(i * 6.7 + seed), s * 1.25, s, s, 0, 16);
    m.ball(0xd3eaff, x, -0.32, 0.43 + sin(i), s * 0.86, s * 0.64, s * 0.8, 0, 12);
  }
  return m;
}

export function island(stories: number) {
  const m = mesh();
  const rock = 0x597794,
    leaf = 0x76cd53;
  m.lathe(
    rock,
    [
      [0.04, -2.95],
      [0.76, -2.21],
      [1.36, -1.3],
      [1.9, -0.6],
      [1.92, -0.2],
      [0.01, 0],
    ],
    0,
    0,
    9,
  );
  for (let i = 0; i < 14; i++) {
    const t = (i * TAU) / 14,
      x = sin(t),
      z = cos(t),
      r = 0.43 + 0.16 * sin(i * 63.13);
    m.lathe(
      i % 2 ? 0x70849a : 0x647894,
      [
        [0.02, -1.3 - 1.1 * r],
        [r, -0.93],
        [r * 1.2, -0.4],
        [r, -0.2, 0.6],
      ],
      1.56 * x,
      1.56 * z,
      6,
    );
    m.ball(i % 2 ? 0x52ba65 : leaf, x * 1.82, -0.12, z * 1.82, 0.47, 0.36, 0.45);
    if (i % 3 === 0)
      m.ball(rock, x * 1.75, -1.7 - r * 2, z * 1.7, r * 0.28, r * 0.39, r * 0.3, 0, 8);
  }
  m.drum(0xa3df54, -0.16, 1.98, 0.38);
  for (const [x, z, h] of [
    [-1.45, 0.34, 0.81],
    [1.45, -0.31, 1.23],
    [1.18, 1.0, 0.52],
    [-1.27, -1.1, 1.35],
  ]) {
    m.drum(0x803942, 0, 0.11, h, x, z, 8);
    for (let i = 0; i < 6; i++) {
      const t = (i * TAU) / 5;
      m.ball(
        i % 2 ? 0xff8fa6 : 0xffb3be,
        x + cos(t) * 0.32,
        h + 0.34 + (i === 5 ? 0.34 : sin(i) * 0.14),
        z + 0.3 * sin(t),
        0.49,
        0.46,
        0.49,
        0,
        12,
      );
    }
  }
  for (let i = 0; i < stories; i++) {
    const y = 0.23 + 1.14 * i,
      r = 1 - 0.13 * i;
    m.drum(0xe83923, y, 0.83 * r, 0.95, 0, 0, 8);
    m.drum(0xffc75b, y + 0.2, 0.847 * r, 0.47, 0, 0, 8);
    for (let k = 0; k < 8; k++) {
      const a = (TAU * k) / 8;
      m.drum(0xc12929, y, 0.092, 0.94, 0.82 * r * sin(a), 0.82 * r * cos(a), 8);
    }
    m.drum(gold, y + 0.8, 1.05 * r, 0.12, 0, 0, 8);
    // Curved tile roof with raised corners.
    for (const trim of [true, false]) {
      m.surface(
        trim ? gold : 0x13718a,
        64,
        8,
        (u, v) => {
          const a = u * TAU;
          const corner = (0.5 + 0.5 * cos(8 * a)) ** 3;
          const w = trim ? v * 0.07 : v;
          const size = (1.35 - 0.87 * w) * r * (1 + 0.07 * corner);
          return [
            sin(a) * size,
            y + 0.93 + (trim ? -0.08 + 0.1 * v : 0.67 * v * v) + 0.23 * corner * (1 - w) ** 4,
            cos(a) * size,
            1 - 0.14 * cos(a * 32),
          ];
        },
        0.15,
      );
    }
  }
  const top = 0.23 + 1.14 * (stories - 1) + 1.54;
  m.lathe(0x12677d, [
    [0.51, top],
    [0.21, top + 0.21],
    [0.01, top + 0.46],
  ]);
  m.ball(gold, 0, top + 0.38, 0, 0.145);
  m.lathe(gold, [
    [0.084, top + 0.46],
    [0.003, top + 0.9],
  ]);
  return m;
}

export function hoop() {
  const m = mesh();
  for (const [color, r, tube] of [
    [red, 1.08, 0.079],
    [gold, 1, 0.034],
    [gold, 1.16, 0.023],
  ]) {
    m.surface(
      color,
      80,
      12,
      (u, v) => {
        const a = u * TAU,
          b = v * TAU,
          rad = r + tube * cos(b);
        return [cos(a) * rad, sin(a) * rad, tube * sin(b)];
      },
      0.34,
    );
  }
  for (let i = 0; i < 8; i++) {
    const a = (i * TAU) / 8;
    m.ball(yellow, 1.08 * cos(a), 1.08 * sin(a), 0, 0.091, 0.091, 0.1, 0.52);
  }
  return m;
}

export function star() {
  const m = mesh();
  m.surface(
    yellow,
    10,
    4,
    (u, v) => {
      const a = u * TAU,
        r = (cos(a * 5) > 0 ? 1 : 0.52) * [0.01, 0.94, 1, 0.91, 0.01][4 * v];
      return [r * sin(a), r * cos(a), 0.32 - 0.64 * v, 0.8 + 0.3 * (1 - v)];
    },
    0.65,
  );
  return m;
}

// A firework spark and its trailing embers travel along local +X.
export function spark(color: number) {
  const m = mesh();
  m.ball(color, 0, 0, 0, 1.6, 0.78, 0.78, 0.4, 10);
  m.ball(0xfff8b2, -2.5, 0, 0, 0.62, 0.48, 0.48, 0.2, 8);
  m.ball(gold, -4.1, 0, 0, 0.35, 0.35, 0.35, 0.2, 8);
  return m;
}
