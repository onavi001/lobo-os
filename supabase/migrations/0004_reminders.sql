-- LoboOS · recordatorios de renovación por WhatsApp o correo.

-- Correo del socio (opcional). Los cambios quedan en audit_log por el trigger de members.
alter table public.members
  add column email text check (email is null or email ~* '^[^\s@]+@[^\s@]+\.[^\s@]+$');

-- La vista expone el correo (columna nueva al final: create or replace lo permite).
create or replace view public.member_status
with (security_invoker = true)
as
select
  m.id,
  m.full_name,
  m.phone,
  m.photo_url,
  m.member_code,
  m.active,
  ms.end_date                                  as current_end_date,
  ms.end_date - public.today_mx()              as days_remaining,
  public.membership_status_for(ms.end_date)    as status,
  m.email
from public.members m
left join lateral (
  select max(end_date) as end_date
  from public.memberships
  where member_id = m.id
) ms on true;

create type public.reminder_channel as enum ('whatsapp', 'correo');

-- Historial de recordatorios: quién, cuándo y por qué medio.
-- WhatsApp: se registra al abrir el chat con el mensaje listo (la app no puede confirmar que se envió).
-- Correo: se registra cuando el servidor de correo lo aceptó.
create table public.reminders (
  id              uuid primary key default gen_random_uuid(),
  member_id       uuid not null references public.members(id) on delete cascade,
  channel         public.reminder_channel not null,
  -- Situación al momento de enviarlo (para leer el historial después).
  end_date        date,
  days_remaining  int,
  message         text not null check (length(message) between 1 and 1000),
  sent_by         uuid default auth.uid(),
  sent_at         timestamptz not null default now()
);

create index reminders_member_idx on public.reminders (member_id, sent_at desc);

alter table public.reminders enable row level security;
revoke all on public.reminders from anon;

-- El staff los registra y los consulta; nadie los edita ni borra (es historial).
create policy "staff_select" on public.reminders for select to authenticated using ((select public.is_staff()));
create policy "staff_insert" on public.reminders for insert to authenticated
  with check ((select public.is_staff()) and sent_by = auth.uid());
