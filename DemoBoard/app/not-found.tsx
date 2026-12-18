import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="py-12 text-center">
      <h1 className="font-heading text-3xl">페이지를 찾을 수 없습니다</h1>
      <p className="mt-2 text-muted-foreground">글이 삭제되었거나 주소가 잘못되었습니다.</p>
      <Button asChild size="lg" className="mt-6">
        <Link href="/">글 목록으로</Link>
      </Button>
    </div>
  );
}
