import { supabase } from "@/integrations/supabase/client";

export async function uploadImage(file: File, userId: string): Promise<string> {
  const ext = file.name.split(".").pop() ?? "jpg";
  const path = `${userId}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const { error } = await supabase.storage.from("memory-assets").upload(path, file, {
    cacheControl: "3600", upsert: false,
  });
  if (error) throw error;
  // Store the storage path; render via signed URLs since the bucket is private.
  return path;
}

export async function getSignedImageUrl(pathOrUrl: string, expiresIn = 3600): Promise<string> {
  // Back-compat: if a full URL was stored previously, just return it.
  if (/^https?:\/\//i.test(pathOrUrl)) return pathOrUrl;
  const { data, error } = await supabase.storage
    .from("memory-assets")
    .createSignedUrl(pathOrUrl, expiresIn);
  if (error) throw error;
  return data.signedUrl;
}
