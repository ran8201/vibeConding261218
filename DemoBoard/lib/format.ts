const dayFormat = new Intl.DateTimeFormat("ko-KR", {
  timeZone: "Asia/Seoul",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});
const timeFormat = new Intl.DateTimeFormat("ko-KR", {
  timeZone: "Asia/Seoul",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

const day = (ms: number) => dayFormat.format(ms).replace(/\.$/, "").replaceAll(" ", "");

/** 오늘 쓴 글은 시각, 그 전 글은 날짜만 보여 준다. */
export function formatShort(ms: number) {
  return day(ms) === day(Date.now()) ? timeFormat.format(ms) : day(ms);
}

export function formatFull(ms: number) {
  return `${day(ms)} ${timeFormat.format(ms)}`;
}
