"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import Topbar from "@chopi/shared/components/topbar";
import BottomNav from "@chopi/shared/components/bottom-nav";
import { createClient } from "@chopi/shared/lib/supabase/client";

type ActivityEvent = { event_type: "view" | "whatsapp"; created_at: string };
type ActivityDay = { key: string; label: string; views: number; contacts: number };
type DashboardListing = { id: string; title: string; status: "active" | "paused" | "sold"; views: number; leads: number; favorites: number };

function getDayKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function createActivityDays(events: ActivityEvent[]): ActivityDay[] {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const days = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(today);
    date.setDate(today.getDate() - (6 - index));
    return {
      key: getDayKey(date),
      label: date.toLocaleDateString("es-CU", { weekday: "short" }).replace(".", ""),
      views: 0,
      contacts: 0,
    };
  });
  const totals = new Map(days.map(day => [day.key, day]));
  for (const event of events) {
    const day = totals.get(getDayKey(new Date(event.created_at)));
    if (!day) continue;
    if (event.event_type === "view") day.views += 1;
    if (event.event_type === "whatsapp") day.contacts += 1;
  }
  return days;
}

export default function Dashboard() {
  const [products, setProducts] = useState<DashboardListing[]>([]);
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

      const start = new Date();
      start.setHours(0, 0, 0, 0);
      start.setDate(start.getDate() - 6);
      const [profileResult, listings, eventResult] = await Promise.all([
        supabase.from("profiles").select("display_name").eq("id", user.id).maybeSingle(),
        supabase.from("listings").select("id,title,status,views_count,whatsapp_clicks,favorites_count").eq("seller_id", user.id),
        supabase.from("listing_events").select("event_type,created_at").eq("seller_id", user.id).gte("created_at", start.toISOString()),
      ]);

      if (profileResult.error || listings.error || eventResult.error) setError("No pudimos cargar todas las métricas recientes.");
      setDisplayName(profileResult.data?.display_name || "tu tienda");
      setProducts((listings.data ?? []).map(listing => ({
        id: listing.id,
        title: listing.title,
        status: listing.status,
        views: listing.views_count,
        leads: listing.whatsapp_clicks,
        favorites: listing.favorites_count,
      })));
      setActivity(createActivityDays((eventResult.data ?? []) as ActivityEvent[]));
    } catch {
      setError("No pudimos cargar el panel. Comprueba tu conexión e inténtalo otra vez.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  const views = products.reduce((total, item) => total + item.views, 0);
  const leads = products.reduce((total, item) => total + item.leads, 0);
  const favorites = products.reduce((total, item) => total + item.favorites, 0);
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
            <article className="card pad"><span className="muted">Vistas</span><b>{views.toLocaleString()}</b><small>vistas de anuncios</small></article>
            <article className="card pad"><span className="muted">Contactos</span><b>{leads}</b><small>clics en WhatsApp</small></article>
            <article className="card pad"><span className="muted">Activos</span><b>{products.filter(item => item.status === "active").length}</b><small>publicaciones</small></article>
            <article className="card pad"><span className="muted">Guardados</span><b>{favorites}</b><small>favoritos acumulados</small></article>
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
            {products.length ? products.slice(0, 6).map(item => <div className="metricRow" key={item.id}><span>{item.title}</span><div className="metricTrack"><i style={{ width: `${Math.max(2, Math.min(100, views ? item.views / views * 100 : 2))}%` }} /></div><b>{item.views} vistas</b></div>) : <p className="muted">Publica anuncios para empezar a recibir visitas.</p>}
          </section>
        </>}
        <div className="row"><Link className="chip" href="/dashboard/listings">📦 Inventario</Link><Link className="chip" href="/dashboard/settings">⚙ Configurar tienda</Link></div>
      </main>
      <BottomNav />
    </>
  );
}
