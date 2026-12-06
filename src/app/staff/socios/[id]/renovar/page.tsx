import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { MembershipBadge } from "@/components/badges";
import { requireStaff } from "@/lib/auth";
import { daysLabel, formatDate } from "@/lib/format";
import type { MemberStatusRow } from "@/types/db";
import { RenewForm } from "./renew-form";

export const metadata = { title: "Registrar pago · LOBO MMA" };

const UUID = /^[0-9a-f-]{36}$/i;

type Props = PageProps<"/staff/socios/[id]/renovar">;

export default function RenewPage({ params, searchParams }: Props) {
  return (
    <div className="flex max-w-2xl flex-col gap-6">
      <Suspense fallback={<p className="text-muted">Cargando…</p>}>
        <Renew params={params} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Renew({ params, searchParams }: Pick<Props, "params" | "searchParams">) {
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  if (!UUID.test(id)) notFound();
  const checkinId = typeof sp.checkin === "string" && UUID.test(sp.checkin) ? sp.checkin : null;

  const { supabase } = await requireStaff();
  const [memberRes, startRes, lastRes] = await Promise.all([
    supabase.from("member_status").select("*").eq("id", id).maybeSingle<MemberStatusRow>(),
    supabase.rpc("next_period_start", { p_member_id: id }),
    supabase
      .from("memberships")
      .select("amount")
      .eq("member_id", id)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle<{ amount: number }>(),
  ]);
  if (memberRes.error) throw memberRes.error;
  if (!memberRes.data) notFound();
  if (startRes.error) throw startRes.error;

  const m = memberRes.data;
  const back = checkinId ? "/staff" : `/staff/socios/${m.id}`;

  return (
    <>
      <Link href={back} className="text-sm text-muted hover:text-fg">
        ← {checkinId ? "Recepción" : m.full_name}
      </Link>
      <header className="flex flex-col gap-2">
        <h1 className="text-2xl font-bold">
          {checkinId ? "Renovar ahora" : "Registrar pago"} · {m.full_name}
        </h1>
        <div className="flex flex-wrap items-center gap-3 text-muted">
          <MembershipBadge status={m.status} active={m.active} />
          {m.current_end_date ? (
            <span>
              Vence {formatDate(m.current_end_date)} · {daysLabel(m.days_remaining)}
            </span>
          ) : (
            <span>Primer pago</span>
          )}
        </div>
      </header>
      <div className="rounded-2xl border border-line bg-surface p-5">
        <RenewForm
          memberId={m.id}
          checkinId={checkinId}
          suggestedStart={startRes.data as string}
          suggestedAmount={lastRes.data?.amount ?? null}
        />
      </div>
    </>
  );
}
