"use client";

import type { User } from "@supabase/supabase-js";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { saveCustomerIdentity } from "@/lib/customer-identity";

/**
 * Upgrade the old device-only signup avatar into account-backed storage.
 * It remains hidden while signed out and is migrated after the owner signs in.
 */
export async function migrateLegacyProfileAvatar(user: User): Promise<User> {
  if (typeof window === "undefined") return user;
  const supabase = getSupabaseBrowserClient();
  let legacy = "";
  try { legacy = localStorage.getItem("jam-profile-avatar") || ""; } catch { return user; }
  if (!legacy) return user;
  if (typeof user.user_metadata?.avatar_url === "string" && user.user_metadata.avatar_url) {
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
    const { error: uploadError } = await supabase.storage.from("jam-customer-media").upload(path, blob, { contentType: mime, cacheControl: "3600" });
    if (uploadError) return user;
    const { data } = supabase.storage.from("jam-customer-media").getPublicUrl(path);
    const { data: updated, error: updateError } = await supabase.auth.updateUser({ data: { avatar_url: data.publicUrl } });
    if (updateError || !updated.user) return user;
    await supabase.from("customer_profiles").update({ avatar_path: data.publicUrl, updated_at: new Date().toISOString() }).eq("id", user.id);
    try { localStorage.removeItem("jam-profile-avatar"); } catch {}
    saveCustomerIdentity(updated.user);
    return updated.user;
  } catch {
    return user;
  }
}
