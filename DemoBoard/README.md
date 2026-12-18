# DemoBoard

아이디와 비밀번호만으로 가입해서 쓰는 게시판입니다. Next.js, TypeScript, shadcn/ui, Neon PostgreSQL로 만들었습니다.

## 실행

Node.js 24 이상과 [Neon](https://neon.tech) 데이터베이스가 필요합니다.

1. `.env.example`을 `.env`로 복사하고 Neon 연결 문자열을 넣습니다.
2. 아래 명령을 실행합니다. `db:setup`은 테이블을 만드는 명령으로 처음 한 번만 필요합니다.

```bash
npm install
npm run db:setup
npm run dev
```

브라우저에서 http://localhost:3000 을 엽니다.

## 명령

- `npm test`: 로그인과 게시판 규칙 테스트 (메모리 DB를 쓰므로 Neon 데이터는 바뀌지 않음)
- `npm run lint`: 코드 검사
- `npm run build`, `npm start`: 운영용 빌드와 실행

## 데이터

글과 계정은 Neon 데이터베이스에 저장됩니다. `.env`에는 비밀번호가 들어 있으니 git에 올리지 마세요.
배포할 때는 호스팅 서비스의 환경 변수에 `DATABASE_URL`을 등록합니다.
