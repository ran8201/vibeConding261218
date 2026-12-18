import { getDb } from "../lib/db.ts";
import { SCHEMA } from "../lib/schema.ts";

const db = getDb();
for (const statement of SCHEMA) await db(statement);
console.log("테이블 준비가 끝났습니다.");
