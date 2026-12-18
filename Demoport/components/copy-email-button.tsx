"use client";

import { useEffect, useState } from "react";

const messages = {
  idle: "",
  copied: "이메일 주소를 복사했습니다.",
  failed: "복사하지 못했습니다. 주소를 직접 선택해 복사해 주세요.",
};

export function CopyEmailButton({ email }: { email: string }) {
  const [status, setStatus] = useState<keyof typeof messages>("idle");

  useEffect(() => {
    if (status !== "copied") return;
    const timer = setTimeout(() => setStatus("idle"), 3000);
    return () => clearTimeout(timer);
  }, [status]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(email);
      setStatus("copied");
    } catch {
      setStatus("failed");
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={copy}
        className="min-h-11 cursor-pointer rounded-sm border-2 border-blue px-5 font-bold text-blue hover:bg-blue hover:text-white"
      >
        주소 복사
      </button>
      <p role="status" className="min-h-7 basis-full">
        {messages[status]}
      </p>
    </>
  );
}
