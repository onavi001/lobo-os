import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AuditList } from "@/components/audit-list";
import { secondaryButtonClass } from "@/components/form";
import { getStaffNames, requireAdmin } from "@/lib/auth";
import type { AuditRow, EventDetail } from "@/types/db";
import { deleteEvent } from "../../actions";
import { EventForm } from "../../event-form";
import { DeleteButton, PublishedBadge } from "../../ui";
import { VideosEditor } from "../../videos-editor";
import { FightsEditor } from "./fights-editor";

export const metadata = { title: "Evento · LOBO MMA" };

const UUID = /^[0-9a-f-]{36}$/i;

export default function EditEventPage({ params }: PageProps<"/staff/sitio/eventos/[id]">) {
  return (
    <>
      <Link href="/staff/sitio" className="text-sm text-muted hover:text-fg">
        ← Sitio
      </Link>
      <Suspense fallback={<p className="text-muted">Cargando evento…</p>}>
        <EventDetail params={params} />
      </Suspense>
    </>
  );
}

async function EventDetail({ params }: { params: PageProps<"/staff/sitio/eventos/[id]">["params"] }) {
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  const { supabase } = await requireAdmin();

  const { data: event, error } = await supabase
    .from("events")
    .select("*, event_fights(*), event_videos(*)")
    .eq("id", id)
    .order("position", { referencedTable: "event_fights" })
    .order("created_at", { referencedTable: "event_fights" })
    .order("created_at", { referencedTable: "event_videos" })
    .maybeSingle<EventDetail>();
  if (error) throw error;
  if (!event) notFound();

  const [auditRes, names, fightersRes] = await Promise.all([
    supabase
      .from("audit_log")
      .select("*")
      .in("record_id", [event.id, ...event.event_fights.map((f) => f.id), ...event.event_videos.map((v) => v.id)])
      .order("changed_at", { ascending: false })
      .limit(30)
      .returns<AuditRow[]>(),
    getStaffNames(),
    // Perfiles de peleadores para ligar cada pelea (incluye borradores: el staff los ve todos).
    supabase.from("coaches").select("id, full_name").eq("is_fighter", true).order("full_name"),
  ]);
  if (auditRes.error) throw auditRes.error;
  if (fightersRes.error) throw fightersRes.error;

  return (
    <>
      <header className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-bold">{event.title}</h1>
        <PublishedBadge published={event.published} />
        {event.published && (
          <Link href={`/eventos/${event.id}`} target="_blank" className={`${secondaryButtonClass} ml-auto py-1.5 text-sm`}>
            Ver en el sitio ↗
          </Link>
        )}
      </header>

      <section className="rounded-2xl border border-line bg-surface p-5">
        <EventForm event={event} />
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-bold">Peleas del gym</h2>
        <FightsEditor eventId={event.id} fights={event.event_fights} fighters={fightersRes.data} />
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-bold">Videos</h2>
        <p className="-mt-2 text-sm text-muted">Promo del evento, reels o las peleas de la velada.</p>
        <VideosEditor owner="event" ownerId={event.id} videos={event.event_videos} />
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-bold">Historial de cambios</h2>
        <AuditList rows={auditRes.data} names={names} />
      </section>

      <DeleteButton
        action={deleteEvent.bind(null, event.id)}
        confirmText={`¿Borrar “${event.title}” y todas sus peleas? No se puede deshacer.`}
        className="self-start"
      >
        Borrar evento
      </DeleteButton>
    </>
  );
}
