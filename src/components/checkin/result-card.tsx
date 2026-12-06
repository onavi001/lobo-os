import { AlertIcon, CheckIcon, ClockIcon, QuestionIcon } from "@/components/icons";
import type { CheckinState } from "@/types/checkin";

type Shown = Exclude<CheckinState, { kind: "idle" }>;

function daysText(days: number): string {
  if (days <= 0) return "Hoy es tu último día";
  if (days === 1) return "Te queda 1 día";
  return `Te quedan ${days} días`;
}

export function ResultCard({ state }: { state: Shown }) {
  if (state.kind === "error") {
    return (
      <Card tone="vencida" icon={<AlertIcon className="size-full" />} title="Pasa con recepción">
        <p className="text-muted">{state.message}</p>
      </Card>
    );
  }

  const r = state.result;
  switch (r.status) {
    case "vigente":
    case "por_vencer":
      return (
        <Card tone="vigente" icon={<CheckIcon className="size-full" />} title={`¡Adelante, ${r.first_name}!`}>
          <p className="text-2xl font-semibold text-fg">{daysText(r.days_remaining)}</p>
          {r.status === "por_vencer" && (
            <p className="mt-3 inline-flex items-center gap-2 rounded-full bg-por-vencer px-4 py-1.5 text-base font-semibold text-bg">
              <ClockIcon className="size-5" />
              Tu membresía vence pronto
            </p>
          )}
        </Card>
      );
    case "vencida":
      return <Card tone="vencida" icon={<AlertIcon className="size-full" />} title="Pasa con recepción" />;
    case "no_encontrado":
      return (
        <Card tone="neutral" icon={<QuestionIcon className="size-full" />} title="Código no encontrado">
          <p className="text-muted">Revisa tu código o pasa con recepción.</p>
        </Card>
      );
  }
}

const tones = {
  vigente: "border-vigente bg-vigente/10 text-vigente",
  vencida: "border-vencida bg-vencida/10 text-vencida",
  neutral: "border-line bg-surface-raised text-muted",
} as const;

function Card({
  tone,
  icon,
  title,
  children,
}: {
  tone: keyof typeof tones;
  icon: React.ReactNode;
  title: string;
  children?: React.ReactNode;
}) {
  return (
    <div
      role="status"
      aria-live="assertive"
      className={`flex w-full flex-col items-center gap-4 rounded-3xl border-2 px-6 py-10 text-center ${tones[tone]}`}
    >
      <div className="size-24">{icon}</div>
      <h2 className="text-4xl font-bold text-fg sm:text-5xl">{title}</h2>
      {children}
    </div>
  );
}
