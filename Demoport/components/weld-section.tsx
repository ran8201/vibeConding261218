// 맞대기 용접부 단면. 비드는 실제 시공 순서(루트 → 채움 → 덮개)대로 나타납니다.
const passes = [
  "M583 352 Q600 336 617 352 L612 384 Q600 398 588 384 Z",
  "M562 304 Q600 280 638 304 L617 354 Q600 340 583 354 Z",
  "M539 250 Q572 226 612 248 L608 292 Q584 286 562 306 Z",
  "M606 250 Q634 228 661 250 L638 306 Q622 290 600 290 Z",
  "M514 194 Q548 168 590 190 L584 240 Q558 234 539 252 Z",
  "M582 192 Q626 166 686 194 L661 252 Q626 230 580 240 Z",
  "M478 128 Q510 96 556 112 L562 184 Q534 178 514 196 Z",
  "M644 112 Q690 96 722 128 L686 196 Q664 178 638 184 Z",
  "M548 116 Q600 82 654 116 L646 186 Q600 164 554 186 Z",
];

const heatTint = [
  { spread: 74, className: "fill-straw" },
  { spread: 52, className: "fill-bronze" },
  { spread: 33, className: "fill-violet" },
  { spread: 16, className: "fill-blue" },
];

export function WeldSection() {
  return (
    <svg
      viewBox="0 0 1200 420"
      preserveAspectRatio="xMidYMid slice"
      className="block h-56 w-full sm:h-80 lg:h-[26rem]"
      role="img"
      aria-label="여러 층으로 쌓은 맞대기 용접부의 단면 그림"
    >
      <rect x="-3000" y="120" width="7200" height="264" className="fill-plate" />
      {heatTint.map(({ spread, className }) => (
        <path
          key={spread}
          d={`M${480 - spread} 120 H${720 + spread} L${612 + spread * 0.7} 384 H${588 - spread * 0.7} Z`}
          className={className}
        />
      ))}
      <path d="M480 120 H720 L612 384 H588 Z" className="fill-weld" />
      {passes.map((d, index) => (
        <path
          key={d}
          d={d}
          className="weld-pass fill-weld stroke-ink"
          strokeWidth="2.5"
          strokeLinejoin="round"
          style={{ animationDelay: `${index * 110}ms` }}
        />
      ))}
    </svg>
  );
}
