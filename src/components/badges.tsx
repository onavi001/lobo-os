import {
  AlertIcon,
  CheckIcon,
  ClockIcon,
  PauseIcon,
  UserCheckIcon,
  XIcon,
} from "@/components/icons";
import type { CheckinResult, MembershipStatus } from "@/types/db";

function Badge({
  className,
  icon,
  children,
}: {
  className: string;
  icon: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-sm font-semibold ${className}`}
    >
      {icon}
      {children}
    </span>
  );
}

const ic = "size-4 shrink-0";

export function MembershipBadge({
  status,
  active = true,
}: {
  status: MembershipStatus;
  active?: boolean;
}) {
  if (!active)
    return (
      <Badge className="bg-surface-raised text-muted" icon={<PauseIcon className={ic} />}>
        Baja
      </Badge>
    );
  switch (status) {
    case "vigente":
      return (
        <Badge className="bg-vigente/15 text-vigente" icon={<CheckIcon className={ic} />}>
          Vigente
        </Badge>
      );
    case "por_vencer":
      return (
        <Badge className="bg-por-vencer/15 text-por-vencer" icon={<ClockIcon className={ic} />}>
          Por vencer
        </Badge>
      );
    case "vencida":
      return (
        <Badge className="bg-vencida/15 text-vencida" icon={<AlertIcon className={ic} />}>
          Vencida
        </Badge>
      );
  }
}

export function CheckinBadge({
  result,
  renewed = false,
}: {
  result: CheckinResult;
  renewed?: boolean;
}) {
  switch (result) {
    case "vigente":
      return (
        <Badge className="bg-vigente/15 text-vigente" icon={<CheckIcon className={ic} />}>
          Vigente
        </Badge>
      );
    case "pendiente":
      return (
        <Badge className="bg-vencida/15 text-vencida" icon={<AlertIcon className={ic} />}>
          Esperando recepción
        </Badge>
      );
    case "autorizada_por_recepcion":
      return (
        <Badge className="bg-brand/15 text-brand" icon={<UserCheckIcon className={ic} />}>
          {renewed ? "Renovó en recepción" : "Autorizada por recepción"}
        </Badge>
      );
    case "rechazada":
      return (
        <Badge className="bg-surface-raised text-muted" icon={<XIcon className={ic} />}>
          Rechazada
        </Badge>
      );
  }
}
