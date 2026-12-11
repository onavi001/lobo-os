import { CoachCard } from "@/components/site/coach-card";
import { getPublicFighters } from "@/lib/site";

export const metadata = {
  title: "Peleadores · LOBO MMA",
  description: "Peleadores y campeones de LOBO MMA · Team Grasso: títulos, récord, peleas y videos.",
};

export default async function FightersPage() {
  const fighters = await getPublicFighters();
  return (
    <section className="flex flex-col gap-4">
      <h1 className="text-3xl font-black">Peleadores</h1>
      <p className="text-muted">Los peleadores que salieron de LOBO MMA: sus títulos, su récord y sus peleas.</p>
      {fighters.length === 0 ? (
        <p className="text-muted">Muy pronto.</p>
      ) : (
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
          {fighters.map((f) => (
            <CoachCard key={f.id} coach={f} as="fighter" />
          ))}
        </div>
      )}
    </section>
  );
}
