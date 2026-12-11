import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { primaryButtonClass, secondaryButtonClass } from "@/components/form";
import { ChatIcon, InstagramIcon } from "@/components/icons";
import { VideoEmbed } from "@/components/site/video-embed";
import { formatDate } from "@/lib/format";
import { mediaUrl } from "@/lib/media";
import { GYM_NAME, whatsappNumber, whatsappUrl } from "@/lib/reminders";
import { getPublicCoach } from "@/lib/site";

export async function generateMetadata({ params }: PageProps<"/coaches/[id]">): Promise<Metadata> {
  const coach = await getPublicCoach((await params).id);
  if (!coach) return { title: "Coach · LOBO MMA" };
  const photo = mediaUrl(coach.photo_path);
  const description = [coach.title, coach.disciplines].filter(Boolean).join(" · ") || `Coach de ${GYM_NAME}`;
  return {
    title: `${coach.full_name} · LOBO MMA`,
    description,
    openGraph: { title: coach.full_name, description, images: photo ? [photo] : undefined },
  };
}

export default function CoachPage({ params }: PageProps<"/coaches/[id]">) {
  return (
    <>
      <Link href="/coaches" className="text-sm text-muted hover:text-fg">
        ← Coaches
      </Link>
      <Suspense fallback={<p className="text-muted">Cargando…</p>}>
        <CoachDetail params={params} />
      </Suspense>
    </>
  );
}

async function CoachDetail({ params }: { params: PageProps<"/coaches/[id]">["params"] }) {
  const coach = await getPublicCoach((await params).id);
  if (!coach) notFound();
  const photo = mediaUrl(coach.photo_path);
  const wa = whatsappNumber(coach.phone);
  const firstName = coach.full_name.split(" ")[0];
  const waText = coach.personal_training
    ? `Hola ${firstName}, vi tu perfil en la página de ${GYM_NAME} y me interesa un entrenamiento personalizado.`
    : `Hola ${firstName}, vi tu perfil en la página de ${GYM_NAME}.`;

  return (
    <>
      <article className="grid gap-8 md:grid-cols-[minmax(0,18rem)_1fr]">
        {photo ? (
          // eslint-disable-next-line @next/next/no-img-element -- imagen de Supabase ya comprimida
          <img src={photo} alt={coach.full_name} className="aspect-square w-full rounded-2xl border border-line object-cover" />
        ) : (
          <div className="flex aspect-square w-full items-center justify-center rounded-2xl border border-line bg-surface text-8xl font-black text-line">
            {coach.full_name.charAt(0)}
          </div>
        )}
        <div className="flex flex-col gap-4">
          <div>
            <h1 className="text-3xl font-black">{coach.full_name}</h1>
            {coach.nickname && <p className="text-lg text-muted">“{coach.nickname}”</p>}
            {coach.title && <p className="mt-1 font-semibold text-brand">{coach.title}</p>}
          </div>
          <dl className="flex flex-wrap gap-x-8 gap-y-2">
            {coach.disciplines && (
              <div>
                <dt className="text-sm text-muted">Disciplinas</dt>
                <dd className="font-semibold">{coach.disciplines}</dd>
              </div>
            )}
            {coach.record && (
              <div>
                <dt className="text-sm text-muted">Récord</dt>
                <dd className="font-mono font-semibold">{coach.record}</dd>
              </div>
            )}
          </dl>
          {coach.bio && <p className="whitespace-pre-line text-muted">{coach.bio}</p>}
          <div className="flex flex-wrap gap-3">
            {wa && (
              <a href={whatsappUrl(wa, waText)} target="_blank" rel="noopener noreferrer" className={`${primaryButtonClass} inline-flex items-center gap-2`}>
                <ChatIcon className="size-5" /> Escribir por WhatsApp
              </a>
            )}
            {coach.instagram && (
              <a
                href={`https://www.instagram.com/${coach.instagram}/`}
                target="_blank"
                rel="noopener noreferrer"
                className={`${secondaryButtonClass} inline-flex items-center gap-2`}
              >
                <InstagramIcon className="size-5" /> @{coach.instagram}
              </a>
            )}
          </div>
        </div>
      </article>

      {coach.personal_training && (
        <section className="flex flex-col gap-3 rounded-2xl border border-brand/40 bg-surface p-5">
          <h2 className="text-xl font-bold">Entrenamiento personalizado</h2>
          {coach.training_info ? (
            <p className="whitespace-pre-line">{coach.training_info}</p>
          ) : (
            <p className="text-muted">Escríbele para conocer horarios y precios.</p>
          )}
          {wa && (
            <a href={whatsappUrl(wa, waText)} target="_blank" rel="noopener noreferrer" className={`${primaryButtonClass} self-start`}>
              Agendar por WhatsApp
            </a>
          )}
        </section>
      )}

      {coach.coach_videos.length > 0 && (
        <section className="flex flex-col gap-4">
          <h2 className="text-xl font-bold">Videos</h2>
          <div className="grid gap-6 md:grid-cols-2">
            {coach.coach_videos.map((v) => (
              <figure key={v.id} className="flex flex-col gap-2">
                <VideoEmbed url={v.url} title={v.title} />
                <figcaption>
                  <span className="font-semibold">{v.title}</span>
                  {v.fought_on && <span className="text-sm text-muted"> · {formatDate(v.fought_on)}</span>}
                </figcaption>
              </figure>
            ))}
          </div>
        </section>
      )}
    </>
  );
}
