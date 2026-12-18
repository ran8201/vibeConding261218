import assert from "node:assert/strict";
import { test } from "node:test";
import {
  BOMB_FLIGHT,
  HEIGHT,
  IDLE,
  RETICLE_DISTANCE,
  WIDTH,
  createGame,
  reticleLocked,
  step,
  worldY,
  type Flyer,
  type Game,
  type Input,
} from "../lib/game/engine.ts";
import { SPRITES } from "../lib/game/sprites.ts";
import { AREA_LENGTH } from "../lib/game/terrain.ts";

/** 적이 저절로 나오지 않는 빈 하늘 */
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

const flyer = (kind: Flyer["kind"], x: number, y: number): Flyer => ({
  kind, x, y, vx: 0, vy: 0, age: 0, originX: x, fireAt: -1,
});

const aimed = (game: Game) => ({ x: game.player.x, wy: worldY(game, game.player.y - RETICLE_DISTANCE) });

test("기체는 화면 밖으로 나가지 않고, 조준점도 화면 안에 남는다", () => {
  const game = quietGame();
  run(game, 300, { left: true, up: true });
  assert.ok(game.player.x >= 0 && game.player.y - RETICLE_DISTANCE >= 0);
  run(game, 400, { right: true, down: true });
  assert.ok(game.player.x <= WIDTH && game.player.y <= HEIGHT);
});

test("기총은 공중의 적을 맞히고 지상 목표는 지나친다", () => {
  const game = quietGame();
  game.grounds.push({ kind: "hive", ...aimed(game), vx: 0, cooldown: 0, hidden: false });
  game.flyers.push(flyer("dragonfly", game.player.x, 60));
  run(game, 60, { fire: true });
  assert.equal(game.flyers.length, 0);
  assert.equal(game.grounds.length, 1);
  assert.equal(game.score, 150);
});

test("박씨는 조준점의 지상 목표만 부순다", () => {
  const game = quietGame();
  const y = game.player.y - RETICLE_DISTANCE;
  game.grounds.push({ kind: "hive", ...aimed(game), vx: 0, cooldown: 0, hidden: false });
  game.flyers.push(flyer("beetle", game.player.x, y));
  run(game, 1, { bomb: true });
  run(game, BOMB_FLIGHT);
  assert.equal(game.grounds.length, 0);
  assert.equal(game.flyers.length, 1);
  assert.equal(game.score, 100);
});

test("딱정벌레는 기총을 튕겨 낸다", () => {
  const game = quietGame();
  game.flyers.push(flyer("beetle", game.player.x, 100));
  run(game, 60, { fire: true });
  assert.equal(game.flyers.length, 1);
  assert.equal(game.score, 0);
});

test("숨은 둥지에 조준점이 반응하고, 맞히면 2000점이다", () => {
  const game = quietGame();
  assert.equal(reticleLocked(game), false);
  game.grounds.push({ kind: "nest", ...aimed(game), vx: 0, cooldown: 0, hidden: true });
  assert.equal(reticleLocked(game), true);
  run(game, 1, { bomb: true });
  run(game, BOMB_FLIGHT);
  assert.equal(game.score, 2000);
});

test("적탄에 맞으면 목숨이 줄고 되살아난 직후에는 무적이다", () => {
  const game = quietGame();
  const shoot = () => game.bullets.push({ x: game.player.x, y: game.player.y, vx: 0, vy: 0 });
  shoot();
  run(game, 1);
  assert.equal(game.lives, 2);
  assert.equal(game.player.alive, false);
  run(game, 100);
  assert.equal(game.player.alive, true);
  shoot();
  run(game, 1);
  assert.equal(game.lives, 2);
});

test("마지막 목숨을 잃으면 게임이 끝나고 더 진행되지 않는다", () => {
  const game = quietGame();
  game.lives = 1;
  game.bullets.push({ x: game.player.x, y: game.player.y, vx: 0, vy: 0 });
  run(game, 120);
  assert.equal(game.over, true);
  const { tick } = game;
  run(game, 10);
  assert.equal(game.tick, tick);
});

test("20000점을 넘으면 목숨을 하나 더 받는다", () => {
  const game = quietGame();
  game.score = 19900;
  game.flyers.push(flyer("dragonfly", game.player.x, 100));
  run(game, 60, { fire: true });
  assert.equal(game.lives, 4);
});

test("구역 끝에서 요새를 부술 때까지 멈추고, 부수면 다음 구역으로 간다", () => {
  const game = quietGame();
  game.scroll = AREA_LENGTH - HEIGHT;
  for (let i = 0; i < 900; i++) {
    game.player.invulnerable = 10;
    run(game, 1);
  }
  assert.equal(game.scroll, AREA_LENGTH);
  assert.ok(game.boss);

  game.player.x = game.boss.x;
  game.player.y = 84 + RETICLE_DISTANCE;
  for (let i = 0; i < 1000 && game.boss; i++) {
    game.player.invulnerable = 10;
    run(game, 1, { bomb: true });
  }
  assert.equal(game.boss, null);
  assert.equal(game.area, 1);
  run(game, 10);
  assert.ok(game.scroll > AREA_LENGTH);
});

test("오래 진행해도 물체가 쌓이지 않고 좌표가 깨지지 않는다", () => {
  const game = createGame(7);
  let mostObjects = 0;
  for (let i = 0; i < 60 * 600; i++) {
    game.player.invulnerable = 10;
    const boss = game.boss;
    const target = boss ? { x: boss.x, y: 84 + RETICLE_DISTANCE } : { x: 120 + Math.sin(i / 50) * 100, y: 250 };
    step(game, { ...IDLE, fire: true, bomb: true, target });
    mostObjects = Math.max(mostObjects, game.flyers.length + game.grounds.length + game.bullets.length);
  }
  assert.ok(game.area >= 4, `도달 구역 ${game.area}`);
  assert.ok(mostObjects < 120, `최대 물체 ${mostObjects}`);
  assert.ok(Number.isFinite(game.score) && Number.isFinite(game.player.x));
});

test("스프라이트의 모든 줄은 길이가 같다", () => {
  for (const [name, rows] of Object.entries(SPRITES))
    assert.equal(new Set(rows.map((row) => row.length)).size, 1, name);
});
