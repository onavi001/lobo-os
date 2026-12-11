import { requireAdmin } from "@/lib/auth";

/** Muestra el contenido solo al admin (recepción es redirigida al panel). */
export async function AdminGate({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  return <>{children}</>;
}
