"use client";

import { useState, useTransition } from "react";
import { inputClass, primaryButtonClass, secondaryButtonClass } from "@/components/form";
import { whatsappUrl } from "@/lib/reminders";
import { logWhatsappReminder } from "../../actions";

/** Bienvenida con el código de socio por WhatsApp (enlace wa.me con el mensaje listo). */
export function WelcomeCard({
  memberId,
  memberCode,
  suggestedMessage,
  waNumber,
  qrPng,
}: {
  memberId: string;
  memberCode: string;
  suggestedMessage: string;
  waNumber: string | null;
  qrPng: string;
}) {
  const [message, setMessage] = useState(suggestedMessage);
  const [, startTransition] = useTransition();
  const empty = message.trim().length === 0;
  const missingCode = !empty && !message.includes(memberCode);

  return (
    <div className="flex flex-col gap-3">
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
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          rows={9}
          maxLength={1000}
          className={`${inputClass} resize-y`}
        />
      </label>

      {missingCode && (
        <p role="alert" className="text-sm text-por-vencer">
          El mensaje ya no incluye el código {memberCode}.
        </p>
      )}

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
              startTransition(() => logWhatsappReminder(memberId, message, "bienvenida"));
            }}
            className={`${primaryButtonClass} ${empty ? "pointer-events-none opacity-50" : ""}`}
          >
            Enviar bienvenida por WhatsApp
          </a>
        ) : (
          <button type="button" disabled className={primaryButtonClass}>
            Enviar bienvenida por WhatsApp
          </button>
        )}
        <a href={qrPng} download={`qr-socio-${memberCode}.png`} className={secondaryButtonClass}>
          Descargar QR
        </a>
      </div>

      {waNumber ? (
        <p className="text-sm text-muted">
          WhatsApp solo recibe texto desde aquí: si quieres mandarle también su QR, descárgalo y
          adjúntalo en el chat.
        </p>
      ) : (
        <p className="text-sm text-muted">
          Para WhatsApp registra un teléfono de 10 dígitos en “Datos del socio”.
        </p>
      )}
    </div>
  );
}
