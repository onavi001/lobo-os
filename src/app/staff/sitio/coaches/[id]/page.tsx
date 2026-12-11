import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AuditList } from "@/components/audit-list";
import { secondaryButtonClass } from "@/components/form";
import { getStaffNames, requireAdmin } from "@/lib/auth";
import type { AuditRow, CoachWithVideos } from "@/types/db";
import { deleteCoach } from "../../actions";
import { CoachForm } from "../../coach-form";
import { DeleteButton, PublishedBadge } from "../../ui";
import { VideosEditor } from "../../videos-editor";

export const metadata = { title: "Perfil · LOBO MMA" };

const UUID = /^[0-9a-f-]{36}$/i;

export default function EditCoachPage({ params }: PageProps<"/staff/sitio/coaches/[id]">) {
  return (
    <>
      <Link href="/staff/sitio" className="text-sm text-muted hover:text-fg">
        ← Sitio
      </Link>
      <Suspense fallback={<p className="text-muted">Cargando perfil…</p>}>
        <CoachDetail params={params} />
      </Suspense>
    </>
  );
}

async function CoachDetail({ params }: { params: PageProps<"/staff/sitio/coaches/[id]">["params"] }) {
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  const { supabase } = await requireAdmin();

  const { data: coach, error } = await supabase
    .from("coaches")
    .select("*, coach_videos(*)")
    .eq("id", id)
    .order("fought_on", { referencedTable: "coach_videos", ascending: false, nullsFirst: false })
    .order("created_at", { referencedTable: "coach_videos", ascending: false })
    .maybeSingle<CoachWithVideos>();
  if (error) throw error;
  if (!coach) notFound();

  const [auditRes, names] = await Promise.all([
    supabase
      .from("audit_log")
      .select("*")
      .in("record_id", [coach.id, ...coach.coach_videos.map((v) => v.id)])
      .order("changed_at", { ascending: false })
      .limit(30)
      .returns<AuditRow[]>(),
    getStaffNames(),
  ]);
  if (auditRes.error) throw auditRes.error;

  return (
    <>
      <header className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-bold">{coach.full_name}</h1>
        <PublishedBadge published={coach.published} />
        {coach.published && (
          <Link
            href={coach.is_fighter ? `/peleadores/${coach.id}` : `/coaches/${coach.id}`}
            target="_blank"
            className={`${secondaryButtonClass} ml-auto py-1.5 text-sm`}
          >
            Ver en el sitio ↗
          </Link>
        )}
      </header>

      <section className="rounded-2xl border border-line bg-surface p-5">
        <CoachForm coach={coach} />
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-bold">Videos de peleas</h2>
        <VideosEditor owner="coach" ownerId={coach.id} videos={coach.coach_videos} />
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-bold">Historial de cambios</h2>
        <AuditList rows={auditRes.data} names={names} />
      </section>

      <DeleteButton
        action={deleteCoach.bind(null, coach.id)}
        confirmText={`¿Borrar el perfil de ${coach.full_name} y sus videos? No se puede deshacer.`}
        className="self-start"
      >
        Borrar perfil
      </DeleteButton>
    </>
  );
}
