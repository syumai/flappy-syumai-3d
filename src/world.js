import { syumai } from "./syumai.js";
import { mesh, renderer, TAU } from "./mesh.js";
import * as models from "./models.js";
import { BODY } from "./flight.js";
import { courseCamera, playerDepth } from "./camera.js";
import { drawMilestone } from "./milestones.js";

export function renderScale(width, height, pixelRatio) {
  // Use the same budget after rotation. Limit the cost of multisampling on large displays.
  const smallScreen = Math.min(width, height) <= 520;
  const pixels = smallScreen ? 3_200_000 : 2_600_000;
  return Math.min(pixelRatio, smallScreen ? 3 : 2, Math.sqrt(pixels / (width * height)));
}

// Project every altitude from the same fixed viewpoint.
const altitudeScale = 0.5;

export function courseHeight(y) {
  return y * altitudeScale - 1.32;
}

export function ringPose(target, distance, camera = courseCamera("front", 1, 1)) {
  const remaining = target.z - distance;
  const fade = Math.max(0, Math.min(1, -remaining / 3));
  const depth = playerDepth + remaining * camera.dz;
  const x = camera.x + remaining * camera.dx;
  // Keep the opening legible when viewed edge-on from the side.
  const yaw = camera.dz === 0 ? -1.17 - Math.atan2(x, depth) : camera.yaw;
  return {
    depth,
    x,
    yaw,
    y: courseHeight(target.y),
    // The avatar keeps its size. Scale only the clearance for its center.
    radius: BODY + (target.radius - BODY) * altitudeScale,
    opacity: 1 - fade * fade * (3 - 2 * fade),
  };
}

// Recycle scenery only after it has left the viewport. At the far end it
// emerges gradually from the haze, then grows faster as it gets closer.
export function sceneryPose(distance, startDepth) {
  const near = 4;
  const cycle = 40;
  const depth = near + ((startDepth - near + cycle - (distance % cycle)) % cycle);
  const zoom = 16 / depth;
  const reveal = Math.min(1, (near + cycle - depth) / 7);
  return { depth, zoom, size: zoom * reveal };
}

