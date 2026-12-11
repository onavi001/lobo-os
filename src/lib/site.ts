import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { todayMx } from "@/lib/format";
import { createPublicClient } from "@/lib/supabase/public";
import type {
  CoachRow,
  CoachWithVideos,
  EventDetail,
  EventWithFights,
  ProfileDetail,
  ProfileFight,
} from "@/types/db";

/**
 * Datos del sitio público. Van en caché (el hosting los sirve sin consultar Supabase en cada visita)
 * y se renuevan cuando el admin guarda un cambio (`updateTag`) o, a más tardar, cada hora — así un
 * evento pasa solo de "Próximos" a "Resultados" el día siguiente.
 */
export const SITE_TAG = { events: "site-events", coaches: "site-coaches" } as const;

const UUID = /^[0-9a-f-]{36}$/i;

const gymDate = (ts: string) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "America/Mexico_City" }).format(new Date(ts));

export async function getPublicEvents(): Promise<{
  upcoming: EventWithFights[];
  past: EventWithFights[];
}> {
  "use cache";
  cacheTag(SITE_TAG.events, SITE_TAG.coaches); // las peleas enlazan a perfiles
  cacheLife("hours");

  const { data, error } = await createPublicClient()
    .from("events")
    .select("*, event_fights(*, profile:coaches(id))")
    .order("starts_at", { ascending: true })
    .order("position", { referencedTable: "event_fights", ascending: true })
    .order("created_at", { referencedTable: "event_fights", ascending: true })
    .returns<EventWithFights[]>();
  if (error) throw error;

  // Un evento sigue en "Próximos" todo el día en que ocurre.
  const today = todayMx();
  return {
    upcoming: data.filter((e) => gymDate(e.starts_at) >= today),
    past: data.filter((e) => gymDate(e.starts_at) < today).reverse(),
  };
}

export async function getPublicEvent(id: string): Promise<EventDetail | null> {
  "use cache";
  cacheTag(SITE_TAG.events, SITE_TAG.coaches); // las peleas enlazan a perfiles
  cacheLife("hours");
  if (!UUID.test(id)) return null;

  const { data, error } = await createPublicClient()
    .from("events")
    .select("*, event_fights(*, profile:coaches(id)), event_videos(*)")
    .eq("id", id)
    .order("position", { referencedTable: "event_fights", ascending: true })
    .order("created_at", { referencedTable: "event_fights", ascending: true })
    .order("created_at", { referencedTable: "event_videos", ascending: true })
    .maybeSingle<EventDetail>();
  if (error) throw error;
  return data;
}

export async function getPublicCoaches(): Promise<CoachRow[]> {
  "use cache";
  cacheTag(SITE_TAG.coaches);
  cacheLife("hours");

  const { data, error } = await createPublicClient()
    .from("coaches")
    .select("*")
    .eq("is_coach", true)
    .order("position", { ascending: true })
    .order("full_name", { ascending: true })
    .returns<CoachRow[]>();
  if (error) throw error;
  return data;
}

/** Peleadores del gym: primero los que tienen títulos (campeones), luego por orden y nombre. */
export async function getPublicFighters(): Promise<CoachRow[]> {
  "use cache";
  cacheTag(SITE_TAG.coaches);
  cacheLife("hours");

  const { data, error } = await createPublicClient()
    .from("coaches")
    .select("*")
    .eq("is_fighter", true)
    .order("position", { ascending: true })
    .order("full_name", { ascending: true })
    .returns<CoachRow[]>();
  if (error) throw error;
  const champ = (c: CoachRow) => (c.achievements?.trim() ? 0 : 1);
  return [...data].sort((a, b) => champ(a) - champ(b)); // estable: conserva el orden dentro de cada grupo
}

/** Perfil público (coach y/o peleador) con sus videos y su historial de peleas en eventos del gym. */
export async function getPublicProfile(id: string): Promise<ProfileDetail | null> {
  "use cache";
  cacheTag(SITE_TAG.coaches, SITE_TAG.events);
  cacheLife("hours");
  if (!UUID.test(id)) return null;

  const supabase = createPublicClient();
  const [profileRes, fightsRes] = await Promise.all([
    supabase
      .from("coaches")
      .select("*, coach_videos(*)")
      .eq("id", id)
      .order("fought_on", { referencedTable: "coach_videos", ascending: false, nullsFirst: false })
      .order("created_at", { referencedTable: "coach_videos", ascending: false })
      .maybeSingle<CoachWithVideos>(),
    // La RLS solo deja ver peleas de eventos publicados.
    supabase
      .from("event_fights")
      .select("*, events!inner(id, title, starts_at)")
      .eq("profile_id", id)
      .returns<ProfileFight[]>(),
  ]);
  if (profileRes.error) throw profileRes.error;
  if (fightsRes.error) throw fightsRes.error;
  if (!profileRes.data) return null;
  const fights = [...fightsRes.data].sort((a, b) => b.events.starts_at.localeCompare(a.events.starts_at));
  return { ...profileRes.data, fights };
}
