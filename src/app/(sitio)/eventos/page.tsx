import { EventCard } from "@/components/site/event-card";
import { FightList } from "@/components/site/fight-list";
import Link from "next/link";
import { formatEventDate } from "@/lib/format";
import { getPublicEvents } from "@/lib/site";

export const metadata = {
  title: "Eventos · LOBO MMA",
  description: "Próximas peleas y resultados de los peleadores de LOBO MMA · Team Grasso.",
};

export default async function EventsPage() {
  const { upcoming, past } = await getPublicEvents();

  return (
    <>
      <section className="flex flex-col gap-4">
        <h1 className="text-3xl font-black">Próximos eventos</h1>
        {upcoming.length === 0 ? (
          <p className="text-muted">
            No hay eventos anunciados por ahora. Síguenos en Instagram para enterarte primero.
          </p>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {upcoming.map((e) => (
              <EventCard key={e.id} event={e} />
            ))}
          </div>
        )}
      </section>

      {past.length > 0 && (
        <section className="flex flex-col gap-6">
          <h2 className="text-2xl font-bold">Resultados</h2>
          {past.map((e) => (
            <article key={e.id} className="flex flex-col gap-2">
              <Link href={`/eventos/${e.id}`} className="hover:text-brand">
                <h3 className="text-lg font-bold">{e.title}</h3>
              </Link>
              <p className="text-sm text-muted">
                <span className="first-letter:uppercase">{formatEventDate(e.starts_at, { weekday: false })}</span> ·{" "}
                {[e.venue, e.city].filter(Boolean).join(", ")}
              </p>
              <FightList fights={e.event_fights} />
            </article>
          ))}
        </section>
      )}
    </>
  );
}
