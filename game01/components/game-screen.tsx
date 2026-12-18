"use client";

import { Pause, Play, Volume2, VolumeX } from "lucide-react";
import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { ControlsGuide } from "@/components/controls-guide";
import { Button } from "@/components/ui/button";
import { getHighScore, saveHighScore, subscribeHighScore } from "@/lib/game/high-score";
import { MAX_BOMB, MAX_SHIELD, MAX_SHOT } from "@/lib/game/engine";
import { INITIAL_HUD, createSession, type Session } from "@/lib/game/session";
import { areaName } from "@/lib/game/terrain";

const points = (value: number) => value.toLocaleString("ko-KR");

export function GameScreen() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sessionRef = useRef<Session | null>(null);
  const [hud, setHud] = useState(INITIAL_HUD);
  const [muted, setMuted] = useState(false);
  const highScore = useSyncExternalStore(subscribeHighScore, getHighScore, () => 0);
  const { phase } = hud;

  useEffect(() => {
    const session = createSession(canvasRef.current!, (next) => {
      setHud(next);
      if (next.phase === "over") saveHighScore(next.score);
    });
    sessionRef.current = session;
    return () => session.destroy();
  }, []);

  function toggleMuted() {
    sessionRef.current?.setMuted(!muted);
    setMuted(!muted);
  }

  const start = () => sessionRef.current?.start();
  const resume = () => sessionRef.current?.resume();

  return (
    <main className="mx-auto flex min-h-dvh max-w-7xl items-center justify-center gap-12 xl:px-8">
      <section className="hidden w-80 shrink-0 xl:block">
        <h1 className="font-heading text-8xl leading-none">제비호</h1>
        <p className="mt-5 mb-8 leading-relaxed break-keep text-muted-foreground">
          하늘의 기계 곤충은 기총으로 쏘고, 땅의 포탑과 벌집은 조준점에 맞춰 박씨를 떨어뜨리세요. 아무것도 없는 땅에서
          조준점이 붉어지면 숨은 둥지가 있습니다. 적을 부수다 보면 떨어지는 아이템으로 기총과 박씨를 강화하고 방패를
          얻으세요.
        </p>
        <ControlsGuide />
      </section>

      <div className="w-full max-w-[min(50rem,calc((100dvh-6.5rem)*4/3))] any-pointer-coarse:max-w-[min(50rem,calc((100dvh-9.5rem)*4/3))]">
        <header className="flex h-14 items-center gap-4 px-3 tabular-nums">
          <div className="font-heading text-2xl" aria-label={`점수 ${hud.score}`}>
            {points(hud.score)}
          </div>
          <div className="min-w-0 truncate text-sm text-muted-foreground">
            최고 {points(Math.max(highScore, hud.score))}
          </div>
          <div className="ml-auto flex items-center gap-1">
            <Button
              variant="ghost"
              size="icon-lg"
              onClick={toggleMuted}
              aria-label={muted ? "소리 켜기" : "소리 끄기"}
            >
              {muted ? <VolumeX /> : <Volume2 />}
            </Button>
            <Button
              variant="ghost"
              size="icon-lg"
              disabled={phase !== "playing" && phase !== "paused"}
              onClick={() => (phase === "paused" ? resume() : sessionRef.current?.pause())}
              aria-label={phase === "paused" ? "계속하기" : "일시정지"}
            >
              {phase === "paused" ? <Play /> : <Pause />}
            </Button>
          </div>
        </header>

        <div className="relative aspect-[4/3] overflow-hidden bg-card">
          <canvas
            ref={canvasRef}
            aria-label="제비호 게임 화면"
            className="block size-full touch-none select-none [image-rendering:pixelated]"
          />

          {phase === "ready" && (
            <Overlay>
              <p className="font-heading text-6xl sm:text-7xl xl:hidden">제비호</p>
              <p className="hidden max-w-64 text-sm leading-relaxed break-keep any-pointer-coarse:block xl:hidden">
                화면을 끌면 이동하며 기총을 쏩니다. 땅의 목표는 박씨로 부수세요.
              </p>
              <div className="hidden text-left sm:block any-pointer-coarse:hidden xl:hidden">
                <ControlsGuide />
              </div>
              <Button size="lg" className="h-12 px-8 text-lg" onClick={start}>
                출격하기
              </Button>
            </Overlay>
          )}
          {phase === "paused" && (
            <Overlay>
              <p className="font-heading text-5xl">일시정지</p>
              <Button size="lg" className="h-12 px-8 text-lg" onClick={resume}>
                계속하기
              </Button>
            </Overlay>
          )}
          {phase === "over" && (
            <Overlay>
              <p className="font-heading text-5xl">게임 오버</p>
              <p className="text-lg break-keep">
                {areaName(hud.area)}까지 날아 {points(hud.score)}점을 얻었습니다.
                {hud.score > 0 && hud.score >= highScore && <span className="block">최고 기록입니다!</span>}
              </p>
              <Button size="lg" className="h-12 px-8 text-lg" onClick={start}>
                다시 출격하기
              </Button>
            </Overlay>
          )}
        </div>

        <footer className="flex min-h-12 items-center justify-between gap-4 px-3 py-3 max-md:min-h-24 any-pointer-coarse:min-h-24">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-sm">
            <p>
              <span className="text-muted-foreground">{hud.area + 1}구역</span> {areaName(hud.area)}
            </p>
            <p>
              <span className="text-muted-foreground">남은 기체</span> {hud.lives}
            </p>
            <Gauge name="기총" value={hud.shot} max={MAX_SHOT} color="bg-primary" />
            <Gauge name="박씨" value={hud.bomb} max={MAX_BOMB} color="bg-[#58ad74]" />
            <Gauge name="방패" value={hud.shield} max={MAX_SHIELD} color="bg-[#7fb4ff]" />
            {hud.boss && <strong className="text-destructive">거미 요새 접근</strong>}
          </div>
          <Button
            className="hidden h-16 touch-none px-7 text-base select-none max-md:inline-flex any-pointer-coarse:inline-flex"
            disabled={phase !== "playing"}
            onPointerDown={() => sessionRef.current?.setBomb(true)}
            onPointerUp={() => sessionRef.current?.setBomb(false)}
            onPointerCancel={() => sessionRef.current?.setBomb(false)}
            onPointerLeave={() => sessionRef.current?.setBomb(false)}
            onContextMenu={(event) => event.preventDefault()}
          >
            박씨 투하
          </Button>
        </footer>
      </div>
    </main>
  );
}

function Overlay({ children }: { children: ReactNode }) {
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center gap-5 bg-card/70 p-4 text-center">
      {children}
    </div>
  );
}

function Gauge({ name, value, max, color }: { name: string; value: number; max: number; color: string }) {
  return (
    <p className="flex items-center gap-1.5" aria-label={`${name} ${max}단계 중 ${value}단계`}>
      <span className="text-muted-foreground">{name}</span>
      <span className="flex gap-0.5" aria-hidden>
        {Array.from({ length: max }, (_, i) => (
          <span key={i} className={`h-3 w-2 ${i < value ? color : "bg-muted"}`} />
        ))}
      </span>
    </p>
  );
}
