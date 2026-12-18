# DemoBoard Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** 아이디·비밀번호 로그인이 있는 게시판 사이트.

**Architecture:** `lib/`의 데이터 함수는 DB 핸들을 인자로 받아 Next.js 없이 테스트한다. Server Action이 세션을 확인하고 이 함수를 호출한다. 화면은 서버 컴포넌트이고 폼만 클라이언트 컴포넌트다.

**Tech Stack:** Next.js App Router, TypeScript, Tailwind, shadcn/ui, node:sqlite, node:test

**Spec:** `docs/superpowers/specs/2026-12-18-demoboard-design.md`

## Global Constraints
- Node 24 이상. 길이 제한과 권한 규칙은 spec을 따른다.
- git 커밋은 사용자가 요청할 때만 한다.

## Review Focus
- 검색어의 `%`, `_`는 글자 그대로 검색한다.
- 범위를 벗어난 페이지 번호는 가장 가까운 페이지로 보낸다.
- 공백만 있는 제목·본문은 거절한다.
- 대소문자만 다른 아이디는 중복이다.
- 만료된 세션은 로그아웃 상태로 본다.

### Task 1: 프로젝트와 계정
**Files:** `lib/db.ts`, `lib/auth.ts`, `tests/auth.test.ts`

**Produces:** `openDatabase(path)`, `getDb()`, `register(db, id, pwd)`, `login(db, id, pwd)`, `createSession(db, userId, now?)`, `getSessionUser(db, token, now?)`, `deleteSession(db, token)`

- [ ] 실패하는 테스트: 아이디·비밀번호 규칙, 중복, 해시 저장, 로그인 성공·실패, 세션 만료·삭제
- [ ] 구현 후 `npm test` 통과

### Task 2: 글과 댓글
**Files:** `lib/board.ts`, `tests/board.test.ts`

**Produces:** `listPosts(db, {query, page})`, `getPost`, `createPost`, `updatePost`, `deletePost`, `addView`, `listComments`, `createComment`, `deleteComment`

- [ ] 실패하는 테스트: 목록·검색·페이지, 작성자만 수정·삭제, 댓글 수, 글 삭제 시 댓글 삭제
- [ ] 구현 후 `npm test` 통과

### Task 3: 화면
**Files:** `lib/session.ts`, `app/actions.ts`, `app/**/page.tsx`, `components/*`

- [ ] 목록, 보기, 글쓰기, 수정, 로그인, 회원가입 화면
- [ ] `npm test`, `npm run lint`, `npm run build` 통과
- [ ] 브라우저에서 가입, 글쓰기, 댓글, 수정, 삭제, 다른 계정의 권한, 모바일 화면 확인
