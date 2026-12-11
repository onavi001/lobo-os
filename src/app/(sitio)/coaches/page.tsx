import { CoachCard } from "@/components/site/coach-card";
import { getPublicCoaches } from "@/lib/site";

export const metadata = {
  title: "Coaches · LOBO MMA",
  description: "Coaches de LOBO MMA · Team Grasso: trayectoria, peleas y entrenamiento personalizado.",
};

export default async function CoachesPage() {
  const coaches = await getPublicCoaches();
  return (
    <section className="flex flex-col gap-4">
      <h1 className="text-3xl font-black">Coaches</h1>
      <p className="text-muted">
        Conoce a quienes te entrenan, mira sus peleas y agenda un entrenamiento personalizado.
      </p>
      {coaches.length === 0 ? (
        <p className="text-muted">Muy pronto.</p>
      ) : (
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
          {coaches.map((c) => (
            <CoachCard key={c.id} coach={c} />
          ))}
        </div>
      )}
    </section>
  );
}
