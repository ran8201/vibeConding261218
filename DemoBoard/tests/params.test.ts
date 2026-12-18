import assert from "node:assert/strict";
import { test } from "node:test";
import { parseId, safeNext } from "../lib/params.ts";

test("글 번호는 양의 정수만 받는다", () => {
  assert.equal(parseId("12"), 12);
  assert.equal(parseId("2147483647"), 2147483647);
  for (const value of ["0", "-1", "1.5", "abc", "", "2147483648", "9".repeat(20), null]) {
    assert.equal(parseId(value), null);
  }
});

test("로그인 뒤 외부 주소로 이동하지 않는다", () => {
  assert.equal(safeNext("/write"), "/write");
  assert.equal(safeNext("/posts/3"), "/posts/3");
  for (const value of ["//evil.test", "https://evil.test", "/\\evil.test", undefined]) {
    assert.equal(safeNext(value), "/");
  }
});
