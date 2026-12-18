import { AREA_LENGTH, elevation } from "./terrain.ts";

/** 게임 규칙. 화면이나 브라우저를 모르며, step 한 번이 1/60초다. */

/** 화면에는 두 배로 키워 800×600으로 보인다. */
export const WIDTH = 400;
export const HEIGHT = 300;
export const RETICLE_DISTANCE = 84;
export const BOMB_FLIGHT = 30;
export const START_LIVES = 3;
export const KILLS_PER_ITEM = 10;
export const MAX_SHOT = 4;
export const MAX_BOMB = 3;
export const MAX_SHIELD = 2;

const SCROLL_SPEED = 0.6;
const PLAYER_SPEED = 2.4;
const DRAG_SPEED = 6;
const START_Y = HEIGHT - 50;
const PLAYER_TOP = RETICLE_DISTANCE + 10;
const ITEM_BONUS = 1000;
const BOSS_SCREEN_Y = 84;
const FIRST_EXTEND = 20000;
const EXTEND_EVERY = 50000;

export type FlyerKind = "wasp" | "dragonfly" | "moth" | "beetle";
export type GroundKind = "hive" | "turret" | "tank" | "strider" | "nest";
export type ItemKind = "shot" | "bomb" | "shield";
export type Sound =
  | "start"
  | "shot"
  | "bomb"
  | "hit"
  | "blast"
  | "clang"
  | "enemyShot"
  | "item"
  | "shield"
  | "crash"
  | "nest"
  | "extend"
  | "boss"
  | "clear"
  | "over";

export type Input = {
  left: boolean;
  right: boolean;
  up: boolean;
  down: boolean;
  fire: boolean;
  bomb: boolean;
  /** 손가락으로 끌 때 기체가 따라갈 위치 */
  target: { x: number; y: number } | null;
};

export const IDLE: Input = {
  left: false,
  right: false,
  up: false,
  down: false,
  fire: false,
  bomb: false,
  target: null,
};

type Point = { x: number; y: number };
type Moving = Point & { vx: number; vy: number };

export type Flyer = Moving & { kind: FlyerKind; age: number; originX: number; fireAt: number };
/** 지상 물체는 화면이 아니라 월드 높이(wy)에 붙어 있다. */
export type Ground = { kind: GroundKind; x: number; wy: number; vx: number; cooldown: number; hidden: boolean };
export type Bomb = { fromX: number; fromY: number; x: number; wy: number; age: number };
export type Effect = Point & { kind: "air" | "ground" | "spark" | "big"; age: number; ground: boolean; size?: number };
export type Item = Point & { kind: ItemKind; age: number };
export type Shot = Point & { vx: number };
export type Label = Point & { text: string; age: number };
export type Pod = { dx: number; dy: number; hp: number; cooldown: number };
export type Boss = { x: number; wy: number; hp: number; maxHp: number; pods: Pod[]; age: number; hurt: number };

export type Game = {
  over: boolean;
  tick: number;
  scroll: number;
  area: number;
  score: number;
  lives: number;
  nextExtend: number;
  seed: number;
  player: Point & { alive: boolean; respawn: number; invulnerable: number; fireCooldown: number; bank: number };
  shots: Shot[];
  items: Item[];
  kills: number;
  /** 기총과 박씨는 1단계부터, 방패는 막을 수 있는 횟수 */
  power: Record<ItemKind, number>;
  bomb: Bomb | null;
  flyers: Flyer[];
  grounds: Ground[];
  bullets: Moving[];
  effects: Effect[];
  labels: Label[];
  boss: Boss | null;
  pending: { at: number; flyer: Flyer }[];
  nextWave: number;
  nextGround: number;
  nestAt: number;
  sounds: Sound[];
};

const FLYER_SCORE: Record<FlyerKind, number> = { wasp: 100, dragonfly: 150, moth: 200, beetle: 0 };
const FLYER_RADIUS: Record<FlyerKind, number> = { wasp: 7, dragonfly: 7, moth: 8, beetle: 8 };
const GROUND_SCORE: Record<GroundKind, number> = { hive: 100, turret: 300, tank: 400, strider: 300, nest: 2000 };

export function createGame(seed = 1): Game {
  return {
    over: false,
    tick: 0,
    scroll: 0,
    area: 0,
    score: 0,
    lives: START_LIVES,
    nextExtend: FIRST_EXTEND,
    seed,
    player: { x: WIDTH / 2, y: START_Y, alive: true, respawn: 0, invulnerable: 90, fireCooldown: 0, bank: 0 },
    shots: [],
    items: [],
    kills: 0,
    power: { shot: 1, bomb: 1, shield: 0 },
    bomb: null,
    flyers: [],
    grounds: [],
    bullets: [],
    effects: [],
    labels: [],
    boss: null,
    pending: [],
    nextWave: 90,
    nextGround: 60,
    nestAt: 700,
    sounds: [],
  };
}

