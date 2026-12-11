-- Redes sociales de cada perfil (además de Instagram): Facebook, TikTok y YouTube.
-- La app normaliza lo que se escribe (usuario o enlace) antes de guardar.

alter table public.coaches
  add column facebook text check (facebook ~ '^https://www\.facebook\.com/[^\s]{1,200}$'),
  add column tiktok   text check (tiktok ~ '^[A-Za-z0-9._]{2,24}$'),                        -- usuario sin @
  add column youtube  text check (youtube ~ '^https://www\.youtube\.com/[^\s]{1,200}$');
