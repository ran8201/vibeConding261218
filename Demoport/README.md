# Demoport

류용재 프로필 웹사이트입니다. Next.js, TypeScript, Tailwind CSS로 만든 정적 사이트이며 요구사항은 [prd.md](prd.md)에 있습니다.

## 실행

Node.js 24 이상이 필요합니다.

```bash
npm install
npm run dev
```

브라우저에서 http://localhost:3001 을 엽니다.

## 내용 수정

이름, 소개, 전문 분야, 경력, 자격은 모두 `lib/profile.ts`에서 수정합니다.
경력과 자격이 모두 비어 있으면 해당 영역과 메뉴가 나타나지 않습니다.

## 명령

- `npm test`: 영역 표시 규칙 테스트
- `npm run lint`: 코드 검사
- `npm run build`: 배포용 파일을 `out/` 폴더에 생성
