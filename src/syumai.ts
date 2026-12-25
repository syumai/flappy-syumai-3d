// Work in millimetres on the unrolled wrapper, then wrap into game coordinates.
import { mesh, TAU } from "./mesh";

const { sin, cos, abs, exp, hypot, max } = Math;
const skin = 0xf3dfb3,
  eyes = 0x3e342a,
  mouth = 0xff8200,
  pea = 0x7cac39;
const R = 29.55;
const folds = [1.02, 1.56, 2.14, 2.78, 3.37, 3.88, 4.48, 5.2];

function wrapper(s: number, h: number, inset = 0, ao = 1): [number, number, number, number] {
  const t = s / R,
    k = Math.min(h, 41) / 43;
  let crease = 0;
  for (const [i, angle] of folds.entries()) {
    const a = angle + 0.038 * sin(4.5 * k + i * 2) + 0.055 * (k - 0.5) * cos(2 * i);
    const d = (((t - a + TAU * 1.5) % TAU) - Math.PI) / (0.072 + 0.018 * sin(i + 4 * k));
    crease +=
      (1.22 + 0.23 * cos(3 * i + k * 4)) * exp(-d * d) - 0.37 * exp(-0.55 * (d - 1.72) ** 2);
  }
  const r =
    R - inset + 0.42 * sin(Math.PI * k) ** 2 + 0.21 * cos(t * 5 + 0.4 + k * 43 * 0.06) - crease;
  return [(r * sin(t)) / 30, (h - 30) / 30, (r * cos(t)) / 30, ao * (1 - 0.058 * crease)];
}

// Match the original capsule eyes and the smooth intersection of the smile's
// elliptical lower edge with its flat top. Depth is positive outwards.
function eye(x: number, z: number) {
  return hypot(x, max(0, abs(z) - 2.02)) - 2.12;
}
function smile(x: number, z: number) {
  const lower = (hypot(x / 14, (z - 5.75) / 9.35) - 1) * 10,
    upper = z - 3.6;
  return max(lower, upper) + max(0, 2.65 - abs(lower - upper)) ** 2 / 10.6;
}
const eyeDepth = [
  [1, 0],
  [0.94, 0.24],
  [0.84, 0.56],
  [0.77, 0.69],
  [0.65, 0.77],
  [0.42, 0.83],
  [0.2, 0.86],
  [0, 0.87],
];
const smileDepth = [
  [1, 0],
  [0.96, -0.06],
  [0.85, -0.41],
  [0.68, -0.85],
  [0.48, -1.13],
  [0.24, -1.28],
  [0, -1.32],
];
const features = [
  { x: -13.5, z: 28, width: 9, shape: eye, profile: eyeDepth, color: eyes },
  { x: 13.5, z: 28, width: 9, shape: eye, profile: eyeDepth, color: eyes },
  { x: 0, z: 15, width: 36, shape: smile, profile: smileDepth, color: mouth },
];

function insert(
  m: ReturnType<typeof mesh>,
  { x, z, width, shape, profile, color }: (typeof features)[number],
) {
  // Each perimeter point shares a vertex position with the 1 mm wrapper grid.
  const contour: { dx: number; dz: number; edge: number }[] = [];
  function sample(dx: number, dz: number) {
    let lo = 0,
      hi = 1;
    for (let i = 0; i < 22; i++) {
      const k = (lo + hi) / 2;
      if (shape(dx * k, dz * k) < 0) lo = k;
      else hi = k;
    }
    contour.push({ dx, dz, edge: lo });
  }
  for (let i = 0; i < width; i++) sample(i - width / 2, -6);
  for (let i = 0; i < 12; i++) sample(width / 2, i - 6);
  for (let i = 0; i < width; i++) sample(width / 2 - i, 6);
  for (let i = 0; i < 12; i++) sample(-width / 2, 6 - i);
  const n = contour.length;
  const ray = (u: number) => contour[(Math.round(u * n) + n) % n];
  // The wrapper meets the feature at its rim. No hidden wall crosses the recessed mouth.
  m.surface(
    skin,
    n,
    8,
    (u, v) => {
      const { dx, dz, edge } = ray(u);
      const k = 1 - v + v * edge;
      const shade = shape === eye ? 0.16 : 0.055;
      return wrapper(x + dx * k, z + dz * k, 0, 1 - shade * v ** 4);
    },
    0.038,
  );
  m.surface(color, n, profile.length - 1, (u, v) => {
    const { dx, dz, edge } = ray(u);
    const [scale, depth] = profile[Math.round(v * (profile.length - 1))];
    const dy = dz * edge * scale;
    const shade = shape === smile ? 1 - 0.3 * exp((dy - 3.6) * 0.41) : 1;
    return wrapper(x + dx * edge * scale, z + dy, -depth, shade);
  });
}

export function syumai() {
  const m = mesh();
  const profile = [
    [0, 0],
    [27.92, 0],
    [29.2, 1.45],
    [29.55, 2.4],
    [29.55, 6],
    ...Array.from({ length: 26 }, (_, i) => [R, 9 + i]),
    [R, 38],
    [R, 41],
    [R, 42.4, 0.7],
    [29.49, 43, 1],
    [29.28, 43.48, 1],
    [28.93, 43.78, 1],
    [28.47, 43.93, 1],
    [27.98, 43.92, 1],
    [27.55, 43.76, 1],
    [27.2, 43.43, 1],
    [27, 43.02, 0.92],
    [26.93, 42.64, 0.8, 0.89],
    [26.75, 42.55, 0.75, 0.86],
    [26.43, 42.84, 0.7, 0.93],
    [25.87, 43.13, 0.52],
    [21, 44, 0.15, 0.95],
    [17, 44.3, 0, 0.8],
    [12.68, 44.4, 0, 0.66],
    [11, 44.4, 0, 0.6],
  ];
  // Reserve the front 36 mm for the inlays and sample the rest of the circumference more coarsely.
  const columns = 180;
  function arc(i: number) {
    i = (i + columns) % columns;
    return i <= 36 ? i - 18 : 18 + ((i - 36) * (TAU * R - 36)) / (columns - 36);
  }
  function opening(i: number, j: number) {
    const s = arc(i) + 0.5,
      h = profile[j][1] + 0.5;
    return features.some((f) => abs(s - f.x) < f.width / 2 && abs(h - f.z) < 6);
  }
  m.surface(
    skin,
    columns,
    profile.length - 1,
    (u, v) => {
      const [radius, h, wave = 0, ao] = profile[Math.round(v * (profile.length - 1))];
      if (!radius) return [0, -1, 0];
      const s = arc(Math.round(u * columns)),
        t = s / R;
      const ripple = 0.49 * sin(7 * t + 0.4) + 0.32 * sin(11 * t + 2) + 0.23 * cos(5 * t + 1.5);
      return wrapper(s, h + wave * ripple, R - radius, ao);
    },
    0.038,
    true,
    opening,
  );
  for (const feature of features) insert(m, feature);
  m.ball(pea, 0, 20.9 / 30, 0, 0.475, 0.475, 0.475, 0.15, 64);
  return m;
}
