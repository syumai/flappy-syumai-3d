import { shareUrl } from "./share.js";
import { createFlight, LIMIT } from "./flight.js";
import { world } from "./world.js";
import { milestone } from "./milestones.js";
import { views } from "./camera.js";

const byId = (id) => document.getElementById(id);
const surface = document.querySelector("canvas");
const scene = world(surface);
if (scene) run(scene);
else {
  document.querySelector("header").hidden = byId("home").hidden = true;
  byId("error").hidden = false;
}

function setting(key, value) {
  try {
    if (value === undefined) return localStorage.getItem("syumai3d." + key);
    localStorage.setItem("syumai3d." + key, String(value));
  } catch {
    // Private windows may disable storage.
  }
}

function run(scene) {
  let redraw = true;
  let mode = "home",
    flight,
    age = 0,
    time = 0,
    last = 0,
    accumulator = 0;
  let best = Number(setting("best")) || 0;
  let scoreFlash;
  let sound = setting("sound") !== "false",
    audio;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const savedView = setting("view");
  let view = views.includes(savedView) ? savedView : "front";
  const preview = createFlight(() => 0.5).state;
  preview.distance = 4;
  function selectView(next) {
    view = next;
    for (const name of views) {
      byId("view-" + name).setAttribute("aria-pressed", String(view === name));
    }
    const label = "視点を変更（現在は" + byId("view-" + view).textContent + "）";
    byId("camera").setAttribute("aria-label", label);
    byId("camera").title = label + " [V]";
    redraw = true;
  }
  selectView(view);
  for (const name of views) {
    byId("view-" + name).onclick = () => selectView(name);
  }
  function openViews() {
    if (!flight) scene.reset();
    show("views");
    byId("view-" + view).focus({ preventScroll: true });
  }
  function closeViews() {
    setting("view", view);
    show(flight ? "playing" : "home");
    if (!flight) byId("camera").focus({ preventScroll: true });
  }
  byId("camera").onclick = openViews;
  byId("view-done").onclick = closeViews;
  for (let i = 0; i < 32; i++) {
    const x = (i * 37 + 4) % 98;
    if (Math.abs(x - 50) < 17) continue;
    const dot = document.createElement("i");
    dot.style.cssText = `left:${x}%;top:${(i * 53 + 7) % 73}%;--size:${0.6 + (i % 4) * 0.56}vmin;animation-delay:-${i * 0.33}s`;
    byId("glints").append(dot);
  }

  function updateSound() {
    document.body.classList.toggle("sound", sound);
    byId("audio").setAttribute("aria-pressed", String(sound));
  }
  function tone(frequency, end, length = 0.12) {
    if (!sound || !window.AudioContext) return;
    audio ??= new AudioContext();
    if (audio.state === "suspended") void audio.resume();
    const at = audio.currentTime;
    const osc = audio.createOscillator(),
      gain = audio.createGain();
    osc.frequency.setValueAtTime(frequency, at);
    osc.frequency.exponentialRampToValueAtTime(end, at + length);
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(0.085, at + 0.009);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
    osc.connect(gain).connect(audio.destination);
    osc.start(at);
    osc.stop(at + length);
  }

  function show(next) {
    mode = next;
    document.body.dataset.mode = next;
    redraw = true;
    const home = mode === "home",
      playing = mode === "playing";
    byId("home").hidden = !home;
    byId("glints").hidden = !home;
    byId("hud").hidden = byId("warning").hidden = !playing;
    byId("stop").hidden = !playing;
    byId("help").hidden = !home;
    byId("best").textContent = best;
    byId("views").hidden = mode !== "views";
    document.querySelector("header").hidden = mode === "views";
    byId("overlay").hidden = home || playing || mode === "views";
    document.querySelector("header").inert = !byId("overlay").hidden;
    document.activeElement.blur();
    if (home || playing || mode === "views") return;
    byId("rules").hidden = mode !== "help";
    byId("result").hidden = mode !== "over";
    byId("back").hidden = mode === "help";
    const [title, label, icon] = {
      help: ["あそびかた", "とじる", null],
      paused: ["ひとやすみ", "つづける", "play"],
      over: ["ゲームオーバー", "もう一度", "again"],
    }[mode];
    byId("title").textContent = title;
    byId("action").innerHTML = (icon ? `<svg><use href="#${icon}"/></svg>` : "") + label;
    byId("action").focus({ preventScroll: true });
  }

  function flap() {
    flight.flap();
    scene.burst(flight.state.y);
    tone(425, 835);
  }
  function start() {
    scene.reset();
    scoreFlash?.cancel();
    flight = createFlight();
    age = accumulator = 0;
    byId("score").textContent = "0";
    byId("feedback").textContent = "";
    show("playing");
    flap();
  }
  function finish() {
    const { score } = flight.state;
    byId("share-x").href = shareUrl(score);
    byId("total").textContent = score;
    byId("record").textContent = score > best ? "NEW BEST!" : "SCORE";
    if (score > best) {
      best = score;
      setting("best", best);
    }
    byId("high").textContent = best;
    tone(350, 96, 0.46);
    show("over");
  }
  function scored(target) {
    const n = flight.state.score;
    const effect = milestone(n);
    scene.pass(target, reduced ? null : effect, age);
    const score = byId("score");
    score.textContent = n;
    if (effect) {
      scoreFlash = score.animate(
        [{ color: "#ffe43c" }, { color: "#ffe43c", offset: 0.7 }, { color: "#fff" }],
        { duration: effect === "fireworks" ? 1500 : 840 },
      );
      tone(1050, 1320, 0.32);
      if (effect === "fireworks") tone(1400, 1760, 0.48);
    }
    const text = byId("feedback");
    text.textContent = "+1";
    text.animate(
      [
        { opacity: 1, transform: "translateY(12px)" },
        { opacity: 1, offset: 0.55 },
        { opacity: 0, transform: "translateY(-8px)" },
      ],
      { duration: 670, fill: "forwards" },
    );
    tone(700, 880, 0.19);
  }

  function home() {
    flight = null;
    show("home");
  }
  function action() {
    if (mode === "paused") show("playing");
    else if (mode === "help") home();
    else if (mode === "over" || mode === "home") start();
    else flap();
  }
  function pause() {
    if (mode === "playing") show("paused");
  }
  byId("audio").onclick = () => {
    sound = !sound;
    setting("sound", sound);
    updateSound();
    tone(660, 880);
    byId("audio").blur();
  };
  byId("start").onclick = start;
  byId("stop").onclick = pause;
  byId("action").onclick = action;
  byId("back").onclick = home;
  byId("help").onclick = () => show("help");
  surface.onpointerdown = (e) => {
    if (e.isPrimary && e.button === 0 && (mode === "playing" || mode === "home")) action();
  };
  window.addEventListener("keydown", (e) => {
    if (e.repeat || e.metaKey || e.altKey || e.ctrlKey) return;
    if (mode === "views") {
      if (e.code === "Escape" || e.code === "KeyV") closeViews();
      if (e.code === "ArrowLeft" || e.code === "ArrowRight") {
        e.preventDefault();
        const step = e.code === "ArrowLeft" ? -1 : 1;
        selectView(views[(views.indexOf(view) + step + views.length) % views.length]);
        byId("view-" + view).focus({ preventScroll: true });
      }
      return;
    }
    if (e.code === "KeyV" && (mode === "home" || mode === "playing")) openViews();
    if (e.code === "Escape") {
      if (mode === "paused" || mode === "help") action();
      else if (mode === "over") home();
      else pause();
    }
    if (["Space", "ArrowUp", "Enter"].includes(e.code)) {
      if (e.target === byId("share-x")) return;
      if (e.target instanceof HTMLButtonElement && e.code !== "ArrowUp") return;
      e.preventDefault();
      action();
    }
  });
  window.addEventListener("blur", pause);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) pause();
  });
  surface.addEventListener("webglcontextlost", (e) => {
    e.preventDefault();
    pause();
  });
  surface.addEventListener("webglcontextrestored", () => location.reload());

  function frame(now) {
    const dt = Math.min((now - last) / 1000, 0.1);
    last = now;
    if (mode === "playing") {
      accumulator += dt;
      const step = 1 / 120;
      while (accumulator >= step) {
        accumulator -= step;
        age += step;
        const target = flight.state.rings[0];
        const event = flight.step(step);
        if (flight.state.over) {
          finish();
          break;
        }
        if (event === "pass") scored(target);
      }
    }
    const elapsed = mode === "playing" || (mode === "home" && !reduced) ? dt : 0;
    time += elapsed;
    if (elapsed || redraw) {
      const previewing = mode === "views" && !flight;
      scene.draw(
        time,
        elapsed,
        previewing ? preview : flight?.state,
        previewing ? 1 : age,
        reduced,
        view,
      );
      redraw = false;
    }
    if (mode === "playing") {
      const y = flight.state.y;
      const danger = Math.max(0, Math.abs(y) - (LIMIT - 1.5)) / 1.5;
      byId("warning").style.opacity = danger;
      if (danger > 0) byId("warning").style.transform = y > 0 ? "none" : "rotate(180deg)";
    }
    requestAnimationFrame(frame);
  }
  window.addEventListener("resize", () => {
    redraw = true;
  });
  updateSound();
  home();
  requestAnimationFrame(frame);
}
