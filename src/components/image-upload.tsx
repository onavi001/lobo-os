"use client";

import { useRef, useState } from "react";
import { secondaryButtonClass } from "@/components/form";
import { mediaUrl } from "@/lib/media";
import { createClient } from "@/lib/supabase/browser";

const MAX_SIDE = 1600;

/**
 * Reduce la imagen en el navegador (máx. 1600 px, WebP o JPEG) antes de subirla: una foto de celular
 * de 4 MB queda en ~200–400 KB, lo que cuida el almacenamiento y la transferencia del plan gratuito.
 */
async function compress(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const toBlob = (type: string) =>
    new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, 0.85));
  // Safari antiguo no genera WebP: en ese caso devuelve PNG, y se usa JPEG.
  const webp = await toBlob("image/webp");
  if (webp?.type === "image/webp") return webp;
  const jpeg = await toBlob("image/jpeg");
  if (!jpeg) throw new Error("No se pudo procesar la imagen.");
  return jpeg;
}

/**
 * Sube una imagen al bucket público `media` (solo el admin tiene permiso) y guarda su ruta en un
 * campo oculto `name` del formulario. La imagen anterior se borra al guardar el formulario.
 */
export function ImageUpload({
  name,
  folder,
  initialPath,
  label,
  shape = "poster",
}: {
  name: string;
  folder: "events" | "coaches";
  initialPath: string | null;
  label: string;
  shape?: "poster" | "portrait";
}) {
  const [path, setPath] = useState(initialPath ?? "");
  const [status, setStatus] = useState<"idle" | "uploading" | "error">("idle");
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const url = mediaUrl(path || null);

  async function onFile(file: File | undefined) {
    if (!file) return;
    setStatus("uploading");
    setError(null);
    try {
      const blob = await compress(file);
      const ext = blob.type === "image/webp" ? "webp" : "jpg";
      const newPath = `${folder}/${crypto.randomUUID()}.${ext}`;
      const { error } = await createClient()
        .storage.from("media")
        .upload(newPath, blob, { contentType: blob.type, cacheControl: "31536000" });
      if (error) throw error;
      setPath(newPath);
      setStatus("idle");
    } catch (err) {
      console.error("[ImageUpload]", err);
      setStatus("error");
      setError("No se pudo subir la imagen. Prueba con otra foto (JPG o PNG).");
    } finally {
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <span className="text-sm font-semibold text-muted">{label}</span>
      <input type="hidden" name={name} value={path} />
      <div className="flex flex-wrap items-end gap-3">
        <div
          className={`flex items-center justify-center overflow-hidden rounded-xl border border-line bg-surface-raised text-sm text-muted ${
            shape === "portrait" ? "aspect-square w-32" : "aspect-[4/5] w-40"
          }`}
        >
          {url ? (
            // eslint-disable-next-line @next/next/no-img-element -- imagen externa de Supabase, ya comprimida
            <img src={url} alt="" className="size-full object-cover" />
          ) : (
            "Sin imagen"
          )}
        </div>
        <div className="flex flex-col gap-2">
          <label className={`${secondaryButtonClass} cursor-pointer text-center`}>
            {status === "uploading" ? "Subiendo…" : url ? "Cambiar imagen" : "Subir imagen"}
            <input
              ref={fileRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="sr-only"
              disabled={status === "uploading"}
              onChange={(e) => onFile(e.target.files?.[0])}
            />
          </label>
          {url && (
            <button
              type="button"
              onClick={() => setPath("")}
              className="text-sm text-muted underline hover:text-fg"
            >
              Quitar imagen
            </button>
          )}
        </div>
      </div>
      {error && (
        <p role="alert" className="text-sm text-vencida">
          {error}
        </p>
      )}
    </div>
  );
}
