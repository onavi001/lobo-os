-- Acepta también enlaces de TikTok en los videos de coaches y eventos.
-- (Los enlaces cortos vm.tiktok.com / tiktok.com/t/… la app los convierte al enlace completo al guardar.)

alter table public.coach_videos drop constraint coach_videos_url_check;
alter table public.coach_videos add constraint coach_videos_url_check
  check (url ~ '^https://(www\.|m\.)?(youtube\.com|youtu\.be|instagram\.com|tiktok\.com)/');

alter table public.event_videos drop constraint event_videos_url_check;
alter table public.event_videos add constraint event_videos_url_check
  check (url ~ '^https://(www\.|m\.)?(youtube\.com|youtu\.be|instagram\.com|tiktok\.com)/');
