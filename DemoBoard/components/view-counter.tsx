"use client";

import { useEffect, useRef } from "react";
import { addViewAction } from "@/app/actions";

/** 링크 미리 불러오기가 조회로 잡히지 않도록 글이 실제로 열렸을 때만 센다. */
export function ViewCounter({ postId }: { postId: number }) {
  const counted = useRef<number | null>(null);
  useEffect(() => {
    if (counted.current === postId) return;
    counted.current = postId;
    void addViewAction(postId);
  }, [postId]);
  return null;
}
