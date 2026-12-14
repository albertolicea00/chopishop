"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import Topbar from "@chopi/shared/components/topbar";
import BottomNav from "@chopi/shared/components/bottom-nav";
import { createClient } from "@chopi/shared/lib/supabase/client";

type ActivityEvent = { event_day: string; event_type: "view" | "whatsapp"; event_count: number };
type ActivityDay = { key: string; label: string; views: number; contacts: number };
type DashboardListing = { id: string; title: string; status: "active" | "paused" | "sold"; views: number; leads: number; favorites: number };
type DashboardData = { total_views: number; total_contacts: number; active_listings: number; total_favorites: number; top_listings: DashboardListing[]; activity: ActivityEvent[] };

function getDayKey(date: Date): string {
  const parts = new Intl.DateTimeFormat("en-US", { timeZone: "America/Havana", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(date);
  const part = (type: string) => parts.find(value => value.type === type)?.value ?? "00";
  return `${part("year")}-${part("month")}-${part("day")}`;
}

function createActivityDays(events: ActivityEvent[]): ActivityDay[] {
  const [year, month, day] = getDayKey(new Date()).split("-").map(Number);
  const today = new Date(Date.UTC(year, month - 1, day));
  const days = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(today);
    date.setUTCDate(today.getUTCDate() - (6 - index));
    return {
      key: date.toISOString().slice(0, 10),
      label: new Intl.DateTimeFormat("es-CU", { weekday: "short", timeZone: "UTC" }).format(date).replace(".", ""),
      views: 0,
      contacts: 0,
    };
  });
  const totals = new Map(days.map(day => [day.key, day]));
  for (const event of events) {
    const day = totals.get(event.event_day);
    if (!day) continue;
    if (event.event_type === "view") day.views += event.event_count;
    if (event.event_type === "whatsapp") day.contacts += event.event_count;
  }
  return days;
}

export default function Dashboard() {
  const [products, setProducts] = useState<DashboardListing[]>([]);
  const [summary, setSummary] = useState({ views: 0, contacts: 0, activeListings: 0, favorites: 0 });
  const [activity, setActivity] = useState<ActivityDay[]>([]);
  const [displayName, setDisplayName] = useState("tu tienda");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setError("");
    try {
      const supabase = createClient();
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      if (authError) throw authError;
      if (!user) return;

      const [profileResult, dashboardResult] = await Promise.all([
        supabase.from("profiles").select("display_name").eq("id", user.id).maybeSingle(),
        supabase.rpc("get_seller_dashboard_data"),
      ]);

      if (profileResult.error || dashboardResult.error) setError("No pudimos cargar todas las métricas recientes.");
      setDisplayName(profileResult.data?.display_name || "tu tienda");
      const dashboard = (dashboardResult.data?.[0] ?? null) as DashboardData | null;
      setSummary({
        views: dashboard?.total_views ?? 0,
        contacts: dashboard?.total_contacts ?? 0,
        activeListings: dashboard?.active_listings ?? 0,
        favorites: dashboard?.total_favorites ?? 0,
      });
      setProducts(dashboard?.top_listings ?? []);
      setActivity(createActivityDays(dashboard?.activity ?? []));
    } catch {
      setError("No pudimos cargar el panel. Comprueba tu conexión e inténtalo otra vez.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  const maxActivity = Math.max(1, ...activity.flatMap(day => [day.views, day.contacts]));

  return (
    <>
      <Topbar />
      <main className="shell dashboard" style={{ paddingBottom: 90 }}>
        <div className="row spread">
          <div><span className="eyebrow">CENTRO DE NEGOCIO</span><h1>Hola, {displayName} 👋</h1><p className="muted">Resumen basado en los datos actuales de tus anuncios.</p></div>
          <Link className="lime" href="/dashboard/listings/new">＋ Publicar anuncio</Link>
        </div>
        {loading ? <p>Cargando métricas…</p> : <>
          {error && <p className="formError" role="alert">{error}</p>}
          <div className="kpis">
            <article className="card pad"><span className="muted">Vistas</span><b>{summary.views.toLocaleString()}</b><small>vistas de anuncios</small></article>
            <article className="card pad"><span className="muted">Contactos</span><b>{summary.contacts}</b><small>clics en WhatsApp</small></article>
            <article className="card pad"><span className="muted">Activos</span><b>{summary.activeListings}</b><small>publicaciones</small></article>
            <article className="card pad"><span className="muted">Guardados</span><b>{summary.favorites}</b><small>favoritos acumulados</small></article>
          </div>
          <section className="section card pad">
            <div className="row spread"><h2>Actividad · últimos 7 días</h2><div className="activityLegend"><span><i className="viewKey" /> Vistas</span><span><i className="contactKey" /> WhatsApp</span></div></div>
            <div className="activityChart" role="img" aria-label="Vistas y contactos por día durante los últimos siete días">
              {activity.map(day => <div className="activityDay" key={day.key}>
                <div className="activityBarGroup">
                  <span className="activityBar viewBar" style={{ height: `${day.views ? Math.max(5, day.views / maxActivity * 100) : 2}%` }} title={`${day.views} vistas`} />
                  <span className="activityBar contactBarChart" style={{ height: `${day.contacts ? Math.max(5, day.contacts / maxActivity * 100) : 2}%` }} title={`${day.contacts} contactos`} />
                </div>
                <small>{day.label}</small>
              </div>)}
            </div>
          </section>
          <section className="section card pad">
            <div className="row spread"><h2>Rendimiento por anuncio</h2><Link href="/dashboard/listings">Ver inventario →</Link></div>
            {products.length ? products.map(item => <div className="metricRow" key={item.id}><span>{item.title}</span><div className="metricTrack"><i style={{ width: `${Math.max(2, Math.min(100, summary.views ? item.views / summary.views * 100 : 2))}%` }} /></div><b>{item.views} vistas</b></div>) : <p className="muted">Publica anuncios para empezar a recibir visitas.</p>}
          </section>
        </>}
        <div className="row"><Link className="chip" href="/dashboard/listings">📦 Inventario</Link><Link className="chip" href="/dashboard/settings">⚙ Configurar tienda</Link></div>
      </main>
      <BottomNav />
    </>
  );
}
