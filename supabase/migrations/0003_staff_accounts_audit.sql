-- LoboOS · cuentas del staff con rol y bitácora de cambios.
--
-- Antes: cualquier usuario con sesión era staff con permisos completos.
-- Ahora: solo entra quien tenga una fila ACTIVA en public.staff.
--   admin     → la cuenta dueña del sistema: todo, más crear/desactivar cuentas del staff.
--   recepcion → socios, pagos, alertas y entradas.
--
-- DESPUÉS DE APLICAR esta migración, nadie tiene acceso hasta registrar al primer admin
-- (ver el final del archivo).

-- ─────────────────────────────────────────────────────────────
-- Staff
-- ─────────────────────────────────────────────────────────────
create type public.staff_role as enum ('admin', 'recepcion');

create table public.staff (
  user_id              uuid primary key references auth.users(id) on delete cascade,
  email                text not null,
  full_name            text not null check (length(trim(full_name)) > 0),
  role                 public.staff_role not null default 'recepcion',
  active               boolean not null default true,
  -- Las cuentas nuevas reciben una contraseña temporal; se exige cambiarla al entrar.
  must_change_password boolean not null default true,
  created_at           timestamptz not null default now(),
  created_by           uuid default auth.uid()
);

-- Rol del usuario actual si es staff activo; null si no.
-- security definer: las políticas de RLS la usan y no debe depender de la RLS de staff.
create function public.current_staff_role()
returns public.staff_role
language sql
stable
security definer
set search_path = ''
as $$
  select role from public.staff where user_id = auth.uid() and active
$$;

create function public.is_staff()
returns boolean
language sql
stable
set search_path = ''
as $$ select public.current_staff_role() is not null $$;

create function public.is_admin()
returns boolean
language sql
stable
set search_path = ''
as $$ select coalesce(public.current_staff_role() = 'admin', false) $$;

-- Nunca dejar el sistema sin un admin activo (evita quedarse fuera por error).
create function public.keep_one_admin()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if old.role = 'admin' and old.active
     and (tg_op = 'DELETE' or new.role <> 'admin' or not new.active)
     and not exists (
       select 1 from public.staff
       where role = 'admin' and active and user_id <> old.user_id
     )
  then
    raise exception 'Debe quedar al menos un administrador activo.';
  end if;
  return coalesce(new, old);
end
$$;

create trigger staff_keep_one_admin
  before update or delete on public.staff
  for each row execute function public.keep_one_admin();

-- ─────────────────────────────────────────────────────────────
-- Bitácora de cambios (quién dio de alta / editó / borró qué y cuándo)
-- La escriben solo los triggers; nadie puede editarla ni borrarla desde la app.
-- ─────────────────────────────────────────────────────────────
create table public.audit_log (
  id          bigint generated always as identity primary key,
  table_name  text not null,
  record_id   uuid not null,
  action      text not null check (action in ('insert', 'update', 'delete')),
  -- Sin FK: el historial se conserva aunque la cuenta se borre algún día.
  changed_by  uuid default auth.uid(),
  changed_at  timestamptz not null default now(),
  -- insert: fila nueva · update: {columna: {old, new}} solo de lo que cambió · delete: fila borrada
  changes     jsonb not null
);

create index audit_log_record_idx on public.audit_log (table_name, record_id, changed_at desc);

create function public.audit_row()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_old     jsonb := case when tg_op <> 'INSERT' then to_jsonb(old) - 'updated_at' end;
  v_new     jsonb := case when tg_op <> 'DELETE' then to_jsonb(new) - 'updated_at' end;
  v_row     jsonb := coalesce(v_new, v_old);
  v_changes jsonb := '{}';
  k         text;
