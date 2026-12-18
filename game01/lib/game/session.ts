import { createAudio } from "./audio.ts";
import { HEIGHT, IDLE, START_LIVES, WIDTH, createGame, step, type Game, type Input } from "./engine.ts";
import { createRenderer } from "./render.ts";

export type Phase = "ready" | "playing" | "paused" | "over";
export type Hud = { phase: Phase; score: number; lives: number; area: number; boss: boolean; shot: number; bomb: number; shield: number };

export const INITIAL_HUD: Hud = { phase: "ready", score: 0, lives: START_LIVES, area: 0, boss: false, shot: 1, bomb: 1, shield: 0 };

const STEP_MS = 1000 / 60;

type Control = "left" | "right" | "up" | "down" | "fire" | "bomb";

const KEYS: Record<string, Control> = {
  ArrowLeft: "left",
  ArrowRight: "right",
  ArrowUp: "up",
  ArrowDown: "down",
  KeyA: "left",
  KeyD: "right",
  KeyW: "up",
  KeyS: "down",
  KeyZ: "fire",
  Space: "fire",
  KeyX: "bomb",
};

/** 캔버스 하나에 게임을 붙인다. 화면 표시가 바뀔 때만 onHud를 부른다. */
export function createSession(canvas: HTMLCanvasElement, onHud: (hud: Hud) => void) {
  const renderer = createRenderer(canvas);
  const audio = createAudio();
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const held = new Set<Control>();
  let drag: { id: number; startX: number; startY: number; fromX: number; fromY: number } | null = null;
  let target: Input["target"] = null;
  let game: Game = createGame();
  let hud = INITIAL_HUD;
  let phase: Phase = "ready";
  let drift = 300;
  let previous = 0;
  let backlog = 0;
  let frame = 0;

  function publish() {
    const next: Hud = {
      phase,
      score: game.score,
      lives: game.lives,
      area: game.area,
      boss: game.boss !== null,
      ...game.power,
    };
    if ((Object.keys(next) as (keyof Hud)[]).every((key) => next[key] === hud[key])) return;
    hud = next;
    onHud(next);
  }

  function release() {
    held.clear();
    drag = null;
    target = null;
  }

  function setPhase(next: Phase) {
    phase = next;
    release();
    publish();
  }

  function tick() {
    if (phase === "ready" && !still) drift += 0.4;
    if (phase !== "playing") return;
    const input: Input = { ...IDLE, target };
    for (const control of held) input[control] = true;
    if (drag) input.fire = true;
    step(game, input);
    audio.play(game.sounds);
    if (game.over) setPhase("over");
  }

  function loop(now: number) {
    frame = requestAnimationFrame(loop);
    backlog = Math.min(backlog + now - (previous || now), STEP_MS * 5);
    previous = now;
    while (backlog >= STEP_MS) {
      backlog -= STEP_MS;
      tick();
    }
    if (phase === "ready") renderer.landscape(drift);
    else renderer.game(game);
    publish();
  }

  function start() {
    audio.unlock();
    audio.play(["start"]);
    game = createGame(Date.now() | 0);
    setPhase("playing");
  }

  function pause() {
    if (phase === "playing") setPhase("paused");
  }

  function resume() {
    audio.unlock();
    if (phase === "paused") setPhase("playing");
  }

  function onKeyDown(event: KeyboardEvent) {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if ((event.code === "KeyP" || event.code === "Escape") && !event.repeat) {
      if (phase === "playing") pause();
      else if (phase === "paused") resume();
      return;
    }
    if (event.code === "Enter" && !event.repeat && !(event.target instanceof HTMLButtonElement)) {
      if (phase === "paused") resume();
      else if (phase !== "playing") start();
      return;
    }
    const control = KEYS[event.code];
    if (phase !== "playing" || !control) return;
    event.preventDefault();
    held.add(control);
  }

  function onKeyUp(event: KeyboardEvent) {
    const control = KEYS[event.code];
    if (control) held.delete(control);
  }

  function onPointerDown(event: PointerEvent) {
    if (phase !== "playing" || drag) return;
    canvas.setPointerCapture(event.pointerId);
    drag = {
      id: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      fromX: game.player.x,
      fromY: game.player.y,
    };
    target = { x: drag.fromX, y: drag.fromY };
  }

  function onPointerMove(event: PointerEvent) {
    if (drag?.id !== event.pointerId) return;
    const box = canvas.getBoundingClientRect();
    target = {
      x: drag.fromX + ((event.clientX - drag.startX) / box.width) * WIDTH,
      y: drag.fromY + ((event.clientY - drag.startY) / box.height) * HEIGHT,
    };
  }

  function onPointerEnd(event: PointerEvent) {
    if (drag?.id !== event.pointerId) return;
    drag = null;
    target = null;
  }

  function onVisibility() {
    if (document.hidden) pause();
  }

  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("keyup", onKeyUp);
  window.addEventListener("blur", pause);
  document.addEventListener("visibilitychange", onVisibility);
  canvas.addEventListener("pointerdown", onPointerDown);
  canvas.addEventListener("pointermove", onPointerMove);
  canvas.addEventListener("pointerup", onPointerEnd);
  canvas.addEventListener("pointercancel", onPointerEnd);
  frame = requestAnimationFrame(loop);

  return {
    start,
    pause,
    resume,
    setMuted: audio.setMuted,
    setBomb(pressed: boolean) {
      if (pressed && phase === "playing") held.add("bomb");
      else held.delete("bomb");
    },
    destroy() {
      cancelAnimationFrame(frame);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", pause);
      document.removeEventListener("visibilitychange", onVisibility);
      canvas.removeEventListener("pointerdown", onPointerDown);
      canvas.removeEventListener("pointermove", onPointerMove);
      canvas.removeEventListener("pointerup", onPointerEnd);
      canvas.removeEventListener("pointercancel", onPointerEnd);
      audio.close();
    },
  };
}

export type Session = ReturnType<typeof createSession>;
