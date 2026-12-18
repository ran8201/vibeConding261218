import assert from "node:assert/strict";
import { test } from "node:test";
import {
  BOMB_FLIGHT,
  IDLE,
  KILLS_PER_ITEM,
  MAX_BOMB,
  MAX_SHOT,
  RETICLE_DISTANCE,
  createGame,
  step,
  worldY,
  type Game,
  type Input,
  type ItemKind,
} from "../lib/game/engine.ts";

function quietGame(): Game {
  const game = createGame();
  game.nextWave = Infinity;
  game.nextGround = Infinity;
  game.player.invulnerable = 0;
  return game;
}

function run(game: Game, ticks: number, input: Partial<Input> = {}) {
  for (let i = 0; i < ticks; i++) step(game, { ...IDLE, ...input });
}

function pickUp(game: Game, kind: ItemKind) {
  game.items.push({ kind, x: game.player.x, y: game.player.y, age: 0 });
  run(game, 1);
}

const hitPlayer = (game: Game) => {
  game.bullets.push({ x: game.player.x, y: game.player.y, vx: 0, vy: 0 });
  run(game, 1);
};

function bombBeside(game: Game, offset: number) {
  const wy = worldY(game, game.player.y - RETICLE_DISTANCE);
  game.grounds.push({ kind: "hive", x: game.player.x + offset, wy, vx: 0, cooldown: 0, hidden: false });
  run(game, 1, { bomb: true });
  run(game, BOMB_FLIGHT);
  return game.grounds.length === 0;
}

test("적을 일정 수만큼 부수면 아이템이 떨어진다", () => {
  const game = quietGame();
  game.kills = KILLS_PER_ITEM - 2;
  assert.equal(bombBeside(game, 0), true);
  assert.equal(game.items.length, 0);
  assert.equal(bombBeside(game, 0), true);
  assert.equal(game.items.length, 1);
});

test("기총 아이템을 먹으면 한 번에 나가는 총알이 늘고, 최고 단계에서는 점수를 준다", () => {
  const game = quietGame();
  run(game, 1, { fire: true });
  const before = game.shots.length;
  for (let i = 1; i < MAX_SHOT; i++) pickUp(game, "shot");
  assert.equal(game.power.shot, MAX_SHOT);
  game.shots = [];
  game.player.fireCooldown = 0;
  run(game, 1, { fire: true });
  assert.ok(game.shots.length > before);

  const { score } = game;
  pickUp(game, "shot");
  assert.equal(game.power.shot, MAX_SHOT);
  assert.equal(game.score, score + 1000);
});

test("박씨 아이템을 먹으면 폭발 범위가 넓어진다", () => {
  assert.equal(bombBeside(quietGame(), 21), false);
  const game = quietGame();
  pickUp(game, "bomb");
  assert.equal(bombBeside(game, 21), true);
  for (let i = 0; i < 5; i++) pickUp(game, "bomb");
  assert.equal(game.power.bomb, MAX_BOMB);
});

test("방패는 공격을 한 번 막고 사라진다", () => {
  const game = quietGame();
  pickUp(game, "shield");
  hitPlayer(game);
  assert.equal(game.lives, 3);
  assert.equal(game.player.alive, true);
  assert.equal(game.power.shield, 0);
  game.player.invulnerable = 0;
  hitPlayer(game);
  assert.equal(game.lives, 2);
});

test("격추되면 무기가 한 단계씩 내려가고 1단계 아래로는 가지 않는다", () => {
  const game = quietGame();
  pickUp(game, "shot");
  pickUp(game, "shot");
  hitPlayer(game);
  assert.deepEqual(game.power, { shot: 2, bomb: 1, shield: 0 });
});

test("먹지 않은 아이템은 화면 아래로 사라진다", () => {
  const game = quietGame();
  game.items.push({ kind: "shot", x: 30, y: 20, age: 0 });
  run(game, 900);
  assert.equal(game.items.length, 0);
});
