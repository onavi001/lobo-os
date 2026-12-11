"use client";

import { useActionState, useState, useTransition } from "react";
import { inputClass, primaryButtonClass, secondaryButtonClass } from "@/components/form";
import { whatsappUrl } from "@/lib/reminders";
import { logWhatsappReminder, sendEmailReminder, type ReminderState } from "../../actions";

export function ReminderCard({
  memberId,
  suggestedMessage,
  waNumber,
  email,
  emailReady,
}: {
  memberId: string;
  suggestedMessage: string;
  waNumber: string | null;
  email: string | null;
  emailReady: boolean;
}) {
  const [message, setMessage] = useState(suggestedMessage);
  const [state, sendEmail, sending] = useActionState<ReminderState, FormData>(sendEmailReminder, {});
  const [, startTransition] = useTransition();
  const empty = message.trim().length === 0;

  const emailHint = !email
    ? "Agrega su correo en “Datos del socio” para enviarle por correo."
    : !emailReady
      ? "El correo del gym no está configurado (ver README → Recordatorios)."
      : null;

  return (
    <form action={sendEmail} className="flex flex-col gap-3">
      <input type="hidden" name="member_id" value={memberId} />
      <label className="flex flex-col gap-1.5">
        <span className="flex items-baseline justify-between text-sm font-semibold text-muted">
          Mensaje
          {message !== suggestedMessage && (
            <button
              type="button"
              onClick={() => setMessage(suggestedMessage)}
              className="text-xs font-normal underline hover:text-fg"
            >
              Usar mensaje sugerido
            </button>
          )}
        </span>
        <textarea
          name="message"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          rows={4}
          maxLength={1000}
          className={`${inputClass} resize-y`}
        />
      </label>

      <div className="flex flex-wrap gap-2">
        {waNumber ? (
          // Enlace normal: el navegador abre WhatsApp en el mismo clic (sin bloqueos de ventanas emergentes).
          <a
            href={empty ? undefined : whatsappUrl(waNumber, message)}
            target="_blank"
            rel="noopener noreferrer"
            aria-disabled={empty}
            onClick={(e) => {
              if (empty) return e.preventDefault();
              startTransition(() => logWhatsappReminder(memberId, message));
            }}
            className={`${primaryButtonClass} ${empty ? "pointer-events-none opacity-50" : ""}`}
          >
            Enviar por WhatsApp
          </a>
        ) : (
          <button type="button" disabled className={primaryButtonClass}>
            Enviar por WhatsApp
          </button>
        )}
        <button
          type="submit"
          disabled={!email || !emailReady || sending || empty}
          className={secondaryButtonClass}
        >
          {sending ? "Enviando…" : "Enviar por correo"}
        </button>
      </div>

      {!waNumber && (
        <p className="text-sm text-muted">
          Para WhatsApp registra un teléfono de 10 dígitos en “Datos del socio”.
        </p>
      )}
      {emailHint && <p className="text-sm text-muted">{emailHint}</p>}
      {state.sentTo && (
        <p role="status" className="text-sm font-semibold text-vigente">
          Correo enviado a {state.sentTo}.
        </p>
      )}
      {state.error && (
        <p role="alert" className="text-sm text-vencida">
          {state.error}
        </p>
      )}
    </form>
  );
}
