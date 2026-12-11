import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { signOut } from "@/app/login/actions";
import { UserIcon } from "@/components/icons";
import { requireStaff } from "@/lib/auth";

// El panel no debe aparecer en buscadores.
export const metadata = { robots: { index: false, follow: false } };

export default function StaffLayout({ children }: LayoutProps<"/staff">) {
  return (
    <div className="flex flex-1 flex-col">
      <header className="sticky top-0 z-10 border-b border-line bg-bg/95 backdrop-blur">
        <nav className="mx-auto flex max-w-5xl items-center gap-0.5 px-2 py-2 sm:gap-4 sm:px-4">
          <Link href="/staff" className="mr-1 flex shrink-0 items-center gap-2 sm:mr-2">
            <Image src="/logo.png" alt="LOBO MMA" width={36} height={33} />
          </Link>
          <NavLink href="/staff">Recepción</NavLink>
          <NavLink href="/staff/socios">Socios</NavLink>
          <Suspense fallback={<span className="ml-auto" />}>
            <UserMenu />
          </Suspense>
          {/* En celular, "Cerrar sesión" está en Mi cuenta para que el menú quepa. */}
          <form action={signOut} className="hidden sm:block">
            <button className="rounded-lg px-2 py-2 text-sm text-muted hover:text-fg sm:px-3">Salir</button>
          </form>
        </nav>
      </header>
      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-6 px-4 py-6">
        {children}
      </main>
    </div>
  );
}

// Depende de la sesión: va dentro de <Suspense> para no bloquear el resto del layout.
async function UserMenu() {
  const { staff } = await requireStaff({ allowPasswordChange: true });
  return (
    <>
      {staff.role === "admin" && (
        <>
          <NavLink href="/staff/sitio">Sitio</NavLink>
          <NavLink href="/staff/equipo">Equipo</NavLink>
        </>
      )}
      <Link
        href="/staff/cuenta"
        title={`Mi cuenta (${staff.full_name})`}
        aria-label={`Mi cuenta (${staff.full_name})`}
        className="ml-auto flex items-center rounded-lg px-2 py-2 text-sm text-muted hover:text-fg sm:px-3"
      >
        <UserIcon className="size-5 sm:hidden" />
        <span className="hidden max-w-48 truncate sm:inline">{staff.full_name}</span>
      </Link>
    </>
  );
}

function NavLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className="whitespace-nowrap rounded-lg px-2 py-2 text-sm font-semibold text-muted hover:bg-surface-raised hover:text-fg sm:px-3 sm:text-base"
    >
      {children}
    </Link>
  );
}
