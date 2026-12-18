import { PGlite } from "@electric-sql/pglite";
import type { Db } from "../lib/db.ts";
import { SCHEMA } from "../lib/schema.ts";

let pg: PGlite | undefined;

/** 메모리에서 도는 PostgreSQL. 부를 때마다 빈 상태로 만든다. */
export async function freshDb(): Promise<Db> {
  if (!pg) {
    pg = new PGlite();
    for (const statement of SCHEMA) await pg.query(statement);
  }
  await pg.query("TRUNCATE users, sessions, posts, comments RESTART IDENTITY");
  const client = pg;
  return async (text, params = []) =>
    (await client.query<Record<string, unknown>>(text, params)).rows;
}
