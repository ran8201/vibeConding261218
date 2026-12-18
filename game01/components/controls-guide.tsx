import { Kbd } from "@/components/ui/kbd";

const KEYS = [
  { action: "이동", keys: ["←", "↑", "↓", "→"] },
  { action: "기총 (공중)", keys: ["Z", "Space"] },
  { action: "박씨 투하 (지상)", keys: ["X"] },
  { action: "일시정지", keys: ["P", "Esc"] },
];

export function ControlsGuide() {
  return (
    <dl className="grid grid-cols-[auto_1fr] items-center gap-x-6 gap-y-3 text-sm">
      {KEYS.map(({ action, keys }) => (
        <div key={action} className="contents">
          <dt className="text-muted-foreground">{action}</dt>
          <dd className="flex gap-1">
            {keys.map((key) => (
              <Kbd key={key} className="bg-secondary text-secondary-foreground">
                {key}
              </Kbd>
            ))}
          </dd>
        </div>
      ))}
    </dl>
  );
}
