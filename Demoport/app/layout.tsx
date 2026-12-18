import type { Metadata } from "next";
import { Gothic_A1 } from "next/font/google";
import { profile } from "@/lib/profile";
import "./globals.css";

const gothicA1 = Gothic_A1({
  variable: "--font-gothic-a1",
  weight: ["400", "700", "900"],
  // 한글 글꼴은 조각 파일이 많아, 미리 받지 않고 화면에 쓰인 글자의 조각만 받습니다.
  preload: false,
});

const title = `${profile.name} | ${profile.title}`;
const description = profile.introduction.join(" ");

export const metadata: Metadata = {
  title,
  description,
  openGraph: { title, description, type: "profile", locale: "ko_KR" },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="ko"
      data-scroll-behavior="smooth"
      className={`${gothicA1.variable} antialiased`}
    >
      <body>{children}</body>
    </html>
  );
}
