"use client";

import { useActionState } from "react";
import { Field, inputClass, primaryButtonClass } from "@/components/form";
import { STAFF_ROLES } from "@/types/db";
import { createStaff, type StaffFormState } from "./actions";
import { CredentialsCard } from "./credentials-card";

export function CreateStaffForm() {
  const [state, action, pending] = useActionState<StaffFormState, FormData>(createStaff, {});
  const v = state.values;

  return (
    <div className="flex flex-col gap-4">
      {state.credentials && <CredentialsCard credentials={state.credentials} />}
      <form action={action} className="grid gap-4 sm:grid-cols-[1fr_1fr_auto_auto] sm:items-end">
        <Field label="Nombre">
          <input name="full_name" required defaultValue={v?.full_name} autoComplete="off" className={inputClass} />
        </Field>
        <Field label="Correo">
          <input
            name="email"
            type="email"
            required
            defaultValue={v?.email}
            autoComplete="off"
            className={inputClass}
          />
        </Field>
        <Field label="Rol">
          <select name="role" defaultValue={v?.role ?? "recepcion"} className={inputClass}>
            {STAFF_ROLES.map((r) => (
              <option key={r.value} value={r.value}>
                {r.label}
              </option>
            ))}
          </select>
        </Field>
        <button disabled={pending} className={primaryButtonClass}>
          {pending ? "Creando…" : "Crear cuenta"}
        </button>
      </form>
      {state.error && (
        <p role="alert" className="text-vencida">
          {state.error}
        </p>
      )}
    </div>
  );
}
