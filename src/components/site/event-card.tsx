import Link from "next/link";
import { CalendarIcon, MapPinIcon } from "@/components/icons";
import { formatEventDate } from "@/lib/format";
import { mediaUrl } from "@/lib/media";
import type { EventWithFights } from "@/types/db";

export function EventCard({ event, featured = false }: { event: EventWithFights; featured?: boolean }) {
  const poster = mediaUrl(event.poster_path);
  const fighters = event.event_fights.map((f) => f.fighter);
  return (
    <Link
      href={`/eventos/${event.id}`}
      className={`group flex overflow-hidden rounded-2xl border border-line bg-surface transition hover:border-brand ${
        featured ? "flex-col sm:flex-row" : "flex-col"
      }`}
    >
      <div className={`shrink-0 bg-surface-raised ${featured ? "aspect-[4/5] sm:w-64" : "aspect-[4/5]"}`}>
        {poster ? (
          // eslint-disable-next-line @next/next/no-img-element -- imagen de Supabase ya comprimida
          <img src={poster} alt={`Cartel de ${event.title}`} loading="lazy" className="size-full object-cover" />
        ) : (
          <div className="flex size-full items-center justify-center p-6 text-center text-2xl font-black uppercase text-line">
            {event.title}
          </div>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-2 p-5">
        <h3 className={`font-bold group-hover:text-brand ${featured ? "text-2xl" : "text-lg"}`}>{event.title}</h3>
        <p className="flex items-start gap-2 text-sm text-muted">
          <CalendarIcon className="mt-0.5 size-4 shrink-0" />
          <span className="first-letter:uppercase">{formatEventDate(event.starts_at)}</span>
        </p>
        <p className="flex items-start gap-2 text-sm text-muted">
          <MapPinIcon className="mt-0.5 size-4 shrink-0" />
          {[event.venue, event.city].filter(Boolean).join(", ")}
        </p>
        {fighters.length > 0 && (
          <p className="text-sm">
            <span className="text-muted">Pelean: </span>
            {fighters.join(", ")}
          </p>
        )}
      </div>
    </Link>
  );
}
