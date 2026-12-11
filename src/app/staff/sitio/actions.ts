"use server";

import { refresh, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { gymLocalToIso } from "@/lib/format";
import { MEDIA_PATH } from "@/lib/media";
import { SITE_TAG } from "@/lib/site";
import { facebookUrl, tiktokHandle, youtubeUrl } from "@/lib/social";
import { instagramHandle, isShareLink, parseVideoUrl, videoUrlProblem } from "@/lib/video";
import { FIGHT_RESULTS, type FightResult } from "@/types/db";

/*
 * El id del registro viaja en un campo oculto del formulario, no con `.bind(null, id)`: en Next 16.5,
 * si el formulario se envía antes de que la página termine de cargar (envío sin JavaScript), una
 * acción con argumentos ligados deja la respuesta colgada en "Cargando…" y el servidor en un bucle.
 */
function idField(fd: FormData, key: string): string | null | false {
  const v = String(fd.get(key) ?? "").trim();
  if (!v) return null;
  return UUID.test(v) ? v : false;
}

/** `values` conserva lo escrito si hay error (React limpia el formulario al enviarlo). */
export type SiteFormState = {
  error?: string;
  values?: Record<string, string>;
  saved?: boolean;
  /** Marca de cada guardado, para reiniciar formularios de "agregar". */
  savedAt?: number;
};

const UUID = /^[0-9a-f-]{36}$/i;
const DATE = /^\d{4}-\d{2}-\d{2}$/;

function text(fd: FormData, key: string, max = 4000): string | null {
  const v = String(fd.get(key) ?? "").replace(/\r\n?/g, "\n").trim();
  return v ? v.slice(0, max) : null;
}

function fail(error: string, fd: FormData): SiteFormState {
  const values: Record<string, string> = {};
  fd.forEach((v, k) => {
    if (typeof v === "string" && !k.startsWith("$ACTION")) values[k] = v;
  });
  return { error, values };
}

function httpsUrl(v: string | null): string | null | false {
  if (!v) return null;
  try {
    return new URL(v).protocol === "https:" ? v : false;
  } catch {
    return false;
  }
}

function mediaPath(fd: FormData, key: string): string | null | false {
  const v = text(fd, key, 200);
  if (!v) return null;
  return MEDIA_PATH.test(v) ? v : false;
}

/** Borra del bucket la imagen anterior cuando se reemplazó o se quitó. */
async function removeOldImage(
  supabase: Awaited<ReturnType<typeof requireAdmin>>["supabase"],
  oldPath: string | null,
  newPath: string | null,
) {
  if (!oldPath || oldPath === newPath) return;
  const { error } = await supabase.storage.from("media").remove([oldPath]);
  if (error) console.error("[removeOldImage]", error);
}

// ── Eventos ─────────────────────────────────────────────────

export async function saveEvent(_prev: SiteFormState, fd: FormData): Promise<SiteFormState> {
  const eventId = idField(fd, "event_id");
  if (eventId === false) return fail("Evento no válido.", fd);

  const title = text(fd, "title", 120);
  const venue = text(fd, "venue", 120);
  const startsAt = gymLocalToIso(String(fd.get("starts_at") ?? ""));
  const maps_url = httpsUrl(text(fd, "maps_url", 500));
  const tickets_url = httpsUrl(text(fd, "tickets_url", 500));
  const poster_path = mediaPath(fd, "poster_path");

  if (!title) return fail("Escribe el nombre del evento.", fd);
  if (!startsAt) return fail("Elige la fecha y hora.", fd);
  if (!venue) return fail("Escribe el lugar.", fd);
  if (maps_url === false) return fail("El enlace del mapa debe empezar con https://", fd);
  if (tickets_url === false) return fail("El enlace de boletos debe empezar con https://", fd);
  if (poster_path === false) return fail("La imagen no es válida; vuelve a subirla.", fd);

  const row = {
    title,
    starts_at: startsAt,
    venue,
    city: text(fd, "city", 80),
    address: text(fd, "address", 200),
    maps_url,
    description: text(fd, "description", 4000),
    tickets_info: text(fd, "tickets_info", 500),
    tickets_url,
    poster_path,
    published: fd.get("published") === "on",
  };

  const { supabase } = await requireAdmin();
  if (!eventId) {
    const { data, error } = await supabase.from("events").insert(row).select("id").single();
    if (error) {
      console.error("[saveEvent:insert]", error);
      return fail("No se pudo guardar el evento.", fd);
    }
    updateTag(SITE_TAG.events);
    redirect(`/staff/sitio/eventos/${data.id}`);
  }

  const { data: before } = await supabase
    .from("events")
    .select("poster_path")
    .eq("id", eventId)
    .maybeSingle();
  if (!before) return fail("Evento no encontrado.", fd);
  const { error } = await supabase.from("events").update(row).eq("id", eventId);
  if (error) {
    console.error("[saveEvent:update]", error);
    return fail("No se pudo guardar el evento.", fd);
  }
  await removeOldImage(supabase, before.poster_path, poster_path);
  updateTag(SITE_TAG.events);
  return { saved: true };
}

export async function deleteEvent(eventId: string) {
  if (!UUID.test(eventId)) return;
  const { supabase } = await requireAdmin();
  const { data } = await supabase
    .from("events")
    .delete()
    .eq("id", eventId)
    .select("poster_path")
    .maybeSingle();
  if (data) await removeOldImage(supabase, data.poster_path, null);
  updateTag(SITE_TAG.events);
  redirect("/staff/sitio");
}

// ── Peleas de un evento ─────────────────────────────────────

type FightFields = {
  profile_id: string | null;
  fighter: string;
  opponent: string | null;
  discipline: string | null;
  weight_class: string | null;
  result: FightResult;
  method: string | null;
};

/**
 * Lee una pelea. El peleador puede ligarse a su perfil (`profile_id`) o escribirse a mano si no
 * tiene perfil en el sitio.
 */
async function readFight(
  fd: FormData,
  supabase: Awaited<ReturnType<typeof requireAdmin>>["supabase"],
): Promise<{ error: string } | { data: FightFields }> {
  const profileId = idField(fd, "profile_id");
  if (profileId === false) return { error: "Peleador no válido." };
  // Ligado a un perfil: el nombre es siempre el del perfil (así no se desfasan).
  let fighter = profileId ? null : text(fd, "fighter", 120);
  if (profileId) {
    const { data } = await supabase.from("coaches").select("full_name").eq("id", profileId).maybeSingle();
    if (!data) return { error: "Ese perfil ya no existe." };
    fighter = data.full_name;
  }
  const result = String(fd.get("result") ?? "pendiente") as FightResult;
  if (!fighter) return { error: "Elige al peleador o escribe su nombre." };
  if (!FIGHT_RESULTS.some((r) => r.value === result)) return { error: "Resultado no válido." };
  return {
    data: {
      profile_id: profileId,
      fighter,
      opponent: text(fd, "opponent", 120),
      discipline: text(fd, "discipline", 60),
      weight_class: text(fd, "weight_class", 60),
      result,
      method: result === "pendiente" ? null : text(fd, "method", 120),
    },
  };
}

export async function addFight(_prev: SiteFormState, fd: FormData): Promise<SiteFormState> {
  const eventId = idField(fd, "event_id");
  if (!eventId) return fail("Evento no válido.", fd);
  const { supabase } = await requireAdmin();
  const parsed = await readFight(fd, supabase);
  if ("error" in parsed) return fail(parsed.error, fd);

  const { count } = await supabase
    .from("event_fights")
    .select("id", { count: "exact", head: true })
    .eq("event_id", eventId);
  const { error } = await supabase
    .from("event_fights")
    .insert({ ...parsed.data, event_id: eventId, position: count ?? 0 });
  if (error) {
    console.error("[addFight]", error);
    return fail("No se pudo agregar la pelea.", fd);
  }
  updateTag(SITE_TAG.events);
  return { saved: true, savedAt: Date.now() };
}

export async function updateFight(_prev: SiteFormState, fd: FormData): Promise<SiteFormState> {
  const fightId = idField(fd, "fight_id");
  if (!fightId) return fail("Pelea no válida.", fd);
  const { supabase } = await requireAdmin();
  const parsed = await readFight(fd, supabase);
  if ("error" in parsed) return fail(parsed.error, fd);

  const { error } = await supabase.from("event_fights").update(parsed.data).eq("id", fightId);
  if (error) {
    console.error("[updateFight]", error);
    return fail("No se pudo guardar la pelea.", fd);
  }
  updateTag(SITE_TAG.events);
  return { saved: true };
}

export async function deleteFight(fightId: string) {
  if (!UUID.test(fightId)) return;
  const { supabase } = await requireAdmin();
  const { error } = await supabase.from("event_fights").delete().eq("id", fightId);
  if (error) console.error("[deleteFight]", error);
  updateTag(SITE_TAG.events);
  refresh();
}

// ── Coaches ─────────────────────────────────────────────────

export async function saveCoach(_prev: SiteFormState, fd: FormData): Promise<SiteFormState> {
  const coachId = idField(fd, "coach_id");
  if (coachId === false) return fail("Coach no válido.", fd);

  const full_name = text(fd, "full_name", 120)?.replace(/\s+/g, " ") ?? null;
  const phoneRaw = text(fd, "phone", 30);
  const phone = phoneRaw ? phoneRaw.replace(/[^\d+]/g, "") : null;
  const igRaw = text(fd, "instagram", 200);
  const instagram = igRaw ? instagramHandle(igRaw) : null;
  const photo_path = mediaPath(fd, "photo_path");
  const position = Number(text(fd, "position", 5) ?? 0);

  const is_coach = fd.get("is_coach") === "on";
  const is_fighter = fd.get("is_fighter") === "on";

  if (!full_name) return fail("Escribe el nombre.", fd);
  if (!is_coach && !is_fighter) return fail("Marca si es coach, peleador del gym o ambos.", fd);
  if (phone && phone.replace("+", "").length < 10)
    return fail("El WhatsApp debe tener al menos 10 dígitos.", fd);
  if (igRaw && !instagram) return fail("El usuario de Instagram no es válido.", fd);
  const facebook = facebookUrl(text(fd, "facebook", 300) ?? "");
  const tiktok = tiktokHandle(text(fd, "tiktok", 200) ?? "");
  const youtube = youtubeUrl(text(fd, "youtube", 300) ?? "");
  if (facebook === undefined) return fail("El Facebook no es válido: escribe el nombre de la página o pega su enlace.", fd);
  if (tiktok === undefined) return fail("El TikTok no es válido: escribe el usuario (@usuario) o pega el enlace del perfil.", fd);
  if (youtube === undefined)
    return fail("El YouTube no es válido: escribe el canal (@canal) o pega el enlace del canal (no el de un video).", fd);
  if (photo_path === false) return fail("La foto no es válida; vuelve a subirla.", fd);
  if (!Number.isInteger(position) || position < 0 || position > 999)
    return fail("El orden debe ser un número entre 0 y 999.", fd);

  const row = {
    full_name,
    is_coach,
    is_fighter,
    achievements: text(fd, "achievements", 2000),
    weight_class: text(fd, "weight_class", 60),
    nickname: text(fd, "nickname", 60),
    title: text(fd, "title", 80),
    disciplines: text(fd, "disciplines", 200),
    record: text(fd, "record", 40),
    bio: text(fd, "bio", 4000),
    personal_training: fd.get("personal_training") === "on",
    training_info: text(fd, "training_info", 2000),
    phone,
    instagram,
    facebook,
    tiktok,
    youtube,
    photo_path,
    position,
    published: fd.get("published") === "on",
  };

  const { supabase } = await requireAdmin();
  if (!coachId) {
    const { data, error } = await supabase.from("coaches").insert(row).select("id").single();
    if (error) {
      console.error("[saveCoach:insert]", error);
      return fail("No se pudo guardar el perfil.", fd);
    }
    updateTag(SITE_TAG.coaches);
    updateTag(SITE_TAG.events); // las peleas de eventos enlazan a los perfiles
    redirect(`/staff/sitio/coaches/${data.id}`);
  }

  const { data: before } = await supabase
    .from("coaches")
    .select("photo_path")
    .eq("id", coachId)
    .maybeSingle();
  if (!before) return fail("Coach no encontrado.", fd);
  const { error } = await supabase.from("coaches").update(row).eq("id", coachId);
  if (error) {
    console.error("[saveCoach:update]", error);
    return fail("No se pudo guardar el perfil.", fd);
  }
  await removeOldImage(supabase, before.photo_path, photo_path);
  updateTag(SITE_TAG.coaches);
  updateTag(SITE_TAG.events); // las peleas de eventos enlazan a los perfiles
  return { saved: true };
}

export async function deleteCoach(coachId: string) {
  if (!UUID.test(coachId)) return;
  const { supabase } = await requireAdmin();
  const { data } = await supabase
    .from("coaches")
    .delete()
    .eq("id", coachId)
    .select("photo_path")
    .maybeSingle();
  if (data) await removeOldImage(supabase, data.photo_path, null);
  updateTag(SITE_TAG.coaches);
  updateTag(SITE_TAG.events);
  redirect("/staff/sitio");
}

// ── Videos (de un coach o de un evento) ─────────────────────

/**
 * Enlace a guardar: los de "compartir" (TikTok vm.tiktok.com/…, Instagram instagram.com/share/…)
 * se resuelven a la publicación real, y se quitan los parámetros de rastreo (?igsh=, ?utm_…).
 */
async function canonicalVideoUrl(raw: string): Promise<string | null> {
  let url = raw.trim();
  if (!/^https?:\/\//i.test(url)) url = `https://${url}`; // pegado sin https://
  url = url.replace(/^http:\/\//i, "https://");
  if (isShareLink(url)) {
    try {
      const res = await fetch(url, { redirect: "follow", signal: AbortSignal.timeout(6000) });
      url = res.url;
    } catch (err) {
      console.error("[canonicalVideoUrl]", err);
      return null;
    }
  }
  const parsed = parseVideoUrl(url);
  if (!parsed) return null;
  if (parsed.provider === "tiktok") return `https://www.tiktok.com${new URL(url).pathname}`;
  if (parsed.provider === "instagram") {
    const kind = new URL(url).pathname.includes("/p/") ? "p" : new URL(url).pathname.includes("/tv/") ? "tv" : "reel";
    return `https://www.instagram.com/${kind}/${parsed.id}/`;
  }
  return url;
}

/** El formulario trae `coach_id` o `event_id`, según dónde se agrega el video. */
export async function addVideo(_prev: SiteFormState, fd: FormData): Promise<SiteFormState> {
  const coachId = idField(fd, "coach_id");
  const eventId = idField(fd, "event_id");
  if (coachId === false || eventId === false || !!coachId === !!eventId)
    return fail("No se pudo identificar dónde agregar el video.", fd);
  const rawUrl = text(fd, "url", 500);
  const fought_on = coachId ? text(fd, "fought_on", 10) : null;

  if (!rawUrl) return fail("Pega el enlace del video.", fd);
  const url = await canonicalVideoUrl(rawUrl);
  if (!url)
    return fail(
      videoUrlProblem(/^https?:\/\//i.test(rawUrl) ? rawUrl : `https://${rawUrl}`) ?? "Pega el enlace de un reel o publicación de Instagram, un video de TikTok o de YouTube.",
      fd,
    );
  // El título es opcional: si no se escribe, se usa uno genérico según la plataforma.
  const provider = parseVideoUrl(url)?.provider;
  const title =
    text(fd, "title", 120) ??
    (provider === "instagram" ? "Video de Instagram" : provider === "tiktok" ? "Video de TikTok" : "Video de YouTube");
  if (fought_on && !DATE.test(fought_on)) return fail("Fecha no válida.", fd);

  const { supabase } = await requireAdmin();
  const { error } = coachId
    ? await supabase.from("coach_videos").insert({ coach_id: coachId, title, url, fought_on })
    : await supabase.from("event_videos").insert({ event_id: eventId, title, url });
  if (error) {
    console.error("[addVideo]", error);
    return fail("No se pudo agregar el video.", fd);
  }
  updateTag(coachId ? SITE_TAG.coaches : SITE_TAG.events);
  return { saved: true };
}

export async function deleteVideo(videoId: string, owner: "coach" | "event") {
  if (!UUID.test(videoId)) return;
  const { supabase } = await requireAdmin();
  const { error } = await supabase
    .from(owner === "coach" ? "coach_videos" : "event_videos")
    .delete()
    .eq("id", videoId);
  if (error) console.error("[deleteVideo]", error);
  updateTag(owner === "coach" ? SITE_TAG.coaches : SITE_TAG.events);
  refresh();
}
