import type { DatabaseSync } from "node:sqlite";
import { COMMENT_MAX, CONTENT_MAX, PAGE_SIZE, TITLE_MAX } from "./limits.ts";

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

export function listPosts(
  db: DatabaseSync,
  { query, page }: { query: string; page: number },
) {
  const like = `%${query.replace(/[\\%_]/g, "\\$&")}%`;
  const where = `WHERE title LIKE ? ESCAPE '\\' OR content LIKE ? ESCAPE '\\'`;
  const total = Number(
    db.prepare(`SELECT COUNT(*) AS n FROM posts ${where}`).get(like, like)!.n,
  );
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const current = Math.min(Math.max(1, Math.trunc(page) || 1), pageCount);
  const posts = db
    .prepare(
      `SELECT posts.id, title, username AS author, views, posts.created_at AS createdAt,
         (SELECT COUNT(*) FROM comments WHERE post_id = posts.id) AS commentCount
       FROM posts JOIN users ON users.id = posts.user_id
       ${where} ORDER BY posts.id DESC LIMIT ? OFFSET ?`,
    )
    .all(like, like, PAGE_SIZE, (current - 1) * PAGE_SIZE)
    .map((row) => ({ ...row }) as PostSummary);
  return { posts, total, page: current, pageCount };
}

export function getPost(db: DatabaseSync, id: number): Post | null {
  const row = db
    .prepare(
      `SELECT posts.id, user_id AS userId, username AS author, title, content, views,
         posts.created_at AS createdAt, updated_at AS updatedAt
       FROM posts JOIN users ON users.id = posts.user_id WHERE posts.id = ?`,
    )
    .get(id);
  return row ? ({ ...row } as Post) : null;
}

export function createPost(
  db: DatabaseSync,
  userId: number,
  title: string,
  content: string,
): number {
  const result = db
    .prepare("INSERT INTO posts (user_id, title, content, created_at) VALUES (?, ?, ?, ?)")
    .run(userId, title, content, Date.now());
  return Number(result.lastInsertRowid);
}

/** 작성자가 아니거나 글이 없으면 false를 돌려준다. */
export function updatePost(
  db: DatabaseSync,
  id: number,
  userId: number,
  title: string,
  content: string,
): boolean {
  const result = db
    .prepare("UPDATE posts SET title = ?, content = ?, updated_at = ? WHERE id = ? AND user_id = ?")
    .run(title, content, Date.now(), id, userId);
  return result.changes === 1;
}

/** 작성자가 아니거나 글이 없으면 false를 돌려준다. */
export function deletePost(db: DatabaseSync, id: number, userId: number): boolean {
  return (
    db.prepare("DELETE FROM posts WHERE id = ? AND user_id = ?").run(id, userId)
      .changes === 1
  );
}

export function addView(db: DatabaseSync, id: number) {
  db.prepare("UPDATE posts SET views = views + 1 WHERE id = ?").run(id);
}

export function listComments(db: DatabaseSync, postId: number): Comment[] {
  return db
    .prepare(
      `SELECT comments.id, user_id AS userId, username AS author, content,
         comments.created_at AS createdAt
       FROM comments JOIN users ON users.id = comments.user_id
       WHERE post_id = ? ORDER BY comments.id`,
    )
    .all(postId)
    .map((row) => ({ ...row }) as Comment);
}

/** 글이 이미 삭제되었으면 false를 돌려준다. */
export function createComment(
  db: DatabaseSync,
  postId: number,
  userId: number,
  content: string,
): boolean {
  return (
    db
      .prepare(
        `INSERT INTO comments (post_id, user_id, content, created_at)
         SELECT id, ?, ?, ? FROM posts WHERE id = ?`,
      )
      .run(userId, content, Date.now(), postId).changes === 1
  );
}

export function deleteComment(db: DatabaseSync, id: number, userId: number): boolean {
  return (
    db.prepare("DELETE FROM comments WHERE id = ? AND user_id = ?").run(id, userId)
      .changes === 1
  );
}
