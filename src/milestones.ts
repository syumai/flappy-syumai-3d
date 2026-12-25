import { TAU } from "./mesh";

export type Effect = "stars" | "fireworks";
export function milestone(score: number): Effect | null {
  if (score <= 0 || score % 10 !== 0) return null;
  return score % 100 === 0 ? "fireworks" : "stars";
}

// Positions use viewport fractions. Scale distances by the shorter side so
// explosions stay round and clear of the flight path in portrait, too.
export function drawMilestone<T>(
  at: (
    model: T,
    x: number,
    y: number,
    depth: number,
    size: number,
    yaw: number,
    pitch: number,
    roll: number,
  ) => void,
  star: T,
  sparks: T[],
  aspect: number,
  elapsed: number,
  effect: Effect,
) {
  const unit = Math.min(1, aspect);
  const dx = unit / aspect;
  for (const side of [-1, 1]) {
    for (let i = 0; i < 8; i++) {
      const t = elapsed - i * 0.032;
      if (t <= 0 || t >= 0.88) continue;
      const speed = 0.46 + (i % 4) * 0.18;
      const spread = (0.03 + 0.116 * Math.cos(i * 2.4)) * (1 - Math.exp(-4 * t));
      const x = 0.5 + side * (0.36 - dx * spread);
      const y = 0.65 + unit * (0.74 * t * t - speed * t);
      const size = unit * (0.022 + (i % 3) * 0.009) * Math.min(1, t * 12, (0.88 - t) * 3);
      at(star, x, y, 2.5 - t, size, Math.sin(i + t * 7), 0, side * (i + t * 5));
    }
  }

  if (effect !== "fireworks") return;
  for (let burst = 0; burst < 4; burst++) {
    const t = elapsed - 0.22 * burst;
    if (t <= 0 || t >= 0.95) continue;
    const side = burst % 2 ? 1 : -1;
    const cx = 0.5 + side * (burst < 2 ? 0.31 : 0.36);
    const cy = (burst < 2 ? 0.29 : 0.43) + unit * 0.12 * t * t;
    const radius = 0.135 * (1 - Math.exp(-4 * t));
    for (let i = 0; i < 20; i++) {
      const angle = (TAU * i) / 20 + burst;
      const r = i % 2 ? radius * 0.67 : radius;
      const x = cx + dx * Math.cos(angle) * r;
      const y = cy - unit * Math.sin(angle) * r;
      const size = unit * 0.012 * Math.min(1, t * 15, (0.95 - t) * 2);
      at(sparks[(i + burst) % sparks.length], x, y, 2, size, 0, 0, angle);
    }
  }
}
