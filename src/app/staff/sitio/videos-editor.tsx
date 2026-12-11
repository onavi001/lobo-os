"use client";

import { useActionState } from "react";
import { Field, inputClass, primaryButtonClass } from "@/components/form";
import { formatDate } from "@/lib/format";
import { parseVideoUrl } from "@/lib/video";
import { addVideo, deleteVideo, type SiteFormState } from "./actions";
import { DeleteButton, ErrorNote } from "./ui";

type Video = { id: string; title: string; url: string; fought_on?: string | null };

/** Videos (enlaces de YouTube/Instagram) de un coach o de un evento. */
export function VideosEditor({
  owner,
  ownerId,
  videos,
}: {
  owner: "coach" | "event";
  ownerId: string;
  videos: Video[];
}) {
  const [state, action, pending] = useActionState<SiteFormState, FormData>(addVideo, {});
  const v = state.error ? state.values : undefined;
  const isCoach = owner === "coach";

  return (
    <div className="flex flex-col gap-3">
      {videos.length > 0 && (
        <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
          {videos.map((video) => {
            const embed = parseVideoUrl(video.url);
            return (
              <li key={video.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3">
                <span className="flex-1">
                  <span className="font-semibold">{video.title}</span>
                  <span className="block text-sm text-muted">
                    {embed?.provider === "instagram"
                      ? "Instagram"
                      : embed?.provider === "tiktok"
                        ? "TikTok"
                        : embed?.vertical
                          ? "YouTube Shorts"
                          : "YouTube"}
                    {video.fought_on && ` · ${formatDate(video.fought_on)}`}
                  </span>
                </span>
                <a href={video.url} target="_blank" rel="noopener noreferrer" className="text-sm text-muted underline hover:text-fg">
                  Abrir ↗
                </a>
                <DeleteButton action={() => deleteVideo(video.id, owner)} confirmText={`¿Quitar el video “${video.title}”?`}>
                  Quitar
                </DeleteButton>
              </li>
            );
          })}
        </ul>
      )}
      <form action={action} className="flex flex-col gap-3 rounded-2xl border border-dashed border-line p-4">
        <input type="hidden" name={isCoach ? "coach_id" : "event_id"} value={ownerId} />
        <p className="text-sm font-semibold text-muted">Agregar video</p>
        <Field label="Enlace" hint="Reel o publicación de Instagram, video de TikTok, o video/Short de YouTube (puede ser “no listado”).">
          <input name="url" type="text" inputMode="url" autoComplete="off" required defaultValue={v?.url} placeholder="https://www.instagram.com/reel/…" className={inputClass} />
        </Field>
        <div className={isCoach ? "grid gap-3 sm:grid-cols-[1fr_12rem]" : "grid gap-3"}>
          <Field label="Título" hint="Opcional.">
            <input
              name="title"
              maxLength={120}
              defaultValue={v?.title}
              placeholder={isCoach ? "vs. Carlos Ruiz · Lobo Fight Night" : "Promo del evento, pelea estelar…"}
              className={inputClass}
            />
          </Field>
          {isCoach && (
            <Field label="Fecha de la pelea" hint="Opcional.">
              <input name="fought_on" type="date" defaultValue={v?.fought_on} className={inputClass} />
            </Field>
          )}
        </div>
        <ErrorNote error={state.error} />
        <button disabled={pending} className={`${primaryButtonClass} self-start`}>
          {pending ? "Agregando…" : "Agregar video"}
        </button>
      </form>
    </div>
  );
}
