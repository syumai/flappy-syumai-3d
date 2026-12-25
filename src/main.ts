import { setupLanguage, type Locale } from "./locale";
import { messages } from "./messages";
import { shareUrl } from "./share";
import { createFlight, LIMIT, type Ring } from "./flight";
import { world } from "./world";
import { milestone } from "./milestones";

type Mode = "home" | "playing" | "help" | "paused" | "over";
const byId = (id: string) => document.getElementById(id)!;
const surface = document.querySelector("canvas")!;
const language = document.querySelector<HTMLSelectElement>("#language")!;
const scene = world(surface);
if (scene) run(scene);
else {
  document.querySelector("header")!.hidden = byId("home").hidden = true;
  setupLanguage(language, applyLanguage);
  byId("error").hidden = false;
}

function applyLanguage(locale: Locale) {
  const text = messages[locale];
  document.querySelector('meta[name="description"]')!.setAttribute("content", text.description);
  surface.setAttribute("aria-label", text.game);
  for (const id of ["audio", "help", "stop", "back", "language"] as const) {
    byId(id).setAttribute("aria-label", text[id]);
  }
  for (const id of ["auto", "jump", "point", "miss", "prompt", "error"] as const) {
    byId(id).textContent = text[id];
  }
  byId("start-label").textContent = text.start;
  byId("before-key").textContent = text.beforeKey;
  byId("after-key").textContent = text.afterKey;
  byId("best-label").textContent = byId("high-label").textContent = text.best;
  byId("share-label").textContent = text.share;
}

function setting(key: string, value?: boolean | number) {
  try {
    if (value === undefined) return localStorage.getItem("syumai3d." + key);
    localStorage.setItem("syumai3d." + key, String(value));
  } catch {
    // Private windows may disable storage.
  }
}

function run(scene: NonNullable<ReturnType<typeof world>>) {
  let locale: Locale = "en";
  let newBest = false;
  let redraw = true;
  let mode: Mode = "home",
    flight: ReturnType<typeof createFlight> | null = null,
    age = 0,
    time = 0,
    last = 0,
    accumulator = 0;
  let best = Number(setting("best")) || 0;
  let scoreFlash: Animation | undefined;
  let sound = setting("sound") !== "false",
    audio: AudioContext | undefined;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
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
  function tone(frequency: number, end: number, length = 0.12) {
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

  function show(next: Mode) {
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
    byId("best").textContent = String(best);
    byId("overlay").hidden = home || playing;
    document.querySelector("header")!.inert = !byId("overlay").hidden;
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
    if (next === "home" || next === "playing") return;
    byId("rules").hidden = mode !== "help";
    byId("result").hidden = mode !== "over";
    byId("back").hidden = mode === "help";
    updateDialog(next);
    byId("action").focus({ preventScroll: true });
  }

  function updateDialog(next: "help" | "paused" | "over") {
    const text = messages[locale];
    if (next === "over" && flight) {
      byId("share-x").setAttribute("href", shareUrl(flight.state.score, locale));
      byId("record").textContent = newBest ? text.record : text.score;
    }
    const [title, label, icon] = {
      help: [text.help, text.close, null],
      paused: [text.paused, text.resume, "play"],
      over: [text.over, text.retry, "again"],
    }[next];
    byId("title").textContent = title;
    byId("action").innerHTML = (icon ? `<svg><use href="#${icon}"/></svg>` : "") + label;
  }

  function flap() {
    if (!flight) return;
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
  function finish(score: number) {
    newBest = score > best;
    byId("total").textContent = String(score);
    if (newBest) {
      best = score;
      setting("best", best);
    }
    byId("high").textContent = String(best);
    tone(350, 96, 0.46);
    show("over");
  }
  function scored(target: Ring, n: number) {
    const effect = milestone(n);
    scene.pass(target, reduced ? null : effect, age);
    const score = byId("score");
    score.textContent = String(n);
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
    if (e.target === language) return;
    if (e.repeat || e.metaKey || e.altKey || e.ctrlKey) return;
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

  function frame(now: number) {
    const dt = Math.min((now - last) / 1000, 0.1);
    last = now;
    if (mode === "playing" && flight) {
      accumulator += dt;
      const step = 1 / 120;
      while (accumulator >= step) {
        accumulator -= step;
        age += step;
        const target = flight.state.rings[0];
        const event = flight.step(step);
        if (flight.state.over) {
          finish(flight.state.score);
          break;
        }
        if (event === "pass") scored(target, flight.state.score);
      }
    }
    const elapsed = mode === "playing" || (mode === "home" && !reduced) ? dt : 0;
    time += elapsed;
    if (elapsed || redraw) {
      scene.draw(time, elapsed, flight?.state, age, reduced);
      redraw = false;
    }
    if (mode === "playing" && flight) {
      const y = flight.state.y;
      const danger = Math.max(0, Math.abs(y) - (LIMIT - 1.5)) / 1.5;
      byId("warning").style.opacity = String(danger);
      if (danger > 0) byId("warning").style.transform = y > 0 ? "none" : "rotate(180deg)";
    }
    requestAnimationFrame(frame);
  }
  window.addEventListener("resize", () => {
    redraw = true;
  });
  setupLanguage(language, (selected) => {
    locale = selected;
    applyLanguage(locale);
    if (mode !== "playing" && mode !== "home") updateDialog(mode);
  });
  updateSound();
  home();
  requestAnimationFrame(frame);
}
