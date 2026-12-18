import assert from "node:assert/strict";
import { test } from "node:test";
import {
  SESSION_MS,
  createSession,
  deleteSession,
  getSessionUser,
  login,
  register,
} from "../lib/auth.ts";
import { openDatabase } from "../lib/db.ts";

const PWD = "test-pass-1";

async function setup() {
  const db = openDatabase(":memory:");
  const result = await register(db, "alice", PWD);
  assert.ok(result.ok);
  return { db, user: result.user };
}

test("규칙에 맞지 않는 아이디와 비밀번호는 거절한다", async () => {
  const db = openDatabase(":memory:");
  for (const id of ["abc", "a".repeat(21), "한글아이디", "with space", "a_b_c"]) {
    const result = await register(db, id, PWD);
    assert.ok(!result.ok && result.errors.username, id);
  }
  for (const pwd of ["1234567", "a".repeat(129)]) {
    const result = await register(db, "alice", pwd);
    assert.ok(!result.ok && result.errors.password);
  }
});

test("대소문자만 다른 아이디는 중복이다", async () => {
  const { db } = await setup();
  const result = await register(db, "ALICE", PWD);
  assert.ok(!result.ok && result.errors.username);
});

test("동시에 같은 아이디로 가입하면 한 명만 성공한다", async () => {
  const db = openDatabase(":memory:");
  const results = await Promise.all([
    register(db, "alice", PWD),
    register(db, "alice", PWD),
  ]);
  assert.equal(results.filter((r) => r.ok).length, 1);
});

test("비밀번호 원문은 저장하지 않는다", async () => {
  const { db } = await setup();
  assert.ok(!JSON.stringify(db.prepare("SELECT * FROM users").all()).includes(PWD));
});

test("맞는 비밀번호로만 로그인된다", async () => {
  const { db, user } = await setup();
  assert.deepEqual(await login(db, "alice", PWD), user);
  assert.equal(await login(db, "alice", "wrong-pass"), null);
  assert.equal(await login(db, "nobody", PWD), null);
});

test("세션은 만료되거나 삭제되면 쓸 수 없다", async () => {
  const { db, user } = await setup();
  const token = createSession(db, user.id, 1000);
  assert.deepEqual(getSessionUser(db, token, 1001), user);
  assert.equal(getSessionUser(db, token, 1000 + SESSION_MS), null);
  assert.equal(getSessionUser(db, "forged", 1001), null);
  deleteSession(db, token);
  assert.equal(getSessionUser(db, token, 1001), null);
});

test("세션 토큰 원문은 저장하지 않는다", async () => {
  const { db, user } = await setup();
  const token = createSession(db, user.id);
  assert.ok(!JSON.stringify(db.prepare("SELECT * FROM sessions").all()).includes(token));
});
