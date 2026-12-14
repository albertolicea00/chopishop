"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import Topbar from "@chopi/shared/components/topbar";
import BottomNav from "@chopi/shared/components/bottom-nav";
import { createClient } from "@chopi/shared/lib/supabase/client";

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
type SeededListingMedia = { id: string; images: { thumb_url?: unknown; full_url?: unknown }[] | null };
type ImportedSellerMedia = { id: string; avatar_url: string | null; cover_url: string | null };
const emptyCategory: CategoryDraft = { slug: "", name: "", icon: "📦", sort_order: 0 };
const PAGE_SIZE = 50;

function getSeededMediaPaths(listings: SeededListingMedia[]) {
  const storageUrl = new URL(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/chopi-media/`);
  const paths = new Set<string>();
  for (const listing of listings) {
    for (const image of listing.images ?? []) {
      for (const value of [image.thumb_url, image.full_url]) {
        if (typeof value !== "string") continue;
        try {
          const imageUrl = new URL(value);
          if (imageUrl.origin !== storageUrl.origin || !imageUrl.pathname.startsWith(storageUrl.pathname)) continue;
          const path = decodeURIComponent(imageUrl.pathname.slice(storageUrl.pathname.length));
          if (path.split("/")[1] === listing.id) paths.add(path);
        } catch {
          // Ignore external or malformed image URLs; only app-owned listing media is removed.
        }
      }
    }
  }
  return [...paths];
}

function getImportedSellerMediaPaths(sellers: ImportedSellerMedia[]) {
  const storageUrl = new URL(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/chopi-media/`);
  const paths = new Set<string>();
  for (const seller of sellers) {
    for (const value of [seller.avatar_url, seller.cover_url]) {
      if (!value) continue;
      try {
        const imageUrl = new URL(value);
        if (imageUrl.origin !== storageUrl.origin || !imageUrl.pathname.startsWith(storageUrl.pathname)) continue;
        const path = decodeURIComponent(imageUrl.pathname.slice(storageUrl.pathname.length));
        const [folder, sellerId, ...filePath] = path.split("/");
        if (folder === "imported_sellers" && sellerId === seller.id && filePath.length) paths.add(path);
      } catch {
        // Ignore external or malformed image URLs.
      }
    }
  }
  return [...paths];
}

