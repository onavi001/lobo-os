"use client";

import { useActionState } from "react";
import { signIn, type LoginState } from "./actions";
import { Field, inputClass, primaryButtonClass } from "@/components/form";

export function LoginForm() {
  const [state, action, pending] = useActionState<LoginState, FormData>(signIn, {});

  return (
    <form action={action} className="flex w-full flex-col gap-4">
      <Field label="Correo">
        <input
          name="email"
          type="email"
          autoComplete="username"
          required
          defaultValue={state.email}
          className={inputClass}
        />
      </Field>
      <Field label="Contraseña">
        <input
          name="password"
          type="password"
          autoComplete="current-password"
          required
          className={inputClass}
        />
      </Field>
      {state.error && (
        <p role="alert" className="text-vencida">
          {state.error}
        </p>
      )}
      <button disabled={pending} className={primaryButtonClass}>
        {pending ? "Entrando…" : "Entrar"}
      </button>
    </form>
  );
}