export const screenY = (game: Game, wy: number) => HEIGHT - (wy - game.scroll);
export const worldY = (game: Game, y: number) => game.scroll + HEIGHT - y;

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
const near = (a: Point, b: Point, distance: number) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2 < distance ** 2;

function random(game: Game): number {
  game.seed = (game.seed + 0x6d2b79f5) | 0;
  let t = Math.imul(game.seed ^ (game.seed >>> 15), 1 | game.seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

function addScore(game: Game, points: number) {
  game.score += points;
  while (game.score >= game.nextExtend) {
    game.nextExtend += EXTEND_EVERY;
    game.lives += 1;
    game.sounds.push("extend");
  }
}

function shootAt(game: Game, from: Point) {
  const { player } = game;
  if (!player.alive) return;
  const distance = Math.hypot(player.x - from.x, player.y - from.y);
  if (distance < 40) return; // 바로 앞에서 쏘면 피할 수 없다
  const speed = Math.min(2.1, 1.3 + game.area * 0.1);
  game.bullets.push({
    x: from.x,
    y: from.y,
    vx: ((player.x - from.x) / distance) * speed,
    vy: ((player.y - from.y) / distance) * speed,
  });
  game.sounds.push("enemyShot");
}

export const blastRadius = (game: Game) => 4 + game.power.bomb * 7;

const ITEM_MAX: Record<ItemKind, number> = { shot: MAX_SHOT, bomb: MAX_BOMB, shield: MAX_SHIELD };
const ITEM_LABEL: Record<ItemKind, string> = { shot: "기총 강화", bomb: "박씨 강화", shield: "방패" };

function dropItem(game: Game, at: Point) {
  const roll = random(game);
  const kind: ItemKind = roll < 0.5 ? "shot" : roll < 0.75 ? "bomb" : "shield";
  game.items.push({ kind, x: clamp(at.x, 14, WIDTH - 14), y: at.y, age: 0 });
}

function countKill(game: Game, at: Point) {
  game.kills += 1;
  if (game.kills % KILLS_PER_ITEM === 0) dropItem(game, at);
}

function updateItems(game: Game) {
  const { player, power } = game;
  game.items = game.items.filter((item) => {
    item.age += 1;
    item.y += 0.8;
    if (!player.alive || !near(item, player, 17)) return item.y < HEIGHT + 12;

    const full = power[item.kind] >= ITEM_MAX[item.kind];
    if (full) addScore(game, ITEM_BONUS);
    else power[item.kind] += 1;
    game.labels.push({ x: item.x, y: item.y - 8, text: full ? String(ITEM_BONUS) : ITEM_LABEL[item.kind], age: 0 });
    game.sounds.push("item");
    return false;
  });
}

/** 조준점이 지금 부술 수 있는 지상 목표 위에 있는지. 숨은 둥지에도 반응한다. */
export function reticleLocked(game: Game): boolean {
  const aim = { x: game.player.x, y: game.player.y - RETICLE_DISTANCE };
  if (game.grounds.some((g) => near(aim, { x: g.x, y: screenY(game, g.wy) }, blastRadius(game) + 6))) return true;
  return game.boss !== null && bossPartAt(game, game.boss, aim) !== null;
}

function bossPartAt(game: Game, boss: Boss, at: Point): Pod | "core" | null {
  const y = screenY(game, boss.wy);
  const pod = boss.pods.find((p) => p.hp > 0 && near(at, { x: boss.x + p.dx, y: y + p.dy }, blastRadius(game) + 6));
  if (pod) return pod;
  return near(at, { x: boss.x, y }, blastRadius(game) + 11) ? "core" : null;
}

/** 기총 단계별 [시작 위치, 옆으로 퍼지는 속도]. 2단계는 연사가 빨라진다. */
const SHOT_PATTERNS = [
  [[-4, 0], [4, 0]],
  [[-4, 0], [4, 0]],
  [[-4, 0], [4, 0], [-6, -1.1], [6, 1.1]],
  [[-8, 0], [0, 0], [8, 0], [-7, -1.1], [7, 1.1], [-7, -2.2], [7, 2.2]],
];

function movePlayer(game: Game, input: Input) {
  const { player } = game;
  if (!player.alive) {
    player.respawn -= 1;
    if (player.respawn <= 0) {
      if (game.lives <= 0) {
        game.over = true;
        game.sounds.push("over");
        return;
      }
      Object.assign(player, { x: WIDTH / 2, y: START_Y, alive: true, invulnerable: 150, fireCooldown: 0 });
    }
    return;
  }

  let dx = Number(input.right) - Number(input.left);
  let dy = Number(input.down) - Number(input.up);
  if (dx || dy) {
    const length = Math.hypot(dx, dy);
    dx = (dx / length) * PLAYER_SPEED;
    dy = (dy / length) * PLAYER_SPEED;
  } else if (input.target) {
    dx = input.target.x - player.x;
    dy = input.target.y - player.y;
    const scale = Math.min(1, DRAG_SPEED / (Math.hypot(dx, dy) || 1));
    dx *= scale;
    dy *= scale;
  }
  player.x = clamp(player.x + dx, 10, WIDTH - 10);
  player.y = clamp(player.y + dy, PLAYER_TOP, HEIGHT - 14);
  player.bank = Math.abs(dx) > 0.4 ? Math.sign(dx) : 0;
  player.invulnerable = Math.max(0, player.invulnerable - 1);
  player.fireCooldown = Math.max(0, player.fireCooldown - 1);

  if (input.fire && player.fireCooldown === 0) {
    player.fireCooldown = game.power.shot > 1 ? 6 : 8;
    game.shots.push(...SHOT_PATTERNS[game.power.shot - 1].map(([x, vx]) => ({ x: player.x + x, y: player.y - 8, vx })));
    game.sounds.push("shot");
  }
  if (input.bomb && !game.bomb) {
    game.bomb = {
      fromX: player.x,
      fromY: player.y,
      x: player.x,
      wy: worldY(game, player.y - RETICLE_DISTANCE),
      age: 0,
    };
    game.sounds.push("bomb");
  }
}

function crash(game: Game) {
  const { player, power } = game;
  if (power.shield > 0) {
    power.shield -= 1;
    player.invulnerable = 70;
    game.sounds.push("shield");
    return;
  }
  power.shot = Math.max(1, power.shot - 1);
  power.bomb = Math.max(1, power.bomb - 1);
  player.alive = false;
  player.respawn = 100;
  game.lives -= 1;
  game.effects.push({ kind: "big", x: player.x, y: player.y, age: 0, ground: false });
  game.sounds.push("crash");
}

function spawnWave(game: Game) {
  const roll = random(game);
  const x = 30 + random(game) * (WIDTH - 60);
  const fromLeft = random(game) < 0.5;
  const make = (kind: FlyerKind, px: number, vx: number, vy: number, delay: number, fireAt = -1) =>
    game.pending.push({
      at: game.tick + delay,
      flyer: { kind, x: px, y: -12, vx, vy, age: 0, originX: px, fireAt },
    });

  if (game.area > 0 && roll < 0.16) {
    const count = Math.min(8, 3 + game.area);
    for (let i = 0; i < count; i++) make("beetle", 20 + random(game) * (WIDTH - 40), 0, 1.1, i * 34);
  } else if (roll < 0.46) {
    for (let i = 0; i < 5; i++) make("wasp", clamp(x + (i % 2 ? 26 : -26), 14, WIDTH - 14), 0, 1.7, i * 16);
  } else if (roll < 0.76) {
    const count = Math.min(6, 4 + Math.floor(game.area / 2));
    for (let i = 0; i < count; i++)
      make("dragonfly", fromLeft ? 16 : WIDTH - 16, fromLeft ? 1.9 : -1.9, 2, i * 11, i === 1 ? 38 : -1);
  } else {
    for (let i = 0; i < 3; i++) make("moth", clamp(x + (i - 1) * 60, 64, WIDTH - 64), 0, 0.95, i * 26, 50 + i * 12);
  }
}

function spawnGround(game: Game) {
  const wy = game.scroll + HEIGHT + 14;
  const x = 18 + random(game) * (WIDTH - 36);
  const roll = random(game);
  const add = (kind: GroundKind, vx = 0) =>
    game.grounds.push({ kind, x, wy, vx, cooldown: 70 + Math.floor(random(game) * 70), hidden: kind === "nest" });

  const height = elevation(x, wy);
  if (height < -0.03) {
    if (roll < 0.6) add("strider", roll < 0.3 ? 0.35 : -0.35);
  } else if (height > 0.02) {
    if (game.scroll >= game.nestAt) {
      add("nest");
      game.nestAt += AREA_LENGTH / 2;
    } else if (roll < 0.42) add("hive");
    else if (roll < 0.78) add("turret");
    else add("tank", roll < 0.89 ? 0.3 : -0.3);
  }
}

function makeBoss(game: Game, stopAt: number): Boss {
  const hp = Math.min(14, 6 + game.area * 2);
  const pods = [-1, 1].flatMap((sx) =>
    [-1, 1].map((sy) => ({ dx: sx * 46, dy: sy * 26, hp: 1, cooldown: 60 + (sx + 1) * 22 + (sy + 1) * 11 })),
  );
  return { x: WIDTH / 2, wy: stopAt + HEIGHT - BOSS_SCREEN_Y, hp, maxHp: hp, pods, age: 0, hurt: 0 };
}

function advanceStage(game: Game) {
  // 구역 끝에 요새가 있고, 요새를 부술 때까지 거기서 멈춘다.
  const areaEnd = (game.area + 1) * AREA_LENGTH;
  if (!game.boss && game.scroll >= areaEnd - HEIGHT) {
    game.boss = makeBoss(game, areaEnd);
    game.sounds.push("boss");
  }
  game.scroll = Math.min(areaEnd, game.scroll + SCROLL_SPEED);

  if (game.tick >= game.nextWave) {
    spawnWave(game);
    game.nextWave = game.tick + (game.boss ? 330 : Math.max(75, 135 - game.area * 12));
  }
  if (!game.boss && game.scroll >= game.nextGround) {
    spawnGround(game);
    game.nextGround = game.scroll + Math.max(16, 27 - game.area * 2);
  }
  const due = game.pending.filter((p) => p.at <= game.tick);
  if (due.length) {
    game.flyers.push(...due.map((p) => p.flyer));
    game.pending = game.pending.filter((p) => p.at > game.tick);
  }
}

function moveFlyers(game: Game) {
  for (const f of game.flyers) {
    f.age += 1;
    if (f.kind === "wasp") {
      // 다가오다가 가까워지면 옆으로 꺾어 달아난다.
      const dx = game.player.x - f.x;
      if (game.player.y - f.y > 90) f.vx = clamp(f.vx + Math.sign(dx) * 0.03, -0.9, 0.9);
      else f.vx = clamp(f.vx - Math.sign(dx || 1) * 0.07, -2, 2);
    } else if (f.kind === "moth") {
      f.x = f.originX + Math.sin(f.age / 24) * 54;
    } else if (f.kind === "dragonfly" && f.age > 45) {
      f.vy = Math.max(-1.4, f.vy - 0.05);
    }
    f.x += f.vx;
    f.y += f.vy;
    if (f.age === f.fireAt) shootAt(game, f);
  }
  game.flyers = game.flyers.filter((f) => f.x > -20 && f.x < WIDTH + 20 && f.y > -30 && f.y < HEIGHT + 20);
}

function moveGrounds(game: Game) {
  for (const g of game.grounds) {
    if (g.vx) {
      const next = g.x + g.vx;
      const height = elevation(next + Math.sign(g.vx) * 8, g.wy);
      const canGo = g.kind === "tank" ? height > 0.01 : height < -0.02;
      if (canGo && next > 10 && next < WIDTH - 10) g.x = next;
      else g.vx = -g.vx;
    }
    if (g.kind === "hive" || g.kind === "nest") continue;
    const y = screenY(game, g.wy);
    g.cooldown -= 1;
    if (g.cooldown <= 0 && y > 8 && y < game.player.y - 30) {
      shootAt(game, { x: g.x, y });
      g.cooldown = Math.max(80, 170 - game.area * 15);
    }
  }
  game.grounds = game.grounds.filter((g) => screenY(game, g.wy) < HEIGHT + 20);
}

function updateBoss(game: Game) {
  const { boss } = game;
  if (!boss) return;
  boss.age += 1;
  boss.hurt = Math.max(0, boss.hurt - 1);
  const y = screenY(game, boss.wy);
  if (y < 30) return;
  for (const pod of boss.pods) {
    if (pod.hp <= 0) continue;
    pod.cooldown -= 1;
    if (pod.cooldown <= 0) {
      shootAt(game, { x: boss.x + pod.dx, y: y + pod.dy });
      pod.cooldown = Math.max(85, 140 - game.area * 10);
    }
  }
  if (boss.age % 170 === 0) {
    game.sounds.push("enemyShot");
    const count = Math.min(14, 8 + game.area);
    for (let i = 0; i < count; i++) {
      const angle = ((i + (boss.age % 340 ? 0.5 : 0)) / count) * Math.PI * 2;
      game.bullets.push({ x: boss.x, y, vx: Math.cos(angle) * 1.15, vy: Math.sin(angle) * 1.15 });
    }
  }
}

function hitGround(game: Game, at: Point) {
  game.grounds = game.grounds.filter((g) => {
    const y = screenY(game, g.wy);
    if (!near(at, { x: g.x, y }, blastRadius(game) + 6)) return true;
    const points = GROUND_SCORE[g.kind];
    addScore(game, points);
    if (g.kind === "nest") dropItem(game, { x: g.x, y });
    else countKill(game, { x: g.x, y });
    game.labels.push({ x: g.x, y, text: String(points), age: 0 });
    game.sounds.push(g.kind === "nest" ? "nest" : "blast");
    return false;
  });

  const { boss } = game;
  const part = boss && bossPartAt(game, boss, at);
  if (!boss || !part) return;
  if (part !== "core") {
    part.hp -= 1;
    addScore(game, 1000);
    game.labels.push({ x: boss.x + part.dx, y: screenY(game, boss.wy) + part.dy, text: "1000", age: 0 });
    game.sounds.push("blast");
    return;
  }
  boss.hp -= 1;
  boss.hurt = 12;
  game.sounds.push("blast");
  if (boss.hp > 0) return;

  const y = screenY(game, boss.wy);
  addScore(game, 5000);
  game.labels.push({ x: boss.x, y, text: "5000", age: 0 });
  for (const [dx, dy] of [[0, 0], ...boss.pods.map((p) => [p.dx, p.dy])])
    game.effects.push({ kind: "big", x: boss.x + dx, y: y + dy, age: 0, ground: true });
  game.boss = null;
  game.bullets = [];
  game.area += 1;
  game.nextGround = game.scroll + 40;
  game.nextWave = game.tick + 120;
  game.sounds.push("clear");
}

function updateWeapons(game: Game) {
  for (const s of game.shots) {
    s.x += s.vx;
    s.y -= 6;
  }
  game.shots = game.shots.filter((s) => {
    if (s.y < -8 || s.x < -8 || s.x > WIDTH + 8) return false;
    const target = game.flyers.find((f) => near(s, f, FLYER_RADIUS[f.kind] + 3));
    if (!target) return true;
    if (target.kind === "beetle") {
      game.effects.push({ kind: "spark", x: s.x, y: s.y, age: 0, ground: false });
      game.sounds.push("clang");
      return false;
    }
    game.flyers = game.flyers.filter((f) => f !== target);
    addScore(game, FLYER_SCORE[target.kind]);
    countKill(game, target);
    game.effects.push({ kind: "air", x: target.x, y: target.y, age: 0, ground: false });
    game.sounds.push("hit");
    return false;
  });

  if (game.bomb && ++game.bomb.age >= BOMB_FLIGHT) {
    const at = { x: game.bomb.x, y: screenY(game, game.bomb.wy) };
    game.bomb = null;
    game.effects.push({ kind: "ground", ...at, age: 0, ground: true, size: blastRadius(game) + 2 });
    hitGround(game, at);
  }
}

function updateBullets(game: Game) {
  for (const b of game.bullets) {
    b.x += b.vx;
    b.y += b.vy;
  }
  game.bullets = game.bullets.filter((b) => b.x > -6 && b.x < WIDTH + 6 && b.y > -6 && b.y < HEIGHT + 6);
}

function checkCrash(game: Game) {
  const { player } = game;
  if (!player.alive || player.invulnerable > 0) return;
  const bullet = game.bullets.find((b) => near(b, player, 5));
  const flyer = game.flyers.find((f) => near(f, player, FLYER_RADIUS[f.kind] + 3));
  if (!bullet && !flyer) return;
  game.bullets = game.bullets.filter((b) => b !== bullet);
  if (flyer?.kind !== "beetle") game.flyers = game.flyers.filter((f) => f !== flyer);
  crash(game);
}

export function step(game: Game, input: Input): void {
  game.sounds = [];
  if (game.over) return;
  game.tick += 1;

  const before = game.scroll;
  advanceStage(game);
  const scrolled = game.scroll - before;

  movePlayer(game, input);
  moveFlyers(game);
  moveGrounds(game);
  updateBoss(game);
  updateBullets(game);
  updateWeapons(game);
  checkCrash(game);
  updateItems(game);

  for (const e of game.effects) {
    e.age += 1;
    if (e.ground) e.y += scrolled;
  }
  for (const l of game.labels) {
    l.age += 1;
    l.y += scrolled;
  }
  game.effects = game.effects.filter((e) => e.age < (e.kind === "big" ? 44 : 22));
  game.labels = game.labels.filter((l) => l.age < 55);
}
