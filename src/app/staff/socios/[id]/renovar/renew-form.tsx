"use client";

import { useActionState, useState } from "react";
import { Field, inputClass, primaryButtonClass } from "@/components/form";
import { formatDate, periodEnd } from "@/lib/format";
import { PAYMENT_METHODS } from "@/types/db";
import { renewMembership, type FormState } from "../../../actions";

export function RenewForm({
  memberId,
  checkinId,
  suggestedStart,
  suggestedAmount,
}: {
  memberId: string;
  checkinId: string | null;
  suggestedStart: string;
  suggestedAmount: number | null;
}) {
  const [state, formAction, pending] = useActionState<FormState, FormData>(renewMembership, {});
  // Tras un error, conservar lo que se escribió (React limpia el formulario al enviarlo).
  const v = state.values;
  const [start, setStart] = useState(suggestedStart);
  const validStart = /^\d{4}-\d{2}-\d{2}$/.test(start);

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <input type="hidden" name="member_id" value={memberId} />
      {checkinId && <input type="hidden" name="checkin_id" value={checkinId} />}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Monto (MXN)">
          <input
            name="amount"
            type="number"
            inputMode="decimal"
            min={0}
            step="0.01"
            required
            defaultValue={v?.amount ?? suggestedAmount ?? undefined}
            className={inputClass}
          />
        </Field>
        <Field label="Método de pago">
          <select name="payment_method" required defaultValue={v?.payment_method ?? "efectivo"} className={inputClass}>
            {PAYMENT_METHODS.map((m) => (
              <option key={m.value} value={m.value}>
                {m.label}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Inicia" hint="Sugerida según la regla de renovación.">
          <input
            name="start_date"
            type="date"
            required
            value={start}
            onChange={(e) => setStart(e.target.value)}
            className={inputClass}
          />
        </Field>
        <div className="flex flex-col gap-1.5">
          <span className="text-sm font-semibold text-muted">Vence</span>
          <p className="py-2.5 text-lg font-bold">
            {validStart ? formatDate(periodEnd(start)) : "—"}
          </p>
        </div>
      </div>
      <Field label="Notas" hint="Opcional. Ej. folio de transferencia.">
        <input
          name="notes"
          defaultValue={v?.notes}
          autoComplete="off"
          maxLength={200}
          className={inputClass}
        />
      </Field>

      {state.error && (
        <p role="alert" className="text-vencida">
          {state.error}
        </p>
      )}
      <button disabled={pending} className={`${primaryButtonClass} self-start`}>
        {pending ? "Guardando…" : checkinId ? "Registrar pago y dejar pasar" : "Registrar pago"}
      </button>
    </form>
  );
}
