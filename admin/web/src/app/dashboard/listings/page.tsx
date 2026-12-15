"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import Topbar from "@chopi/shared/components/topbar";
import BottomNav from "@chopi/shared/components/bottom-nav";
import { createClient } from "@chopi/shared/lib/supabase/client";
import { getListingLimitErrorMessage } from "@chopi/shared/lib/listing-limit-errors";
import { getSellerInventoryPage, INVENTORY_PAGE_SIZE } from "@chopi/shared/lib/listings";
import type { Product } from "@chopi/shared/lib/product";
import { money } from "@chopi/shared/lib/formatters";
import { useDataSaver } from "@chopi/shared/hooks/use-data-saver";
import { getAppUrl } from "@chopi/shared/lib/app-urls";

const filters = ["Todos", "Activos", "Pausados", "Vendidos"] as const;
type InventoryFilter = typeof filters[number];

function getListingMediaPaths(item: Product, userId: string) {
  const publicPrefix = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/chopi-media/`;
  return [...(item.photos ?? []), ...(item.fullPhotos ?? [])]
    .map(url => url.split("?")[0])
    .filter(url => url.startsWith(publicPrefix))
    .map(url => decodeURIComponent(url.slice(publicPrefix.length)))
    .filter(path => path.startsWith(`${userId}/${item.id}/`));
}

export default function Inventory() {
  const lowData = useDataSaver();
  const [products, setProducts] = useState<Product[]>([]);
  const [hasMore, setHasMore] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [filter, setFilter] = useState<InventoryFilter>("Todos");
  const [loading, setLoading] = useState(true);
  const [busyListingId, setBusyListingId] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const supabase = createClient();
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      if (authError) throw authError;
      if (!user) {
        setProducts([]);
        setHasMore(false);
        return;
      }
      const page = await getSellerInventoryPage(user.id);
      setProducts(page.products);
      setHasMore(page.hasMore);
    } catch {
      setError("No se pudo cargar tu inventario. Comprueba tu conexión e inténtalo otra vez.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  async function loadMore() {
    if (loadingMore || !hasMore) return;
    setLoadingMore(true);
    setError("");
    try {
      const { data: { user }, error: authError } = await createClient().auth.getUser();
      if (authError) throw authError;
      if (!user) throw new Error("No seller session.");
      const page = await getSellerInventoryPage(user.id, products.length, INVENTORY_PAGE_SIZE);
      setProducts(currentProducts => [...currentProducts, ...page.products]);
      setHasMore(page.hasMore);
    } catch {
      setError("No se pudieron cargar más anuncios. Comprueba tu conexión e inténtalo otra vez.");
    } finally {
      setLoadingMore(false);
    }
  }

  async function updateListing(id: string, values: Record<string, unknown>) {
    setBusyListingId(id);
    setError("");
    try {
      const { error: updateError } = await createClient().from("listings").update(values).eq("id", id);
      if (updateError) throw updateError;
      setProducts(current => current.map(item => item.id === id ? { ...item, ...values } as Product : item));
    } catch (cause) {
      setError(getListingLimitErrorMessage(cause, "No se pudo actualizar el anuncio. Inténtalo otra vez."));
    } finally {
      setBusyListingId("");
    }
  }

  async function bump(id: string) {
    setBusyListingId(id);
    setError("");
    try {
      const { data, error: bumpError } = await createClient().rpc("bump_listing", { listing_uuid: id });
      if (bumpError) throw bumpError;
      if (!data) {
        setError("Este anuncio solo puede subirse una vez cada 24 horas.");
        return;
      }
      // Bumping does not change the inventory order, which uses creation time.
    } catch {
      setError("No se pudo subir el anuncio. Inténtalo otra vez.");
    } finally {
      setBusyListingId("");
    }
  }

  async function remove(item: Product) {
    if (!window.confirm("¿Eliminar este anuncio?")) return;
    setBusyListingId(item.id);
    setError("");
    const supabase = createClient();
    try {
      const { error: deleteError } = await supabase.from("listings").delete().eq("id", item.id);
      if (deleteError) throw deleteError;

      const mediaPaths = getListingMediaPaths(item, item.sellerId ?? "");
      if (mediaPaths.length) {
        const { error: mediaError } = await supabase.storage.from("chopi-media").remove(mediaPaths);
        if (mediaError) {
          await load();
          setError("El anuncio se eliminó, pero no pudimos retirar todas sus fotos del almacenamiento.");
          return;
        }
      }
      setProducts(current => current.filter(listing => listing.id !== item.id));
    } catch {
      setError("No se pudo eliminar el anuncio. Inténtalo otra vez.");
    } finally {
      setBusyListingId("");
    }
  }

  async function changePriceAndStock(item: Product) {
    const priceInput = window.prompt("Nuevo precio", String(item.price));
    if (priceInput === null) return;
    const stockInput = window.prompt("Unidades disponibles", String(item.stock));
    if (stockInput === null) return;
    const price = Number(priceInput);
    const stock = Number(stockInput);
    if (!Number.isFinite(price) || price < 0 || !Number.isInteger(stock) || stock < 0) {
      setError("Precio o unidades no válidos.");
      return;
    }
    await updateListing(item.id, { price, stock });
  }

  const filtered = products.filter(item => filter === "Todos"
    || (filter === "Activos" && item.status === "active")
    || (filter === "Pausados" && item.status === "paused")
    || (filter === "Vendidos" && item.status === "sold"));

  return (
    <>
      <Topbar />
      <main className="shell dashboard" style={{ paddingBottom: 90 }}>
        <Link href="/dashboard">← Panel</Link>
        <div className="row spread">
          <div><span className="eyebrow">TU CATÁLOGO</span><h1>Inventario</h1></div>
          <Link className="lime" href="/dashboard/listings/new">＋ Subir anuncio</Link>
        </div>
        <div className="row">{filters.map(value => <button className={`chip ${filter === value ? "active" : ""}`} onClick={() => setFilter(value)} key={value}>{value}</button>)}</div>
        {error && <p className="formError" role="alert">{error}</p>}
        {loading ? <p>Cargando tus anuncios…</p> : filtered.length ? (
          <section className="section">{filtered.map(item => <article className="card inventoryRow" key={item.id}>
            <div className="miniPhoto">{lowData ? <span className="dataSaverLabel">Ahorro</span> : item.photos?.[0] ? <img src={item.photos[0]} alt="" loading="lazy" /> : item.icon}</div>
            <div className="inventoryName"><b>{item.title}</b><p className="price">{money(item.price, item.currency)}</p><span className="muted">{item.views} vistas · {item.favorites} guardados · {item.leads} contactos</span></div>
            <div className="row wrap">
              <button className="chip" disabled={busyListingId === item.id} onClick={() => void updateListing(item.id, { status: item.status === "active" ? "paused" : "active" })}>{item.status === "active" ? "Pausar" : "Reactivar"}</button>
              <button className="chip" disabled={busyListingId === item.id} onClick={() => void updateListing(item.id, { status: "sold" })}>Vendido</button>
              <button className="chip" disabled={busyListingId === item.id} onClick={() => void changePriceAndStock(item)}>Precio / unidades</button>
              <button className="chip" disabled={busyListingId === item.id} onClick={() => void bump(item.id)}>↑ Subir</button>
              <button className="chip" disabled={busyListingId === item.id} onClick={() => void remove(item)}>Eliminar</button>
              <Link className="chip" href={`/dashboard/listings/${item.id}/edit`}>Editar</Link>
              <Link className="chip" href={`${getAppUrl("store")}/p/${item.id}`}>Ver</Link>
            </div>
          </article>)}</section>
        ) : error && products.length === 0 ? <article className="card pad"><h2>No pudimos cargar tu inventario</h2><button className="chip" onClick={() => void load()}>Reintentar</button></article>
          : products.length === 0 ? <article className="card pad"><h2>Aún no tienes anuncios</h2><p>Publica tu primer producto para aparecer en el feed.</p><Link className="lime" href="/dashboard/listings/new">Publicar anuncio</Link></article>
            : <article className="card pad"><h2>No hay anuncios en esta sección</h2><p>Prueba otro filtro o carga más anuncios.</p></article>}
        {!loading && hasMore && <button className="chip" disabled={loadingMore} onClick={() => void loadMore()}>{loadingMore ? "Cargando anuncios…" : `Cargar más anuncios (${products.length})`}</button>}
      </main>
      <BottomNav />
    </>
  );
}
