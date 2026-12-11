"use client";

import { useState } from "react";
import { parseVideoUrl } from "@/lib/video";

/**
 * YouTube: se muestra la miniatura y el reproductor se carga solo al tocarla (la página no descarga
 * el reproductor de YouTube por cada video). Instagram y TikTok: su inserción oficial, con carga diferida.
 */
export function VideoEmbed({ url, title }: { url: string; title: string }) {
  const [playing, setPlaying] = useState(false);
  const embed = parseVideoUrl(url);
  if (!embed) return null;

  // TikTok a veces no deja reproducir dentro de otras páginas (según el navegador o el país):
  // el enlace de abajo siempre funciona.
  if (embed.provider === "tiktok")
    return (
      <div className="flex w-full max-w-[340px] flex-col gap-1.5">
        <iframe
          src={embed.embedUrl}
          title={title}
          loading="lazy"
          allow="encrypted-media; fullscreen; picture-in-picture"
          allowFullScreen
          className="aspect-[9/16] w-full rounded-xl border border-line bg-black"
        />
        <a href={url} target="_blank" rel="noopener noreferrer" className="self-end text-sm text-muted underline hover:text-fg">
          Ver en TikTok ↗
        </a>
      </div>
    );

  if (embed.provider === "instagram")
    return (
      <iframe
        src={embed.embedUrl}
        title={title}
        loading="lazy"
        allowFullScreen
        className="h-[640px] w-full max-w-md rounded-xl border border-line bg-white"
      />
    );

  return (
    <div
      className={`relative w-full overflow-hidden rounded-xl border border-line bg-black ${
        embed.vertical ? "aspect-[9/16] max-w-[340px]" : "aspect-video"
      }`}
    >
      {playing ? (
        <iframe
          src={`${embed.embedUrl}?autoplay=1&rel=0`}
          title={title}
          allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture; fullscreen"
          allowFullScreen
          className="absolute inset-0 size-full"
        />
      ) : (
        <button
          type="button"
          onClick={() => setPlaying(true)}
          aria-label={`Reproducir: ${title}`}
          className="group absolute inset-0"
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- miniatura de YouTube */}
          <img src={embed.thumbnail} alt="" loading="lazy" className="size-full object-cover opacity-80 transition group-hover:opacity-100" />
          <span className="absolute left-1/2 top-1/2 flex size-16 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-brand text-bg shadow-lg">
            <svg viewBox="0 0 24 24" className="ml-1 size-7" fill="currentColor" aria-hidden>
              <path d="M8 5v14l11-7z" />
            </svg>
          </span>
        </button>
      )}
    </div>
  );
}
