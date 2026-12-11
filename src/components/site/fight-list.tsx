import { FIGHT_RESULTS, type FightRow } from "@/types/db";

const RESULT_STYLE: Record<FightRow["result"], string> = {
  pendiente: "bg-surface-raised text-muted",
  victoria: "bg-vigente/15 text-vigente",
  derrota: "bg-vencida/15 text-vencida",
  empate: "bg-por-vencer/15 text-por-vencer",
  sin_decision: "bg-surface-raised text-muted",
};

export function FightList({ fights }: { fights: FightRow[] }) {
  if (fights.length === 0) return null;
  return (
    <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
      {fights.map((f) => (
        <li key={f.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3">
          <div className="min-w-0 flex-1">
            <p className="font-bold">
              <span className="text-brand">{f.fighter}</span>
              {f.opponent && (
                <>
                  <span className="px-2 text-sm font-normal text-muted">vs.</span>
                  {f.opponent}
                </>
              )}
            </p>
            {(f.discipline || f.weight_class) && (
              <p className="text-sm text-muted">{[f.discipline, f.weight_class].filter(Boolean).join(" · ")}</p>
            )}
          </div>
          <span className={`rounded-full px-2.5 py-0.5 text-sm font-semibold ${RESULT_STYLE[f.result]}`}>
            {FIGHT_RESULTS.find((r) => r.value === f.result)?.label}
            {f.method && f.result !== "pendiente" && <span className="font-normal"> · {f.method}</span>}
          </span>
        </li>
      ))}
    </ul>
  );
}
