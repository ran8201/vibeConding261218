import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import type { Db } from "./db.ts";
import { PASSWORD_MAX, PASSWORD_MIN, USERNAME_PATTERN } from "./limits.ts";

export const SESSION_MS = 7 * 24 * 60 * 60 * 1000;

export type User = { id: number; username: string };
export type CredentialErrors = { username?: string; password?: string };

const derive = promisify(scrypt) as (
  password: string,
  salt: Buffer,
  length: number,
) => Promise<Buffer>;

const hashToken = (token: string) =>
  createHash("sha256").update(token).digest("hex");

const toTimestamp = (ms: number) => new Date(ms).toISOString();

async function hashPassword(password: string) {
  const salt = randomBytes(16);
  const key = await derive(password, salt, 64);
  return `${salt.toString("hex")}:${key.toString("hex")}`;
}

async function verifyPassword(password: string, stored: string) {
  const [salt, key] = stored.split(":").map((part) => Buffer.from(part, "hex"));
  return timingSafeEqual(await derive(password, salt, key.length), key);
}

function validate(username: string, password: string): CredentialErrors {
  const errors: CredentialErrors = {};
  if (!new RegExp(`^${USERNAME_PATTERN}$`).test(username)) {
    errors.username = "아이디는 영문과 숫자로 4~20자까지 쓸 수 있습니다.";
  }
  if (password.length < PASSWORD_MIN || password.length > PASSWORD_MAX) {
    errors.password = `비밀번호는 ${PASSWORD_MIN}~${PASSWORD_MAX}자로 입력하세요.`;
  }
  return errors;
}

export async function register(
  db: Db,
  username: string,
  password: string,
): Promise<{ ok: true; user: User } | { ok: false; errors: CredentialErrors }> {
  const errors = validate(username, password);
  if (errors.username || errors.password) return { ok: false, errors };

  const [row] = await db(
    `INSERT INTO users (username, password_hash) VALUES ($1, $2)
     ON CONFLICT (lower(username)) DO NOTHING RETURNING id`,
    [username, await hashPassword(password)],
  );
  if (!row) {
    return { ok: false, errors: { username: "이미 사용 중인 아이디입니다." } };
  }
  return { ok: true, user: { id: Number(row.id), username } };
}

export async function login(
  db: Db,
  username: string,
  password: string,
): Promise<User | null> {
  if (password.length > PASSWORD_MAX) return null;
  const [row] = await db(
    "SELECT id, username, password_hash FROM users WHERE lower(username) = lower($1)",
    [username],
  );
  if (!row || !(await verifyPassword(password, String(row.password_hash)))) {
    return null;
  }
  return { id: Number(row.id), username: String(row.username) };
}

export async function createSession(db: Db, userId: number, now = Date.now()) {
  await db("DELETE FROM sessions WHERE expires_at <= $1", [toTimestamp(now)]);
  const token = randomBytes(32).toString("base64url");
  await db("INSERT INTO sessions (token_hash, user_id, expires_at) VALUES ($1, $2, $3)", [
    hashToken(token),
    userId,
    toTimestamp(now + SESSION_MS),
  ]);
  return token;
}

export async function getSessionUser(
  db: Db,
  token: string,
  now = Date.now(),
): Promise<User | null> {
  const [row] = await db(
    `SELECT users.id, users.username FROM sessions
     JOIN users ON users.id = sessions.user_id
     WHERE token_hash = $1 AND expires_at > $2`,
    [hashToken(token), toTimestamp(now)],
  );
  return row ? { id: Number(row.id), username: String(row.username) } : null;
}

export async function deleteSession(db: Db, token: string) {
  await db("DELETE FROM sessions WHERE token_hash = $1", [hashToken(token)]);
}
