import type { SupabaseClient, User } from "@supabase/supabase-js";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { saveCustomerIdentity } from "@/lib/customer-identity";

const BUCKET = "jam-customer-media";
const AVATAR_DB = "jam-private-avatar-cache-v1";
const AVATAR_STORE = "images";
const avatarObjectUrls = new Map<string, string>();

function openAvatarCache(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === "undefined") return Promise.resolve(null);
  return new Promise(resolve => {
    const request = indexedDB.open(AVATAR_DB, 1);
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(AVATAR_STORE)) request.result.createObjectStore(AVATAR_STORE);
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => resolve(null);
  });
}
async function readCachedAvatar(path: string): Promise<Blob | null> {
  const db = await openAvatarCache();
  if (!db) return null;
  return new Promise(resolve => {
    const request = db.transaction(AVATAR_STORE, "readonly").objectStore(AVATAR_STORE).get(path);
    request.onsuccess = () => resolve(request.result instanceof Blob ? request.result : null);
    request.onerror = () => resolve(null);
  });
}
async function writeCachedAvatar(path: string, blob: Blob): Promise<void> {
  const db = await openAvatarCache();
  if (!db) return;
  await new Promise<void>(resolve => {
    const tx = db.transaction(AVATAR_STORE, "readwrite");
    tx.objectStore(AVATAR_STORE).put(blob, path);
    tx.oncomplete = () => resolve();
    tx.onerror = () => resolve();
    tx.onabort = () => resolve();
  });
}
function avatarBlobUrl(path: string, blob: Blob): string {
  const previous = avatarObjectUrls.get(path);
  if (previous) return previous;
  const url = URL.createObjectURL(blob);
  avatarObjectUrls.set(path, url);
  return url;
}
async function refreshAvatarCache(client: SupabaseClient, path: string): Promise<string> {
  const { data, error } = await client.storage.from(BUCKET).createSignedUrl(path, 60 * 30);
  if (error || !data?.signedUrl) return "";
  const response = await fetch(data.signedUrl, { cache: "no-store" });
  if (!response.ok) return "";
  const blob = await response.blob();
  if (!blob.type.startsWith("image/")) return "";
  await writeCachedAvatar(path, blob);
  return avatarBlobUrl(path, blob);
}
const PUBLIC_MARKER = "/object/public/" + BUCKET + "/";

/** Accept both legacy public URLs and the private bucket's canonical object paths. */
export function profileAvatarPath(value: unknown): string {
  if (typeof value !== "string" || !value.trim()) return "";
  const raw = value.trim();
  const markerIndex = raw.indexOf(PUBLIC_MARKER);
  if (markerIndex >= 0) {
    const encoded = raw.slice(markerIndex + PUBLIC_MARKER.length).split(/[?#]/, 1)[0];
    try { return decodeURIComponent(encoded); } catch { return encoded; }
  }
  if (/^https?:\/\//i.test(raw) || raw.startsWith("data:")) return "";
  return raw.replace(/^\/+/, "");
}

export async function createProfileAvatarUrl(client: SupabaseClient, value: unknown): Promise<string> {
  const path = profileAvatarPath(value);
  if (!path) return "";
  // Render the persisted image first; renew the private signed URL in the background.
  const cached = await readCachedAvatar(path);
  if (cached) {
    void refreshAvatarCache(client, path);
    return avatarBlobUrl(path, cached);
  }
  return refreshAvatarCache(client, path);
}

/** Migrate the old device-only signup avatar into account-backed private storage. */
export async function migrateLegacyProfileAvatar(user: User): Promise<User> {
  if (typeof window === "undefined") return user;
  const supabase = getSupabaseBrowserClient();
  let legacy = "";
  try { legacy = localStorage.getItem("jam-profile-avatar") || ""; } catch { return user; }
  if (!legacy) return user;
  if (profileAvatarPath(user.user_metadata?.avatar_url)) {
    try { localStorage.removeItem("jam-profile-avatar"); } catch {}
    return user;
  }
  if (!legacy.startsWith("data:image/")) return user;
  try {
    const response = await fetch(legacy);
    if (!response.ok) return user;
    const blob = await response.blob();
    const mime = ["image/jpeg", "image/png", "image/webp"].includes(blob.type) ? blob.type : "image/jpeg";
    const extension = mime === "image/png" ? "png" : mime === "image/webp" ? "webp" : "jpg";
    const path = user.id + "/profile-migrated-" + Date.now() + "." + extension;
    const { error: uploadError } = await supabase.storage.from(BUCKET).upload(path, blob, { contentType: mime, cacheControl: "3600" });
    if (uploadError) return user;
    const { data: updated, error: updateError } = await supabase.auth.updateUser({ data: { avatar_url: path } });
    if (updateError || !updated.user) return user;
    await supabase.from("customer_profiles").update({ avatar_path: path, updated_at: new Date().toISOString() }).eq("id", user.id);
    try { localStorage.removeItem("jam-profile-avatar"); } catch {}
    saveCustomerIdentity(updated.user);
    return updated.user;
  } catch { return user; }
}
