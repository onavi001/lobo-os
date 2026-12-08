import Link from "next/link";
import { notFound } from "next/navigation";
import QRCode from "qrcode";
import { Suspense } from "react";
import { AuditList } from "@/components/audit-list";
import { CheckinBadge, MembershipBadge } from "@/components/badges";
import { primaryButtonClass } from "@/components/form";
import { getStaffNames, requireStaff } from "@/lib/auth";
import { emailConfigured } from "@/lib/email";
import { daysLabel, formatDate, formatDateTime, formatMoney, todayMx } from "@/lib/format";
import { relativeDay, reminderMessage, welcomeMessage, whatsappNumber } from "@/lib/reminders";
import {
  PAYMENT_METHODS,
  type AuditRow,
  type CheckinRow,
  type MemberStatusRow,
  type MembershipRow,
  type ReminderRow,
} from "@/types/db";
import { MemberForm } from "../member-form";
import { ReminderCard } from "./reminder-card";
import { WelcomeCard } from "./welcome-card";

export const metadata = { title: "Socio · LOBO MMA" };

const UUID = /^[0-9a-f-]{36}$/i;

export default function MemberPage({ params }: PageProps<"/staff/socios/[id]">) {
  return (
    <>
      <Link href="/staff/socios" className="text-sm text-muted hover:text-fg">
        ← Socios
      </Link>
      <Suspense fallback={<p className="text-muted">Cargando socio…</p>}>
        <MemberDetail params={params} />
      </Suspense>
    </>
  );
}

