/**
 * Redes sociales de un perfil: se acepta el usuario ("@lobogymma", "lobogymma") o el enlace del
 * perfil, y se guarda en una forma única. `undefined` = no válido; `null` = vacío.
 */

function asUrl(raw: string, hosts: string[]): URL | null {
  const v = raw.trim();
  if (!/[./]/.test(v)) return null; // es un usuario, no un enlace
  try {
    const url = new URL(/^https?:\/\//i.test(v) ? v : `https://${v}`);
    const host = url.hostname.replace(/^(www|m|web|mobile)\./, "");
    return hosts.includes(host) ? url : null;
  } catch {
    return null;
  }
}

/** Facebook → "https://www.facebook.com/<página>" (acepta usuario, enlace, fb.com y profile.php?id=). */
export function facebookUrl(raw: string): string | null | undefined {
  const v = raw.trim();
  if (!v) return null;
  const url = asUrl(v, ["facebook.com", "fb.com"]);
  if (url) {
    const parts = url.pathname.split("/").filter(Boolean);
    if (parts[0] === "profile.php") {
      const id = url.searchParams.get("id");
      return id && /^\d{5,25}$/.test(id) ? `https://www.facebook.com/profile.php?id=${id}` : undefined;
    }
    if (parts[0] === "people" && parts[1] && parts[2] && /^\d+$/.test(parts[2]))
      return `https://www.facebook.com/people/${encodeURIComponent(decodeURIComponent(parts[1]))}/${parts[2]}`;
    const page = parts[0] === "pg" ? parts[1] : parts[0];
    return page && /^[A-Za-z0-9.\-]{2,80}$/.test(page) ? `https://www.facebook.com/${page}` : undefined;
  }
  if (/[./]/.test(v) && !/^@?[A-Za-z0-9.\-]{2,80}$/.test(v)) return undefined; // enlace de otro sitio
  const user = v.replace(/^@/, "");
  return /^[A-Za-z0-9.\-]{2,80}$/.test(user) ? `https://www.facebook.com/${user}` : undefined;
}

/** TikTok → usuario sin @ ("lobogymma"). */
export function tiktokHandle(raw: string): string | null | undefined {
  const v = raw.trim();
  if (!v) return null;
  const url = asUrl(v, ["tiktok.com"]);
  const user = url ? url.pathname.split("/").filter(Boolean)[0]?.replace(/^@/, "") : v.replace(/^@/, "");
  if (url && !url.pathname.startsWith("/@")) return undefined; // p. ej. un enlace a un video
  return user && /^[A-Za-z0-9._]{2,24}$/.test(user) ? user : undefined;
}

/** YouTube → "https://www.youtube.com/@canal" (o /channel/ID, /c/nombre, /user/nombre). */
export function youtubeUrl(raw: string): string | null | undefined {
  const v = raw.trim();
  if (!v) return null;
  const url = asUrl(v, ["youtube.com"]);
  if (url) {
    const parts = url.pathname.split("/").filter(Boolean);
    if (parts[0]?.startsWith("@") && /^@[\w.\-]{3,30}$/.test(parts[0])) return `https://www.youtube.com/${parts[0]}`;
    if (parts[0] === "channel" && /^UC[\w-]{22}$/.test(parts[1] ?? "")) return `https://www.youtube.com/channel/${parts[1]}`;
    if ((parts[0] === "c" || parts[0] === "user") && /^[\w.\-]{1,100}$/.test(parts[1] ?? ""))
      return `https://www.youtube.com/${parts[0]}/${parts[1]}`;
    return undefined; // p. ej. el enlace de un video, no del canal
  }
  const handle = v.startsWith("@") ? v : `@${v}`;
  return /^@[\w.\-]{3,30}$/.test(handle) ? `https://www.youtube.com/${handle}` : undefined;
}
