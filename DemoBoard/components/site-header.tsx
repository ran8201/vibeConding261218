import Link from "next/link";
import { logoutAction } from "@/app/actions";
import { Button } from "@/components/ui/button";
import { getCurrentUser } from "@/lib/session";

const onFelt = "text-white hover:bg-white/15 hover:text-white";

export async function SiteHeader() {
  const user = await getCurrentUser();
  return (
    <header className="bg-felt pb-20 text-white">
      <div className="mx-auto flex max-w-4xl items-center justify-between gap-4 px-4 py-5">
        <Link href="/" className="font-heading text-3xl leading-none">
          DemoBoard
        </Link>
        <nav className="flex min-w-0 items-center gap-1" aria-label="계정">
          {user ? (
            <>
              <span className="truncate px-2 text-sm font-medium">{user.username}</span>
              <form action={logoutAction}>
                <Button type="submit" variant="ghost" size="lg" className={onFelt}>
                  로그아웃
                </Button>
              </form>
            </>
          ) : (
            <>
              <Button asChild variant="ghost" size="lg" className={onFelt}>
                <Link href="/login">로그인</Link>
              </Button>
              <Button asChild variant="ghost" size="lg" className={onFelt}>
                <Link href="/signup">회원가입</Link>
              </Button>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
