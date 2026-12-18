import {
  BOMB_FLIGHT,
  HEIGHT,
  RETICLE_DISTANCE,
  WIDTH,
  blastRadius,
  reticleLocked,
  screenY,
  type Boss,
  type Game,
  type ItemKind,
} from "./engine.ts";
import { PALETTE, SPRITES, type SpriteName } from "./sprites.ts";
import { elevation, hash, surfaceAt } from "./terrain.ts";

type Rgb = readonly [number, number, number];
type Sprite = { image: HTMLCanvasElement; shadow: HTMLCanvasElement };

const CHUNK = 32;
const ITEM_SPRITES: Record<ItemKind, SpriteName> = { shot: "itemShot", bomb: "itemBomb", shield: "itemShield" };
const FIELDS: Rgb[] = [
  [126, 168, 72],
  [150, 184, 84],
  [104, 152, 70],
  [206, 184, 96],
  [172, 140, 88],
];

function makeCanvas(width: number, height: number) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  return { canvas, context: canvas.getContext("2d")! };
}

function buildSprite(name: SpriteName): Sprite {
  const rows: readonly string[] = SPRITES[name];
  const half = rows[0].length;
  const width = half * 2 - 1;
  const image = makeCanvas(width, rows.length);
  const shadow = makeCanvas(width, rows.length);
  shadow.context.fillStyle = "#14223a";
  rows.forEach((row, y) => {
    for (let x = 0; x < width; x++) {
      const key = row[x < half ? x : width - 1 - x];
      if (key === ".") continue;
      image.context.fillStyle = PALETTE[key];
      image.context.fillRect(x, y, 1, 1);
      shadow.context.fillRect(x, y, 1, 1);
    }
  });
  return { image: image.canvas, shadow: shadow.canvas };
}

/** 논밭은 비스듬한 필지로, 숲은 나무 하나하나로 그린다. */
function landColor(x: number, wy: number): Rgb {
  const height = elevation(x, wy);
  const surface = surfaceAt(x, wy, height);
  const grain = hash(x, wy);
  if (surface === "deep") return hash(x >> 2, wy) > 0.985 ? [86, 156, 184] : [42, 108, 146];
  if (surface === "shallow") return grain > 0.97 ? [142, 200, 208] : [72, 146, 172];
  if (surface === "foam") return [214, 234, 224];
  if (surface === "sand") return grain > 0.85 ? [204, 180, 126] : [222, 200, 148];

  if (surface === "forest") {
    const cx = Math.floor(x / 6);
    const cy = Math.floor(wy / 6);
    const dx = x - cx * 6 - 2 - hash(cx, cy) * 2;
    const dy = wy - cy * 6 - 2 - hash(cy, cx) * 2;
    if (dx * dx + dy * dy > 7.5) return [34, 78, 56];
    return dy - dx > 1 ? [82, 140, 80] : [54, 110, 68];
  }

  const u = x + wy * 0.28;
  const v = wy - x * 0.28;
  const row = Math.floor(v / 22);
  const shifted = u + hash(row, 7) * 34;
  const column = Math.floor(shifted / 34);
  const inU = shifted - column * 34;
  const inV = v - row * 22;
  if (inU < 1.6 || inV < 1.6) return [92, 112, 58];
  const base = FIELDS[Math.floor(hash(column, row) * FIELDS.length)];
  const shade = Math.floor(inV) % 4 === 0 ? -16 : grain > 0.92 ? 10 : 0;
  return [base[0] + shade, base[1] + shade, base[2] + shade];
}

function buildChunk(index: number): HTMLCanvasElement {
  const { canvas, context } = makeCanvas(WIDTH, CHUNK);
  const pixels = context.createImageData(WIDTH, CHUNK);
  for (let y = 0; y < CHUNK; y++) {
    const wy = index * CHUNK + (CHUNK - 1 - y);
    for (let x = 0; x < WIDTH; x++) {
      const [r, g, b] = landColor(x, wy);
      pixels.data.set([r, g, b, 255], (y * WIDTH + x) * 4);
    }
  }
  context.putImageData(pixels, 0, 0);
  return canvas;
}

