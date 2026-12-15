"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import Topbar from "@chopi/shared/components/topbar";
import BottomNav from "@chopi/shared/components/bottom-nav";
import { createClient } from "@chopi/shared/lib/supabase/client";

type ListingLimits = {
  max_creates_per_day: number | null;
  max_active_listings: number | null;
};

type PlatformSettingsResponse = {
  listing_limits?: {
    value?: ListingLimits;
    updated_at?: string;
  };
};

type SettingsAuditEntry = {
  id: number;
  old_value: ListingLimits;
  new_value: ListingLimits;
  reason: string;
  changed_at: string;
  actor_name: string | null;
};

const unlimitedLimits: ListingLimits = {
  max_creates_per_day: null,
  max_active_listings: null,
};

function getLimitInput(value: number | null | undefined) {
  return value == null ? "" : String(value);
}

function parseLimit(value: string) {
  const normalized = value.trim();
  if (!normalized) return { value: null, error: "" };
  if (!/^\d+$/.test(normalized)) return { value: null, error: "Usa un número entero o deja el campo vacío para quitar el límite." };
  const parsed = Number(normalized);
  if (!Number.isSafeInteger(parsed) || parsed > 10000) return { value: null, error: "El límite debe estar entre 0 y 10 000." };
  return { value: parsed, error: "" };
}

function describeLimits(value: ListingLimits) {
  const daily = value.max_creates_per_day == null ? "sin límite diario" : `${value.max_creates_per_day} nuevas al día`;
  const active = value.max_active_listings == null ? "sin límite de activas" : `${value.max_active_listings} activas`;
  return `${daily} · ${active}`;
}

function getSettingError(message: string) {
  if (message.includes("listing_daily_limit_reached")) return "Alcanzaste el límite diario de publicaciones. Inténtalo mañana.";
  if (message.includes("listing_active_limit_reached")) return "Alcanzaste el límite de anuncios activos. Pausa o elimina alguno antes de publicar otro.";
  if (message.includes("platform_admin_required")) return "Tu cuenta no tiene permiso para administrar la configuración global.";
  return "No se pudo guardar la configuración. Comprueba los valores e inténtalo de nuevo.";
}

export default function PlatformConfigPage() {
  const [limits, setLimits] = useState<ListingLimits>(unlimitedLimits);
  const [dailyInput, setDailyInput] = useState("");
  const [activeInput, setActiveInput] = useState("");
  const [reason, setReason] = useState("");
  const [audit, setAudit] = useState<SettingsAuditEntry[]>([]);
  const [updatedAt, setUpdatedAt] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadSettings = useCallback(async () => {
    setLoading(true);
    setError("");
    const supabase = createClient();
    const [settingsResult, auditResult] = await Promise.all([
      supabase.rpc("get_platform_settings"),
      supabase.rpc("get_platform_settings_audit", { p_limit: 20 }),
    ]);

    if (settingsResult.error || auditResult.error) {
      setError("No se pudieron cargar los ajustes. Verifica que tu cuenta tenga el rol de administrador de plataforma.");
      setLoading(false);
      return;
    }

    const settings = settingsResult.data as unknown as PlatformSettingsResponse;
    const savedLimits = settings?.listing_limits?.value ?? unlimitedLimits;
    setLimits(savedLimits);
    setDailyInput(getLimitInput(savedLimits.max_creates_per_day));
    setActiveInput(getLimitInput(savedLimits.max_active_listings));
    setUpdatedAt(settings?.listing_limits?.updated_at ?? "");
    setAudit((auditResult.data as unknown as SettingsAuditEntry[]) ?? []);
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadSettings();
  }, [loadSettings]);

  async function saveSettings(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setNotice("");

    const daily = parseLimit(dailyInput);
    const active = parseLimit(activeInput);
    if (daily.error || active.error) {
      setError(daily.error || active.error);
      return;
    }
    if (reason.trim().length < 5) {
      setError("Explica el motivo del cambio en al menos cinco caracteres.");
      return;
    }

    setSaving(true);
    try {
      const { error: saveError } = await createClient().rpc("update_platform_setting", {
        p_setting_key: "listing_limits",
        p_setting_value: {
          max_creates_per_day: daily.value,
          max_active_listings: active.value,
        },
        p_change_reason: reason.trim(),
      });
      if (saveError) throw saveError;

      setLimits({ max_creates_per_day: daily.value, max_active_listings: active.value });
      setReason("");
      setNotice("Límites guardados. Se aplican en la próxima publicación.");
      await loadSettings();
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : "";
      setError(getSettingError(message));
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <Topbar />
      <main className="shell formShell">
        <Link href="/">← Inicio de control</Link>
        <span className="eyebrow">ADMINISTRACIÓN DE PLATAFORMA</span>
        <h1>Configuración global</h1>
        <p className="muted">Ajustes que cambian las reglas de Chopi sin desplegar una versión nueva.</p>

        <section className="card formCard" aria-labelledby="listing-limits-title">
          <h2 id="listing-limits-title">Límites de publicaciones</h2>
          <p className="muted">Se aplican por vendedor y día calendario de Cuba. Déjalo vacío para permitir cualquier cantidad.</p>
          {loading ? <p role="status">Cargando configuración…</p> : (
            <form onSubmit={event => void saveSettings(event)}>
              <label>Publicaciones nuevas por vendedor al día
                <input type="number" min="0" max="10000" step="1" inputMode="numeric" value={dailyInput} onChange={event => setDailyInput(event.target.value)} placeholder="Sin límite" />
              </label>
              <label>Anuncios activos máximos por vendedor
                <input type="number" min="0" max="10000" step="1" inputMode="numeric" value={activeInput} onChange={event => setActiveInput(event.target.value)} placeholder="Sin límite" />
              </label>
              <label>Motivo del cambio
                <textarea required minLength={5} maxLength={500} rows={3} value={reason} onChange={event => setReason(event.target.value)} placeholder="Ej.: limitar spam durante la etapa inicial" />
              </label>
              {error && <p className="formError" role="alert">{error}</p>}
              {notice && <p role="status">{notice}</p>}
              <button className="primaryButton" type="submit" disabled={saving}>{saving ? "Guardando…" : "Guardar límites"}</button>
            </form>
          )}
          {updatedAt && <p className="muted">Configuración actual: {describeLimits(limits)}. Actualizada {new Date(updatedAt).toLocaleString("es-CU")}.</p>}
        </section>

        <section className="card formCard" aria-labelledby="audit-title">
          <h2 id="audit-title">Historial de cambios</h2>
          {loading ? <p className="muted">Cargando historial…</p> : audit.length === 0 ? <p className="muted">Todavía no se han cambiado estos límites.</p> : (
            <div className="categoryAdminList">
              {audit.map(entry => (
                <article key={entry.id}>
                  <div>
                    <b>{describeLimits(entry.new_value)}</b>
                    <p className="muted">Antes: {describeLimits(entry.old_value)}</p>
                    <p className="muted">{entry.reason}</p>
                    <small className="muted">{entry.actor_name || "Administrador"} · {new Date(entry.changed_at).toLocaleString("es-CU")}</small>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </main>
      <BottomNav />
    </>
  );
}
