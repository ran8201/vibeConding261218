import type { Metadata } from "next";
import { PostForm } from "@/components/post-form";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = { title: "글쓰기" };

export default async function WritePage() {
  await requireUser("/write");
  return (
    <>
      <h1 className="font-heading text-3xl">글쓰기</h1>
      <PostForm />
    </>
  );
}
