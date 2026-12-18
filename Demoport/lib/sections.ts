import type { Profile } from "./profile.ts";

export type Section = { id: string; label: string };

/** 내용이 있는 영역만 화면 순서대로 돌려줍니다. */
export function getSections(profile: Profile): Section[] {
  const sections = [
    { id: "about", label: "소개", visible: profile.introduction.length > 0 },
    { id: "fields", label: "전문 분야", visible: profile.fields.length > 0 },
    {
      id: "career",
      label: "경력과 자격",
      visible: profile.careers.length > 0 || profile.certificates.length > 0,
    },
    { id: "contact", label: "연락처", visible: true },
  ];
  return sections
    .filter((section) => section.visible)
    .map(({ id, label }) => ({ id, label }));
}
