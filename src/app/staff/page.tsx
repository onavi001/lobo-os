import Link from "next/link";
import { cache, Suspense } from "react";
import { LiveCheckins } from "@/components/live-checkins";
import { CheckinBadge } from "@/components/badges";
import { primaryButtonClass, secondaryButtonClass } from "@/components/form";
import { AlertIcon } from "@/components/icons";
import { getStaffNames, requireStaff } from "@/lib/auth";
import { formatTime, todayMx } from "@/lib/format";
import type { CheckinRow } from "@/types/db";
import { resolveCheckin } from "./actions";

export const metadata = { title: "Recepción · LOBO MMA" };

type CheckinWithMember = CheckinRow & {
  members: { full_name: string; member_code: string; active: boolean };
};

export default function ReceptionPage() {
  return (
    <>
      <LiveCheckins />
      <Suspense fallback={<SectionSkeleton title="Alertas" />}>
        <PendingAlerts />
      </Suspense>
      <Suspense fallback={<SectionSkeleton title="Entradas de hoy" />}>
        <TodayCheckins />
      </Suspense>
    </>
  );
}

// Alertas y lista comparten una sola consulta por request.
const getTodayCheckins = cache(async () => {
  const { supabase } = await requireStaff();
  const { data, error } = await supabase
    .from("checkins")
    .select("*, members(full_name, member_code, active)")
    .eq("local_date", todayMx())
    .order("checked_at", { ascending: false })
    .returns<CheckinWithMember[]>();
  if (error) throw error;
  return data;
});

function overdueText(c: CheckinWithMember): string {
  if (!c.members.active) return "Socio dado de baja";
  if (c.days_overdue === null) return "Sin pagos registrados";
  if (c.days_overdue === 0) return "Venció hoy";
  return `Vencida hace ${c.days_overdue} ${c.days_overdue === 1 ? "día" : "días"}`;
}

async function PendingAlerts() {
  const pending = (await getTodayCheckins()).filter((c) => c.result === "pendiente");

  if (pending.length === 0) {
    return (
      <section className="rounded-2xl border border-line bg-surface px-5 py-4 text-muted">
        Sin alertas. Los socios vencidos que intenten entrar aparecerán aquí.
      </section>
    );
  }

  return (
    <section aria-label="Alertas de socios vencidos" className="flex flex-col gap-3">
      {pending.map((c) => (
        <article
          key={c.id}
          role="alert"
          className="flex flex-col gap-4 rounded-2xl border-2 border-vencida bg-vencida/10 p-5 sm:flex-row sm:items-center"
        >
          <div className="flex flex-1 items-start gap-3">
            <AlertIcon className="mt-1 size-7 shrink-0 text-vencida" />
            <div>
              <p className="text-xl font-bold">{c.members.full_name}</p>
              <p className="font-semibold text-vencida">{overdueText(c)}</p>
              <p className="text-sm text-muted">
                Código {c.members.member_code} · {formatTime(c.checked_at)}
              </p>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-2 sm:flex">
            <form action={resolveCheckin}>
              <input type="hidden" name="checkin_id" value={c.id} />
              <input type="hidden" name="result" value="autorizada_por_recepcion" />
              <button className={`${secondaryButtonClass} w-full`}>Dejar pasar</button>
            </form>
            <Link
              href={`/staff/socios/${c.member_id}/renovar?checkin=${c.id}`}
              className={`${primaryButtonClass} text-center`}
            >
              Renovar ahora
            </Link>
            <form action={resolveCheckin}>
              <input type="hidden" name="checkin_id" value={c.id} />
              <input type="hidden" name="result" value="rechazada" />
              <button className={`${secondaryButtonClass} w-full hover:border-vencida`}>
                Rechazar
              </button>
            </form>
          </div>
        </article>
      ))}
    </section>
  );
}

async function TodayCheckins() {
  const [checkins, names] = await Promise.all([getTodayCheckins(), getStaffNames()]);

  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-lg font-bold">
        Entradas de hoy <span className="text-muted">({checkins.length})</span>
      </h2>
      {checkins.length === 0 ? (
        <p className="text-muted">Todavía no hay entradas.</p>
      ) : (
        <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
          {checkins.map((c) => (
            <li key={c.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3">
              <span className="w-20 font-mono text-sm text-muted">{formatTime(c.checked_at)}</span>
              <Link
                href={`/staff/socios/${c.member_id}`}
                className="min-w-0 flex-1 font-semibold hover:text-brand"
              >
                {c.members.full_name}
              </Link>
              {c.resolved_by && (
                <span className="order-last w-full pl-24 text-sm text-muted sm:order-none sm:w-auto sm:pl-0">
                  por {names.get(c.resolved_by) ?? "—"}
                </span>
              )}
              <CheckinBadge result={c.result} renewed={c.renewal_membership_id !== null} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function SectionSkeleton({ title }: { title: string }) {
  return (
    <section aria-busy className="rounded-2xl border border-line bg-surface px-5 py-4 text-muted">
      Cargando {title.toLowerCase()}…
    </section>
  );
}
