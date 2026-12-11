/** Fotos y carteles del bucket público `media` de Supabase. */
export const MEDIA_PATH = /^(events|coaches)\/[\w-]{8,64}\.(webp|jpg|png)$/;

export function mediaUrl(path: string | null): string | null {
  if (!path || !MEDIA_PATH.test(path)) return null;
  return `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/media/${path}`;
}
