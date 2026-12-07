-- LoboOS · avisos en tiempo real de check-ins para el panel de recepción.
--
-- El panel se suscribe a los cambios de `checkins` (Supabase Realtime) en lugar de preguntar al
-- servidor cada pocos segundos: las alertas llegan al instante y el hosting casi no trabaja.
-- Realtime respeta la RLS: solo las cuentas de staff activas reciben los avisos.
alter publication supabase_realtime add table public.checkins;
