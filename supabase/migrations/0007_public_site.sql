-- LoboOS · sitio público: eventos de peleadores del gym y perfiles de coaches con videos.
--
-- Lo publica solo el admin desde el panel (Sitio). Cualquiera puede ver lo que esté marcado como
-- publicado, sin iniciar sesión. Los videos son enlaces de YouTube o Instagram (no se suben archivos:
-- el plan gratuito de Supabase no alcanza para servir video). Las fotos y carteles sí se suben al
-- bucket público `media`, ya comprimidos desde el navegador.
-- Todo cambio queda en audit_log.

-- ─────────────────────────────────────────────────────────────
-- Eventos y peleas
-- ─────────────────────────────────────────────────────────────
create table public.events (
  id           uuid primary key default gen_random_uuid(),
  title        text not null check (length(title) between 1 and 120),
  starts_at    timestamptz not null,
  venue        text not null check (length(venue) between 1 and 120),   -- arena, gimnasio, etc.
  city         text check (length(city) <= 80),
  address      text check (length(address) <= 200),
  maps_url     text check (maps_url ~ '^https://'),
  description  text check (length(description) <= 4000),
  tickets_info text check (length(tickets_info) <= 500),                -- precios, dónde comprar
  tickets_url  text check (tickets_url ~ '^https://'),
  poster_path  text,                                                    -- ruta en el bucket `media`
  published    boolean not null default false,
  created_by   uuid default auth.uid(),
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create index events_starts_idx on public.events (starts_at);

create type public.fight_result as enum ('pendiente', 'victoria', 'derrota', 'empate', 'sin_decision');

-- Peleadores del gym en texto libre: no se ligan a socios ni se publican sus datos.
create table public.event_fights (
  id           uuid primary key default gen_random_uuid(),
  event_id     uuid not null references public.events(id) on delete cascade,
  position     int not null default 0,
  fighter      text not null check (length(fighter) between 1 and 120),
  opponent     text check (length(opponent) <= 120),
  discipline   text check (length(discipline) <= 60),                   -- MMA, Box, Muay Thai…
  weight_class text check (length(weight_class) <= 60),
  result       public.fight_result not null default 'pendiente',
  method       text check (length(method) <= 120),                      -- "KO, 1er round"
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create index event_fights_event_idx on public.event_fights (event_id, position);

-- ─────────────────────────────────────────────────────────────
-- Coaches y videos
-- ─────────────────────────────────────────────────────────────
create table public.coaches (
  id               uuid primary key default gen_random_uuid(),
  full_name        text not null check (length(full_name) between 1 and 120),
  nickname         text check (length(nickname) <= 60),
  title            text check (length(title) <= 80),                   -- "Head coach", "Coach de BJJ"
  disciplines      text check (length(disciplines) <= 200),
  record           text check (length(record) <= 40),                  -- "12-3-0"
  bio              text check (length(bio) <= 4000),
  personal_training boolean not null default false,
  training_info    text check (length(training_info) <= 2000),         -- horarios, precios, modalidad
  phone            text check (length(phone) <= 20),                   -- WhatsApp público del coach
  instagram        text check (instagram ~ '^[A-Za-z0-9._]{1,30}$'),   -- solo el usuario, sin @
  photo_path       text,
  position         int not null default 0,
  published        boolean not null default false,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

create table public.coach_videos (
  id          uuid primary key default gen_random_uuid(),
  coach_id    uuid not null references public.coaches(id) on delete cascade,
  title       text not null check (length(title) between 1 and 120),
  url         text not null check (url ~ '^https://(www\.|m\.)?(youtube\.com|youtu\.be|instagram\.com)/'),
  fought_on   date,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index coach_videos_coach_idx on public.coach_videos (coach_id, fought_on desc);

-- ─────────────────────────────────────────────────────────────
-- updated_at y bitácora
-- ─────────────────────────────────────────────────────────────
create trigger events_touch_updated_at       before update on public.events       for each row execute function public.touch_updated_at();
create trigger event_fights_touch_updated_at before update on public.event_fights for each row execute function public.touch_updated_at();
create trigger coaches_touch_updated_at      before update on public.coaches      for each row execute function public.touch_updated_at();
create trigger coach_videos_touch_updated_at before update on public.coach_videos for each row execute function public.touch_updated_at();

create trigger events_audit       after insert or update or delete on public.events       for each row execute function public.audit_row();
create trigger event_fights_audit after insert or update or delete on public.event_fights for each row execute function public.audit_row();
create trigger coaches_audit      after insert or update or delete on public.coaches      for each row execute function public.audit_row();
create trigger coach_videos_audit after insert or update or delete on public.coach_videos for each row execute function public.audit_row();

-- ─────────────────────────────────────────────────────────────
-- RLS: el público ve lo publicado; el staff ve todo (borradores incluidos); solo el admin escribe.
-- ─────────────────────────────────────────────────────────────
alter table public.events       enable row level security;
alter table public.event_fights enable row level security;
alter table public.coaches      enable row level security;
alter table public.coach_videos enable row level security;

revoke insert, update, delete on public.events, public.event_fights, public.coaches, public.coach_videos from anon;

-- Visitantes: solo lo publicado (y las peleas/videos de lo publicado).
create policy "anon_select" on public.events       for select to anon using (published);
create policy "anon_select" on public.coaches      for select to anon using (published);
create policy "anon_select" on public.event_fights for select to anon
  using (exists (select 1 from public.events e where e.id = event_id and e.published));
create policy "anon_select" on public.coach_videos for select to anon
  using (exists (select 1 from public.coaches c where c.id = coach_id and c.published));

-- Con sesión: lo publicado, y el staff además ve los borradores.
create policy "auth_select" on public.events       for select to authenticated using (published or (select public.is_staff()));
create policy "auth_select" on public.coaches      for select to authenticated using (published or (select public.is_staff()));
create policy "auth_select" on public.event_fights for select to authenticated
  using (exists (select 1 from public.events e where e.id = event_id));   -- la RLS de events ya filtra
create policy "auth_select" on public.coach_videos for select to authenticated
  using (exists (select 1 from public.coaches c where c.id = coach_id));  -- la RLS de coaches ya filtra

create policy "admin_insert" on public.events       for insert to authenticated with check ((select public.is_admin()));
create policy "admin_update" on public.events       for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "admin_delete" on public.events       for delete to authenticated using ((select public.is_admin()));
create policy "admin_insert" on public.event_fights for insert to authenticated with check ((select public.is_admin()));
create policy "admin_update" on public.event_fights for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "admin_delete" on public.event_fights for delete to authenticated using ((select public.is_admin()));
create policy "admin_insert" on public.coaches      for insert to authenticated with check ((select public.is_admin()));
create policy "admin_update" on public.coaches      for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "admin_delete" on public.coaches      for delete to authenticated using ((select public.is_admin()));
create policy "admin_insert" on public.coach_videos for insert to authenticated with check ((select public.is_admin()));
create policy "admin_update" on public.coach_videos for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "admin_delete" on public.coach_videos for delete to authenticated using ((select public.is_admin()));

-- ─────────────────────────────────────────────────────────────
-- Fotos y carteles: bucket público (lectura libre), escritura solo del admin.
-- Límite 5 MB e imágenes únicamente; la app las comprime antes de subirlas.
-- ─────────────────────────────────────────────────────────────
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('media', 'media', true, 5242880, array['image/jpeg', 'image/png', 'image/webp']);

create policy "media_admin_insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'media' and (select public.is_admin()));
create policy "media_admin_update" on storage.objects for update to authenticated
  using (bucket_id = 'media' and (select public.is_admin()));
create policy "media_admin_delete" on storage.objects for delete to authenticated
  using (bucket_id = 'media' and (select public.is_admin()));
