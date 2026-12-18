import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { PostForm } from "@/components/post-form";
import { getPost } from "@/lib/board";
import { getDb } from "@/lib/db";
import { parseId } from "@/lib/params";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = { title: "글 수정" };

export default async function EditPage({ params }: PageProps<"/posts/[id]/edit">) {
  const id = parseId((await params).id);
  const post = id && (await getPost(getDb(), id));
  if (!post) notFound();
  const user = await requireUser(`/posts/${post.id}/edit`);
  if (user.id !== post.userId) redirect(`/posts/${post.id}`);
  return (
    <>
      <h1 className="font-heading text-3xl">글 수정</h1>
      <PostForm post={{ id: post.id, title: post.title, content: post.content }} />
    </>
  );
}
