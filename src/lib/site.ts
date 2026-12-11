import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { todayMx } from "@/lib/format";
import { createPublicClient } from "@/lib/supabase/public";
import type { CoachRow, CoachWithVideos, EventDetail, EventWithFights } from "@/types/db";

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
  cacheTag(SITE_TAG.events);
  cacheLife("hours");

  const { data, error } = await createPublicClient()
    .from("events")
    .select("*, event_fights(*)")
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
  cacheTag(SITE_TAG.events);
  cacheLife("hours");
  if (!UUID.test(id)) return null;

  const { data, error } = await createPublicClient()
    .from("events")
    .select("*, event_fights(*), event_videos(*)")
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
    .order("position", { ascending: true })
    .order("full_name", { ascending: true })
    .returns<CoachRow[]>();
  if (error) throw error;
  return data;
}

export async function getPublicCoach(id: string): Promise<CoachWithVideos | null> {
  "use cache";
  cacheTag(SITE_TAG.coaches);
  cacheLife("hours");
  if (!UUID.test(id)) return null;

  const { data, error } = await createPublicClient()
    .from("coaches")
    .select("*, coach_videos(*)")
    .eq("id", id)
    .order("fought_on", { referencedTable: "coach_videos", ascending: false, nullsFirst: false })
    .order("created_at", { referencedTable: "coach_videos", ascending: false })
    .maybeSingle<CoachWithVideos>();
  if (error) throw error;
  return data;
}
