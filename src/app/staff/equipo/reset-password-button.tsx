"use client";

import { useActionState } from "react";
import { secondaryButtonClass } from "@/components/form";
import { resetStaffPassword, type StaffFormState } from "./actions";
import { CredentialsCard } from "./credentials-card";

export function ResetPasswordButton({ userId, name }: { userId: string; name: string }) {
  const [state, action, pending] = useActionState<StaffFormState, FormData>(
    () => resetStaffPassword(userId),
    {},
  );

  return (
    <div className="flex w-full flex-col gap-2">
      <form
        action={action}
        onSubmit={(e) => {
          if (!confirm(`¿Generar una contraseña temporal nueva para ${name}? La actual dejará de funcionar.`))
            e.preventDefault();
        }}
      >
        <button disabled={pending} className={`${secondaryButtonClass} text-sm`}>
          {pending ? "Generando…" : "Restablecer contraseña"}
        </button>
      </form>
      {state.error && <p className="text-sm text-vencida">{state.error}</p>}
      {state.credentials && <CredentialsCard credentials={state.credentials} />}
    </div>
  );
}
