import Link from "next/link";
import { Suspense } from "react";
import { AdminGate } from "../../admin-gate";
import { CoachForm } from "../../coach-form";

export const metadata = { title: "Nuevo coach · LOBO MMA" };

export default function NewCoachPage() {
  return (
    <>
      <Link href="/staff/sitio" className="text-sm text-muted hover:text-fg">
        ← Sitio
      </Link>
      <h1 className="text-2xl font-bold">Nuevo coach</h1>
      <Suspense fallback={<p className="text-muted">Cargando…</p>}>
        <AdminGate>
          <div className="rounded-2xl border border-line bg-surface p-5">
            <CoachForm />
          </div>
          <p className="text-sm text-muted">Después de crearlo podrás agregar sus videos.</p>
        </AdminGate>
      </Suspense>
    </>
  );
}
