# DemoBoard

아이디와 비밀번호만으로 가입해서 쓰는 게시판입니다. Next.js, TypeScript, shadcn/ui, SQLite로 만들었습니다.

## 실행

Node.js 24 이상이 필요합니다.

```bash
npm install
npm run dev
```

브라우저에서 http://localhost:3000 을 엽니다.

## 명령

- `npm test`: 로그인과 게시판 규칙 테스트
- `npm run lint`: 코드 검사
- `npm run build`, `npm start`: 운영용 빌드와 실행

## 데이터

글과 계정은 `data/demoboard.db`에 저장됩니다. 서버를 끄고 `data` 폴더를 지우면 처음 상태로 돌아갑니다.
파일에 저장하므로 Vercel 같은 서버리스 환경에 배포하려면 DB를 바꿔야 합니다.
