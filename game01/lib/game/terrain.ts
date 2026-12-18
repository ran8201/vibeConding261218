/** 지형은 월드 좌표만으로 정해진다. wy는 출발점에서 위로 올라간 거리다. */

export const AREA_LENGTH = 2200;

type Biome = { name: string; water: number; river: number; forest: number };

const BIOMES: Biome[] = [
  { name: "들판", water: 0.3, river: 0.34, forest: 0.6 },
  { name: "강마을", water: 0.4, river: 0.42, forest: 0.56 },
  { name: "솔숲", water: 0.29, river: 0.3, forest: 0.38 },
  { name: "남해", water: 0.53, river: 0.12, forest: 0.5 },
];

export function areaName(area: number): string {
  return BIOMES[area % BIOMES.length].name;
}

export function hash(x: number, y: number): number {
  let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function noise(x: number, y: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const u = fx * fx * (3 - 2 * fx);
  const v = fy * fy * (3 - 2 * fy);
  const top = hash(ix, iy) * (1 - u) + hash(ix + 1, iy) * u;
  const bottom = hash(ix, iy + 1) * (1 - u) + hash(ix + 1, iy + 1) * u;
  return top * (1 - v) + bottom * v;
}

function fbm(x: number, y: number): number {
  return noise(x, y) * 0.6 + noise(x * 2.1, y * 2.1) * 0.27 + noise(x * 4.3, y * 4.3) * 0.13;
}

/** 구역이 바뀌는 곳에서 지형이 끊기지 않도록 앞뒤 구역 값을 섞는다. */
function biomeAt(wy: number): Biome {
  const position = Math.max(0, wy) / AREA_LENGTH;
  const index = Math.floor(position);
  const current = BIOMES[index % BIOMES.length];
  const next = BIOMES[(index + 1) % BIOMES.length];
  const t = Math.max(0, (position - index - 0.85) / 0.15);
  const mix = (a: number, b: number) => a + (b - a) * t;
  return {
    name: current.name,
    water: mix(current.water, next.water),
    river: mix(current.river, next.river),
    forest: mix(current.forest, next.forest),
  };
}

/** 0보다 작으면 물, 크면 땅이다. */
export function elevation(x: number, wy: number): number {
  const biome = biomeAt(wy);
  const center = 200 + Math.sin(wy / 170) * 110 + Math.sin(wy / 67) * 22;
  const river = Math.max(0, 1 - Math.abs(x - center) / 50) * biome.river;
  return fbm(x / 74, wy / 74) - river - biome.water;
}

export type Surface = "deep" | "shallow" | "foam" | "sand" | "forest" | "field";

export function surfaceAt(x: number, wy: number, height = elevation(x, wy)): Surface {
  if (height < -0.07) return "deep";
  if (height < -0.012) return "shallow";
  if (height < 0) return "foam";
  if (height < 0.03) return "sand";
  return fbm(x / 58 + 90, wy / 58 + 40) > biomeAt(wy).forest ? "forest" : "field";
}
