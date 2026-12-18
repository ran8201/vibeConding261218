// 사이트에 보이는 프로필 내용은 모두 이 파일에서 수정합니다.

export type Career = { period: string; organization: string; role: string };
export type Certificate = { name: string; year?: string };
export type Field = { name: string; description: string };

export type Profile = {
  name: string;
  organization: string;
  title: string;
  email: string;
  introduction: string[];
  fields: Field[];
  careers: Career[];
  certificates: Certificate[];
};

export const profile: Profile = {
  name: "류용재",
  organization: "KR",
  title: "용접 기술 승인, 3자검사원",
  email: "ran8201@gmail.com",
  introduction: [
    "KR에서 근무하는 류용재입니다.",
    "용접 기술 승인과 3자검사를 주 분야로 일하고 있습니다.",
  ],
  fields: [
    {
      name: "용접 기술 승인",
      description:
        "용접 절차와 관련 기술 자료가 적용 규격과 요구사항에 맞는지 검토하고 승인합니다.",
    },
    {
      name: "3자검사",
      description:
        "제조자와 구매자로부터 독립된 위치에서 제품과 공정이 요구사항에 맞는지 확인합니다.",
    },
  ],
  // 비어 있으면 경력·자격 영역과 메뉴가 나타나지 않습니다.
  // 예: { period: "0000.00 - 현재", organization: "회사명", role: "담당 업무" }
  careers: [],
  // 예: { name: "자격증 이름", year: "0000" }
  certificates: [],
};
