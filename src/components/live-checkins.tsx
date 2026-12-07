"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { createClient } from "@/lib/supabase/browser";

// Respaldo por si la conexión en tiempo real se cae: revisión lenta, que casi no consume del hosting.
const FALLBACK_MS = 60_000;

/**
 * Actualiza la página cuando cambia un check-in (nuevo intento en el quiosco, alerta resuelta en otro
 * dispositivo). Usa Supabase Realtime: el aviso llega al instante sin preguntar al servidor cada pocos segundos.
 */
export function LiveCheckins() {
  const router = useRouter();

  useEffect(() => {
    const supabase = createClient();
    let timer: ReturnType<typeof setTimeout> | undefined;
    // Varios cambios seguidos (p. ej. renovar = pago + alerta) → una sola actualización.
    const refresh = () => {
      clearTimeout(timer);
      timer = setTimeout(() => router.refresh(), 300);
    };

    const channel = supabase
      .channel("checkins")
      .on("postgres_changes", { event: "*", schema: "public", table: "checkins" }, refresh)
      .subscribe((status) => {
        // Al (re)conectar, ponerse al día con lo que haya pasado mientras no hubo conexión.
        if (status === "SUBSCRIBED") refresh();
      });

    const fallback = setInterval(() => {
      if (document.visibilityState === "visible") router.refresh();
    }, FALLBACK_MS);
    const onVisible = () => {
      if (document.visibilityState === "visible") refresh();
    };
    document.addEventListener("visibilitychange", onVisible);

    return () => {
      clearTimeout(timer);
      clearInterval(fallback);
      document.removeEventListener("visibilitychange", onVisible);
      supabase.removeChannel(channel);
    };
  }, [router]);

  return null;
}
