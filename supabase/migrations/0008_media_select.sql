-- Supabase Storage solo borra objetos que el usuario puede "ver" con una política SELECT
-- sobre storage.objects. Sin ella, remove() responde sin error pero no borra nada y las
-- imágenes reemplazadas o de eventos/coaches borrados se quedaban huérfanas en `media`.
-- (El bucket es público: las imágenes se sirven por su URL pública sin esta política;
-- esto solo afecta a la API de Storage.)

create policy "media_admin_select" on storage.objects for select to authenticated
  using (bucket_id = 'media' and (select public.is_admin()));
