-- Peleadores del gym. La tabla `coaches` pasa a ser la de **perfiles** del sitio: cada perfil puede
-- ser coach, peleador o ambos (un coach que fue campeón no se captura dos veces). El nombre de la
-- tabla se conserva para no romper lo existente.

alter table public.coaches
  add column is_coach     boolean not null default true,
  add column is_fighter   boolean not null default false,
  add column achievements text check (length(achievements) <= 2000),   -- títulos y campeonatos, uno por línea
  add column weight_class text check (length(weight_class) <= 60),
  add constraint coaches_has_role check (is_coach or is_fighter);

create index coaches_fighter_idx on public.coaches (is_fighter, position) where is_fighter;

-- Pelea ligada (opcional) al perfil del peleador. Si se borra el perfil, la pelea se conserva con el
-- nombre escrito.
alter table public.event_fights
  add column profile_id uuid references public.coaches(id) on delete set null;

create index event_fights_profile_idx on public.event_fights (profile_id) where profile_id is not null;
