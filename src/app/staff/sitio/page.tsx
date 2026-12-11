import Link from "next/link";
import { Suspense } from "react";
import { primaryButtonClass, secondaryButtonClass } from "@/components/form";
import { requireAdmin } from "@/lib/auth";
import { formatEventDate } from "@/lib/format";
import type { CoachRow, EventWithFights } from "@/types/db";
import { PublishedBadge } from "./ui";

export const metadata = { title: "Sitio · LOBO MMA" };

export default function SitePage() {
  return (
    <>
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Sitio público</h1>
          <p className="text-sm text-muted">
            Eventos y coaches que ve cualquier persona. Solo se muestra lo marcado como publicado.
          </p>
        </div>
        <Link href="/" target="_blank" className={secondaryButtonClass}>
          Ver sitio ↗
        </Link>
      </header>
      <Suspense fallback={<p className="text-muted">Cargando…</p>}>
        <SiteContent />
      </Suspense>
    </>
  );
}

async function SiteContent() {
  const { supabase } = await requireAdmin();
  const [eventsRes, coachesRes] = await Promise.all([
    supabase
      .from("events")
      .select("*, event_fights(id)")
      .order("starts_at", { ascending: false })
      .returns<(Omit<EventWithFights, "event_fights"> & { event_fights: { id: string }[] })[]>(),
    supabase
      .from("coaches")
      .select("*, coach_videos(id)")
      .order("position")
      .order("full_name")
      .returns<(CoachRow & { coach_videos: { id: string }[] })[]>(),
  ]);
  if (eventsRes.error) throw eventsRes.error;
  if (coachesRes.error) throw coachesRes.error;

  return (
    <>
      <section className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg font-bold">Eventos</h2>
          <Link href="/staff/sitio/eventos/nuevo" className={primaryButtonClass}>
            Nuevo evento
          </Link>
        </div>
        {eventsRes.data.length === 0 ? (
          <p className="text-muted">Todavía no hay eventos.</p>
        ) : (
          <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
            {eventsRes.data.map((e) => (
              <li key={e.id}>
                <Link
                  href={`/staff/sitio/eventos/${e.id}`}
                  className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3 hover:bg-surface-raised"
                >
                  <span className="flex-1 font-semibold">{e.title}</span>
                  <span className="text-sm text-muted">
                    {formatEventDate(e.starts_at, { weekday: false })} · {e.venue}
                  </span>
                  <span className="text-sm text-muted">
                    {e.event_fights.length} {e.event_fights.length === 1 ? "pelea" : "peleas"}
                  </span>
                  <PublishedBadge published={e.published} />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg font-bold">Coaches</h2>
          <Link href="/staff/sitio/coaches/nuevo" className={primaryButtonClass}>
            Nuevo coach
          </Link>
        </div>
        {coachesRes.data.length === 0 ? (
          <p className="text-muted">Todavía no hay coaches.</p>
        ) : (
          <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
            {coachesRes.data.map((c) => (
              <li key={c.id}>
                <Link
                  href={`/staff/sitio/coaches/${c.id}`}
                  className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3 hover:bg-surface-raised"
                >
                  <span className="flex-1 font-semibold">
                    {c.full_name}
                    {c.nickname && <span className="font-normal text-muted"> “{c.nickname}”</span>}
                  </span>
                  <span className="text-sm text-muted">{c.title}</span>
                  <span className="text-sm text-muted">
                    {c.coach_videos.length} {c.coach_videos.length === 1 ? "video" : "videos"}
                  </span>
                  <PublishedBadge published={c.published} />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
