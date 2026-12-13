import { SPACING } from "./flight.js";

export const views = ["front", "angle", "side"];
export const playerDepth = 6.7;

// Use a fixed camera for each view. Frame one ring spacing ahead of the
// player even on a narrow screen, without changing the simulation distance.
export function courseCamera(view, aspect, focal) {
  const width = (aspect * playerDepth) / focal;
  if (view === "side") {
    return { x: -0.23 * width, dx: (0.54 * width) / SPACING, dz: 0, yaw: -Math.PI / 2 };
  }
  if (view === "angle") {
    const dx = (0.76 * width) / SPACING;
    return { x: -0.19 * width, dx, dz: 0.64, yaw: -Math.atan2(dx, 0.64) };
  }
  return { x: 0, dx: 0, dz: 1, yaw: 0 };
}
