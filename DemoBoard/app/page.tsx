import Form from "next/form";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { listPosts } from "@/lib/board";
import { getDb } from "@/lib/db";
import { formatShort } from "@/lib/format";

function listUrl(query: string, page: number) {
  const params = new URLSearchParams();
  if (query) params.set("q", query);
  if (page > 1) params.set("page", String(page));
  const search = params.toString();
  return search ? `/?${search}` : "/";
}

export default async function Home({ searchParams }: PageProps<"/">) {
  const params = await searchParams;
  const query = typeof params.q === "string" ? params.q.replaceAll("\0", "").trim().slice(0, 100) : "";
  const { posts, total, page, pageCount } = await listPosts(getDb(), {
    query,
    page: Number(params.page),
  });
  const firstPage = Math.max(1, Math.min(page - 2, pageCount - 4));
  const pages = Array.from(
    { length: Math.min(5, pageCount) },
    (_, index) => firstPage + index,
  );

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-heading text-3xl">{query ? "검색 결과" : "전체 글"}</h1>
          <p className="mt-1 text-sm break-all text-muted-foreground">
            {query ? `‘${query}’ 검색 결과 ${total}개` : `글 ${total}개`}
          </p>
        </div>
        <Button asChild size="lg">
          <Link href="/write">글쓰기</Link>
        </Button>
      </div>

      {posts.length > 0 ? (
        <Table className="mt-6 table-fixed">
          <TableHeader>
            <TableRow>
              <TableHead className="hidden w-16 text-center sm:table-cell">번호</TableHead>
              <TableHead>제목</TableHead>
              <TableHead className="hidden w-36 sm:table-cell">작성자</TableHead>
              <TableHead className="hidden w-28 sm:table-cell">작성일</TableHead>
              <TableHead className="hidden w-16 text-right sm:table-cell">조회</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {posts.map((post) => (
              <TableRow key={post.id}>
                <TableCell className="hidden text-center text-muted-foreground tabular-nums sm:table-cell">
                  {post.id}
                </TableCell>
                <TableCell className="py-3">
                  <div className="flex gap-2">
                    <Link
                      href={`/posts/${post.id}`}
                      className="truncate text-base font-medium underline-offset-4 hover:underline"
                    >
                      {post.title}
                    </Link>
                    {post.commentCount > 0 && (
                      <span
                        className="shrink-0 self-center text-sm font-medium text-primary tabular-nums"
                        title={`댓글 ${post.commentCount}개`}
                      >
                        [{post.commentCount}]
                      </span>
                    )}
                  </div>
                  <div className="mt-1 flex gap-3 text-sm text-muted-foreground sm:hidden">
                    <span className="truncate">{post.author}</span>
                    <span>{formatShort(post.createdAt)}</span>
                    <span>조회 {post.views}</span>
                  </div>
                </TableCell>
                <TableCell className="hidden truncate sm:table-cell">{post.author}</TableCell>
                <TableCell className="hidden text-muted-foreground tabular-nums sm:table-cell">
                  {formatShort(post.createdAt)}
                </TableCell>
                <TableCell className="hidden text-right text-muted-foreground tabular-nums sm:table-cell">
                  {post.views}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      ) : (
        <div className="mt-6 border-y py-16 text-center text-muted-foreground">
          {query
            ? "맞는 글이 없습니다. 다른 검색어로 찾아보세요."
            : "아직 글이 없습니다. 첫 글을 남겨 보세요."}
        </div>
      )}

      {pageCount > 1 && (
        <nav className="mt-6 flex justify-center gap-1" aria-label="페이지">
          {page > 1 && (
            <Button asChild variant="ghost" size="lg">
              <Link href={listUrl(query, page - 1)}>이전</Link>
            </Button>
          )}
          {pages.map((number) => (
            <Button
              key={number}
              asChild
              variant={number === page ? "default" : "ghost"}
              size="icon-lg"
            >
              <Link
                href={listUrl(query, number)}
                aria-label={`${number}페이지`}
                aria-current={number === page ? "page" : undefined}
              >
                {number}
              </Link>
            </Button>
          ))}
          {page < pageCount && (
            <Button asChild variant="ghost" size="lg">
              <Link href={listUrl(query, page + 1)}>다음</Link>
            </Button>
          )}
        </nav>
      )}

      <Form action="/" role="search" className="mx-auto mt-8 flex max-w-md gap-2">
        <Input
          key={query}
          name="q"
          type="search"
          aria-label="검색어"
          placeholder="제목이나 본문 검색"
          defaultValue={query}
          maxLength={100}
          className="h-9"
        />
        <Button type="submit" variant="outline" size="lg">
          검색
        </Button>
        {query && (
          <Button asChild variant="ghost" size="lg">
            <Link href="/">전체 글 보기</Link>
          </Button>
        )}
      </Form>
    </>
  );
}
