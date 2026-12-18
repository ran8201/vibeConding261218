# 제비호 (game01)

제비우스 방식의 종스크롤 슈팅 게임입니다. Next.js, TypeScript, shadcn/ui, Canvas로 만들었고 그림과 소리는 모두 코드로 생성합니다.

## 실행

Node.js 24 이상이 필요합니다.

```bash
npm install
npm run dev
```

브라우저에서 http://localhost:3002 를 엽니다.

## 조작

- 이동: 방향키 또는 WASD
- 기총(공중의 적): Z 또는 Space
- 박씨 투하(지상 목표): X
- 일시정지: P 또는 Esc
- 터치: 화면을 끌면 이동하며 자동으로 쏘고, 아래 단추로 박씨를 떨어뜨립니다.

## 규칙

- 기총은 공중의 적에게만, 박씨는 지상 목표에만 통합니다.
- 딱정벌레는 부술 수 없으니 피해야 합니다.
- 빈 땅에서 조준점이 붉어지면 숨은 둥지(2,000점)가 있습니다.
- 구역 끝의 거미 요새는 가운데 핵을 박씨로 부숴야 지나갑니다.
- 20,000점, 이후 50,000점마다 기체를 하나 더 받습니다.

## 구조

- `lib/game/engine.ts`: 게임 규칙 (1/60초 단위, 브라우저와 무관)
- `lib/game/terrain.ts`: 지형 생성
- `lib/game/render.ts`, `sprites.ts`: 화면 그리기
- `lib/game/audio.ts`: 효과음
- `lib/game/session.ts`: 입력과 게임 루프
- `components/game-screen.tsx`: 점수판, 단추, 안내 화면

`npm test`는 게임 규칙을, `npm run lint`는 코드를 검사합니다.
