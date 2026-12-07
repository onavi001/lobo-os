import { signOut } from "@/app/login/actions";
import { secondaryButtonClass } from "@/components/form";

export const metadata = { title: "Sin acceso · LOBO MMA" };

export default function NoAccessPage() {
  return (
    <main className="flex flex-1 items-center justify-center px-4 py-10">
      <div className="flex max-w-sm flex-col items-center gap-4 rounded-3xl border border-line bg-surface p-8 text-center">
        <h1 className="text-xl font-bold">Tu cuenta no tiene acceso</h1>
        <p className="text-muted">
          Puede que haya sido desactivada. Pídele al administrador del gym que revise tu cuenta.
        </p>
        <form action={signOut}>
          <button className={secondaryButtonClass}>Cerrar sesión</button>
        </form>
      </div>
    </main>
  );
}
