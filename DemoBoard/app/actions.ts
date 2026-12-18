"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { type CredentialErrors, login, register } from "@/lib/auth";
import {
  type PostErrors,
  addView,
  createComment,
  createPost,
  deleteComment,
  deletePost,
  updatePost,
  validateComment,
  validatePost,
} from "@/lib/board";
import { getDb } from "@/lib/db";
import { parseId, safeNext } from "@/lib/params";
import { endSession, requireUser, startSession } from "@/lib/session";

export type AuthState = { errors?: CredentialErrors; message?: string; username?: string };
export type PostState = {
  errors?: PostErrors;
  message?: string;
  title?: string;
  content?: string;
};
export type CommentState = { error?: string; content?: string };

function text(form: FormData, name: string) {
  const value = form.get(name);
  return typeof value === "string" ? value.replace(/\r\n/g, "\n").replaceAll("\0", "") : "";
}

export async function signupAction(_: AuthState, form: FormData): Promise<AuthState> {
  const username = text(form, "username").trim();
  const result = await register(getDb(), username, text(form, "password"));
  if (!result.ok) return { errors: result.errors, username };
  await startSession(result.user.id);
  redirect(safeNext(form.get("next")));
}

export async function loginAction(_: AuthState, form: FormData): Promise<AuthState> {
  const username = text(form, "username").trim();
  const user = await login(getDb(), username, text(form, "password"));
  if (!user) return { message: "아이디 또는 비밀번호가 맞지 않습니다.", username };
  await startSession(user.id);
  redirect(safeNext(form.get("next")));
}

export async function logoutAction() {
  await endSession();
  redirect("/");
}

export async function savePostAction(_: PostState, form: FormData): Promise<PostState> {
  const id = parseId(form.get("id"));
  const user = await requireUser(id ? `/posts/${id}/edit` : "/write");
  const title = text(form, "title").trim();
  const content = text(form, "content");
  const errors = validatePost(title, content);
  if (errors.title || errors.content) return { errors, title, content };

  let savedId = id;
  if (savedId === null) {
    savedId = await createPost(getDb(), user.id, title, content);
  } else if (!(await updatePost(getDb(), savedId, user.id, title, content))) {
    return { message: "삭제된 글이거나 수정할 권한이 없습니다.", title, content };
  }
  revalidatePath("/", "layout");
  redirect(`/posts/${savedId}`);
}

export async function deletePostAction(form: FormData) {
  const user = await requireUser();
  const id = parseId(form.get("id"));
  if (id) await deletePost(getDb(), id, user.id);
  revalidatePath("/", "layout");
  redirect("/");
}

export async function createCommentAction(
  _: CommentState,
  form: FormData,
): Promise<CommentState> {
  const postId = parseId(form.get("postId"));
  const user = await requireUser(postId ? `/posts/${postId}` : "/");
  const content = text(form, "content").trim();
  const error = validateComment(content);
  if (error) return { error, content };
  if (!postId || !(await createComment(getDb(), postId, user.id, content))) {
    return { error: "삭제된 글에는 댓글을 쓸 수 없습니다.", content };
  }
  revalidatePath("/", "layout");
  return {};
}

export async function deleteCommentAction(form: FormData) {
  const user = await requireUser();
  const id = parseId(form.get("id"));
  if (id) await deleteComment(getDb(), id, user.id);
  revalidatePath("/", "layout");
}

export async function addViewAction(postId: number) {
  const id = parseId(String(postId));
  if (id) await addView(getDb(), id);
}
