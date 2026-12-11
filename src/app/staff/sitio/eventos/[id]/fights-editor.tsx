"use client";

import { useActionState } from "react";
import { inputClass, primaryButtonClass, secondaryButtonClass } from "@/components/form";
import { FIGHT_RESULTS, type FightRow } from "@/types/db";
import { addFight, deleteFight, updateFight, type SiteFormState } from "../../actions";
import { DeleteButton, ErrorNote } from "../../ui";

const small = `${inputClass} py-2 text-sm`;

function FightFields({ fight, values }: { fight?: FightRow; values?: Record<string, string> }) {
  const val = (k: keyof FightRow) => values?.[k] ?? (fight?.[k] as string | null) ?? "";
  return (
    <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
      <input name="fighter" defaultValue={val("fighter")} required maxLength={120} placeholder="Peleador del gym" aria-label="Peleador del gym" className={small} />
      <input name="opponent" defaultValue={val("opponent")} maxLength={120} placeholder="Rival (y su equipo)" aria-label="Rival" className={small} />
      <input name="discipline" defaultValue={val("discipline")} maxLength={60} placeholder="Disciplina (MMA, Box…)" aria-label="Disciplina" className={small} list="disciplines" />
      <input name="weight_class" defaultValue={val("weight_class")} maxLength={60} placeholder="Peso (p. ej. 70 kg)" aria-label="Peso" className={small} />
      <select name="result" defaultValue={val("result") || "pendiente"} aria-label="Resultado" className={small}>
        {FIGHT_RESULTS.map((r) => (
          <option key={r.value} value={r.value}>
            {r.label}
          </option>
        ))}
      </select>
      <input name="method" defaultValue={val("method")} maxLength={120} placeholder="Método (p. ej. KO, 1er round)" aria-label="Método" className={small} />
    </div>
  );
}

function FightItem({ fight }: { fight: FightRow }) {
  const [state, action, pending] = useActionState<SiteFormState, FormData>(updateFight, {});
  return (
    <li className="flex flex-col gap-2 px-4 py-3">
      <form action={action} className="flex flex-col gap-2">
        <input type="hidden" name="fight_id" value={fight.id} />
        <FightFields fight={fight} values={state.values} />
        <div className="flex flex-wrap items-center gap-3">
          <button disabled={pending} className={`${secondaryButtonClass} py-1.5 text-sm`}>
            {pending ? "Guardando…" : "Guardar"}
          </button>
          {state.saved && !pending && <span className="text-sm text-vigente">Guardado</span>}
          <ErrorNote error={state.error} />
          <DeleteButton
            action={() => deleteFight(fight.id)}
            confirmText={`¿Quitar la pelea de ${fight.fighter}?`}
            className="ml-auto"
          >
            Quitar
          </DeleteButton>
        </div>
      </form>
    </li>
  );
}

export function FightsEditor({ eventId, fights }: { eventId: string; fights: FightRow[] }) {
  const [state, action, pending] = useActionState<SiteFormState, FormData>(addFight, {});
  return (
    <div className="flex flex-col gap-3">
      <datalist id="disciplines">
        {["MMA", "Box", "Muay Thai", "Kickboxing", "Jiu-Jitsu", "Grappling", "Lucha"].map((d) => (
          <option key={d} value={d} />
        ))}
      </datalist>
      {fights.length > 0 && (
        <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
          {fights.map((f) => (
            <FightItem key={f.id} fight={f} />
          ))}
        </ul>
      )}
      <form action={action} className="flex flex-col gap-2 rounded-2xl border border-dashed border-line p-4">
        <input type="hidden" name="event_id" value={eventId} />
        <p className="text-sm font-semibold text-muted">Agregar pelea</p>
        <FightFields values={state.error ? state.values : undefined} />
        <ErrorNote error={state.error} />
        <button disabled={pending} className={`${primaryButtonClass} self-start py-2 text-sm`}>
          {pending ? "Agregando…" : "Agregar pelea"}
        </button>
      </form>
      <p className="text-sm text-muted">
        Después del evento, cambia el resultado de cada pelea para que aparezca en “Resultados”.
      </p>
    </div>
  );
}
