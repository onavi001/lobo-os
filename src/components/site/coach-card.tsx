import Link from "next/link";
import { TrophyIcon } from "@/components/icons";
import { mediaUrl } from "@/lib/media";
import { achievementList, type CoachRow } from "@/types/db";

/** Tarjeta de un perfil. `as`: en qué sección se muestra (cambia el enlace y los datos destacados). */
export function CoachCard({ coach, as = "coach" }: { coach: CoachRow; as?: "coach" | "fighter" }) {
  const photo = mediaUrl(coach.photo_path);
  const titles = achievementList(coach);
  return (
    <Link
      href={as === "fighter" ? `/peleadores/${coach.id}` : `/coaches/${coach.id}`}
      className="group flex flex-col overflow-hidden rounded-2xl border border-line bg-surface transition hover:border-brand"
    >
      <div className="relative aspect-square bg-surface-raised">
        {photo ? (
          // eslint-disable-next-line @next/next/no-img-element -- imagen de Supabase ya comprimida
          <img src={photo} alt={coach.full_name} loading="lazy" className="size-full object-cover" />
        ) : (
          <div className="flex size-full items-center justify-center text-6xl font-black text-line">
            {coach.full_name.charAt(0)}
          </div>
        )}
        {as === "fighter" && titles.length > 0 && (
          <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-brand px-2.5 py-1 text-xs font-bold text-bg shadow">
            <TrophyIcon className="size-3.5" /> {titles.length === 1 ? "1 título" : `${titles.length} títulos`}
          </span>
        )}
      </div>
      <div className="flex flex-col gap-1 p-4">
        <h3 className="text-lg font-bold group-hover:text-brand">
          {coach.full_name}
          {coach.nickname && <span className="font-normal text-muted"> “{coach.nickname}”</span>}
        </h3>
        {as === "fighter" ? (
          <>
            {titles[0] && <p className="text-sm text-brand">{titles[0]}</p>}
            {(coach.weight_class || coach.disciplines) && (
              <p className="text-sm text-muted">{[coach.disciplines, coach.weight_class].filter(Boolean).join(" · ")}</p>
            )}
            {coach.record && <p className="font-mono text-sm">{coach.record}</p>}
          </>
        ) : (
          <>
            {coach.title && <p className="text-sm text-brand">{coach.title}</p>}
            {coach.disciplines && <p className="text-sm text-muted">{coach.disciplines}</p>}
            {coach.personal_training && (
              <p className="mt-1 self-start rounded-full bg-surface-raised px-2.5 py-0.5 text-xs font-semibold">
                Entrenamiento personalizado
              </p>
            )}
          </>
        )}
      </div>
    </Link>
  );
}
