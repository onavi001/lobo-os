-- Videos de eventos (promos, reels, peleas de la velada) para el sitio público.
-- Igual que coach_videos: solo enlaces de YouTube/Instagram, nada se sube al sistema.

create table public.event_videos (
  id          uuid primary key default gen_random_uuid(),
  event_id    uuid not null references public.events(id) on delete cascade,
  title       text not null check (length(title) between 1 and 120),
  url         text not null check (url ~ '^https://(www\.|m\.)?(youtube\.com|youtu\.be|instagram\.com)/'),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index event_videos_event_idx on public.event_videos (event_id, created_at);

create trigger event_videos_touch_updated_at before update on public.event_videos for each row execute function public.touch_updated_at();
create trigger event_videos_audit after insert or update or delete on public.event_videos for each row execute function public.audit_row();

alter table public.event_videos enable row level security;
revoke insert, update, delete on public.event_videos from anon;

create policy "anon_select" on public.event_videos for select to anon
  using (exists (select 1 from public.events e where e.id = event_id and e.published));
create policy "auth_select" on public.event_videos for select to authenticated
  using (exists (select 1 from public.events e where e.id = event_id));  -- la RLS de events ya filtra

create policy "admin_insert" on public.event_videos for insert to authenticated with check ((select public.is_admin()));
create policy "admin_update" on public.event_videos for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "admin_delete" on public.event_videos for delete to authenticated using ((select public.is_admin()));
