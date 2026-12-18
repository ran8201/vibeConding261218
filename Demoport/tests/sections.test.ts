import assert from "node:assert/strict";
import { test } from "node:test";
import { profile } from "../lib/profile.ts";
import { getSections } from "../lib/sections.ts";

const empty = { ...profile, introduction: [], fields: [], careers: [], certificates: [] };
const ids = (value: typeof profile) => getSections(value).map((section) => section.id);

test("내용이 없는 영역은 빠지고 연락처는 남는다", () => {
  assert.deepEqual(ids(empty), ["contact"]);
});

test("경력이나 자격 중 하나만 있어도 경력과 자격 영역이 나온다", () => {
  const career = { period: "기간", organization: "회사", role: "업무" };
  assert.deepEqual(ids({ ...empty, careers: [career] }), ["career", "contact"]);
  assert.deepEqual(ids({ ...empty, certificates: [{ name: "자격" }] }), ["career", "contact"]);
});

test("영역은 화면 순서대로 나온다", () => {
  const full = { ...profile, certificates: [{ name: "자격" }] };
  assert.deepEqual(ids(full), ["about", "fields", "career", "contact"]);
});
