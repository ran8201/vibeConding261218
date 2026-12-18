import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import type { DatabaseSync } from "node:sqlite";
import { promisify } from "node:util";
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
  db: DatabaseSync,
  username: string,
  password: string,
): Promise<{ ok: true; user: User } | { ok: false; errors: CredentialErrors }> {
  const errors = validate(username, password);
  if (errors.username || errors.password) return { ok: false, errors };

  const row = db
    .prepare(
      `INSERT INTO users (username, password_hash, created_at) VALUES (?, ?, ?)
       ON CONFLICT (username) DO NOTHING RETURNING id`,
    )
    .get(username, await hashPassword(password), Date.now());
  if (!row) {
    return { ok: false, errors: { username: "이미 사용 중인 아이디입니다." } };
  }
  return { ok: true, user: { id: Number(row.id), username } };
}

export async function login(
  db: DatabaseSync,
  username: string,
  password: string,
): Promise<User | null> {
  if (password.length > PASSWORD_MAX) return null;
  const row = db
    .prepare("SELECT id, username, password_hash FROM users WHERE username = ?")
    .get(username);
  if (!row || !(await verifyPassword(password, String(row.password_hash)))) {
    return null;
  }
  return { id: Number(row.id), username: String(row.username) };
}

export function createSession(db: DatabaseSync, userId: number, now = Date.now()) {
  db.prepare("DELETE FROM sessions WHERE expires_at <= ?").run(now);
  const token = randomBytes(32).toString("base64url");
  db.prepare(
    "INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)",
  ).run(hashToken(token), userId, now + SESSION_MS);
  return token;
}

export function getSessionUser(
  db: DatabaseSync,
  token: string,
  now = Date.now(),
): User | null {
  const row = db
    .prepare(
      `SELECT users.id, users.username FROM sessions
       JOIN users ON users.id = sessions.user_id
       WHERE token_hash = ? AND expires_at > ?`,
    )
    .get(hashToken(token), now);
  return row ? { id: Number(row.id), username: String(row.username) } : null;
}

export function deleteSession(db: DatabaseSync, token: string) {
  db.prepare("DELETE FROM sessions WHERE token_hash = ?").run(hashToken(token));
}
