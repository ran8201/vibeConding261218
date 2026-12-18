"use client";

import Link from "next/link";
import { useActionState } from "react";
import { type AuthState, loginAction, signupAction } from "@/app/actions";
import { FieldError } from "@/components/field-error";
import { SubmitButton } from "@/components/submit-button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PASSWORD_MAX, PASSWORD_MIN } from "@/lib/limits";

export function AuthForm({ mode, next }: { mode: "login" | "signup"; next: string }) {
  const isSignup = mode === "signup";
  const [state, action] = useActionState<AuthState, FormData>(
    isSignup ? signupAction : loginAction,
    {},
  );
  const query = next === "/" ? "" : `?next=${encodeURIComponent(next)}`;

  return (
    <div className="mx-auto max-w-sm py-4 sm:py-8">
      <h1 className="font-heading text-3xl">{isSignup ? "회원가입" : "로그인"}</h1>
      <form action={action} className="mt-6 grid gap-5">
        <input type="hidden" name="next" value={next} />
        <div className="grid gap-2">
          <Label htmlFor="username">아이디</Label>
          <Input
            id="username"
            name="username"
            className="h-11"
            defaultValue={state.username}
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            required
            maxLength={20}
            aria-invalid={!!state.errors?.username}
            aria-describedby="username-note"
          />
          <FieldError
            id="username-note"
            error={state.errors?.username}
            hint={isSignup ? "영문과 숫자 4~20자" : undefined}
          />
        </div>
        <div className="grid gap-2">
          <Label htmlFor="password">비밀번호</Label>
          <Input
            id="password"
            name="password"
            type="password"
            className="h-11"
            autoComplete={isSignup ? "new-password" : "current-password"}
            required
            maxLength={PASSWORD_MAX}
            aria-invalid={!!state.errors?.password}
            aria-describedby="password-note"
          />
          <FieldError
            id="password-note"
            error={state.errors?.password}
            hint={
              isSignup
                ? `${PASSWORD_MIN}자 이상. 비밀번호 찾기가 없으니 잊지 않게 보관하세요.`
                : undefined
            }
          />
        </div>
        {state.message && (
          <p role="alert" className="text-sm text-destructive">
            {state.message}
          </p>
        )}
        <SubmitButton className="h-11">{isSignup ? "가입하기" : "로그인"}</SubmitButton>
      </form>
      <p className="mt-6 text-sm text-muted-foreground">
        {isSignup ? "이미 계정이 있나요?" : "계정이 없나요?"}{" "}
        <Link
          href={`${isSignup ? "/login" : "/signup"}${query}`}
          className="font-medium text-primary underline underline-offset-4"
        >
          {isSignup ? "로그인" : "회원가입"}
        </Link>
      </p>
    </div>
  );
}
