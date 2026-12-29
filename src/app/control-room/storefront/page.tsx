"use client";

import { useEffect, useState } from "react";
import { Save, Store } from "lucide-react";
import ControlRoomFrame from "@/components/control-room-frame";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

type Settings = {
  announcement: string;
  heroTitle: string;
  heroEmphasis: string;
  heroCopy: string;
  ctaLabel: string;
  ctaUrl: string;
};

const defaults: Settings = {
  announcement: "",
  heroTitle: "Find your",
  heroEmphasis: "signature.",
  heroCopy: "Scents that stay with you. Details that speak for you.",
  ctaLabel: "Explore collection",
  ctaUrl: "/catalog/",
};

function isSafeInternalPath(value: string): boolean {
  return value.startsWith("/") && !value.startsWith("//") && !/[\\\\\\s]/.test(value) && !/[<>"']/.test(value);
}

export default function ControlRoomStorefront() {
  const [value, setValue] = useState<Settings>(defaults);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let alive = true;

    async function load() {
      try {
        const db = getSupabaseBrowserClient();
        const { data, error } = await db
          .from("storefront_settings")
          .select("setting_key,setting_value")
          .in("setting_key", ["announcement_bar", "home_campaign"]);

        if (error) throw error;
        const rows = data ?? [];
        const announcement = rows.find(item => item.setting_key === "announcement_bar")?.setting_value as { text?: unknown } | null;
        const hero = rows.find(item => item.setting_key === "home_campaign")?.setting_value as Record<string, unknown> | null;

        if (alive) {
          setValue({
            ...defaults,
            announcement: typeof announcement?.text === "string" ? announcement.text : "",
            heroTitle: typeof hero?.title === "string" ? hero.title : defaults.heroTitle,
            heroEmphasis: typeof hero?.emphasis === "string" ? hero.emphasis : defaults.heroEmphasis,
            heroCopy: typeof hero?.copy === "string" ? hero.copy : defaults.heroCopy,
            ctaLabel: typeof hero?.cta_label === "string" ? hero.cta_label : defaults.ctaLabel,
            ctaUrl: typeof hero?.cta_url === "string" ? hero.cta_url : defaults.ctaUrl,
          });
        }
      } catch (cause) {
        if (alive) setError(cause instanceof Error ? cause.message : "Unable to load storefront settings.");
      }
    }

    void load();
    return () => { alive = false; };
  }, []);

  async function save() {
    if (!isSafeInternalPath(value.ctaUrl.trim())) {
      setError("Use an internal JAM path beginning with /, such as /catalog/ or /gift-concierge/.");
      setNotice("");
      return;
    }

    setSaving(true);
    setError("");
    setNotice("");

    try {
      const db = getSupabaseBrowserClient();
      const { error } = await db.from("storefront_settings").upsert([
        {
          setting_key: "announcement_bar",
          setting_value: { text: value.announcement.trim() },
          is_public: true,
        },
        {
          setting_key: "home_campaign",
          setting_value: {
            title: value.heroTitle.trim() || defaults.heroTitle,
            emphasis: value.heroEmphasis.trim() || defaults.heroEmphasis,
            copy: value.heroCopy.trim() || defaults.heroCopy,
            cta_label: value.ctaLabel.trim() || defaults.ctaLabel,
            cta_url: value.ctaUrl.trim(),
          },
          is_public: true,
        },
      ], { onConflict: "setting_key" });

      if (error) throw error;
      setNotice("Saved. The announcement and homepage campaign are read by the live JAM storefront.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to save storefront settings.");
    } finally {
      setSaving(false);
    }
  }

  const set = (key: keyof Settings, next: string) => setValue(old => ({ ...old, [key]: next }));

  return (
    <ControlRoomFrame title="Storefront" subtitle="Manage the customer-facing campaign and announcement content.">
      <section className="control-module-card">
        <p className="eyebrow">CUSTOMER-FACING CONTENT</p>
        <h2><Store size={18} /> Homepage campaign</h2>
        <p>Changes are stored in the shared JAM database and consumed by the public homepage. Campaign destinations are restricted to internal JAM paths.</p>

        <div className="control-form control-tracking-form">
          <label>Announcement bar
            <input maxLength={120} value={value.announcement} onChange={event => set("announcement", event.target.value)} placeholder="A short announcement for the storefront" />
          </label>
          <label>Hero headline
            <input maxLength={48} value={value.heroTitle} onChange={event => set("heroTitle", event.target.value)} />
          </label>
          <label>Hero emphasis
            <input maxLength={48} value={value.heroEmphasis} onChange={event => set("heroEmphasis", event.target.value)} />
          </label>
          <label>Hero supporting copy
            <textarea maxLength={180} rows={3} value={value.heroCopy} onChange={event => set("heroCopy", event.target.value)} />
          </label>
          <div className="control-form-grid">
            <label>Button label
              <input maxLength={32} value={value.ctaLabel} onChange={event => set("ctaLabel", event.target.value)} />
            </label>
            <label>Button destination
              <input maxLength={120} value={value.ctaUrl} onChange={event => set("ctaUrl", event.target.value)} placeholder="/catalog/" />
            </label>
          </div>
          <p className="control-form-hint">Use a relative path such as /catalog/, /fragrance-discovery/ or /gift-concierge/. External destinations are not accepted.</p>
          <button className="control-save" type="button" onClick={save} disabled={saving}>
            <Save size={16} />{saving ? "Saving…" : "Save storefront content"}
          </button>
        </div>
      </section>
      {error && <p className="control-message error" role="alert">{error}</p>}
      {notice && <p className="control-message" role="status">{notice}</p>}
    </ControlRoomFrame>
  );
}
