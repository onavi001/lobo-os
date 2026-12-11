import Link from "next/link";
import { Suspense } from "react";
import { AdminGate } from "../../admin-gate";
import { CoachForm } from "../../coach-form";

export const metadata = { title: "Nuevo perfil · LOBO MMA" };

export default function NewCoachPage({ searchParams }: PageProps<"/staff/sitio/coaches/nuevo">) {
  return (
    <>
      <Link href="/staff/sitio" className="text-sm text-muted hover:text-fg">
        ← Sitio
      </Link>
      <Suspense fallback={<p className="text-muted">Cargando…</p>}>
        <AdminGate>
          <NewProfile searchParams={searchParams} />
        </AdminGate>
      </Suspense>
    </>
  );
}

async function NewProfile({ searchParams }: { searchParams: PageProps<"/staff/sitio/coaches/nuevo">["searchParams"] }) {
  const kind = (await searchParams).tipo === "peleador" ? "fighter" : "coach";
  return (
    <>
      <h1 className="text-2xl font-bold">{kind === "fighter" ? "Nuevo peleador" : "Nuevo coach"}</h1>
      <div className="rounded-2xl border border-line bg-surface p-5">
        <CoachForm kind={kind} />
      </div>
      <p className="text-sm text-muted">Después de crearlo podrás agregar sus videos.</p>
    </>
  );
}
