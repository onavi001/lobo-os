import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { primaryButtonClass, secondaryButtonClass } from "@/components/form";
import { CalendarIcon, MapPinIcon, TicketIcon } from "@/components/icons";
import { FightList } from "@/components/site/fight-list";
import { VideoEmbed } from "@/components/site/video-embed";
import { formatEventDate } from "@/lib/format";
import { mediaUrl } from "@/lib/media";
import { getPublicEvent } from "@/lib/site";

export async function generateMetadata({
  params,
}: PageProps<"/eventos/[id]">): Promise<Metadata> {
  const event = await getPublicEvent((await params).id);
  if (!event) return { title: "Evento · LOBO MMA" };
  const poster = mediaUrl(event.poster_path);
  const description = `${formatEventDate(event.starts_at)} · ${[event.venue, event.city].filter(Boolean).join(", ")}`;
  return {
    title: `${event.title} · LOBO MMA`,
    description,
    openGraph: {
      title: event.title,
      description,
      images: poster ? [poster] : undefined,
    },
  };
}

export default function EventPage({ params }: PageProps<"/eventos/[id]">) {
  return (
    <>
      <Link href="/eventos" className="text-sm text-muted hover:text-fg">
        ← Eventos
      </Link>
      <Suspense fallback={<p className="text-muted">Cargando evento…</p>}>
        <EventDetail params={params} />
      </Suspense>
    </>
  );
}

async function EventDetail({
  params,
}: {
  params: PageProps<"/eventos/[id]">["params"];
}) {
  const event = await getPublicEvent((await params).id);
  if (!event) notFound();
  const poster = mediaUrl(event.poster_path);

  return (
    <>
      <article className="grid gap-8 md:grid-cols-[minmax(0,20rem)_1fr]">
        {poster && (
          // eslint-disable-next-line @next/next/no-img-element -- imagen de Supabase ya comprimida
          <img
            src={poster}
            alt={`Cartel de ${event.title}`}
            className="w-full rounded-2xl border border-line"
          />
        )}
        <div className={`flex flex-col gap-5 ${poster ? "" : "md:col-span-2"}`}>
          <h1 className="text-3xl font-black">{event.title}</h1>
          <div className="flex flex-col gap-2">
            <p className="flex items-start gap-2">
              <CalendarIcon className="mt-1 size-5 shrink-0 text-brand" />
              <span className="first-letter:uppercase">
                {formatEventDate(event.starts_at)}
              </span>
            </p>
            <p className="flex items-start gap-2">
              <MapPinIcon className="mt-1 size-5 shrink-0 text-brand" />
              <span>
                {[event.venue, event.city].filter(Boolean).join(", ")}
                {event.address && (
                  <span className="block text-sm text-muted">
                    {event.address}
                  </span>
                )}
              </span>
            </p>
            {event.tickets_info && (
              <p className="flex items-start gap-2">
                <TicketIcon className="mt-1 size-5 shrink-0 text-brand" />
                <span className="whitespace-pre-line">
                  {event.tickets_info}
                </span>
              </p>
            )}
          </div>
          <div className="flex flex-wrap gap-3">
            {event.tickets_url && (
              <a
                href={event.tickets_url}
                target="_blank"
                rel="noopener noreferrer"
                className={primaryButtonClass}
              >
                Comprar boletos
              </a>
            )}
            {event.maps_url && (
              <a
                href={event.maps_url}
                target="_blank"
                rel="noopener noreferrer"
                className={secondaryButtonClass}
              >
                Cómo llegar
              </a>
            )}
          </div>
          {event.description && (
            <p className="whitespace-pre-line text-muted">
              {event.description}
            </p>
          )}
          {event.event_fights.length > 0 && (
            <section className="flex flex-col gap-3">
              <h2 className="text-xl font-bold">Peleadores del gym</h2>
              <FightList fights={event.event_fights} />
            </section>
          )}
        </div>
      </article>

      {event.event_videos.length > 0 && (
        <section className="flex flex-col gap-4">
          <h2 className="text-xl font-bold">Videos</h2>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {event.event_videos.map((v) => (
              <figure key={v.id} className="flex flex-col gap-2">
                <VideoEmbed url={v.url} title={v.title} />
                <figcaption className="font-semibold">{v.title}</figcaption>
              </figure>
            ))}
          </div>
        </section>
      )}
    </>
  );
}
