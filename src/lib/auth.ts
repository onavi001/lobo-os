import "server-only";
import { io } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

/**
 * Verifica que haya sesión de staff y devuelve el cliente con esa sesión.
 * Llamar en CADA página y server action del staff: el proxy solo es una revisión optimista.
 */
export async function requireStaff() {
  // Lo que sigue lee la hora (expiración del token, "hoy" en el gym): debe ocurrir por request,
  // no en el prerender de Cache Components.
  await io();
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) redirect("/login");
  return { supabase, email: (data.claims.email as string | undefined) ?? "" };
}
