export type CustomerIdentity = { name: string; email: string; avatar: string; userId?: string };
const KEY = "jam-customer-identity-v1";

export function readCustomerIdentity(): CustomerIdentity | null {
  if (typeof window === "undefined") return null;
  try {
    // Presentation-only cache, independent of the secure Supabase session token.
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const value = JSON.parse(raw) as Partial<CustomerIdentity>;
    if (typeof value.name !== "string" || !value.name.trim()) return null;
    return { name: value.name.trim(), email: typeof value.email === "string" ? value.email : "", avatar: typeof value.avatar === "string" ? value.avatar : "", userId: typeof value.userId === "string" ? value.userId : undefined };
  } catch { return null; }
}
export function saveCustomerIdentity(user: { id?: string; email?: string; user_metadata?: Record<string, unknown> } | null) {
  if (typeof window === "undefined") return;
  try {
    if (!user) {
      localStorage.removeItem(KEY);
      return;
    }
    const metadata = user.user_metadata || {};
    const name = typeof metadata.full_name === "string" ? metadata.full_name : typeof metadata.name === "string" ? metadata.name : user.email?.split("@")[0] || "";
    if (!name) return;
    localStorage.setItem(KEY, JSON.stringify({ name: name.trim(), email: user.email || "", avatar: typeof metadata.avatar_url === "string" ? metadata.avatar_url : "", userId: user.id || undefined }));
  } catch {}
}
