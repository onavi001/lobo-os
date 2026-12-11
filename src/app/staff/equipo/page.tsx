import { Suspense } from "react";
import { secondaryButtonClass } from "@/components/form";
import { requireAdmin } from "@/lib/auth";
import { formatDate } from "@/lib/format";
import { STAFF_ROLES, type StaffRow } from "@/types/db";
import { setStaffActive } from "./actions";
import { CreateStaffForm } from "./create-staff-form";
import { ResetPasswordButton } from "./reset-password-button";

export const metadata = { title: "Equipo · LOBO MMA" };

export default function TeamPage() {
  return (
    <>
      <h1 className="text-2xl font-bold">Equipo</h1>
      <Suspense fallback={<p className="text-muted">Cargando…</p>}>
        <Team />
      </Suspense>
    </>
  );
}

async function Team() {
  const { supabase, staff: me } = await requireAdmin();
  const { data, error } = await supabase
    .from("staff")
    .select("*")
    .order("active", { ascending: false })
    .order("created_at")
    .returns<StaffRow[]>();
  if (error) throw error;

  const roleLabel = (r: string) => STAFF_ROLES.find((x) => x.value === r)?.label ?? r;

  return (
    <>
      <section className="flex flex-col gap-3 rounded-2xl border border-line bg-surface p-5">
        <h2 className="text-lg font-bold">Agregar cuenta</h2>
        <p className="text-sm text-muted">
          Se crea con una contraseña temporal que te mostraremos una vez para que se la entregues.
          Todo lo que haga cada cuenta (altas, ediciones, pagos, alertas) queda registrado a su
          nombre.
        </p>
        <CreateStaffForm />
      </section>

      <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
        {data.map((s) => {
          const isMe = s.user_id === me.id;
          return (
            <li key={s.user_id} className={`flex flex-col gap-3 px-4 py-4 ${s.active ? "" : "opacity-60"}`}>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <span className="font-semibold">{s.full_name}</span>
                {isMe && <span className="text-sm text-muted">(tú)</span>}
                <span className="rounded-full bg-surface-raised px-2.5 py-0.5 text-sm text-muted">
                  {roleLabel(s.role)}
                </span>
                {!s.active && (
                  <span className="rounded-full bg-surface-raised px-2.5 py-0.5 text-sm font-semibold text-muted">
                    Desactivada
                  </span>
                )}
                {s.active && s.must_change_password && (
                  <span className="rounded-full bg-por-vencer/15 px-2.5 py-0.5 text-sm font-semibold text-por-vencer">
                    Aún no cambia su contraseña temporal
                  </span>
                )}
              </div>
              <p className="break-all text-sm text-muted">
                {s.email} · desde {formatDate(s.created_at.slice(0, 10))}
              </p>
              {!isMe && (
                <div className="flex flex-wrap items-start gap-2">
                  {s.active && <ResetPasswordButton userId={s.user_id} name={s.full_name} />}
                  <form action={setStaffActive}>
                    <input type="hidden" name="user_id" value={s.user_id} />
                    <input type="hidden" name="active" value={String(!s.active)} />
                    <button className={`${secondaryButtonClass} text-sm`}>
                      {s.active ? "Desactivar" : "Reactivar"}
                    </button>
                  </form>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </>
  );
}
