/** Respuesta de la función SQL `register_checkin`. */
export type CheckinResponse =
  | {
      status: "vigente" | "por_vencer";
      first_name: string;
      days_remaining: number;
      end_date: string;
    }
  | { status: "vencida" }
  | { status: "no_encontrado" };

/** Estado del formulario del quiosco. `id` distingue un intento de otro. */
export type CheckinState =
  | { kind: "idle" }
  | { kind: "result"; id: string; result: CheckinResponse }
  | { kind: "error"; id: string; message: string };
