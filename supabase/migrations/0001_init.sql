-- LoboOS · esquema inicial
-- Tablas: members, memberships, checkins
-- Los estados (vigente / por_vencer / vencida) se CALCULAN a partir de fechas; no se guardan.
-- Todas las fechas "de calendario" se evalúan en America/Mexico_City.

-- ─────────────────────────────────────────────────────────────
-- Tipos
-- ─────────────────────────────────────────────────────────────
create type public.payment_method as enum ('efectivo', 'transferencia', 'tarjeta', 'otro');

-- 'pendiente' es transitorio: socio vencido que escaneó y espera la decisión de recepción.
create type public.checkin_result as enum (
  'vigente',
  'pendiente',
  'autorizada_por_recepcion',
  'rechazada'
);

create type public.membership_status as enum ('vigente', 'por_vencer', 'vencida');

-- ─────────────────────────────────────────────────────────────
-- Helpers de fecha / estado
-- ─────────────────────────────────────────────────────────────

-- "Hoy" en la zona horaria del gym (evita que un check-in de las 19:00 caiga en el día siguiente UTC).
create function public.today_mx()
returns date
language sql
stable
set search_path = ''
as $$
  select (now() at time zone 'America/Mexico_City')::date
$$;

-- Días antes del vencimiento en que una membresía pasa a "por vencer".
create function public.expiring_threshold_days()
returns int
language sql
immutable
set search_path = ''
as $$ select 5 $$;

-- fecha_fin es INCLUSIVA: si vence el día 10, el día 10 todavía puede entrar.
create function public.membership_status_for(p_end_date date)
returns public.membership_status
language sql
stable
set search_path = ''
as $$
  select case
    when p_end_date is null or p_end_date < public.today_mx() then 'vencida'::public.membership_status
    when p_end_date - public.today_mx() <= public.expiring_threshold_days() then 'por_vencer'::public.membership_status
    else 'vigente'::public.membership_status
  end
$$;

-- Código de socio: 6 dígitos aleatorios, único. Fácil de teclear en el quiosco y de imprimir como QR.
create function public.generate_member_code()
returns text
language plpgsql
volatile
set search_path = ''
as $$
declare
  v_code text;
begin
  loop
    v_code := lpad((floor(random() * 1000000))::int::text, 6, '0');
    exit when not exists (select 1 from public.members where member_code = v_code);
  end loop;
  return v_code;
end
$$;

