import Image from "next/image";
import Link from "next/link";
import { signOut } from "@/app/login/actions";

export default function StaffLayout({ children }: LayoutProps<"/staff">) {
  return (
    <div className="flex flex-1 flex-col">
      <header className="sticky top-0 z-10 border-b border-line bg-bg/95 backdrop-blur">
        <nav className="mx-auto flex max-w-5xl items-center gap-1 px-4 py-2 sm:gap-4">
          <Link href="/staff" className="mr-2 flex items-center gap-2">
            <Image src="/logo.png" alt="LOBO MMA" width={36} height={33} />
          </Link>
          <NavLink href="/staff">Recepción</NavLink>
          <NavLink href="/staff/socios">Socios</NavLink>
          <form action={signOut} className="ml-auto">
            <button className="rounded-lg px-3 py-2 text-sm text-muted hover:text-fg">Salir</button>
          </form>
        </nav>
      </header>
      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-6 px-4 py-6">
        {children}
      </main>
    </div>
  );
}

function NavLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className="rounded-lg px-3 py-2 font-semibold text-muted hover:bg-surface-raised hover:text-fg"
    >
      {children}
    </Link>
  );
}
