import { createClient as createSupabaseClient } from "@supabase/supabase-js";

/**
 * Cliente sin sesión (como cualquier visitante): solo ve lo publicado.
 * Para el sitio público dentro de "use cache", donde no se pueden leer cookies.
 */
export function createPublicClient() {
  return createSupabaseClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
}
