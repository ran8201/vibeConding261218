import "server-only";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { SESSION_MS, createSession, deleteSession, getSessionUser } from "./auth";
import { getDb } from "./db";

const COOKIE = "demoboard_session";

export const getCurrentUser = cache(async () => {
  const token = (await cookies()).get(COOKIE)?.value;
  return token ? getSessionUser(getDb(), token) : null;
});

export async function requireUser(next = "/") {
  const user = await getCurrentUser();
  if (!user) redirect(next === "/" ? "/login" : `/login?next=${encodeURIComponent(next)}`);
  return user;
}

export async function startSession(userId: number) {
  const token = await createSession(getDb(), userId);
  // http로 접속하는 로컬 실행에서도 로그인이 유지되도록 https일 때만 secure를 켠다.
  const secure = (await headers()).get("x-forwarded-proto") === "https";
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure,
    path: "/",
    maxAge: SESSION_MS / 1000,
  });
}

export async function endSession() {
  const store = await cookies();
  const token = store.get(COOKIE)?.value;
  if (token) await deleteSession(getDb(), token);
  store.delete(COOKIE);
}