begin
  if tg_op = 'UPDATE' then
    for k in select jsonb_object_keys(v_new) loop
      if v_new -> k is distinct from v_old -> k then
        v_changes := v_changes || jsonb_build_object(k, jsonb_build_object('old', v_old -> k, 'new', v_new -> k));
      end if;
    end loop;
    if v_changes = '{}' then
      return new; -- se guardó sin cambios reales: no ensuciar la bitácora
    end if;
  end if;

  insert into public.audit_log (table_name, record_id, action, changes)
  values (
    tg_table_name,
    coalesce(v_row ->> 'id', v_row ->> 'user_id')::uuid,
    lower(tg_op),
    case tg_op when 'INSERT' then v_new when 'UPDATE' then v_changes else v_old end
  );
  return coalesce(new, old);
end
$$;

create trigger members_audit     after insert or update or delete on public.members     for each row execute function public.audit_row();
create trigger memberships_audit after insert or update or delete on public.memberships for each row execute function public.audit_row();
create trigger staff_audit       after insert or update or delete on public.staff       for each row execute function public.audit_row();

-- ─────────────────────────────────────────────────────────────
-- RLS: de "cualquier usuario con sesión" a "staff activo"
-- (select ...) hace que Postgres evalúe la función una vez por consulta, no por fila.
-- ─────────────────────────────────────────────────────────────
drop policy "staff_all_members"     on public.members;
drop policy "staff_all_memberships" on public.memberships;
drop policy "staff_all_checkins"    on public.checkins;

create policy "staff_select" on public.members for select to authenticated using ((select public.is_staff()));
create policy "staff_insert" on public.members for insert to authenticated with check ((select public.is_staff()));
create policy "staff_update" on public.members for update to authenticated using ((select public.is_staff())) with check ((select public.is_staff()));
create policy "admin_delete" on public.members for delete to authenticated using ((select public.is_admin()));

create policy "staff_select" on public.memberships for select to authenticated using ((select public.is_staff()));
create policy "staff_insert" on public.memberships for insert to authenticated with check ((select public.is_staff()));
create policy "staff_update" on public.memberships for update to authenticated using ((select public.is_staff())) with check ((select public.is_staff()));
create policy "admin_delete" on public.memberships for delete to authenticated using ((select public.is_admin()));

create policy "staff_select" on public.checkins for select to authenticated using ((select public.is_staff()));
create policy "staff_insert" on public.checkins for insert to authenticated with check ((select public.is_staff()));
create policy "staff_update" on public.checkins for update to authenticated using ((select public.is_staff())) with check ((select public.is_staff()));
create policy "admin_delete" on public.checkins for delete to authenticated using ((select public.is_admin()));

alter table public.staff     enable row level security;
alter table public.audit_log enable row level security;

-- Todo el staff ve la lista del equipo (para mostrar nombres en la bitácora); solo el admin la modifica.
create policy "staff_select" on public.staff for select to authenticated using ((select public.is_staff()));
create policy "admin_insert" on public.staff for insert to authenticated with check ((select public.is_admin()));
create policy "admin_update" on public.staff for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "admin_delete" on public.staff for delete to authenticated using ((select public.is_admin()));

-- Bitácora: solo lectura para el staff. Sin políticas de escritura = nadie escribe salvo los triggers.
create policy "staff_select" on public.audit_log for select to authenticated using ((select public.is_staff()));

revoke all on public.staff, public.audit_log from anon;
revoke insert, update, delete on public.audit_log from authenticated;

-- La persona marca que ya cambió su contraseña temporal (queda en la bitácora a su nombre).
create function public.password_changed()
returns void
language sql
volatile
security definer
set search_path = ''
as $$
  update public.staff set must_change_password = false
  where user_id = auth.uid() and must_change_password
$$;

revoke execute on function public.current_staff_role() from public, anon;
revoke execute on function public.password_changed() from public, anon;
grant  execute on function public.current_staff_role() to authenticated;
grant  execute on function public.password_changed() to authenticated;

-- ─────────────────────────────────────────────────────────────
-- PRIMER ADMIN: con la migración aplicada, desde la raíz del proyecto:
--
--   npm run crear-admin -- correo-del-dueño@ejemplo.com "Nombre"
--
-- (ver CLAUDE.md → "Regla: administrador del sistema", incluye el traspaso a otro dueño)
-- ─────────────────────────────────────────────────────────────
