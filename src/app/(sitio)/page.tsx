import Image from "next/image";
import Link from "next/link";
import { InstagramIcon } from "@/components/icons";
import { primaryButtonClass, secondaryButtonClass } from "@/components/form";
import { CoachCard } from "@/components/site/coach-card";
import { EventCard } from "@/components/site/event-card";
import { GYM_INSTAGRAM } from "@/components/site/info";
import { getPublicCoaches, getPublicEvents, getPublicFighters } from "@/lib/site";

export default async function HomePage() {
  const [{ upcoming }, coaches, fighters] = await Promise.all([
    getPublicEvents(),
    getPublicCoaches(),
    getPublicFighters(),
  ]);
  const next = upcoming[0];
  // Destacar campeones (con títulos); si aún no hay, a los peleadores del gym.
  const champions = fighters.filter((f) => f.achievements?.trim());
  const featured = champions.length > 0 ? champions : fighters;

  return (
    <>
      <section className="flex flex-col items-center gap-5 py-6 text-center">
        <Image src="/logo.png" alt="LOBO MMA" width={160} height={145} priority />
        <div>
          <h1 className="text-4xl font-black tracking-wide sm:text-5xl">LOBO MMA</h1>
          <p className="mt-2 text-lg text-muted">Team Grasso · Artes marciales mixtas en Jalisco</p>
        </div>
        <div className="flex flex-wrap justify-center gap-3">
          <Link href="/eventos" className={primaryButtonClass}>
            Próximos eventos
          </Link>
          <Link href="/coaches" className={secondaryButtonClass}>
            Coaches y entrenamiento personalizado
          </Link>
        </div>
      </section>

      {next && (
        <section className="flex flex-col gap-4">
          <h2 className="text-2xl font-bold">Próxima pelea</h2>
          <EventCard event={next} featured />
          {upcoming.length > 1 && (
            <Link href="/eventos" className="self-start text-sm text-muted underline hover:text-fg">
              Ver los {upcoming.length} eventos próximos
            </Link>
          )}
        </section>
      )}

      {featured.length > 0 && (
        <section className="flex flex-col gap-4">
          <h2 className="text-2xl font-bold">{champions.length > 0 ? "Nuestros campeones" : "Nuestros peleadores"}</h2>
          <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
            {featured.slice(0, 3).map((f) => (
              <CoachCard key={f.id} coach={f} as="fighter" />
            ))}
          </div>
          <Link href="/peleadores" className="self-start text-sm text-muted underline hover:text-fg">
            Ver a todos los peleadores
          </Link>
        </section>
      )}

      {coaches.length > 0 && (
        <section className="flex flex-col gap-4">
          <h2 className="text-2xl font-bold">Nuestros coaches</h2>
          <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
            {coaches.slice(0, 3).map((c) => (
              <CoachCard key={c.id} coach={c} />
            ))}
          </div>
          {coaches.length > 3 && (
            <Link href="/coaches" className="self-start text-sm text-muted underline hover:text-fg">
              Ver a todos los coaches
            </Link>
          )}
        </section>
      )}

      <section className="flex flex-col items-center gap-3 rounded-2xl border border-line bg-surface p-6 text-center">
        <p className="text-lg font-bold">Síguenos para ver entrenamientos, peleas y avisos</p>
        <a href={GYM_INSTAGRAM} target="_blank" rel="noopener noreferrer" className={`${secondaryButtonClass} inline-flex items-center gap-2`}>
          <InstagramIcon className="size-5" /> @lobogymma
        </a>
      </section>
    </>
  );
}
