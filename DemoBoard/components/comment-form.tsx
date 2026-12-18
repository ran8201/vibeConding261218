"use client";

import { useActionState } from "react";
import { type CommentState, createCommentAction } from "@/app/actions";
import { FieldError } from "@/components/field-error";
import { SubmitButton } from "@/components/submit-button";
import { Textarea } from "@/components/ui/textarea";
import { COMMENT_MAX } from "@/lib/limits";

export function CommentForm({ postId }: { postId: number }) {
  const [state, action] = useActionState<CommentState, FormData>(createCommentAction, {});

  return (
    <form action={action} className="mt-6 grid gap-3">
      <input type="hidden" name="postId" value={postId} />
      <Textarea
        name="content"
        aria-label="댓글"
        placeholder="댓글을 입력하세요"
        className="min-h-24"
        defaultValue={state.content}
        required
        maxLength={COMMENT_MAX}
        aria-invalid={!!state.error}
        aria-describedby="comment-note"
      />
      <FieldError id="comment-note" error={state.error} />
      <SubmitButton className="justify-self-end">댓글 등록</SubmitButton>
    </form>
  );
}