export function createRenderer(canvas: HTMLCanvasElement) {
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const ctx = canvas.getContext("2d", { alpha: false })!;
  ctx.imageSmoothingEnabled = false;

  const sprites = Object.fromEntries(
    (Object.keys(SPRITES) as SpriteName[]).map((name) => [name, buildSprite(name)]),
  ) as Record<SpriteName, Sprite>;
  const chunks = new Map<number, HTMLCanvasElement>();

  function put(image: HTMLCanvasElement, x: number, y: number) {
    ctx.drawImage(image, Math.round(x - image.width / 2), Math.round(y - image.height / 2));
  }

  function disc(x: number, y: number, radius: number, color: string) {
    ctx.fillStyle = color;
    for (let dy = -radius; dy <= radius; dy++) {
      const half = Math.round(Math.sqrt(radius * radius - dy * dy));
      ctx.fillRect(Math.round(x) - half, Math.round(y) + dy, half * 2 + 1, 1);
    }
  }

  function ring(x: number, y: number, radius: number, color: string) {
    ctx.fillStyle = color;
    for (let i = 0; i < 40; i++) {
      const angle = (i / 40) * Math.PI * 2;
      ctx.fillRect(Math.round(x + Math.cos(angle) * radius), Math.round(y + Math.sin(angle) * radius), 1, 1);
    }
  }

  function line(x0: number, y0: number, x1: number, y1: number, color: string, size = 1) {
    const steps = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0)));
    ctx.fillStyle = color;
    for (let i = 0; i <= steps; i++)
      ctx.fillRect(Math.round(x0 + ((x1 - x0) * i) / steps), Math.round(y0 + ((y1 - y0) * i) / steps), size, size);
  }

  function drawLand(scroll: number) {
    const base = Math.floor(scroll);
    const first = Math.floor(base / CHUNK);
    const last = Math.floor((base + HEIGHT) / CHUNK);
    for (const index of chunks.keys()) if (index < first || index > last + 1) chunks.delete(index);
    for (let index = first; index <= last; index++) {
      let chunk = chunks.get(index);
      if (!chunk) chunks.set(index, (chunk = buildChunk(index)));
      ctx.drawImage(chunk, 0, HEIGHT - ((index + 1) * CHUNK - base));
    }
    // 다음 조각을 미리 만들어 스크롤이 끊기지 않게 한다.
    if (!chunks.has(last + 1)) chunks.set(last + 1, buildChunk(last + 1));
  }

  function drawBoss(game: Game, boss: Boss) {
    const { x } = boss;
    const y = Math.round(screenY(game, boss.wy));
    // 땅에 친 거미줄
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const b = ((i + 1) / 12) * Math.PI * 2;
      line(x, y, x + Math.cos(a) * 88, y + Math.sin(a) * 62, "#eef3ec");
      for (const r of [0.4, 0.68, 0.94])
        line(x + Math.cos(a) * 88 * r, y + Math.sin(a) * 62 * r, x + Math.cos(b) * 88 * r, y + Math.sin(b) * 62 * r, "#eef3ec");
    }
    for (const pod of boss.pods) {
      const px = x + pod.dx;
      const py = y + pod.dy;
      const alive = pod.hp > 0;
      line(x, y, x + pod.dx * 0.6, y + pod.dy * 1.5, PALETTE.k, 5);
      line(x + pod.dx * 0.6, y + pod.dy * 1.5, px, py, PALETTE.k, 4);
      if (alive) put(sprites.turret.image, px, py);
      else disc(px, py, 6, "#3a3534");
    }
    disc(x, y, 21, PALETTE.k);
    disc(x, y, 19, PALETTE.p);
    disc(x, y - 3, 14, "#8a4c82");
    disc(x, y, 11, PALETTE.k);
    const left = boss.hp / boss.maxHp;
    const glow = boss.hurt > 0 ? PALETTE.w : left > 0.5 ? PALETTE.r : boss.age % 16 < 8 ? PALETTE.y : PALETTE.r;
    disc(x, y, 9, glow);
    disc(x - 3, y - 3, 2, PALETTE.w);
  }

  function drawGround(game: Game) {
    for (const g of game.grounds) if (!g.hidden) put(sprites[g.kind].image, g.x, screenY(game, g.wy));
    if (game.boss) drawBoss(game, game.boss);
  }

  function drawShadows(game: Game) {
    // 그림자가 떨어진 만큼 공중에 떠 보인다.
    ctx.globalAlpha = 0.32;
    for (const f of game.flyers) put(sprites[f.kind].shadow, f.x + 9, f.y + 13);
    if (game.player.alive) put(sprites.swallow.shadow, game.player.x + 9, game.player.y + 13);
    ctx.globalAlpha = 1;
  }

  function drawReticle(game: Game) {
    const x = Math.round(game.player.x);
    const y = Math.round(game.player.y - RETICLE_DISTANCE);
    const locked = reticleLocked(game);
    const size = blastRadius(game) - 3;
    for (const [dx, dy, color] of [[1, 1, PALETTE.k], [0, 0, locked ? "#ff4a2e" : PALETTE.w]] as const) {
      ctx.fillStyle = color;
      for (const sx of [-1, 1])
        for (const sy of [-1, 1]) {
          ctx.fillRect(x + dx + (sx < 0 ? -size : size - 4), y + dy + sy * size, 5, 1);
          ctx.fillRect(x + dx + sx * size, y + dy + (sy < 0 ? -size : size - 4), 1, 5);
        }
      ctx.fillRect(x + dx, y + dy, 1, 1);
    }
  }

  function drawEffects(game: Game, ground: boolean) {
    for (const e of game.effects) {
      if (e.ground !== ground) continue;
      if (e.kind === "spark") {
        if (e.age < 8) disc(e.x, e.y, 2, PALETTE.w);
        continue;
      }
      const life = e.kind === "big" ? 44 : 22;
      const size = e.size ?? (e.kind === "big" ? 26 : 11);
      const t = e.age / life;
      if (t < 0.45) {
        disc(e.x, e.y, Math.ceil(size * (0.35 + t)), PALETTE.r);
        disc(e.x, e.y, Math.ceil(size * (0.2 + t * 0.8)), PALETTE.y);
        disc(e.x, e.y, Math.ceil(size * 0.3 * (1 - t)), PALETTE.w);
      }
      for (let i = 0; i < 9; i++) {
        const angle = i * 0.7 + hash(Math.round(e.x), i);
        const distance = size * (0.3 + t * 1.1) * (0.6 + hash(i, 3) * 0.6);
        const dot = t < 0.6 ? 3 : 1;
        ctx.fillStyle = t < 0.35 ? PALETTE.y : t < 0.7 ? PALETTE.r : "#4a3a3c";
        ctx.fillRect(Math.round(e.x + Math.cos(angle) * distance), Math.round(e.y + Math.sin(angle) * distance), dot, dot);
      }
    }
  }

  function drawAir(game: Game) {
    for (const f of game.flyers) put(sprites[f.kind].image, f.x, f.y);
    for (const s of game.shots) {
      ctx.fillStyle = PALETTE.k;
      ctx.fillRect(Math.round(s.x) - 1, Math.round(s.y) - 4, 3, 8);
      ctx.fillStyle = PALETTE.w;
      ctx.fillRect(Math.round(s.x), Math.round(s.y) - 3, 1, 6);
    }

    if (game.bomb) {
      const t = game.bomb.age / BOMB_FLIGHT;
      const targetY = screenY(game, game.bomb.wy);
      const y = game.bomb.fromY + (targetY - game.bomb.fromY) * t;
      disc(game.bomb.x, y, t < 0.5 ? 3 : 2, PALETTE.k);
      disc(game.bomb.x, y, t < 0.5 ? 2 : 1, PALETTE.w);
    }

    const { player } = game;
    const visible = player.alive && !game.over && (player.invulnerable === 0 || game.tick % 8 < 5);
    if (visible) {
      const { image } = sprites.swallow;
      const width = player.bank ? image.width - 4 : image.width;
      ctx.drawImage(
        image,
        Math.round(player.x - width / 2 + player.bank),
        Math.round(player.y - image.height / 2),
        width,
        image.height,
      );
      // 남은 방패 수만큼 고리를 두른다.
      for (let i = 0; i < game.power.shield; i++) ring(player.x, player.y, 14 + i * 3, i ? PALETTE.c : "#7fb4ff");
    }
  }

  function drawItems(game: Game) {
    for (const item of game.items) {
      const y = item.y + Math.sin(item.age / 10) * 1.5;
      if (item.age % 30 < 15) ring(item.x, y, 10, PALETTE.y);
      put(sprites[ITEM_SPRITES[item.kind]].image, item.x, y);
    }
  }

  function drawBullets(game: Game) {
    for (const b of game.bullets) {
      disc(b.x, b.y, 3, PALETTE.k);
      disc(b.x, b.y, 2, game.tick % 8 < 4 ? PALETTE.r : "#ff8a5c");
      disc(b.x, b.y, 0, PALETTE.w);
    }
  }

  function drawLabels(game: Game) {
    ctx.font = "bold 11px sans-serif";
    ctx.textAlign = "center";
    for (const l of game.labels) {
      const y = Math.round(l.y - 8 - l.age / 6);
      ctx.fillStyle = PALETTE.k;
      ctx.fillText(l.text, Math.round(l.x) + 1, y + 1);
      ctx.fillStyle = PALETTE.y;
      ctx.fillText(l.text, Math.round(l.x), y);
    }
  }

  return {
    /** 시작 화면 뒤로 흐르는 풍경 */
    landscape: (scroll: number) => drawLand(scroll),
    game(game: Game) {
      drawLand(game.scroll);
      drawGround(game);
      drawEffects(game, true);
      drawShadows(game);
      if (game.player.alive) drawReticle(game);
      drawAir(game);
      drawEffects(game, false);
      drawItems(game);
      drawBullets(game);
      drawLabels(game);
    },
  };
}
