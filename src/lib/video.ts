/** Enlaces de video aceptados: YouTube (videos, shorts, en vivo), Instagram (publicaciones y reels) y TikTok. */
/** `vertical`: Shorts y reels (9:16), para mostrarlos en un marco vertical. */
export type VideoEmbed =
  | { provider: "youtube"; id: string; embedUrl: string; thumbnail: string; vertical: boolean }
  | { provider: "instagram"; id: string; embedUrl: string; vertical: boolean }
  | { provider: "tiktok"; id: string; embedUrl: string; vertical: boolean };

/**
 * Enlaces de "compartir" que redirigen a la publicación real: TikTok (vm.tiktok.com/…, tiktok.com/t/…)
 * e Instagram (instagram.com/share/…). Hay que seguir la redirección para saber qué video es.
 */
export function isShareLink(raw: string): boolean {
  try {
    const url = new URL(raw.trim());
    const host = url.hostname.replace(/^(www|m)\./, "");
    if (url.protocol !== "https:") return false;
    if (host === "vm.tiktok.com" || host === "vt.tiktok.com") return true;
    if (host === "tiktok.com") return url.pathname.startsWith("/t/");
    if (host === "instagram.com") return url.pathname.startsWith("/share/");
    return false;
  } catch {
    return false;
  }
}

const YT_ID = /^[\w-]{11}$/;

export function parseVideoUrl(raw: string): VideoEmbed | null {
  let url: URL;
  try {
    url = new URL(raw.trim());
  } catch {
    return null;
  }
  if (url.protocol !== "https:") return null;
  const host = url.hostname.replace(/^(www|m)\./, "");
  const parts = url.pathname.split("/").filter(Boolean);

  let ytId: string | null = null;
  let short = false;
  if (host === "youtu.be") ytId = parts[0] ?? null;
  else if (host === "youtube.com") {
    if (parts[0] === "watch") ytId = url.searchParams.get("v");
    else if (["shorts", "live", "embed"].includes(parts[0])) {
      ytId = parts[1] ?? null;
      short = parts[0] === "shorts";
    }
  }
  if (ytId && YT_ID.test(ytId))
    return {
      provider: "youtube",
      id: ytId,
      // youtube-nocookie: no deja cookies de seguimiento hasta que se reproduce.
      embedUrl: `https://www.youtube-nocookie.com/embed/${ytId}`,
      thumbnail: `https://i.ytimg.com/vi/${ytId}/hqdefault.jpg`,
      vertical: short,
    };

  if (host === "instagram.com") {
    // /p/CODE, /reel/CODE, /reels/CODE, /tv/CODE, también /usuario/p/CODE.
    // Los de /share/… llevan un código de compartir, no el de la publicación: no sirven para insertar.
    const i = parts[0] === "share" ? -1 : parts.findIndex((p) => ["p", "reel", "reels", "tv"].includes(p));
    const code = i >= 0 ? parts[i + 1] : null;
    if (code && /^[\w-]{5,40}$/.test(code))
      return {
        provider: "instagram",
        id: code,
        embedUrl: `https://www.instagram.com/p/${code}/embed`,
        vertical: parts[i] === "reel" || parts[i] === "reels",
      };
  }
  if (host === "tiktok.com") {
    // /@usuario/video/7234567890123456789 (también /@usuario/photo/… no se puede insertar)
    const i = parts.indexOf("video");
    const id = i >= 0 ? parts[i + 1] : null;
    if (id && /^\d{15,25}$/.test(id))
      return { provider: "tiktok", id, embedUrl: `https://www.tiktok.com/player/v1/${id}?rel=0`, vertical: true };
  }
  return null;
}

/** Explica por qué un enlace no sirve, para los casos comunes; null si no hay explicación específica. */
export function videoUrlProblem(raw: string): string | null {
  let url: URL;
  try {
    url = new URL(raw.trim());
  } catch {
    return "Eso no parece un enlace. Cópialo completo, empezando con https://";
  }
  const host = url.hostname.replace(/^(www|m)\./, "");
  const parts = url.pathname.split("/").filter(Boolean);
  if (host === "instagram.com" || host === "instagr.am") {
    if (parts[0] === "share")
      return "No se pudo abrir ese enlace de Instagram (puede ser de una cuenta privada o ya no existir). Abre la publicación en el navegador y copia el enlace que dice instagram.com/reel/… o instagram.com/p/…";
    if (parts[0] === "stories")
      return "Las historias de Instagram no se pueden insertar (desaparecen a las 24 h). Usa un reel o una publicación.";
    if (parts.length <= 1) return "Ese es el enlace de un perfil. Abre el reel o la publicación y copia su enlace.";
  }
  if (host === "tiktok.com" && parts.length <= 1)
    return "Ese es el enlace de un perfil de TikTok. Abre el video y copia su enlace (Compartir → Copiar enlace).";
  return null;
}

/** "@lobogymma", "lobogymma" o "https://instagram.com/lobogymma/" → "lobogymma". */
export function instagramHandle(raw: string): string | null {
  const v = raw.trim();
  if (!v) return null;
  const fromUrl = v.match(/instagram\.com\/([A-Za-z0-9._]{1,30})/i)?.[1];
  const handle = (fromUrl ?? v).replace(/^@/, "").replace(/\/+$/, "");
  return /^[A-Za-z0-9._]{1,30}$/.test(handle) ? handle : null;
}
