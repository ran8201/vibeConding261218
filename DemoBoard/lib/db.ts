import { neon } from "@neondatabase/serverless";

/** SQL 한 문장을 실행하고 결과 행을 돌려준다. */
export type Db = (text: string, params?: unknown[]) => Promise<Record<string, unknown>[]>;

let db: Db | undefined;

export function getDb(): Db {
  if (!db) {
    const url = process.env.DATABASE_URL;
    if (!url) throw new Error("DATABASE_URL이 없습니다. .env 파일에 Neon 연결 문자열을 넣으세요.");
    const sql = neon(url, { fetchOptions: { cache: "no-store" } });
    db = (text, params = []) => sql.query(text, params);
  }
  return db;
}
