import type { Metadata } from "next";
import Link from "next/link";
import { primaryButtonClass } from "@/components/form";
import { ChatIcon, FacebookIcon, InstagramIcon, TiktokIcon, TrophyIcon, YoutubeIcon } from "@/components/icons";
import { ResultBadge } from "@/components/site/fight-list";
import { VideoGallery } from "@/components/site/video-embed";
import { formatDate, formatEventDate } from "@/lib/format";
import { mediaUrl } from "@/lib/media";
import { GYM_NAME, whatsappNumber, whatsappUrl } from "@/lib/reminders";
import { achievementList, type ProfileDetail } from "@/types/db";

export function profileMetadata(p: ProfileDetail | null, as: "coach" | "fighter"): Metadata {
  const fallback = as === "coach" ? "Coach · LOBO MMA" : "Peleador · LOBO MMA";
  if (!p) return { title: fallback };
  const photo = mediaUrl(p.photo_path);
  const titles = achievementList(p);
  const description =
    (as === "fighter"
      ? [titles[0], p.disciplines, p.weight_class, p.record]
      : [p.title, p.disciplines]
    )
      .filter(Boolean)
      .join(" · ") || `${as === "coach" ? "Coach" : "Peleador"} de ${GYM_NAME}`;
  return {
    title: `${p.full_name} · LOBO MMA`,
    description,
    openGraph: { title: p.full_name, description, images: photo ? [photo] : undefined },
  };
}

/** Botones de redes (solo ícono; Instagram y TikTok llevan el @usuario en el título). */
function socials(p: ProfileDetail) {
  return [
    p.instagram && { label: "Instagram", Icon: InstagramIcon, href: `https://www.instagram.com/${p.instagram}/`, handle: `@${p.instagram}` },
    p.tiktok && { label: "TikTok", Icon: TiktokIcon, href: `https://www.tiktok.com/@${p.tiktok}`, handle: `@${p.tiktok}` },
    p.facebook && { label: "Facebook", Icon: FacebookIcon, href: p.facebook, handle: "" },
    p.youtube && { label: "YouTube", Icon: YoutubeIcon, href: p.youtube, handle: "" },
  ].filter((s) => !!s);
}

