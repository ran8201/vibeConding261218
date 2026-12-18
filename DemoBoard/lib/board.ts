import type { Db } from "./db.ts";
import { COMMENT_MAX, CONTENT_MAX, PAGE_SIZE, TITLE_MAX } from "./limits.ts";

const epochMs = (column: string) => `(extract(epoch FROM ${column}) * 1000)::float8`;

export type PostSummary = {
  id: number;
  title: string;
  author: string;
  views: number;
  commentCount: number;
  createdAt: number;
};

export type Post = {
  id: number;
  userId: number;
  author: string;
  title: string;
  content: string;
  views: number;
  createdAt: number;
  updatedAt: number | null;
};

export type Comment = {
  id: number;
  userId: number;
  author: string;
  content: string;
  createdAt: number;
};

export type PostErrors = { title?: string; content?: string };

export function validatePost(title: string, content: string): PostErrors {
  const errors: PostErrors = {};
  if (!title.trim()) errors.title = "제목을 입력하세요.";
  else if (title.length > TITLE_MAX) {
    errors.title = `제목은 ${TITLE_MAX}자까지 쓸 수 있습니다.`;
  }
  if (!content.trim()) errors.content = "본문을 입력하세요.";
  else if (content.length > CONTENT_MAX) {
    errors.content = `본문은 ${CONTENT_MAX.toLocaleString("ko-KR")}자까지 쓸 수 있습니다.`;
  }
  return errors;
}

export function validateComment(content: string): string | null {
  if (!content.trim()) return "댓글을 입력하세요.";
  if (content.length > COMMENT_MAX) {
    return `댓글은 ${COMMENT_MAX.toLocaleString("ko-KR")}자까지 쓸 수 있습니다.`;
  }
  return null;
}

export async function listPosts(
  db: Db,
  { query, page }: { query: string; page: number },
) {
  const like = `%${query.replace(/[\\%_]/g, "\\$&")}%`;
  const where = "WHERE title ILIKE $1 OR content ILIKE $1";
  const [{ n }] = await db(`SELECT COUNT(*)::int AS n FROM posts ${where}`, [like]);
  const total = Number(n);
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const current = Math.min(Math.max(1, Math.trunc(page) || 1), pageCount);
  const posts = (await db(
    `SELECT posts.id, title, username AS author, views, ${epochMs("posts.created_at")} AS "createdAt",
       (SELECT COUNT(*)::int FROM comments WHERE post_id = posts.id) AS "commentCount"
     FROM posts JOIN users ON users.id = posts.user_id
     ${where} ORDER BY posts.id DESC LIMIT $2 OFFSET $3`,
    [like, PAGE_SIZE, (current - 1) * PAGE_SIZE],
  )) as PostSummary[];
  return { posts, total, page: current, pageCount };
}

export async function getPost(db: Db, id: number): Promise<Post | null> {
  const [row] = await db(
    `SELECT posts.id, user_id AS "userId", username AS author, title, content, views,
       ${epochMs("posts.created_at")} AS "createdAt", ${epochMs("updated_at")} AS "updatedAt"
     FROM posts JOIN users ON users.id = posts.user_id WHERE posts.id = $1`,
    [id],
  );
  return (row as Post | undefined) ?? null;
}

export async function createPost(
  db: Db,
  userId: number,
  title: string,
  content: string,
): Promise<number> {
  const [row] = await db(
    "INSERT INTO posts (user_id, title, content) VALUES ($1, $2, $3) RETURNING id",
    [userId, title, content],
  );
  return Number(row.id);
}

/** 작성자가 아니거나 글이 없으면 false를 돌려준다. */
export async function updatePost(
  db: Db,
  id: number,
  userId: number,
  title: string,
  content: string,
): Promise<boolean> {
  const rows = await db(
    `UPDATE posts SET title = $1, content = $2, updated_at = now()
     WHERE id = $3 AND user_id = $4 RETURNING id`,
    [title, content, id, userId],
  );
  return rows.length === 1;
}

/** 작성자가 아니거나 글이 없으면 false를 돌려준다. */
export async function deletePost(db: Db, id: number, userId: number): Promise<boolean> {
  const rows = await db("DELETE FROM posts WHERE id = $1 AND user_id = $2 RETURNING id", [
    id,
    userId,
  ]);
  return rows.length === 1;
}

export async function addView(db: Db, id: number) {
  await db("UPDATE posts SET views = views + 1 WHERE id = $1", [id]);
}

export async function listComments(db: Db, postId: number): Promise<Comment[]> {
  return (await db(
    `SELECT comments.id, user_id AS "userId", username AS author, content,
       ${epochMs("comments.created_at")} AS "createdAt"
     FROM comments JOIN users ON users.id = comments.user_id
     WHERE post_id = $1 ORDER BY comments.id`,
    [postId],
  )) as Comment[];
}

/** 글이 이미 삭제되었으면 false를 돌려준다. */
export async function createComment(
  db: Db,
  postId: number,
  userId: number,
  content: string,
): Promise<boolean> {
  const rows = await db(
    `INSERT INTO comments (post_id, user_id, content)
     SELECT id, $2::int, $3::text FROM posts WHERE id = $1 RETURNING id`,
    [postId, userId, content],
  );
  return rows.length === 1;
}

export async function deleteComment(db: Db, id: number, userId: number): Promise<boolean> {
  const rows = await db("DELETE FROM comments WHERE id = $1 AND user_id = $2 RETURNING id", [
    id,
    userId,
  ]);
  return rows.length === 1;
}
