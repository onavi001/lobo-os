"use client";

import { useActionState } from "react";
import { Field, inputClass, primaryButtonClass } from "@/components/form";
import { ImageUpload } from "@/components/image-upload";
import type { CoachRow } from "@/types/db";
import { saveCoach, type SiteFormState } from "./actions";
import { ErrorNote, SavedNote } from "./ui";

export function CoachForm({ coach }: { coach?: CoachRow }) {
  const [state, action, pending] = useActionState<SiteFormState, FormData>(
    saveCoach,
    {},
  );
  const v = state.values;
  const val = (k: keyof CoachRow) => v?.[k] ?? (coach?.[k] as string | null) ?? "";
  const checked = (k: "published" | "personal_training") =>
    v ? v[k] === "on" : (coach?.[k] ?? false);

  return (
    <form action={action} className="flex flex-col gap-4">
      <input type="hidden" name="coach_id" value={coach?.id ?? ""} />
      <div className="grid gap-4 md:grid-cols-[1fr_auto]">
        <div className="flex flex-col gap-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Nombre completo">
              <input name="full_name" defaultValue={val("full_name")} required maxLength={120} className={inputClass} />
            </Field>
            <Field label="Apodo" hint="Opcional.">
              <input name="nickname" defaultValue={val("nickname")} maxLength={60} className={inputClass} />
            </Field>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Puesto" hint="P. ej. Head coach, Coach de Jiu-Jitsu.">
              <input name="title" defaultValue={val("title")} maxLength={80} className={inputClass} />
            </Field>
            <Field label="Récord" hint="Opcional. P. ej. 12-3-0.">
              <input name="record" defaultValue={val("record")} maxLength={40} className={inputClass} />
            </Field>
          </div>
          <Field label="Disciplinas" hint="Separadas por coma: MMA, Muay Thai, Box…">
            <input name="disciplines" defaultValue={val("disciplines")} maxLength={200} className={inputClass} />
          </Field>
        </div>
        <ImageUpload
          name="photo_path"
          folder="coaches"
          initialPath={v?.photo_path ?? coach?.photo_path ?? null}
          label="Foto"
          shape="portrait"
        />
      </div>

      <Field label="Sobre el coach" hint="Trayectoria, logros, estilo.">
        <textarea name="bio" defaultValue={val("bio")} rows={5} maxLength={4000} className={`${inputClass} resize-y`} />
      </Field>

      <fieldset className="flex flex-col gap-3 rounded-xl border border-line p-4">
        <label className="flex items-center gap-3">
          <input type="checkbox" name="personal_training" defaultChecked={checked("personal_training")} className="size-5 accent-brand" />
          <span className="font-semibold">Da entrenamientos personalizados</span>
        </label>
        <Field label="Detalles del entrenamiento personalizado" hint="Horarios, modalidad (individual, parejas), precios, etc.">
          <textarea name="training_info" defaultValue={val("training_info")} rows={4} maxLength={2000} className={`${inputClass} resize-y`} />
        </Field>
      </fieldset>

      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="WhatsApp" hint="Se muestra en el sitio. 10 dígitos.">
          <input name="phone" type="tel" inputMode="tel" defaultValue={val("phone")} maxLength={20} className={inputClass} />
        </Field>
        <Field label="Instagram" hint="Usuario o enlace del perfil.">
          <input name="instagram" defaultValue={val("instagram")} maxLength={200} placeholder="@usuario" className={inputClass} />
        </Field>
        <Field label="Orden" hint="Menor número aparece primero.">
          <input name="position" type="number" min={0} max={999} defaultValue={v?.position ?? coach?.position ?? 0} className={inputClass} />
        </Field>
      </div>

      <label className="flex items-center gap-3">
        <input type="checkbox" name="published" defaultChecked={checked("published")} className="size-5 accent-brand" />
        <span>Publicar en el sitio</span>
      </label>

      <ErrorNote error={state.error} />
      <SavedNote show={state.saved} />
      <button disabled={pending} className={`${primaryButtonClass} self-start`}>
        {pending ? "Guardando…" : coach ? "Guardar cambios" : "Crear perfil"}
      </button>
    </form>
  );
}
