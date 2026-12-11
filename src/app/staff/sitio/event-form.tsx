"use client";

import { useActionState } from "react";
import { Field, inputClass, primaryButtonClass } from "@/components/form";
import { ImageUpload } from "@/components/image-upload";
import { isoToGymLocal } from "@/lib/format";
import type { EventRow } from "@/types/db";
import { saveEvent, type SiteFormState } from "./actions";
import { ErrorNote, SavedNote } from "./ui";

export function EventForm({ event }: { event?: EventRow }) {
  const [state, action, pending] = useActionState<SiteFormState, FormData>(
    saveEvent,
    {},
  );
  const v = state.values;
  const val = (k: keyof EventRow) => v?.[k] ?? (event?.[k] as string | null) ?? "";

  return (
    <form action={action} className="flex flex-col gap-4">
      <input type="hidden" name="event_id" value={event?.id ?? ""} />
      <div className="grid gap-4 md:grid-cols-[1fr_auto]">
        <div className="flex flex-col gap-4">
          <Field label="Nombre del evento">
            <input name="title" defaultValue={val("title")} required maxLength={120} className={inputClass} />
          </Field>
          <Field label="Fecha y hora" hint="Hora del centro de México.">
            <input
              name="starts_at"
              type="datetime-local"
              defaultValue={v?.starts_at ?? (event ? isoToGymLocal(event.starts_at) : "")}
              required
              className={inputClass}
            />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Lugar" hint="Arena, gimnasio, auditorio…">
              <input name="venue" defaultValue={val("venue")} required maxLength={120} className={inputClass} />
            </Field>
            <Field label="Ciudad">
              <input name="city" defaultValue={val("city")} maxLength={80} className={inputClass} />
            </Field>
          </div>
          <Field label="Dirección" hint="Opcional.">
            <input name="address" defaultValue={val("address")} maxLength={200} className={inputClass} />
          </Field>
          <Field label="Enlace de Google Maps" hint="Opcional. Copia el enlace de “Compartir” en Maps.">
            <input name="maps_url" type="url" defaultValue={val("maps_url")} placeholder="https://maps.app.goo.gl/…" className={inputClass} />
          </Field>
        </div>
        <ImageUpload
          name="poster_path"
          folder="events"
          initialPath={v?.poster_path ?? event?.poster_path ?? null}
          label="Cartel"
        />
      </div>

      <Field label="Descripción" hint="Opcional. Cartelera, horarios de puertas, transmisión, etc.">
        <textarea name="description" defaultValue={val("description")} rows={4} maxLength={4000} className={`${inputClass} resize-y`} />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Boletos" hint="Opcional. Precios o dónde comprarlos.">
          <input name="tickets_info" defaultValue={val("tickets_info")} maxLength={500} className={inputClass} />
        </Field>
        <Field label="Enlace de boletos" hint="Opcional.">
          <input name="tickets_url" type="url" defaultValue={val("tickets_url")} placeholder="https://…" className={inputClass} />
        </Field>
      </div>

      <label className="flex items-center gap-3">
        <input
          type="checkbox"
          name="published"
          defaultChecked={v ? v.published === "on" : (event?.published ?? false)}
          className="size-5 accent-brand"
        />
        <span>Publicar en el sitio</span>
      </label>

      <ErrorNote error={state.error} />
      <SavedNote show={state.saved} />
      <button disabled={pending} className={`${primaryButtonClass} self-start`}>
        {pending ? "Guardando…" : event ? "Guardar cambios" : "Crear evento"}
      </button>
    </form>
  );
}
