-- LoboOS · acciones del staff: resolver alertas de check-in y renovar membresías.

-- Si la entrada se resolvió con "Renovar ahora", liga el pago que se registró.
alter table public.checkins
  add column renewal_membership_id uuid references public.memberships(id) on delete set null;

-- Corrección: un socio dado de baja con fecha aún vigente quedaba con days_overdue negativo.
-- (create or replace conserva los permisos: solo service_role puede ejecutarla.)
create or replace function public.register_checkin(p_code text)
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
  -- null si nunca pagó o si su fecha sigue vigente (socio dado de baja).
  v_overdue := case when v_end < public.today_mx() then public.today_mx() - v_end end;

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
-- Regla de renovación (PENDIENTE #1 en CLAUDE.md, confirmar con el gym)
-- Hoy: si la membresía sigue vigente, el nuevo mes empieza al día siguiente del vencimiento
-- (no pierde días por pagar antes). Si ya venció, empieza el día del pago (no paga días que no vino).
-- Para "contar desde el vencimiento" siempre, cambiar greatest(...) por (v_last_end + 1).
-- ─────────────────────────────────────────────────────────────
create function public.next_period_start(p_member_id uuid)
returns date
language sql
stable
set search_path = ''
as $$
  select greatest(
    public.today_mx(),
    coalesce((select max(end_date) from public.memberships where member_id = p_member_id) + 1, public.today_mx())
  )
$$;

-- Un mes calendario, fecha fin inclusiva: 15 ene → 14 feb; 31 ene → 27 feb (Postgres ajusta al fin de mes).
create function public.period_end(p_start date)
returns date
language sql
immutable
set search_path = ''
as $$
  select (p_start + interval '1 month' - interval '1 day')::date
$$;

-- Registra un pago y, si viene de una alerta de check-in, la resuelve como autorizada.
-- Todo en una transacción para que no quede un pago sin su alerta resuelta o viceversa.
create function public.renew_membership(
  p_member_id      uuid,
  p_amount         numeric,
  p_payment_method public.payment_method,
  p_start_date     date default null,
  p_notes          text default null,
  p_checkin_id     uuid default null
)
returns public.memberships
language plpgsql
volatile
security invoker
set search_path = ''
as $$
declare
  v_start date := coalesce(p_start_date, public.next_period_start(p_member_id));
  v_row   public.memberships;
begin
  insert into public.memberships (member_id, start_date, end_date, amount, payment_method, notes)
  values (p_member_id, v_start, public.period_end(v_start), p_amount, p_payment_method, nullif(trim(p_notes), ''))
  returning * into v_row;

  -- Renovar a un socio dado de baja lo reactiva.
  update public.members set active = true where id = p_member_id and not active;

  if p_checkin_id is not null then
    update public.checkins
       set result = 'autorizada_por_recepcion',
           resolved_at = now(),
           resolved_by = auth.uid(),
           renewal_membership_id = v_row.id
     where id = p_checkin_id
       and member_id = p_member_id
       and result = 'pendiente';
  end if;

  return v_row;
end
$$;

-- Dejar pasar / Rechazar. Solo actúa sobre alertas pendientes; devuelve false si ya se había resuelto
-- (p. ej. otra recepcionista se adelantó).
create function public.resolve_checkin(p_checkin_id uuid, p_result public.checkin_result)
returns boolean
language plpgsql
volatile
security invoker
set search_path = ''
as $$
begin
  if p_result not in ('autorizada_por_recepcion', 'rechazada') then
    raise exception 'Resultado no válido: %', p_result;
  end if;

  update public.checkins
     set result = p_result, resolved_at = now(), resolved_by = auth.uid()
   where id = p_checkin_id and result = 'pendiente';

  return found;
end
$$;

revoke execute on function public.renew_membership(uuid, numeric, public.payment_method, date, text, uuid) from public, anon;
revoke execute on function public.resolve_checkin(uuid, public.checkin_result) from public, anon;
revoke execute on function public.next_period_start(uuid) from public, anon;
grant  execute on function public.renew_membership(uuid, numeric, public.payment_method, date, text, uuid) to authenticated;
grant  execute on function public.resolve_checkin(uuid, public.checkin_result) to authenticated;
grant  execute on function public.next_period_start(uuid) to authenticated;
