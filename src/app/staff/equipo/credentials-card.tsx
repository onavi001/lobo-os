"use client";

import { useState } from "react";
import { secondaryButtonClass } from "@/components/form";

/** Muestra la contraseña temporal UNA vez para que el admin se la entregue a la persona. */
export function CredentialsCard({
  credentials,
}: {
  credentials: { full_name: string; email: string; password: string };
}) {
  const [copied, setCopied] = useState(false);
  const text = `Acceso a LoboOS\nCorreo: ${credentials.email}\nContraseña temporal: ${credentials.password}\nAl entrar te pedirá cambiarla.`;

  return (
    <div role="status" className="flex flex-col gap-3 rounded-2xl border-2 border-vigente bg-vigente/10 p-4">
      <p className="font-semibold">Entrégale estos datos a {credentials.full_name}:</p>
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
        <dt className="text-muted">Correo</dt>
        <dd className="break-all">{credentials.email}</dd>
        <dt className="text-muted">Contraseña temporal</dt>
        <dd className="font-mono text-xl tracking-wide">{credentials.password}</dd>
      </dl>
      <p className="text-sm text-muted">
        No se volverá a mostrar. Al entrar por primera vez se le pedirá cambiarla.
      </p>
      <button
        type="button"
        className={`${secondaryButtonClass} self-start`}
        onClick={async () => {
          await navigator.clipboard.writeText(text);
          setCopied(true);
        }}
      >
        {copied ? "Copiado ✓" : "Copiar datos"}
      </button>
    </div>
  );
}
