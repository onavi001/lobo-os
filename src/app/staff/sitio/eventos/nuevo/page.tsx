import Link from "next/link";
import { Suspense } from "react";
import { AdminGate } from "../../admin-gate";
import { EventForm } from "../../event-form";

export const metadata = { title: "Nuevo evento · LOBO MMA" };

export default function NewEventPage() {
  return (
    <>
      <Link href="/staff/sitio" className="text-sm text-muted hover:text-fg">
        ← Sitio
      </Link>
      <h1 className="text-2xl font-bold">Nuevo evento</h1>
      <Suspense fallback={<p className="text-muted">Cargando…</p>}>
        <AdminGate>
          <div className="rounded-2xl border border-line bg-surface p-5">
            <EventForm />
          </div>
          <p className="text-sm text-muted">Después de crearlo podrás agregar las peleas.</p>
        </AdminGate>
      </Suspense>
    </>
  );
}