async function MemberDetail({ params }: { params: PageProps<"/staff/socios/[id]">["params"] }) {
  const { id } = await params;
  if (!UUID.test(id)) notFound();

  const { supabase } = await requireStaff();
  const [memberRes, paymentsRes, checkinsRes, remindersRes] = await Promise.all([
    supabase.from("member_status").select("*").eq("id", id).maybeSingle<MemberStatusRow>(),
    supabase
      .from("memberships")
      .select("*")
      .eq("member_id", id)
      .order("end_date", { ascending: false })
      .returns<MembershipRow[]>(),
    supabase
      .from("checkins")
      .select("*")
      .eq("member_id", id)
      .order("checked_at", { ascending: false })
      .limit(15)
      .returns<CheckinRow[]>(),
    supabase
      .from("reminders")
      .select("*")
      .eq("member_id", id)
      .order("sent_at", { ascending: false })
      .limit(30)
      .returns<ReminderRow[]>(),
  ]);
  if (memberRes.error) throw memberRes.error;
  if (!memberRes.data) notFound();
  if (paymentsRes.error) throw paymentsRes.error;
  if (checkinsRes.error) throw checkinsRes.error;
  if (remindersRes.error) throw remindersRes.error;

  const m = memberRes.data;
  const payments = paymentsRes.data;
  const checkins = checkinsRes.data;

  // Historial: cambios al socio y a sus pagos.
  const [auditRes, names] = await Promise.all([
    supabase
      .from("audit_log")
      .select("*")
      .in("record_id", [m.id, ...payments.map((p) => p.id)])
      .order("changed_at", { ascending: false })
      .limit(50)
      .returns<AuditRow[]>(),
    getStaffNames(),
  ]);
  if (auditRes.error) throw auditRes.error;
  const today = todayMx();
  const who = (id: string | null) => (id ? (names.get(id) ?? "Cuenta eliminada") : null);
  const waNumber = whatsappNumber(m.phone);
  const [qrSvg, qrPng] = await Promise.all([
    QRCode.toString(m.member_code, { type: "svg", margin: 1, width: 160 }),
    // PNG grande para adjuntarlo en WhatsApp y que el lector lo escanee desde la pantalla del teléfono.
    QRCode.toDataURL(m.member_code, { margin: 2, width: 512 }),
  ]);
  // Una sola consulta para los dos tipos de envío; se separan aquí.
  const welcomes = remindersRes.data.filter((r) => r.kind === "bienvenida").slice(0, 3);
  const renewals = remindersRes.data.filter((r) => r.kind !== "bienvenida").slice(0, 5);
  const sentList = (rows: ReminderRow[], emptyText: string) =>
    rows.length === 0 ? (
      <p className="text-muted">{emptyText}</p>
    ) : (
      <ul className="flex flex-col gap-2">
        {rows.map((r) => (
          <li key={r.id} title={r.message}>
            <span className="font-semibold">{r.channel === "whatsapp" ? "WhatsApp" : "Correo"}</span>{" "}
            · {relativeDay(r.sent_at, today)}
            <span className="block text-muted">
              {formatDateTime(r.sent_at)} · {who(r.sent_by) ?? "—"}
            </span>
          </li>
        ))}
      </ul>
    );
  const methodLabel = (v: string) => PAYMENT_METHODS.find((p) => p.value === v)?.label ?? v;

  return (
    <>
      <header className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-bold">{m.full_name}</h1>
        <MembershipBadge status={m.status} active={m.active} />
      </header>

      <div className="grid gap-6 md:grid-cols-[1fr_auto]">
        <section className="flex flex-col gap-4 rounded-2xl border border-line bg-surface p-5">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-sm text-muted">Membresía</p>
              <p className="text-xl font-bold">
                {m.current_end_date ? `Vence ${formatDate(m.current_end_date)}` : "Sin pagos"}
              </p>
              {m.current_end_date && <p className="text-muted">{daysLabel(m.days_remaining)}</p>}
            </div>
            <Link href={`/staff/socios/${m.id}/renovar`} className={primaryButtonClass}>
              Registrar pago
            </Link>
          </div>
        </section>

        <section className="flex flex-col items-center gap-2 rounded-2xl border border-line bg-surface p-5">
          {/* SVG generado en el servidor a partir del código validado del socio. */}
          <div
            className="overflow-hidden rounded-lg"
            dangerouslySetInnerHTML={{ __html: qrSvg }}
          />
          <p className="font-mono text-2xl tracking-widest">{m.member_code}</p>
          <p className="text-xs text-muted">Código de socio</p>
        </section>
      </div>

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-bold">Bienvenida y código de acceso</h2>
        <div className="grid gap-4 rounded-2xl border border-line bg-surface p-5 md:grid-cols-[1fr_16rem]">
          <WelcomeCard
            memberId={m.id}
            memberCode={m.member_code}
            suggestedMessage={welcomeMessage(m)}
            waNumber={waNumber}
            qrPng={qrPng}
          />
          <div className="flex flex-col gap-2 text-sm">
            <p className="font-semibold text-muted">Bienvenidas enviadas</p>
            {sentList(welcomes, "Ninguna todavía.")}
          </div>
        </div>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-bold">Recordatorio de renovación</h2>
        <div className="grid gap-4 rounded-2xl border border-line bg-surface p-5 md:grid-cols-[1fr_16rem]">
          <ReminderCard
            memberId={m.id}
            suggestedMessage={reminderMessage(m)}
            waNumber={waNumber}
            email={m.email}
            emailReady={emailConfigured()}
          />
          <div className="flex flex-col gap-2 text-sm">
            <p className="font-semibold text-muted">Últimos recordatorios</p>
            {sentList(renewals, "Ninguno todavía.")}
          </div>
        </div>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-bold">Pagos</h2>
        {payments.length === 0 ? (
          <p className="text-muted">Sin pagos registrados.</p>
        ) : (
          <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
            {payments.map((p) => (
              <li key={p.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3">
                <span className="flex-1">
                  {formatDate(p.start_date)} → {formatDate(p.end_date)}
                </span>
                <span className="text-muted">{methodLabel(p.payment_method)}</span>
                <span className="w-28 text-right font-semibold">{formatMoney(p.amount)}</span>
                <span className="w-full text-sm text-muted">
                  {[who(p.created_by) && `Registró ${who(p.created_by)}`, p.notes]
                    .filter(Boolean)
                    .join(" · ")}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-bold">Últimas entradas</h2>
        {checkins.length === 0 ? (
          <p className="text-muted">Sin entradas.</p>
        ) : (
          <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
            {checkins.map((c) => (
              <li key={c.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3">
                <span className="flex-1 text-muted">{formatDateTime(c.checked_at)}</span>
                {who(c.resolved_by) && (
                  <span className="text-sm text-muted">por {who(c.resolved_by)}</span>
                )}
                <CheckinBadge result={c.result} renewed={c.renewal_membership_id !== null} />
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-bold">Historial de cambios</h2>
        <AuditList rows={auditRes.data} names={names} />
      </section>

      <section className="flex max-w-lg flex-col gap-3">
        <h2 className="text-lg font-bold">Datos del socio</h2>
        <div className="rounded-2xl border border-line bg-surface p-5">
          <MemberForm member={m} />
        </div>
      </section>
    </>
  );
}
