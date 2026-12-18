import type { Metadata, Viewport } from "next";
import { Black_Han_Sans, Gothic_A1 } from "next/font/google";
import "./globals.css";

const blackHan = Black_Han_Sans({ variable: "--font-black-han", weight: "400", subsets: ["latin"] });
const gothic = Gothic_A1({ variable: "--font-gothic", weight: ["500", "700"], subsets: ["latin"] });

export const metadata: Metadata = {
  title: "제비호",
  description: "들과 강 위를 날며 싸우는 종스크롤 슈팅 게임",
};

export const viewport: Viewport = { themeColor: "#22356f" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" className={`${blackHan.variable} ${gothic.variable} antialiased`}>
      <body className="min-h-dvh">{children}</body>
    </html>
  );
}
