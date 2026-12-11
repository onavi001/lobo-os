"use client";

import { useActionState } from "react";
import { Field, inputClass, primaryButtonClass } from "@/components/form";
import type { MemberStatusRow } from "@/types/db";
import { createMember, updateMember, type FormState } from "../actions";

export function MemberForm({ member }: { member?: MemberStatusRow }) {
  const [state, formAction, pending] = useActionState<FormState, FormData>(
    member ? updateMember : createMember,
    {},
  );
  // Tras un error, conservar lo que se escribió (React limpia el formulario al enviarlo).
  const v = state.values;

  return (
    <form action={formAction} className="flex flex-col gap-4">
      {member && <input type="hidden" name="member_id" value={member.id} />}
      <Field label="Nombre completo">
        <input
          name="full_name"
          defaultValue={v?.full_name ?? member?.full_name}
          required
          autoComplete="off"
          className={inputClass}
        />
      </Field>
      <Field label="Teléfono (WhatsApp)" hint="10 dígitos. Opcional.">
        <input
          name="phone"
          type="tel"
          inputMode="tel"
          defaultValue={v?.phone ?? member?.phone ?? ""}
          autoComplete="off"
          className={inputClass}
        />
      </Field>

      <Field label="Correo" hint="Opcional. Para enviarle recordatorios.">
        <input
          name="email"
          type="email"
          defaultValue={v?.email ?? member?.email ?? ""}
          autoComplete="off"
          className={inputClass}
        />
      </Field>

      {member ? (
        <>
          <Field label="Código de socio" hint="4 a 12 letras o números. Cambiarlo invalida su QR anterior.">
            <input
              name="member_code"
              defaultValue={v?.member_code ?? member.member_code}
              required
              autoComplete="off"
              className={`${inputClass} font-mono uppercase`}
            />
          </Field>
          <label className="flex items-center gap-3">
            <input
              type="checkbox"
              name="active"
              defaultChecked={v ? v.active === "on" : member.active}
              className="size-5 accent-brand"
            />
            <span>Socio activo</span>
          </label>
        </>
      ) : (
        <p className="text-sm text-muted">
          El código de socio se genera automáticamente al guardar.
        </p>
      )}

      {state.error && (
        <p role="alert" className="text-vencida">
          {state.error}
        </p>
      )}
      <button disabled={pending} className={`${primaryButtonClass} self-start`}>
        {pending ? "Guardando…" : member ? "Guardar cambios" : "Dar de alta"}
      </button>
    </form>
  );
}
