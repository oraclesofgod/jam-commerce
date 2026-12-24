export type CustomerIdentity = { name: string; email: string; avatar: string };
const KEY = "jam-customer-identity-v1";

export function readCustomerIdentity(): CustomerIdentity | null {
  if (typeof window === "undefined") return null;
  try {
    const cached = localStorage.getItem(KEY);
    if (cached) {
      const value = JSON.parse(cached) as Partial<CustomerIdentity>;
      if (typeof value.name === "string" && value.name.trim()) return {
        name: value.name.trim(), email: typeof value.email === "string" ? value.email : "",
        avatar: typeof value.avatar === "string" ? value.avatar : "",
      };
    }
    // Supabase JS persists the authenticated session in a project-scoped key.
    // Reading its public user metadata is synchronous and does not expose tokens.
    const projectRef = (() => { try { return new URL(process.env.NEXT_PUBLIC_SUPABASE_URL || "").hostname.split(".")[0]; } catch { return ""; } })();
    const raw = projectRef ? localStorage.getItem(`sb-${projectRef}-auth-token`) : null;
    if (!raw) return null;
    const session = JSON.parse(raw) as { user?: { email?: string; user_metadata?: { full_name?: string; name?: string; avatar_url?: string } } };
    const user = session.user;
    const name = user?.user_metadata?.full_name || user?.user_metadata?.name || user?.email?.split("@")[0] || "";
    if (!name) return null;
    const identity = { name: name.trim(), email: user?.email || "", avatar: user?.user_metadata?.avatar_url || "" };
    localStorage.setItem(KEY, JSON.stringify(identity));
    return identity;
  } catch { return null; }
}

export function saveCustomerIdentity(user: { email?: string; user_metadata?: Record<string, unknown> } | null) {
  if (typeof window === "undefined") return;
  try {
    if (!user) { localStorage.removeItem(KEY); return; }
    const metadata = user.user_metadata || {};
    const name = typeof metadata.full_name === "string" ? metadata.full_name : typeof metadata.name === "string" ? metadata.name : user.email?.split("@")[0] || "";
    if (!name) return;
    localStorage.setItem(KEY, JSON.stringify({ name: name.trim(), email: user.email || "", avatar: typeof metadata.avatar_url === "string" ? metadata.avatar_url : "" }));
  } catch {}
}