export function world(canvas) {
  const gpu = renderer(canvas);
  if (!gpu) return null;
  const { model } = gpu;
  const hero = model(syumai()),
    lamp = model(models.lantern()),
    skyLamp = model(models.lantern(false));
  const clouds = [1, 2, 3].map((i) => model(models.cloud(i)));
  const islands = [1, 2, 3].map((i) => model(models.island(i)));
  const ring = model(models.hoop()),
    star = model(models.star());
  const sparks = [0xff395c, 0xffc11a, 0x8952ff].map((color) => model(models.spark(color)));
  const puff = mesh();
  puff.ball(0xffffff, 0, 0, 0, 1, 1, 1, 0, 12);
  const bubble = model(puff);
  let aspect,
    width,
    height,
    particles = [],
    celebration = null,
    passed = null;
  function resize() {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    const scale = renderScale(width, height, window.devicePixelRatio);
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    aspect = width / height;
  }
  resize();
  window.addEventListener("resize", resize);

  function burst(y) {
    const n = 7;
    for (let i = 0; i < n; i++) {
      const angle = (TAU * i) / n;
      particles.push({
        age: 0,
        y,
        vx: Math.cos(angle) * 1.1,
        vy: -1.9 - Math.random(),
        life: 0.37 + Math.random() * 0.24,
      });
    }
  }

  function draw(t, dt, flight, age, reducedMotion = false, view = "front") {
    const title = !flight;
    const compact = aspect < 0.95;
    const focal = title ? 1 : Math.min(0.98, 0.56 + 0.44 * aspect);
    const offset = title ? 0 : 0.065;
    gpu.begin(aspect, focal, offset);
    const camera = courseCamera(view, aspect, focal);
    function drawRing(pose) {
      ring(pose.x, pose.y, pose.depth, pose.radius, pose.yaw, 0, 0, pose.opacity);
    }
    // Screen-space anchors are fractions of the viewport. Object sizes are in screen heights.
    function at(fn, u, v, d, r, yaw = 0, rx = 0, rz = 0) {
      const k = d / focal;
      fn((u - 0.5) * aspect * k, (0.5 - v - offset * 0.5) * k, d, r * k, yaw, rx, rz);
    }
    const skyTime = reducedMotion ? 0 : t;
    const drift = 0.006 * Math.sin(skyTime * 0.56);
    for (let i = 0; i < 12; i++) {
      const side = i % 2 ? 1 : -1;
      const row = Math.floor(i / 2);
      const h = 0.53 + 0.037 * row + 0.081 * Math.sin(57 * i + 2);
      const x = 0.5 + side * (0.53 - 0.077 * row + 0.032 * Math.sin(skyTime * 0.058 + i));
      at(clouds[i % 3], x, h + drift, 27 + row * 2, 0.061 + 0.023 * Math.cos(5 * i));
    }
    // Let individual clouds drift without scrolling the entire view.
    for (let i = 0; i < 10; i++) {
      const side = i % 2 ? 1 : -1;
      const r = 0.098 + 0.027 * Math.sin(i);
      const x = 0.57 - (i >> 1) * 0.126;
      const y = 0.953 - 0.045 * Math.cos(i * 2.6) - 0.1 * x;
      const breeze = title ? drift : 0.016 * Math.sin(skyTime * 0.31 + i);
      at(
        clouds[i % 3],
        0.5 + side * x + breeze,
        y + side * breeze * 0.3,
        (title ? 9 : 22) + i * 0.67,
        r,
      );
    }
    if (title) {
      // Floating temple gardens and pairs of suspended festival lanterns.
      at(
        islands[2],
        compact ? 0.012 : 0.155,
        0.7 + drift,
        14,
        compact ? 0.048 : 0.074,
        -0.43,
        0.16,
        -0.03,
      );
      at(
        islands[1],
        compact ? 0.99 : 0.853,
        0.64 - drift,
        17,
        compact ? 0.05 : 0.069,
        0.28,
        0.18,
        0.037,
      );
      if (!compact) {
        at(islands[0], 0.292, 0.502 - drift, 32, 0.027, 0.17, 0.17);
        at(islands[0], 0.712, 0.579 + drift, 30, 0.032, -0.28, 0.14);
      }
      for (const side of [-1, 1]) {
        const sway = Math.sin(t * 1.25 + side) * 0.042;
        const x = compact ? 0.47 : 0.448;
        at(
          lamp,
          0.5 + side * x,
          0.218 + side * 0.021,
          8,
          compact ? 0.038 : 0.069,
          0.1,
          0,
          sway - side * 0.055,
        );
        if (!compact) at(lamp, 0.5 + side * 0.325, 0.163 - side * 0.02, 13, 0.037, 0, 0, -sway);
      }
    } else {
      // Project the passing scenery away from the flight path. Only forward
      // distance drives parallax, so a flap never moves the background.
      const distance = reducedMotion ? 0 : flight.distance;
      if (view === "side") {
        // Sliding layers with fixed depth for a side-on flight path.
        for (let i = 0; i < 3; i++) {
          const islandX = 1.5 - ((distance * 0.057 + i + 0.6) % 3);
          const lampX = 1.4 - ((distance * 0.072 + i * 0.9 + 0.25) % 2.7);
          at(islands[i], islandX, 0.74 + i * 0.035, 18, Math.min(0.058, aspect * 0.075), i, 0.15);
          at(skyLamp, lampX, 0.3 + i * 0.044 + drift, 16, Math.min(0.027, aspect * 0.031));
        }
      } else {
        // In the oblique view distant objects start further to the right.
        const horizon = (zoom) =>
          view === "angle" ? 0.5 + 0.17 * (1 - Math.min(zoom, 1.55)) : 0.5;
        for (let i = 0; i < 4; i++) {
          const side = i % 2 ? 1 : -1;
          const row = i >> 1;
          const island = sceneryPose(distance * 0.72, 15 + row * 20 + (side > 0 ? 6 : 0));
          at(
            islands[(i * 2) % 3],
            horizon(island.zoom) + side * (0.12 + 0.27 * island.zoom),
            0.47 + (0.21 + 0.025 * side) * island.zoom + side * drift,
            island.depth,
            Math.min(0.058, aspect * 0.062) * island.size,
            side * 0.3,
            0.15,
          );
          const light = sceneryPose(distance * 0.85, 13 + row * 20 + (side < 0 ? 9 : 0));
          at(
            skyLamp,
            horizon(light.zoom) + side * (0.1 + 0.21 * light.zoom),
            0.47 - (0.14 + 0.023 * side) * light.zoom + 0.009 * Math.sin(skyTime * 0.82 + side),
            light.depth,
            Math.min(0.028, aspect * 0.035) * light.size,
            0,
            0,
            0.06 * Math.sin(skyTime + side),
          );
          const cloud = sceneryPose(distance * 0.52, 11 + row * 20 + (side > 0 ? 10 : 0));
          at(
            clouds[i % 3],
            horizon(cloud.zoom) + side * (0.1 + 0.29 * cloud.zoom),
            0.47 + 0.38 * cloud.zoom,
            cloud.depth,
            Math.min(0.095, aspect * 0.115) * cloud.size,
          );
        }
      }
      // Scenery must never hide a distant ring.
      gpu.beginForeground();
      for (const target of flight.rings) {
        const pose = ringPose(target, flight.distance, camera);
        if (
          pose.depth > 51 ||
          pose.x - 1.4 * pose.radius > (aspect * (pose.depth + 1.4 * pose.radius)) / (2 * focal)
        )
          break;
        drawRing(pose);
      }
      const y = courseHeight(flight.y);
      const turn = Math.min(1, age / 0.52);
      hero(
        camera.x,
        y,
        playerDepth,
        BODY,
        view === "front"
          ? 0.24 + Math.PI * turn * turn * (3 - 2 * turn)
          : Math.PI + camera.yaw - 0.28,
        0.21 - flight.velocity * 0.033,
        0.04 * Math.sin(t * 4),
      );
      particles = particles.filter((p) => (p.age += dt) < p.life);
      for (const p of particles) {
        const f = p.age / p.life;
        bubble(
          camera.x + (p.vx + 3 * Math.sin(camera.yaw)) * p.age,
          courseHeight(p.y) + p.vy * p.age - 0.28,
          playerDepth - 0.12 - p.age * 3 * camera.dz,
          (1 - f) * 0.145,
        );
      }
      if (celebration) {
        const elapsed = age - celebration.start;
        if (elapsed < 1.65) drawMilestone(at, star, sparks, aspect, elapsed, celebration.effect);
        else celebration = null;
      }
    }
    if (title) {
      for (let i = 0; i < 7; i++)
        at(clouds[i % 3], i / 6, 1.04 + 0.033 * Math.sin(i * 22) - drift, 5 + i * 0.2, 0.105);
      const size = Math.min(0.124, aspect * 0.228);
      at(
        hero,
        0.5,
        0.503 + Math.sin(2.3 * t) * 0.012,
        3.8,
        size,
        0.1 + 0.09 * Math.sin(t * 1.48),
        0.2 + 0.035 * Math.sin(t * 2.3),
        0.032 + 0.033 * Math.sin(t * 1.8),
      );
      for (let i = 0; i < 6; i++) {
        const f = (i / 6 + t * 0.76) % 1;
        at(
          bubble,
          0.5 + ((Math.sin(i * 7) * 0.48 - 0.25 * f) * size) / aspect,
          0.591 + f * size * 0.9,
          4.6,
          0.17 * size * (1 - f),
        );
      }
      for (const [x, y, s] of [
        [-1.73, -0.62, 0.24],
        [1.65, 0.26, 0.19],
        [-1.43, 0.55, 0.105],
        [1.36, -0.68, 0.125],
      ]) {
        at(
          star,
          0.5 + (x * size) / aspect,
          0.506 + y * size + drift,
          3.9,
          s * size,
          Math.sin(3 * t + x) * 0.55,
          0,
          x * 0.23,
        );
      }
    }
    // Draw the transparent hoop after all opaque geometry.
    if (flight && passed) {
      const pose = ringPose(passed, flight.distance, camera);
      if (pose.opacity > 0) drawRing(pose);
      else passed = null;
    }
  }
  return {
    draw,
    burst,
    pass(target, effect, age) {
      passed = target;
      if (effect) celebration = { effect, start: age };
    },
    reset() {
      passed = null;
      celebration = null;
      particles = [];
    },
  };
}
