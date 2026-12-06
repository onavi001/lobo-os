import Link from "next/link";
import { MemberForm } from "../member-form";

export const metadata = { title: "Nuevo socio · LOBO MMA" };

// El formulario no lee datos; la sesión se verifica en la server action.
export default function NewMemberPage() {
  return (
    <div className="flex max-w-lg flex-col gap-6">
      <Link href="/staff/socios" className="text-sm text-muted hover:text-fg">
        ← Socios
      </Link>
      <h1 className="text-2xl font-bold">Nuevo socio</h1>
      <div className="rounded-2xl border border-line bg-surface p-5">
        <MemberForm />
      </div>
      <p className="text-sm text-muted">
        Después de darlo de alta podrás registrar su primer pago.
      </p>
    </div>
  );
}