export default function Admin() {
  const [reports, setReports] = useState<Report[]>([]);
  const [sellers, setSellers] = useState<Seller[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [category, setCategory] = useState<CategoryDraft>(emptyCategory);
  const [listingCount, setListingCount] = useState(0);
  const [pendingReportCount, setPendingReportCount] = useState(0);
  const [verifiedSellerCount, setVerifiedSellerCount] = useState(0);
  const [seededListingCount, setSeededListingCount] = useState(0);
  const [importedSellerCount, setImportedSellerCount] = useState(0);
  const [hasMoreSellers, setHasMoreSellers] = useState(false);
  const [hasMoreReports, setHasMoreReports] = useState(false);
  const [loadingReports, setLoadingReports] = useState(false);
  const [loadingSellers, setLoadingSellers] = useState(false);
  const [purgingSeeded, setPurgingSeeded] = useState(false);
  const [savingCategory, setSavingCategory] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const supabase = createClient();
      const [reportResult, sellerResult, verifiedSellerResult, listingResult, seededListingResult, importedSellerResult, categoryResult] = await Promise.all([
        supabase.from("reports").select("id,target_type,target_id,reason,status,created_at", { count: "exact" }).eq("status", "pending").order("created_at", { ascending: false }).order("id").range(0, PAGE_SIZE - 1),
        supabase.from("profiles").select("id,username,display_name,is_verified").eq("role", "user").order("created_at", { ascending: false }).order("id").range(0, PAGE_SIZE - 1),
        supabase.from("profiles").select("id", { count: "exact", head: true }).eq("role", "user").eq("is_verified", true),
        supabase.from("listings").select("id", { count: "exact", head: true }).eq("status", "active"),
        supabase.from("listings").select("id", { count: "exact", head: true }).eq("is_seeded", true),
        supabase.from("imported_sellers").select("id", { count: "exact", head: true }),
        supabase.from("categories").select("id,slug,name,icon,sort_order").order("sort_order"),
      ]);
      const requestError = reportResult.error || sellerResult.error || verifiedSellerResult.error || listingResult.error || seededListingResult.error || importedSellerResult.error || categoryResult.error;
      if (requestError) setError("No pudimos cargar todos los datos de moderación. Inténtalo otra vez.");
      setReports(reportResult.data ?? []);
      setPendingReportCount(reportResult.count ?? 0);
      setHasMoreReports((reportResult.data?.length ?? 0) === PAGE_SIZE);
      setSellers(sellerResult.data ?? []);
      setHasMoreSellers((sellerResult.data?.length ?? 0) === PAGE_SIZE);
      setCategories(categoryResult.data ?? []);
      setVerifiedSellerCount(verifiedSellerResult.count ?? 0);
      setListingCount(listingResult.count ?? 0);
      setSeededListingCount(seededListingResult.count ?? 0);
      setImportedSellerCount(importedSellerResult.count ?? 0);
    } catch {
      setError("No pudimos cargar las herramientas de moderación. Comprueba tu conexión e inténtalo otra vez.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  async function loadMoreReports() {
    if (loadingReports || !hasMoreReports) return;
    setLoadingReports(true);
    try {
      const { data, error: reportError } = await createClient().from("reports")
        .select("id,target_type,target_id,reason,status,created_at")
        .eq("status", "pending")
        .order("created_at", { ascending: false })
        .order("id")
        .range(reports.length, reports.length + PAGE_SIZE - 1);
      if (reportError) throw reportError;
      setReports(current => [...current, ...(data ?? [])]);
      setHasMoreReports((data?.length ?? 0) === PAGE_SIZE);
      setError("");
    } catch {
      setError("No pudimos cargar más reportes. Comprueba tu conexión e inténtalo otra vez.");
    } finally {
      setLoadingReports(false);
    }
  }

  async function loadMoreSellers() {
    if (loadingSellers || !hasMoreSellers) return;
    setLoadingSellers(true);
    try {
      const { data, error: sellerError } = await createClient().from("profiles")
        .select("id,username,display_name,is_verified")
        .eq("role", "user")
        .order("created_at", { ascending: false })
        .order("id")
        .range(sellers.length, sellers.length + PAGE_SIZE - 1);
      if (sellerError) throw sellerError;
      setSellers(current => [...current, ...(data ?? [])]);
      setHasMoreSellers((data?.length ?? 0) === PAGE_SIZE);
      setError("");
    } catch {
      setError("No pudimos cargar más vendedores. Comprueba tu conexión e inténtalo otra vez.");
    } finally {
      setLoadingSellers(false);
    }
  }

  async function removeSeededContent() {
    if ((!seededListingCount && !importedSellerCount) || purgingSeeded) return;
    const confirmed = window.confirm(`Vas a eliminar ${seededListingCount} publicaciones temporales y ${importedSellerCount} perfiles importados. Las publicaciones de vendedores reales no se tocarán. ¿Continuar?`);
    if (!confirmed) return;

    setPurgingSeeded(true);
    setError("");
    setNotice("");
    const supabase = createClient();
    let cleanupStarted = false;
    let mediaCleanupStarted = false;
    try {
      const rows: SeededListingMedia[] = [];
      for (let offset = 0; ; offset += 500) {
        const { data, error: listingReadError } = await supabase.from("listings")
          .select("id,images").eq("is_seeded", true).order("id").range(offset, offset + 499);
        if (listingReadError) throw listingReadError;
        const batch = (data ?? []) as unknown as SeededListingMedia[];
        rows.push(...batch);
        if (batch.length < 500) break;
      }
      const importedSellers: ImportedSellerMedia[] = [];
      for (let offset = 0; ; offset += 500) {
        const { data, error: sellerReadError } = await supabase.from("imported_sellers")
          .select("id,avatar_url,cover_url").order("id").range(offset, offset + 499);
        if (sellerReadError) throw sellerReadError;
        const batch = data ?? [];
        importedSellers.push(...batch);
        if (batch.length < 500) break;
      }

      const mediaPaths = [...new Set([...getSeededMediaPaths(rows), ...getImportedSellerMediaPaths(importedSellers)])];
      cleanupStarted = true;
      mediaCleanupStarted = mediaPaths.length > 0;
      for (let offset = 0; offset < mediaPaths.length; offset += 100) {
        const { error: mediaError } = await supabase.storage.from("chopi-media").remove(mediaPaths.slice(offset, offset + 100));
        if (mediaError) throw mediaError;
      }

      const listingIds = rows.map(listing => listing.id);
      for (let offset = 0; offset < listingIds.length; offset += 500) {
        const { error: listingDeleteError } = await supabase.from("listings").delete().in("id", listingIds.slice(offset, offset + 500));
        if (listingDeleteError) throw listingDeleteError;
      }
      const sellerIds = importedSellers.map(seller => seller.id);
      for (let offset = 0; offset < sellerIds.length; offset += 500) {
        const { error: sellerDeleteError } = await supabase.from("imported_sellers").delete().in("id", sellerIds.slice(offset, offset + 500));
        if (sellerDeleteError) throw sellerDeleteError;
      }

      setNotice("Se retiraron las publicaciones temporales y sus perfiles importados.");
      await load();
    } catch {
      const cleanupError = mediaCleanupStarted
        ? "No se completó la limpieza. Algunas imágenes pudieron borrarse; vuelve a intentarlo para retirar los registros restantes."
        : "No se pudo completar la limpieza. Comprueba tu conexión y los permisos de administración e inténtalo otra vez.";
      if (cleanupStarted) await load();
      setError(cleanupError);
    } finally {
      setPurgingSeeded(false);
    }
  }

  async function resolve(report: Report, status: "resolved" | "dismissed") {
    setError("");
    try {
      const { error: updateError } = await createClient().from("reports").update({ status }).eq("id", report.id);
      if (updateError) throw updateError;
      await load();
    } catch {
      setError("No se pudo actualizar el reporte. Comprueba tu conexión e inténtalo otra vez.");
    }
  }

  async function pauseListing(report: Report) {
    if (report.target_type !== "listing") { await resolve(report, "resolved"); return; }
    setError("");
    try {
      const { error: updateError } = await createClient().from("listings").update({ status: "paused" }).eq("id", report.target_id);
      if (updateError) throw updateError;
      await resolve(report, "resolved");
    } catch {
      setError("No se pudo pausar el anuncio. Comprueba tu conexión e inténtalo otra vez.");
    }
  }

  async function toggleVerified(seller: Seller) {
    setError("");
    try {
      const { error: updateError } = await createClient().from("profiles").update({ is_verified: !seller.is_verified }).eq("id", seller.id);
      if (updateError) throw updateError;
      await load();
    } catch {
      setError("No se pudo cambiar la verificación del vendedor. Comprueba tu conexión e inténtalo otra vez.");
    }
  }

  async function saveCategory(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (savingCategory) return;
    setSavingCategory(true);
    const supabase = createClient();
    const values = { slug: category.slug.trim().toLowerCase(), name: category.name.trim(), icon: category.icon.trim(), sort_order: Number(category.sort_order) };
    setError("");
    try {
      const result = category.id
        ? await supabase.from("categories").update(values).eq("id", category.id)
        : await supabase.from("categories").insert(values);
      if (result.error) throw result.error;
      setCategory(emptyCategory);
      await load();
    } catch {
      setError("No se pudo guardar la categoría. Comprueba que el identificador no esté repetido e inténtalo otra vez.");
    } finally {
      setSavingCategory(false);
    }
  }

  return (
    <>
      <Topbar />
      <main className="shell dashboard" style={{ paddingBottom: 90 }}>
        <div className="row spread"><div><span className="eyebrow">CHOPI · MODERACIÓN</span><h1>Centro de moderación</h1></div><Link className="lime" href="/admin/importar">Importar publicaciones</Link></div>
        <p className="muted">Acciones protegidas por autenticación, rol y políticas de Supabase.</p>
        {error && <p className="formError" role="alert">{error}</p>}
        {notice && <p role="status">{notice}</p>}
        {loading ? <p>Cargando herramientas de administración…</p> : <>
          <div className="kpis">
            <article className="card pad"><span className="muted">Reportes pendientes</span><b>{pendingReportCount}</b></article>
            <article className="card pad"><span className="muted">Vendedores verificados</span><b>{verifiedSellerCount}</b></article>
            <article className="card pad"><span className="muted">Anuncios activos</span><b>{listingCount}</b></article>
            <article className="card pad"><span className="muted">Anuncios de arranque</span><b>{seededListingCount}</b><small>marcados para limpieza futura</small></article>
          </div>
          {(seededListingCount > 0 || importedSellerCount > 0) && <section className="section card pad"><h2>Contenido temporal</h2><p>Hay {seededListingCount} publicaciones de arranque y {importedSellerCount} perfiles importados. Retíralos cuando se alcance el objetivo de usuarios activos.</p><button className="chip" disabled={purgingSeeded} onClick={() => void removeSeededContent()}>{purgingSeeded ? "Retirando publicaciones…" : "Retirar contenido temporal"}</button></section>}
          <h2>Cola de reportes</h2>
          {reports.length ? reports.map(report => (
            <article className="card pad row spread reportRow" key={report.id}>
              <div><b>{report.target_type === "listing" ? "Anuncio reportado" : "Perfil reportado"}</b><p className="muted">{report.reason}</p><small>{new Date(report.created_at).toLocaleDateString("es-CU")}</small></div>
              <div className="row"><button className="chip" onClick={() => void resolve(report, "dismissed")}>Descartar</button>{report.target_type === "listing" && <button className="lime" onClick={() => void pauseListing(report)}>Pausar anuncio</button>}</div>
            </article>
          )) : <article className="card pad">No hay reportes pendientes.</article>}
          {hasMoreReports && <button className="chip" disabled={loadingReports} onClick={() => void loadMoreReports()}>{loadingReports ? "Cargando reportes…" : `Cargar más reportes (${reports.length} de ${pendingReportCount})`}</button>}
          <h2>Verificación de vendedores</h2>
          {sellers.map(seller => <article className="card pad row spread" key={seller.id}><div><b>{seller.display_name || seller.username}</b><p className="muted">@{seller.username}</p></div><button className="chip" onClick={() => void toggleVerified(seller)}>{seller.is_verified ? "✓ Verificado · Quitar" : "Aprobar verificación"}</button></article>)}
          {hasMoreSellers && <button className="chip" disabled={loadingSellers} onClick={() => void loadMoreSellers()}>{loadingSellers ? "Cargando vendedores…" : "Cargar más vendedores"}</button>}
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
              <div className="row"><button className="lime" disabled={savingCategory}>{savingCategory ? "Guardando…" : category.id ? "Guardar categoría" : "Añadir categoría"}</button>{category.id && <button type="button" className="chip" disabled={savingCategory} onClick={() => setCategory(emptyCategory)}>Cancelar</button>}</div>
            </form>
            <div className="categoryAdminList">{categories.map(item => <article className="card pad row spread" key={item.id}><div><b>{item.icon} {item.name}</b><p className="muted">{item.slug} · orden {item.sort_order}</p></div><button className="chip" onClick={() => setCategory({ id: item.id, slug: item.slug, name: item.name, icon: item.icon ?? "📦", sort_order: item.sort_order })}>Editar</button></article>)}</div>
          </section>
        </>}
      </main>
      <BottomNav />
    </>
  );
}
