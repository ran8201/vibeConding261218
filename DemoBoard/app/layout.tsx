import type { Metadata } from "next";
import { Do_Hyeon, IBM_Plex_Sans_KR } from "next/font/google";
import { SiteHeader } from "@/components/site-header";
import "./globals.css";

const plex = IBM_Plex_Sans_KR({
  variable: "--font-plex",
  weight: ["400", "500", "600"],
  subsets: ["latin"],
});

const doHyeon = Do_Hyeon({
  variable: "--font-do-hyeon",
  weight: "400",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: { default: "DemoBoard", template: "%s | DemoBoard" },
  description: "아이디와 비밀번호만으로 쓰는 게시판",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" className={`${plex.variable} ${doHyeon.variable} antialiased`}>
      <body className="min-h-dvh">
        <SiteHeader />
        <main className="paper relative mx-auto -mt-14 mb-12 max-w-4xl bg-card px-4 pt-9 pb-8 sm:px-8">
          {children}
        </main>
      </body>
    </html>
  );
}
