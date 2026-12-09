"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import Topbar from "@/components/topbar";
import BottomNav from "@/components/bottom-nav";
import { createClient } from "@/lib/supabase/client";

type Report = {
  id: string;
  target_type: "listing" | "profile";
  target_id: string;
  reason: string;
  status: "pending" | "resolved" | "dismissed";
  created_at: string;
};
type Seller = { id: string; username: string; display_name: string; is_verified: boolean };
type Category = { id: number; slug: string; name: string; icon: string | null; sort_order: number };
type CategoryDraft = { id?: number; slug: string; name: string; icon: string; sort_order: number };
const emptyCategory: CategoryDraft = { slug: "", name: "", icon: "📦", sort_order: 0 };

export default function Admin() {
  const [reports, setReports] = useState<Report[]>([]);
  const [sellers, setSellers] = useState<Seller[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [category, setCategory] = useState<CategoryDraft>(emptyCategory);
  const [listingCount, setListingCount] = useState(0);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    const supabase = createClient();
    const [reportResult, sellerResult, listingResult, categoryResult] = await Promise.all([
      supabase.from("reports").select("id,target_type,target_id,reason,status,created_at").eq("status", "pending").order("created_at", { ascending: false }),
      supabase.from("profiles").select("id,username,display_name,is_verified").eq("role", "user").order("created_at", { ascending: false }).limit(50),
      supabase.from("listings").select("id", { count: "exact", head: true }).eq("status", "active"),
      supabase.from("categories").select("id,slug,name,icon,sort_order").order("sort_order"),
    ]);
    if (reportResult.error) setError(reportResult.error.message);
    if (categoryResult.error) setError(categoryResult.error.message);
    setReports(reportResult.data ?? []);
    setSellers(sellerResult.data ?? []);
    setCategories(categoryResult.data ?? []);
    setListingCount(listingResult.count ?? 0);
    setLoading(false);
  }, []);

  useEffect(() => { void load(); }, [load]);

  async function resolve(report: Report, status: "resolved" | "dismissed") {
    const { error: updateError } = await createClient().from("reports").update({ status }).eq("id", report.id);
    if (updateError) { setError(updateError.message); return; }
    await load();
  }

  async function pauseListing(report: Report) {
    if (report.target_type !== "listing") { await resolve(report, "resolved"); return; }
    const { error: updateError } = await createClient().from("listings").update({ status: "paused" }).eq("id", report.target_id);
    if (updateError) { setError(updateError.message); return; }
    await resolve(report, "resolved");
  }

  async function toggleVerified(seller: Seller) {
    const { error: updateError } = await createClient().from("profiles").update({ is_verified: !seller.is_verified }).eq("id", seller.id);
    if (updateError) { setError(updateError.message); return; }
    await load();
  }

  async function saveCategory(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const supabase = createClient();
    const values = { slug: category.slug.trim().toLowerCase(), name: category.name.trim(), icon: category.icon.trim(), sort_order: Number(category.sort_order) };
    const result = category.id
      ? await supabase.from("categories").update(values).eq("id", category.id)
      : await supabase.from("categories").insert(values);
    if (result.error) { setError(result.error.message); return; }
    setCategory(emptyCategory);
    setError("");
    await load();
  }

  return (
    <>
      <Topbar />
      <main className="shell dashboard" style={{ paddingBottom: 90 }}>
        <span className="eyebrow">CHOPI · MODERACIÓN</span>
        <h1>Centro de moderación</h1>
        <p className="muted">Acciones protegidas por autenticación, rol y políticas de Supabase.</p>
        {error && <p className="formError" role="alert">{error}</p>}
        {loading ? <p>Cargando herramientas de administración…</p> : <>
          <div className="kpis">
            <article className="card pad"><span className="muted">Reportes pendientes</span><b>{reports.length}</b></article>
            <article className="card pad"><span className="muted">Vendedores verificados</span><b>{sellers.filter(seller => seller.is_verified).length}</b></article>
            <article className="card pad"><span className="muted">Anuncios activos</span><b>{listingCount}</b></article>
          </div>
          <h2>Cola de reportes</h2>
          {reports.length ? reports.map(report => (
            <article className="card pad row spread reportRow" key={report.id}>
              <div><b>{report.target_type === "listing" ? "Anuncio reportado" : "Perfil reportado"}</b><p className="muted">{report.reason}</p><small>{new Date(report.created_at).toLocaleDateString("es-CU")}</small></div>
              <div className="row"><button className="chip" onClick={() => void resolve(report, "dismissed")}>Descartar</button>{report.target_type === "listing" && <button className="lime" onClick={() => void pauseListing(report)}>Pausar anuncio</button>}</div>
            </article>
          )) : <article className="card pad">No hay reportes pendientes.</article>}
          <h2>Verificación de vendedores</h2>
          {sellers.map(seller => <article className="card pad row spread" key={seller.id}><div><b>{seller.display_name || seller.username}</b><p className="muted">@{seller.username}</p></div><button className="chip" onClick={() => void toggleVerified(seller)}>{seller.is_verified ? "✓ Verificado · Quitar" : "Aprobar verificación"}</button></article>)}
          <section className="section">
            <div className="row spread"><h2>Categorías</h2><span className="muted">{categories.length} categorías</span></div>
            <form className="card formCard" onSubmit={event => void saveCategory(event)}>
              <b>{category.id ? "Editar categoría" : "Añadir categoría"}</b>
              <div className="formCols">
                <label>Nombre<input required maxLength={60} value={category.name} onChange={event => setCategory(current => ({ ...current, name: event.target.value }))} /></label>
                <label>Identificador<input required pattern="[a-z0-9-]{3,60}" value={category.slug} onChange={event => setCategory(current => ({ ...current, slug: event.target.value.toLowerCase().replace(/\s+/g, "-") }))} /></label>
              </div>
              <div className="formCols">
                <label>Icono<input maxLength={8} value={category.icon} onChange={event => setCategory(current => ({ ...current, icon: event.target.value }))} /></label>
                <label>Orden<input type="number" min="0" value={category.sort_order} onChange={event => setCategory(current => ({ ...current, sort_order: Number(event.target.value) }))} /></label>
              </div>
              <div className="row"><button className="lime">{category.id ? "Guardar categoría" : "Añadir categoría"}</button>{category.id && <button type="button" className="chip" onClick={() => setCategory(emptyCategory)}>Cancelar</button>}</div>
            </form>
            <div className="categoryAdminList">{categories.map(item => <article className="card pad row spread" key={item.id}><div><b>{item.icon} {item.name}</b><p className="muted">{item.slug} · orden {item.sort_order}</p></div><button className="chip" onClick={() => setCategory({ id: item.id, slug: item.slug, name: item.name, icon: item.icon ?? "📦", sort_order: item.sort_order })}>Editar</button></article>)}</div>
          </section>
        </>}
      </main>
      <BottomNav />
    </>
  );
}
