import assert from "node:assert/strict";
import { test } from "node:test";
import { register } from "../lib/auth.ts";
import {
  addView,
  createComment,
  createPost,
  deleteComment,
  deletePost,
  getPost,
  listComments,
  listPosts,
  updatePost,
  validateComment,
  validatePost,
} from "../lib/board.ts";
import { freshDb } from "./helper.ts";

async function setup() {
  const db = await freshDb();
  const a = await register(db, "alice", "test-pass-1");
  const b = await register(db, "bobby", "test-pass-2");
  assert.ok(a.ok && b.ok);
  return { db, alice: a.user.id, bobby: b.user.id };
}

test("공백뿐이거나 너무 긴 입력은 거절한다", () => {
  assert.ok(validatePost("  ", "본문").title);
  assert.ok(validatePost("제목", " \n ").content);
  assert.ok(validatePost("가".repeat(101), "본문").title);
  assert.ok(validatePost("제목", "가".repeat(10001)).content);
  assert.deepEqual(validatePost("제목", "본문"), {});
  assert.ok(validateComment(" "));
  assert.ok(validateComment("가".repeat(1001)));
  assert.equal(validateComment("댓글"), null);
});

test("최신 글부터 10개씩 보여 준다", async () => {
  const { db, alice } = await setup();
  for (let i = 1; i <= 23; i++) await createPost(db, alice, `글 ${i}`, "본문");
  const first = await listPosts(db, { query: "", page: 1 });
  assert.equal(first.posts.length, 10);
  assert.equal(first.posts[0].title, "글 23");
  assert.equal(first.posts[0].author, "alice");
  assert.equal(first.total, 23);
  assert.equal(first.pageCount, 3);
  assert.equal((await listPosts(db, { query: "", page: 3 })).posts.length, 3);
});

test("범위를 벗어난 페이지는 가장 가까운 페이지로 보낸다", async () => {
  const { db, alice } = await setup();
  assert.equal((await listPosts(db, { query: "", page: 5 })).page, 1);
  for (let i = 0; i < 11; i++) await createPost(db, alice, "글", "본문");
  assert.equal((await listPosts(db, { query: "", page: 99 })).page, 2);
  assert.equal((await listPosts(db, { query: "", page: -1 })).page, 1);
  assert.equal((await listPosts(db, { query: "", page: NaN })).page, 1);
});

test("영문 검색은 대소문자를 구분하지 않는다", async () => {
  const { db, alice } = await setup();
  await createPost(db, alice, "Hello World", "본문");
  assert.equal((await listPosts(db, { query: "hello", page: 1 })).total, 1);
});

test("제목과 본문에서 검색하고 특수문자는 글자 그대로 찾는다", async () => {
  const { db, alice } = await setup();
  await createPost(db, alice, "점심 메뉴", "김밥");
  await createPost(db, alice, "할인", "오늘만 50% 할인");
  await createPost(db, alice, "파일", "my_file");
  const search = async (query: string) =>
    (await listPosts(db, { query, page: 1 })).posts.map((p) => p.title);
  assert.deepEqual(await search("점심"), ["점심 메뉴"]);
  assert.deepEqual(await search("김밥"), ["점심 메뉴"]);
  assert.deepEqual(await search("%"), ["할인"]);
  assert.deepEqual(await search("_"), ["파일"]);
  assert.deepEqual(await search("없음"), []);
});

test("작성자만 글을 수정하고 삭제할 수 있다", async () => {
  const { db, alice, bobby } = await setup();
  const id = await createPost(db, alice, "제목", "본문");
  assert.equal(await updatePost(db, id, bobby, "변경", "변경"), false);
  assert.equal(await deletePost(db, id, bobby), false);
  assert.equal((await getPost(db, id))?.title, "제목");
  assert.equal(await updatePost(db, id, alice, "새 제목", "새 본문"), true);
  assert.equal((await getPost(db, id))?.title, "새 제목");
  assert.equal(await deletePost(db, id, alice), true);
  assert.equal(await getPost(db, id), null);
});

test("조회수가 올라간다", async () => {
  const { db, alice } = await setup();
  const id = await createPost(db, alice, "제목", "본문");
  await addView(db, id);
  assert.equal((await getPost(db, id))?.views, 1);
});

test("댓글은 작성자만 지울 수 있고 글과 함께 사라진다", async () => {
  const { db, alice, bobby } = await setup();
  const id = await createPost(db, alice, "제목", "본문");
  assert.equal(await createComment(db, id, bobby, "첫 댓글"), true);
  await createComment(db, id, alice, "둘째 댓글");
  const comments = await listComments(db, id);
  assert.deepEqual(comments.map((c) => c.content), ["첫 댓글", "둘째 댓글"]);
  assert.equal((await listPosts(db, { query: "", page: 1 })).posts[0].commentCount, 2);
  assert.equal(await deleteComment(db, comments[0].id, alice), false);
  assert.equal(await deleteComment(db, comments[0].id, bobby), true);
  await deletePost(db, id, alice);
  assert.equal((await listComments(db, id)).length, 0);
  assert.equal(await createComment(db, id, bobby, "없는 글"), false);
});
