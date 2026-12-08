-- LoboOS · mensaje de bienvenida con el código de socio (WhatsApp).
--
-- Se registra en la misma tabla `reminders` que los recordatorios de renovación, para tener en un solo
-- lugar quién le escribió a cada socio, cuándo y por qué medio. `kind` distingue el motivo del envío.
create type public.reminder_kind as enum ('renovacion', 'bienvenida');

alter table public.reminders
  add column kind public.reminder_kind not null default 'renovacion';
