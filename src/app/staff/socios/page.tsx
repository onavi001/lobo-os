import Link from "next/link";
import { Suspense } from "react";
import { MembershipBadge } from "@/components/badges";
import { inputClass, primaryButtonClass } from "@/components/form";
import { requireStaff } from "@/lib/auth";
import { daysLabel, formatDate } from "@/lib/format";
import type { MemberStatusRow } from "@/types/db";

export const metadata = { title: "Socios · LOBO MMA" };

const FILTERS = [
  { value: "todos", label: "Todos" },
  { value: "por_vencer", label: "Por vencer" },
  { value: "vencida", label: "Vencidos" },
  { value: "baja", label: "Bajas" },
] as const;
type Filter = (typeof FILTERS)[number]["value"];

export default function MembersPage({ searchParams }: PageProps<"/staff/socios">) {
  return (
    <>
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-bold">Socios</h1>
        <Link href="/staff/socios/nuevo" className={primaryButtonClass}>
          + Nuevo socio
        </Link>
      </div>
      <Suspense fallback={<p className="text-muted">Cargando socios…</p>}>
        <MembersList searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function MembersList({
  searchParams,
}: {
  searchParams: PageProps<"/staff/socios">["searchParams"];
}) {
  const sp = await searchParams;
  const filter: Filter = FILTERS.some((f) => f.value === sp.estado)
    ? (sp.estado as Filter)
    : "todos";
  // Quita caracteres con significado en los filtros de PostgREST.
  const q = String(sp.q ?? "").replace(/[,()%*\\.:"']/g, "").trim().slice(0, 50);

  const { supabase } = await requireStaff();
  let query = supabase
    .from("member_status")
    .select("*")
    .order("days_remaining", { ascending: true, nullsFirst: true })
    .order("full_name");

  if (filter === "baja") query = query.eq("active", false);
  else {
    query = query.eq("active", true);
    if (filter !== "todos") query = query.eq("status", filter);
  }
  if (q) query = query.or(`full_name.ilike.%${q}%,member_code.ilike.%${q}%`);

  const { data, error } = await query.returns<MemberStatusRow[]>();
  if (error) throw error;

  return (
    <>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <nav className="flex gap-1 overflow-x-auto" aria-label="Filtrar por estado">
          {FILTERS.map((f) => {
            const params = new URLSearchParams({ estado: f.value, ...(q && { q }) });
            const current = f.value === filter;
            return (
              <Link
                key={f.value}
                href={`/staff/socios?${params}`}
                aria-current={current ? "page" : undefined}
                className={`whitespace-nowrap rounded-full px-4 py-2 text-sm font-semibold ${
                  current ? "bg-brand text-bg" : "bg-surface-raised text-muted hover:text-fg"
                }`}
              >
                {f.label}
              </Link>
            );
          })}
        </nav>
        <form className="sm:ml-auto sm:w-64" role="search">
          <input type="hidden" name="estado" value={filter} />
          <input
            name="q"
            defaultValue={q}
            placeholder="Buscar nombre o código"
            aria-label="Buscar socio"
            className={inputClass}
          />
        </form>
      </div>

      {data.length === 0 ? (
        <p className="text-muted">No hay socios con este filtro.</p>
      ) : (
        <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
          {data.map((m) => (
            <li key={m.id}>
              <Link
                href={`/staff/socios/${m.id}`}
                className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3 hover:bg-surface-raised"
              >
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">{m.full_name}</span>
                  <span className="font-mono text-sm text-muted">{m.member_code}</span>
                </span>
                <span className="text-right text-sm text-muted">
                  <span className="block">{daysLabel(m.days_remaining)}</span>
                  {m.current_end_date && <span>Vence {formatDate(m.current_end_date)}</span>}
                </span>
                <MembershipBadge status={m.status} active={m.active} />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
