"use client";

import { useActionState, useEffect } from "react";
import { Field, inputClass, primaryButtonClass } from "@/components/form";
import { changeOwnPassword, type PasswordState } from "./actions";

export function PasswordForm() {
  const [state, action, pending] = useActionState<PasswordState, FormData>(changeOwnPassword, {});

  // Navegación completa (no redirect() del router): si se llegó aquí por la redirección
  // automática de "contraseña temporal", el router de Next se quedaba en /staff/cuenta.
  // Además descarta lo que el navegador tenía en caché de la sesión anterior.
  useEffect(() => {
    if (state.done) window.location.replace("/staff");
  }, [state.done]);

  if (state.done) return <p role="status">Contraseña actualizada. Entrando…</p>;

  return (
    <form action={action} className="flex flex-col gap-4">
      <Field label="Nueva contraseña" hint="Mínimo 8 caracteres.">
        <input
          name="password"
          type="password"
          autoComplete="new-password"
          required
          minLength={8}
          className={inputClass}
        />
      </Field>
      <Field label="Repite la contraseña">
        <input
          name="confirm"
          type="password"
          autoComplete="new-password"
          required
          minLength={8}
          className={inputClass}
        />
      </Field>
      {state.error && (
        <p role="alert" className="text-vencida">
          {state.error}
        </p>
      )}
      <button disabled={pending} className={`${primaryButtonClass} self-start`}>
        {pending ? "Guardando…" : "Cambiar contraseña"}
      </button>
    </form>
  );
}
