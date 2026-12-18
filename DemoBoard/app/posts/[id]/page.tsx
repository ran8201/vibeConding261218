import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { deleteCommentAction, deletePostAction } from "@/app/actions";
import { CommentForm } from "@/components/comment-form";
import { DeleteButton } from "@/components/delete-button";
import { Button } from "@/components/ui/button";
import { ViewCounter } from "@/components/view-counter";
import { getPost, listComments } from "@/lib/board";
import { getDb } from "@/lib/db";
import { formatFull } from "@/lib/format";
import { parseId } from "@/lib/params";
import { getCurrentUser } from "@/lib/session";

type Props = PageProps<"/posts/[id]">;

// 제목(metadata)과 본문이 같은 글을 쓰므로 요청마다 한 번만 조회한다.
const loadPost = cache(async (param: string) => {
  const id = parseId(param);
  return id ? getPost(getDb(), id) : null;
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const post = await loadPost((await params).id);
  return { title: post?.title ?? "글을 찾을 수 없음" };
}

export default async function PostPage({ params }: Props) {
  const post = await loadPost((await params).id);
  if (!post) notFound();
  const [user, comments] = await Promise.all([
    getCurrentUser(),
    listComments(getDb(), post.id),
  ]);

  return (
    <>
      <ViewCounter postId={post.id} />
      <article>
        <h1 className="text-2xl leading-snug font-semibold wrap-anywhere">{post.title}</h1>
        <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 border-b pb-5 text-sm text-muted-foreground">
          <span className="font-medium text-foreground">{post.author}</span>
          <span>{formatFull(post.createdAt)}</span>
          {post.updatedAt && <span>수정 {formatFull(post.updatedAt)}</span>}
          <span>조회 {post.views}</span>
        </div>
        <div className="min-h-40 max-w-prose py-7 text-base leading-7 wrap-anywhere whitespace-pre-wrap">
          {post.content}
        </div>
      </article>

      <div className="flex gap-2">
        <Button asChild variant="outline" size="lg" className="mr-auto">
          <Link href="/">목록</Link>
        </Button>
        {user?.id === post.userId && (
          <>
            <Button asChild variant="outline" size="lg">
              <Link href={`/posts/${post.id}/edit`}>수정</Link>
            </Button>
            <DeleteButton
              id={post.id}
              action={deletePostAction}
              title="이 글을 삭제할까요?"
              description="글과 댓글이 모두 삭제되며 되돌릴 수 없습니다."
            />
          </>
        )}
      </div>

      <section className="mt-10 border-t pt-7" aria-labelledby="comments">
        <h2 id="comments" className="text-lg font-semibold">
          댓글 {comments.length}
        </h2>
        {comments.length > 0 && (
          <ul className="mt-3 divide-y">
            {comments.map((comment) => (
              <li key={comment.id} className="py-4">
                <div className="flex min-h-7 flex-wrap items-center gap-x-3 text-sm">
                  <span className="font-medium">{comment.author}</span>
                  <span className="text-muted-foreground">{formatFull(comment.createdAt)}</span>
                  {user?.id === comment.userId && (
                    <span className="ml-auto">
                      <DeleteButton
                        id={comment.id}
                        action={deleteCommentAction}
                        title="이 댓글을 삭제할까요?"
                        description="삭제한 댓글은 되돌릴 수 없습니다."
                        size="sm"
                      />
                    </span>
                  )}
                </div>
                <p className="mt-1 max-w-prose leading-7 wrap-anywhere whitespace-pre-wrap">
                  {comment.content}
                </p>
              </li>
            ))}
          </ul>
        )}
        {user ? (
          <CommentForm postId={post.id} />
        ) : (
          <p className="mt-5 text-sm text-muted-foreground">
            <Link
              href={`/login?next=/posts/${post.id}`}
              className="font-medium text-primary underline underline-offset-4"
            >
              로그인
            </Link>
            하면 댓글을 쓸 수 있습니다.
          </p>
        )}
      </section>
    </>
  );
}
