const KEY = "game01-high-score";
const listeners = new Set<() => void>();
let cached: number | null = null;

// 저장소가 막힌 브라우저에서도 이번 방문 동안의 기록은 유지한다.
export function getHighScore(): number {
  if (cached === null) {
    try {
      cached = Number(localStorage.getItem(KEY)) || 0;
    } catch {
      cached = 0;
    }
  }
  return cached;
}

export function saveHighScore(score: number) {
  if (score <= getHighScore()) return;
  cached = score;
  try {
    localStorage.setItem(KEY, String(score));
  } catch {}
  listeners.forEach((listener) => listener());
}

export function subscribeHighScore(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}