/** Perfil público: datos, títulos, entrenamiento personalizado (si es coach), peleas y videos. */
export function ProfileView({ profile: p }: { profile: ProfileDetail }) {
  const photo = mediaUrl(p.photo_path);
  const wa = whatsappNumber(p.phone);
  const firstName = p.full_name.split(" ")[0];
  const trains = p.is_coach && p.personal_training;
  const waText = trains
    ? `Hola ${firstName}, vi tu perfil en la página de ${GYM_NAME} y me interesa un entrenamiento personalizado.`
    : `Hola ${firstName}, vi tu perfil en la página de ${GYM_NAME}.`;
  const titles = achievementList(p);

  const heading = (
    <div>
      <h1 className="text-3xl font-black leading-tight">{p.full_name}</h1>
      {p.nickname && <p className="text-lg text-muted">“{p.nickname}”</p>}
      <p className="mt-2 flex flex-wrap gap-2">
        {p.is_coach && (
          <Link href={`/coaches/${p.id}`} className="rounded-full bg-surface-raised px-2.5 py-0.5 text-xs font-semibold hover:text-brand">
            {p.title || "Coach"}
          </Link>
        )}
        {p.is_fighter && (
          <Link href={`/peleadores/${p.id}`} className="rounded-full bg-surface-raised px-2.5 py-0.5 text-xs font-semibold hover:text-brand">
            Peleador del gym
          </Link>
        )}
      </p>
    </div>
  );
  const stats = [
    p.disciplines && { label: "Disciplinas", value: p.disciplines },
    p.weight_class && { label: "Peso", value: p.weight_class },
    p.record && { label: "Récord", value: p.record, mono: true },
  ].filter((x) => !!x);
  const links = socials(p);

  return (
    <>
      <article className="grid gap-5 md:grid-cols-[minmax(0,18rem)_1fr] md:gap-8">
        {/* En el celular, el nombre va sobre la foto (más corta) para que los datos quepan en la primera pantalla. */}
        <div className="relative self-start overflow-hidden rounded-2xl border border-line">
          {photo ? (
            // eslint-disable-next-line @next/next/no-img-element -- imagen de Supabase ya comprimida
            <img src={photo} alt={p.full_name} className="aspect-[4/3] w-full object-cover object-top md:aspect-square" />
          ) : (
            <div className="flex aspect-[2/1] w-full items-center justify-center bg-surface text-8xl font-black text-line md:aspect-square">
              {p.full_name.charAt(0)}
            </div>
          )}
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black via-black/70 to-transparent p-4 pt-12 md:hidden">
            {heading}
          </div>
        </div>
        <div className="flex flex-col gap-4">
          <div className="hidden md:block">{heading}</div>
          {stats.length > 0 && (
            <dl className="grid grid-cols-[repeat(auto-fit,minmax(6.5rem,1fr))] gap-2">
              {stats.map((s) => (
                <div key={s.label} className="rounded-xl border border-line bg-surface px-3 py-2">
                  <dt className="text-xs text-muted">{s.label}</dt>
                  <dd className={`font-semibold ${"mono" in s ? "font-mono" : ""}`}>{s.value}</dd>
                </div>
              ))}
            </dl>
          )}
          {titles.length > 0 && (
            <ul className="flex flex-col gap-1.5">
              {titles.map((t) => (
                <li key={t} className="flex items-start gap-2 font-semibold">
                  <TrophyIcon className="mt-0.5 size-5 shrink-0 text-brand" />
                  {t}
                </li>
              ))}
            </ul>
          )}
          {p.bio && <p className="whitespace-pre-line text-muted">{p.bio}</p>}
          {(wa || links.length > 0) && (
            <div className="flex flex-wrap items-center gap-2">
              {wa && (
                <a
                  href={whatsappUrl(wa, waText)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`${primaryButtonClass} mr-2 hidden items-center gap-2 md:inline-flex`}
                >
                  <ChatIcon className="size-5" /> Escribir por WhatsApp
                </a>
              )}
              {links.map((s) => (
                <a
                  key={s.label}
                  href={s.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`${s.label} de ${p.full_name}`}
                  title={`${s.label}${s.handle ? ` · ${s.handle}` : ""}`}
                  className="flex size-11 items-center justify-center rounded-full border border-line bg-surface text-fg hover:border-brand hover:text-brand"
                >
                  <s.Icon className="size-5" />
                </a>
              ))}
              {p.instagram && <span className="ml-1 text-sm text-muted">@{p.instagram}</span>}
            </div>
          )}
        </div>
      </article>

      {trains && (
        <section className="flex flex-col gap-3 rounded-2xl border border-brand/40 bg-surface p-5">
          <h2 className="text-xl font-bold">Entrenamiento personalizado</h2>
          {p.training_info ? (
            <p className="whitespace-pre-line">{p.training_info}</p>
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

      {p.fights.length > 0 && (
        <section className="flex flex-col gap-3">
          <h2 className="text-xl font-bold">Peleas con {GYM_NAME}</h2>
          <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
            {p.fights.map((f) => (
              <li key={f.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3">
                <div className="min-w-0 flex-1">
                  <p className="font-bold">
                    vs. {f.opponent || "por anunciar"}
                    {(f.discipline || f.weight_class) && (
                      <span className="font-normal text-muted"> · {[f.discipline, f.weight_class].filter(Boolean).join(" · ")}</span>
                    )}
                  </p>
                  <Link href={`/eventos/${f.events.id}`} className="text-sm text-muted hover:text-brand">
                    {f.events.title} · <span className="first-letter:uppercase">{formatEventDate(f.events.starts_at, { weekday: false })}</span>
                  </Link>
                </div>
                <ResultBadge fight={f} />
              </li>
            ))}
          </ul>
        </section>
      )}

      {p.coach_videos.length > 0 && (
        <section className="flex flex-col gap-4">
          <h2 className="text-xl font-bold">Videos</h2>
          <VideoGallery
            videos={p.coach_videos.map((v) => ({ id: v.id, url: v.url, title: v.title, caption: v.fought_on && formatDate(v.fought_on) }))}
          />
        </section>
      )}

      {/* Celular: WhatsApp siempre a la mano, fijo abajo. */}
      {wa && (
        <>
          <div aria-hidden className="h-16 md:hidden" />
          <div className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-bg/95 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur md:hidden">
            <a
              href={whatsappUrl(wa, waText)}
              target="_blank"
              rel="noopener noreferrer"
              className={`${primaryButtonClass} flex w-full items-center justify-center gap-2`}
            >
              <ChatIcon className="size-5" /> {trains ? "Agendar entrenamiento" : "Escribir por WhatsApp"}
            </a>
          </div>
        </>
      )}
    </>
  );
}
