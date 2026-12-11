import Image from "next/image";
import Link from "next/link";
import { InstagramIcon } from "@/components/icons";
import { GYM_INSTAGRAM } from "@/components/site/info";

export default function SiteLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex flex-1 flex-col">
      <header className="sticky top-0 z-10 border-b border-line bg-bg/95 backdrop-blur">
        <nav className="mx-auto flex max-w-5xl items-center gap-1 px-3 py-2 sm:gap-4 sm:px-4">
          <Link href="/" className="mr-auto flex items-center gap-2 font-black tracking-wide">
            <Image src="/logo.png" alt="LOBO MMA" width={36} height={33} />
            {/* En celular el nombre no cabe junto a los tres enlaces; el logo ya lo dice. */}
            <span className="hidden sm:inline">LOBO MMA</span>
          </Link>
          <NavLink href="/eventos">Eventos</NavLink>
          <NavLink href="/peleadores">Peleadores</NavLink>
          <NavLink href="/coaches">Coaches</NavLink>
          <a
            href={GYM_INSTAGRAM}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Instagram de LOBO MMA"
            className="rounded-lg p-2 text-muted hover:text-fg"
          >
            <InstagramIcon className="size-5" />
          </a>
        </nav>
      </header>
      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-10 px-4 py-8">{children}</main>
      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-6 text-sm text-muted">
          <span>LOBO MMA · Team Grasso · Jalisco</span>
          <a href={GYM_INSTAGRAM} target="_blank" rel="noopener noreferrer" className="hover:text-fg">
            @lobogymma
          </a>
          <Link href="/login" className="ml-auto hover:text-fg">
            Acceso del staff
          </Link>
        </div>
      </footer>
    </div>
  );
}

function NavLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="rounded-lg px-2 py-2 font-semibold text-muted hover:bg-surface-raised hover:text-fg sm:px-3">
      {children}
    </Link>
  );
}
