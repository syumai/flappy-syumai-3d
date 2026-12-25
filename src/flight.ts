// A ring is scored at its plane. The pea is outside the hitbox.
export const BODY = 0.36;
export const SPACING = 13;
export const LIMIT = 4.6;

export function createFlight(random = Math.random) {
  let nextHeight = 0;
  let index = 0;
  function ring() {
    const y = nextHeight;
    nextHeight = Math.max(
      -1.9,
      Math.min(1.9, y + (random() - 0.5) * Math.min(3.4, 2 + index * 0.14)),
    );
    return { z: 11 + SPACING * index, y, radius: 2.05 - Math.min(0.7, index++ * 0.042) };
  }

  const state = {
    y: 0,
    velocity: 0,
    distance: 0,
    score: 0,
    rings: Array.from({ length: 6 }, ring),
    over: false,
  };

  function flap() {
    if (!state.over) state.velocity = 5.5;
  }

  function step(dt: number) {
    if (state.over) return;
    state.y += state.velocity * dt - 9 * dt * dt;
    state.velocity -= 18 * dt;
    state.distance += dt * (8 + Math.min(6, state.score * 0.36));
    if (Math.abs(state.y) >= LIMIT) {
      state.over = true;
      return "out";
    }
    const target = state.rings[0];
    if (state.distance < target.z) return;
    const delta = Math.abs(state.y - target.y);
    if (delta > target.radius - BODY) {
      state.over = true;
      return "miss";
    }
    state.score++;
    state.rings.shift();
    state.rings.push(ring());
    return "pass";
  }

  return { state, flap, step };
}

export type FlightState = ReturnType<typeof createFlight>["state"];
export type Ring = FlightState["rings"][number];
