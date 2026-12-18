/** PostgreSQL INTEGER의 최댓값. 넘는 번호를 조회하면 DB 오류가 난다. */
const MAX_ID = 2147483647;

/** 주소의 글 번호를 읽는다. 올바른 번호가 아니면 null. */
export function parseId(value: unknown): number | null {
  if (typeof value !== "string" || !/^[1-9]\d{0,9}$/.test(value)) return null;
  const id = Number(value);
  return id <= MAX_ID ? id : null;
}

/** 로그인 뒤 돌아갈 주소. 외부 주소로 보내지 않도록 정해진 경로만 허용한다. */
export function safeNext(value: unknown): string {
  return typeof value === "string" && /^\/(write|posts\/\d+(\/edit)?)$/.test(value)
    ? value
    : "/";
}
