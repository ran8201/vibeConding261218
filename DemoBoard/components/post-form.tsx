"use client";

import Link from "next/link";
import { useActionState } from "react";
import { type PostState, savePostAction } from "@/app/actions";
import { FieldError } from "@/components/field-error";
import { SubmitButton } from "@/components/submit-button";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { CONTENT_MAX, TITLE_MAX } from "@/lib/limits";

export function PostForm({
  post,
}: {
  post?: { id: number; title: string; content: string };
}) {
  const [state, action] = useActionState<PostState, FormData>(savePostAction, {
    title: post?.title,
    content: post?.content,
  });

  return (
    <form action={action} className="mt-6 grid gap-5">
      {post && <input type="hidden" name="id" value={post.id} />}
      <div className="grid gap-2">
        <Label htmlFor="title">제목</Label>
        <Input
          id="title"
          name="title"
          className="h-11"
          defaultValue={state.title}
          required
          maxLength={TITLE_MAX}
          aria-invalid={!!state.errors?.title}
          aria-describedby="title-note"
        />
        <FieldError id="title-note" error={state.errors?.title} />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="content">본문</Label>
        <Textarea
          id="content"
          name="content"
          className="min-h-72 leading-7"
          defaultValue={state.content}
          required
          maxLength={CONTENT_MAX}
          aria-invalid={!!state.errors?.content}
          aria-describedby="content-note"
        />
        <FieldError id="content-note" error={state.errors?.content} />
      </div>
      {state.message && (
        <p role="alert" className="text-sm text-destructive">
          {state.message}
        </p>
      )}
      <div className="flex justify-end gap-2">
        <Button asChild variant="outline" size="lg">
          <Link href={post ? `/posts/${post.id}` : "/"}>취소</Link>
        </Button>
        <SubmitButton>{post ? "수정하기" : "등록하기"}</SubmitButton>
      </div>
    </form>
  );
}
