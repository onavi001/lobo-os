"use client";

import { useEffect, useRef, useState } from "react";
import { InstagramIcon, TiktokIcon, YoutubeIcon } from "@/components/icons";
import { parseVideoUrl, type VideoEmbed } from "@/lib/video";

export type GalleryVideo = { id: string; url: string; title: string; caption?: string | null };

const providerName = { youtube: "YouTube", instagram: "Instagram", tiktok: "TikTok" } as const;
const ProviderIcon = { youtube: YoutubeIcon, instagram: InstagramIcon, tiktok: TiktokIcon } as const;

/**
 * Videos como tarjetas verticales (9:16). En el celular se deslizan de lado; en pantallas grandes
 * son una cuadrícula. Nada de Instagram, TikTok ni YouTube se descarga hasta que se toca una
 * tarjeta: entonces el video se abre a pantalla completa.
 */
export function VideoGallery({ videos }: { videos: GalleryVideo[] }) {
  const items = videos.flatMap((v) => {
    const embed = parseVideoUrl(v.url);
    return embed ? [{ ...v, embed }] : [];
  });
  const [open, setOpen] = useState<number | null>(null);
  if (items.length === 0) return null;

  return (
    <>
      <ul className="-mx-4 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 pb-2 [scrollbar-width:none] md:mx-0 md:grid md:grid-cols-3 md:gap-5 md:overflow-visible md:px-0 lg:grid-cols-4">
        {items.map((v, i) => (
          <li key={v.id} className="w-[62vw] max-w-[260px] shrink-0 snap-start md:w-auto md:max-w-none">
            <VideoCard video={v} onPlay={() => setOpen(i)} />
          </li>
        ))}
      </ul>
      {open !== null && <VideoPlayer video={items[open]} onClose={() => setOpen(null)} />}
    </>
  );
}

function VideoCard({ video: v, onPlay }: { video: GalleryVideo & { embed: VideoEmbed }; onPlay: () => void }) {
  const Icon = ProviderIcon[v.embed.provider];
  return (
    <figure className="flex flex-col gap-2">
      <button
        type="button"
        onClick={onPlay}
        aria-label={`Reproducir: ${v.title}`}
        className="group relative aspect-[9/16] w-full overflow-hidden rounded-2xl border border-line bg-surface"
      >
        {v.embed.provider === "youtube" ? (
          <>
            {/* La miniatura horizontal se ve completa sobre una copia desenfocada que llena la tarjeta. */}
            {/* eslint-disable-next-line @next/next/no-img-element -- miniatura de YouTube */}
            <img src={v.embed.thumbnail} alt="" loading="lazy" className="absolute inset-0 size-full scale-125 object-cover opacity-50 blur-xl" />
            {/* eslint-disable-next-line @next/next/no-img-element -- miniatura de YouTube */}
            <img
              src={v.embed.thumbnail}
              alt=""
              loading="lazy"
              className={`absolute inset-0 size-full ${v.embed.vertical ? "object-cover" : "object-contain"}`}
            />
          </>
        ) : (
          <span className="absolute inset-0 bg-gradient-to-br from-surface-raised via-surface to-bg">
            <Icon className="absolute left-1/2 top-[30%] size-16 -translate-x-1/2 text-line" />
          </span>
        )}
        <span className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-black/80 to-transparent" />
        <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-full bg-black/70 px-2 py-1 text-xs font-semibold text-fg">
          <Icon className="size-3.5" /> {providerName[v.embed.provider]}
        </span>
        <span className="absolute left-1/2 top-1/2 flex size-14 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-brand text-bg shadow-lg transition group-hover:scale-110">
          <svg viewBox="0 0 24 24" className="ml-1 size-6" fill="currentColor" aria-hidden>
            <path d="M8 5v14l11-7z" />
          </svg>
        </span>
      </button>
      <figcaption className="text-sm">
        <span className="line-clamp-2 font-semibold">{v.title}</span>
        {v.caption && <span className="text-muted">{v.caption}</span>}
      </figcaption>
    </figure>
  );
}

/** Reproductor a pantalla completa (diálogo modal): Esc, el botón ✕ o tocar fuera lo cierran. */
function VideoPlayer({ video: v, onClose }: { video: GalleryVideo & { embed: VideoEmbed }; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    const html = document.documentElement;
    const prev = html.style.overflow;
    html.style.overflow = "hidden";
    return () => {
      html.style.overflow = prev;
      dialog?.close();
    };
  }, []);

  const e = v.embed;
  const frame =
    e.provider === "youtube" ? (
      <iframe
        src={`${e.embedUrl}?autoplay=1&rel=0&playsinline=1`}
        title={v.title}
        allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture; fullscreen"
        allowFullScreen
        className={
          e.vertical
            ? "aspect-[9/16] h-full max-h-full w-auto max-w-full rounded-xl bg-black"
            : "aspect-video w-full max-w-4xl rounded-xl bg-black"
        }
      />
    ) : e.provider === "tiktok" ? (
      <iframe
        src={e.embedUrl}
        title={v.title}
        allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
        allowFullScreen
        className="aspect-[9/16] h-full max-h-full w-auto max-w-full rounded-xl bg-black"
      />
    ) : (
      // La inserción de Instagram trae encabezado y comentarios: se le da todo el alto y se desplaza dentro.
      <iframe src={e.embedUrl} title={v.title} allowFullScreen className="h-full w-full max-w-[420px] rounded-xl bg-white" />
    );

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(ev) => ev.target === ev.currentTarget && onClose()}
      aria-label={v.title}
      className="m-0 h-dvh max-h-none w-screen max-w-none bg-black/95 p-0 text-fg backdrop:bg-black/80"
    >
      <div
        className="flex size-full flex-col gap-3 px-3 pb-[max(1rem,env(safe-area-inset-bottom))] pt-[max(0.75rem,env(safe-area-inset-top))]"
        onClick={(ev) => ev.target === ev.currentTarget && onClose()}
      >
        <div className="flex items-center gap-3">
          <p className="min-w-0 flex-1 truncate font-semibold">{v.title}</p>
          <a href={v.url} target="_blank" rel="noopener noreferrer" className="shrink-0 text-sm text-muted underline hover:text-fg">
            Abrir en {providerName[e.provider]} ↗
          </a>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar video"
            className="flex size-10 shrink-0 items-center justify-center rounded-full bg-surface-raised hover:bg-line"
          >
            <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" aria-hidden>
              <path d="M6 6l12 12M18 6 6 18" />
            </svg>
          </button>
        </div>
        <div
          className="flex min-h-0 flex-1 items-center justify-center"
          onClick={(ev) => ev.target === ev.currentTarget && onClose()}
        >
          {frame}
        </div>
      </div>
    </dialog>
  );
}
