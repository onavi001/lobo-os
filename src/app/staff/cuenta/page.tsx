import { Suspense } from "react";
import { signOut } from "@/app/login/actions";
import { secondaryButtonClass } from "@/components/form";
import { requireStaff } from "@/lib/auth";
import { PasswordForm } from "./password-form";

export const metadata = { title: "Mi cuenta · LOBO MMA" };

export default function AccountPage() {
  return (
    <div className="flex max-w-md flex-col gap-6">
      <h1 className="text-2xl font-bold">Mi cuenta</h1>
      <Suspense fallback={<p className="text-muted">Cargando…</p>}>
        <Account />
      </Suspense>
    </div>
  );
}

async function Account() {
  const { staff } = await requireStaff({ allowPasswordChange: true });
  return (
    <>
      <p className="text-muted">
        {staff.full_name} · {staff.email}
      </p>
      {staff.must_change_password && (
        <p role="alert" className="rounded-2xl border-2 border-por-vencer bg-por-vencer/10 p-4">
          Estás usando una contraseña temporal. Elige una nueva para continuar.
        </p>
      )}
      <div className="rounded-2xl border border-line bg-surface p-5">
        <PasswordForm />
      </div>
      <form action={signOut}>
        <button className={secondaryButtonClass}>Cerrar sesión</button>
      </form>
    </>
  );
}
