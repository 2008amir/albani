import { supabase } from "@/integrations/supabase/client";

/** Stable same-origin URL for a file in the media bucket (served by /api/public/media). */
export const mediaUrl = (path: string) => `/api/public/media/${path}`;

const ALLOWED = ["image/jpeg", "image/png", "image/webp", "image/gif", "image/avif"];

export async function uploadMedia(file: File | Blob, folder: string, name = "image.jpg") {
  const type = file.type || "image/jpeg";
  if (!ALLOWED.includes(type)) throw new Error("Only JPG, PNG, WEBP, GIF or AVIF images are allowed");
  if (file.size > 10 * 1024 * 1024) throw new Error("Image must be 10MB or smaller");
  const ext = name.split(".").pop()?.toLowerCase() || "jpg";
  const path = `${folder}/${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage.from("media").upload(path, file, { contentType: type, cacheControl: "31536000" });
  if (error) throw error;
  return { path, url: mediaUrl(path) };
}

export async function removeMedia(path: string | null | undefined) {
  if (!path) return;
  // CDN assets are not media-bucket objects; do not delete shared photographs from earlier deployments.
  if (path.startsWith("/__l5e/assets-v1/") || path.startsWith("https://")) return;
  const p = path.startsWith("/api/public/media/") ? path.slice("/api/public/media/".length) : path;
  await supabase.storage.from("media").remove([p]);
}
