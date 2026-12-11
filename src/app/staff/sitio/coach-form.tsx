"use client";

import { useActionState, useState } from "react";
import { Field, inputClass, primaryButtonClass } from "@/components/form";
import { ImageUpload } from "@/components/image-upload";
import type { CoachRow } from "@/types/db";
import { saveCoach, type SiteFormState } from "./actions";
import { ErrorNote, SavedNote } from "./ui";

/**
 * Perfil del sitio: coach, peleador del gym o ambos. `kind` preselecciona el tipo al crear uno nuevo.
 */
export function CoachForm({ coach, kind = "coach" }: { coach?: CoachRow; kind?: "coach" | "fighter" }) {
  const [state, action, pending] = useActionState<SiteFormState, FormData>(saveCoach, {});
  const v = state.values;
  const val = (k: keyof CoachRow) => v?.[k] ?? (coach?.[k] as string | null) ?? "";
  const checked = (k: "published" | "personal_training" | "is_coach" | "is_fighter") =>
    v ? v[k] === "on" : (coach?.[k] ?? false);
  const [isCoach, setIsCoach] = useState(coach || v ? checked("is_coach") : kind === "coach");
  const [isFighter, setIsFighter] = useState(coach || v ? checked("is_fighter") : kind === "fighter");

  return (
    <form action={action} className="flex flex-col gap-4">
      <input type="hidden" name="coach_id" value={coach?.id ?? ""} />
      <fieldset className="flex flex-wrap gap-x-6 gap-y-2">
        <legend className="mb-2 text-sm font-semibold text-muted">Aparece en el sitio como</legend>
        <label className="flex items-center gap-2">
          <input type="checkbox" name="is_coach" checked={isCoach} onChange={(e) => setIsCoach(e.target.checked)} className="size-5 accent-brand" />
          <span className="font-semibold">Coach</span>
        </label>
        <label className="flex items-center gap-2">
          <input type="checkbox" name="is_fighter" checked={isFighter} onChange={(e) => setIsFighter(e.target.checked)} className="size-5 accent-brand" />
          <span className="font-semibold">Peleador del gym</span>
        </label>
        {!isCoach && !isFighter && <p className="w-full text-sm text-vencida">Marca al menos una opción.</p>}
      </fieldset>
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
            <Field label="Puesto" hint={isCoach ? "P. ej. Head coach, Coach de Jiu-Jitsu." : "Solo para coaches."}>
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

      <Field label="Sobre esta persona" hint="Trayectoria, estilo, desde cuándo entrena en el gym.">
        <textarea name="bio" defaultValue={val("bio")} rows={5} maxLength={4000} className={`${inputClass} resize-y`} />
      </Field>

      {/* Se ocultan (no se borran) para no perder lo escrito si se desmarca por error. */}
      <fieldset hidden={!isFighter} className="flex flex-col gap-3 rounded-xl border border-line p-4">
        <legend className="px-1 font-semibold">Peleador</legend>
        <Field label="Títulos y campeonatos" hint="Uno por línea. Con al menos uno sale como campeón y aparece primero.">
          <textarea
            name="achievements"
            defaultValue={val("achievements")}
            rows={3}
            maxLength={2000}
            placeholder={"Campeón estatal de MMA 2025 · Peso pluma\nSubcampeón nacional de Box amateur 2024"}
            className={`${inputClass} resize-y`}
          />
        </Field>
        <Field label="Peso" hint="Opcional. P. ej. Pluma (66 kg).">
          <input name="weight_class" defaultValue={val("weight_class")} maxLength={60} className={inputClass} />
        </Field>
      </fieldset>

      <fieldset hidden={!isCoach} className="flex flex-col gap-3 rounded-xl border border-line p-4">
        <legend className="px-1 font-semibold">Coach</legend>
        <label className="flex items-center gap-3">
          <input type="checkbox" name="personal_training" defaultChecked={checked("personal_training")} className="size-5 accent-brand" />
          <span className="font-semibold">Da entrenamientos personalizados</span>
        </label>
        <Field label="Detalles del entrenamiento personalizado" hint="Horarios, modalidad (individual, parejas), precios, etc.">
          <textarea name="training_info" defaultValue={val("training_info")} rows={4} maxLength={2000} className={`${inputClass} resize-y`} />
        </Field>
      </fieldset>

      <fieldset className="flex flex-col gap-3 rounded-xl border border-line p-4">
        <legend className="px-1 font-semibold">Redes sociales</legend>
        <p className="-mt-1 text-sm text-muted">Opcionales. Escribe el usuario o pega el enlace del perfil; se muestran como botones en su página.</p>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Instagram">
            <input name="instagram" defaultValue={val("instagram")} maxLength={200} placeholder="@usuario" autoComplete="off" className={inputClass} />
          </Field>
          <Field label="TikTok">
            <input name="tiktok" defaultValue={val("tiktok")} maxLength={200} placeholder="@usuario" autoComplete="off" className={inputClass} />
          </Field>
          <Field label="Facebook">
            <input name="facebook" defaultValue={val("facebook")} maxLength={300} placeholder="facebook.com/pagina" autoComplete="off" className={inputClass} />
          </Field>
          <Field label="YouTube">
            <input name="youtube" defaultValue={val("youtube")} maxLength={300} placeholder="@canal" autoComplete="off" className={inputClass} />
          </Field>
        </div>
      </fieldset>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="WhatsApp" hint="Se muestra en el sitio. 10 dígitos.">
          <input name="phone" type="tel" inputMode="tel" defaultValue={val("phone")} maxLength={20} className={inputClass} />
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