-- ─────────────────────────────────────────────────────────────
-- Tablas
-- ─────────────────────────────────────────────────────────────
create table public.members (
  id           uuid primary key default gen_random_uuid(),
  full_name    text not null check (length(trim(full_name)) > 0),
  phone        text,
  photo_url    text,
  member_code  text not null unique default public.generate_member_code()
                 check (member_code ~ '^[0-9A-Z]{4,12}$'),
  active       boolean not null default true,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

-- Historial de pagos. Nunca se sobrescribe una fecha de vencimiento: cada renovación es una fila nueva.
create table public.memberships (
  id              uuid primary key default gen_random_uuid(),
  member_id       uuid not null references public.members(id) on delete restrict,
  start_date      date not null,
  end_date        date not null,
  amount          numeric(10, 2) not null check (amount >= 0),
  payment_method  public.payment_method not null,
  notes           text,
  created_at      timestamptz not null default now(),
  created_by      uuid references auth.users(id) default auth.uid(),
  check (end_date >= start_date)
);

create index memberships_member_end_idx on public.memberships (member_id, end_date desc);

create table public.checkins (
  id           uuid primary key default gen_random_uuid(),
  member_id    uuid not null references public.members(id) on delete restrict,
  checked_at   timestamptz not null default now(),
  -- Día local del check-in, para filtrar "entradas de hoy" sin errores de zona horaria.
  local_date   date generated always as ((checked_at at time zone 'America/Mexico_City')::date) stored,
  result       public.checkin_result not null,
  -- Días vencidos al momento del intento (null si estaba vigente). Útil para la alerta y la revisión.
  days_overdue int,
  resolved_at  timestamptz,
  resolved_by  uuid references auth.users(id),
  -- 'pendiente' aún no se resuelve; autorizada/rechazada siempre llevan quién y cuándo.
  check (case result
           when 'vigente'   then true
           when 'pendiente' then resolved_at is null
           else resolved_at is not null
         end)
);

create index checkins_local_date_idx on public.checkins (local_date desc, checked_at desc);
create index checkins_member_idx on public.checkins (member_id, checked_at desc);
create index checkins_pending_idx on public.checkins (checked_at) where result = 'pendiente';

create function public.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end
$$;

create trigger members_touch_updated_at
  before update on public.members
  for each row execute function public.touch_updated_at();

-- ─────────────────────────────────────────────────────────────
-- Vista de estado actual por socio (para listas de vencimientos del staff)
-- ─────────────────────────────────────────────────────────────
create view public.member_status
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
  public.membership_status_for(ms.end_date)    as status
from public.members m
left join lateral (
  select max(end_date) as end_date
  from public.memberships
  where member_id = m.id
) ms on true;

-- ─────────────────────────────────────────────────────────────
-- Check-in desde el quiosco
-- Solo la invoca el servidor de Next.js (service_role). No se expone a anon porque la
-- anon key es pública y permitiría adivinar códigos directamente contra la API.
-- Devuelve lo mínimo necesario para la pantalla del socio.
-- ─────────────────────────────────────────────────────────────
create function public.register_checkin(p_code text)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_code     text := upper(regexp_replace(coalesce(p_code, ''), '\s', '', 'g'));
  v_member   public.members%rowtype;
  v_end      date;
  v_status   public.membership_status;
  v_overdue  int;
begin
  if v_code !~ '^[0-9A-Z]{4,12}$' then
    return jsonb_build_object('status', 'no_encontrado');
  end if;

  select * into v_member from public.members where member_code = v_code;
  if not found then
    return jsonb_build_object('status', 'no_encontrado');
  end if;

  select max(end_date) into v_end from public.memberships where member_id = v_member.id;
  v_status := public.membership_status_for(v_end);

  -- Vigente (o por vencer) y socio activo: entra directo.
  if v_member.active and v_status <> 'vencida' then
    insert into public.checkins (member_id, result) values (v_member.id, 'vigente');
    return jsonb_build_object(
      'status',         v_status,
      'first_name',     split_part(trim(v_member.full_name), ' ', 1),
      'days_remaining', v_end - public.today_mx(),
      'end_date',       v_end
    );
  end if;

  -- Vencida o socio dado de baja: alerta para recepción. Al socio no se le da más detalle.
  v_overdue := case when v_end is null then null else public.today_mx() - v_end end;

  -- Si vuelve a escanear mientras recepción no ha decidido, no duplicamos la alerta.
  if not exists (
    select 1 from public.checkins
    where member_id = v_member.id
      and result = 'pendiente'
      and local_date = public.today_mx()
  ) then
    insert into public.checkins (member_id, result, days_overdue)
    values (v_member.id, 'pendiente', v_overdue);
  end if;

  return jsonb_build_object('status', 'vencida');
end
$$;

-- ─────────────────────────────────────────────────────────────
-- Permisos y RLS
-- Login solo para staff: cualquier usuario autenticado es staff.
-- IMPORTANTE: desactivar el registro público en Supabase (Auth → Sign In / Providers → "Allow new users to sign up" = off)
-- y crear las cuentas del staff a mano.
-- ─────────────────────────────────────────────────────────────
alter table public.members     enable row level security;
alter table public.memberships enable row level security;
alter table public.checkins    enable row level security;

revoke all on public.members, public.memberships, public.checkins, public.member_status from anon;

create policy "staff_all_members"     on public.members     for all to authenticated using (true) with check (true);
create policy "staff_all_memberships" on public.memberships for all to authenticated using (true) with check (true);
create policy "staff_all_checkins"    on public.checkins    for all to authenticated using (true) with check (true);

revoke execute on function public.register_checkin(text) from public, anon, authenticated;
grant  execute on function public.register_checkin(text) to service_role;

revoke execute on function public.generate_member_code() from public, anon;
grant  execute on function public.generate_member_code() to authenticated;
