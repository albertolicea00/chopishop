"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import Topbar from "@chopi/shared/components/topbar";
import BottomNav from "@chopi/shared/components/bottom-nav";
import { createClient } from "@chopi/shared/lib/supabase/client";
import { getImportedSellerListings, STOREFRONT_PAGE_SIZE } from "@chopi/shared/lib/listings";
import { money } from "@chopi/shared/lib/formatters";
import type { Product } from "@chopi/shared/lib/product";
import { useDataSaver } from "@chopi/shared/hooks/use-data-saver";

type ImportedSeller = {
  id: string;
  slug: string;
  display_name: string;
  bio: string | null;
  province: string | null;
  municipality: string | null;
  avatar_url: string | null;
  cover_url: string | null;
};

export default function ImportedStore() {
  const { slug } = useParams<{ slug: string }>();
  const lowData = useDataSaver();
  const [seller, setSeller] = useState<ImportedSeller | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [activeListingCount, setActiveListingCount] = useState(0);
  const [soldListingCount, setSoldListingCount] = useState(0);
  const [hasMoreProducts, setHasMoreProducts] = useState(false);
  const [loadingMoreProducts, setLoadingMoreProducts] = useState(false);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError("");
      setNotFound(false);
      setSeller(null);
      setProducts([]);
      setActiveListingCount(0);
      setSoldListingCount(0);
      setHasMoreProducts(false);
      try {
        const { data, error: sellerError } = await createClient()
          .from("imported_sellers")
          .select("id,slug,display_name,bio,province,municipality,avatar_url,cover_url")
          .eq("slug", slug)
          .maybeSingle();
        if (sellerError) throw sellerError;
        if (!data) {
          if (active) setNotFound(true);
          return;
        }
        if (active) setSeller(data);
        const [listingPage, activeCountResult, soldCountResult] = await Promise.all([
          getImportedSellerListings(data.id),
          createClient().from("listings").select("id", { count: "exact", head: true }).eq("imported_seller_id", data.id).eq("status", "active"),
          createClient().from("listings").select("id", { count: "exact", head: true }).eq("imported_seller_id", data.id).eq("status", "sold"),
        ]);
        if (!active) return;
        setProducts(listingPage.products);
        setHasMoreProducts(listingPage.hasMore);
        setActiveListingCount(activeCountResult.count ?? 0);
        setSoldListingCount(soldCountResult.count ?? 0);
        if (activeCountResult.error || soldCountResult.error) setError("No pudimos cargar el total de publicaciones de esta tienda.");
      } catch {
        if (active) setError("No pudimos cargar esta tienda. Comprueba tu conexión e inténtalo otra vez.");
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => { active = false; };
  }, [slug]);

  const filtered = useMemo(() => products.filter(item =>
    item.title.toLowerCase().includes(query.trim().toLowerCase())), [products, query]);

  async function loadMoreProducts() {
    if (!seller || loadingMoreProducts || !hasMoreProducts) return;
    setLoadingMoreProducts(true);
    try {
      const page = await getImportedSellerListings(seller.id, products.length, STOREFRONT_PAGE_SIZE);
      setProducts(currentProducts => [...currentProducts, ...page.products]);
      setHasMoreProducts(page.hasMore);
      setError("");
    } catch {
      setError("No pudimos cargar más publicaciones. Comprueba tu conexión e inténtalo otra vez.");
    } finally {
      setLoadingMoreProducts(false);
    }
  }

  return <>
    <Topbar />
    <main className="shell storePage" style={{ paddingBottom: 90 }}>
      <Link href="/">← Feed</Link>
      {loading ? <p>Cargando tienda…</p> : !seller ? <section className="marketEmpty"><h1>{notFound ? "Tienda no encontrada" : "No pudimos cargar la tienda"}</h1><p>{notFound ? "No encontramos esta tienda importada." : error}</p></section> : <>
        <section className="storeHero">
          <div className="cover">{!lowData && seller.cover_url && <img src={seller.cover_url} alt="" />}</div>
          <div className="storeInfo">
            <div className="avatar large">{!lowData && seller.avatar_url ? <img className="profileAvatar" src={seller.avatar_url} alt="" /> : "🐊"}</div>
            <div><span className="tag">Perfil importado</span><h1>{seller.display_name}</h1><p className="muted">@{seller.slug}{seller.municipality && seller.province ? ` · ${seller.municipality}, ${seller.province}` : ""}</p><p>{seller.bio}</p></div>
          </div>
          <div className="stats"><span><b>{activeListingCount}</b> anuncios activos</span><span><b>{soldListingCount}</b> anuncios vendidos</span></div>
        </section>
        <div className="row spread storeControls"><h2>Publicaciones importadas</h2><input className="search" aria-label="Buscar en tienda" placeholder="Buscar en tienda" value={query} onChange={event => setQuery(event.target.value)} /></div>
        {error && <p className="formError" role="alert">{error}</p>}
        {filtered.length ? <div className="grid">{filtered.map(item => <Link className="card storeProduct" href={`/p/${item.id}`} key={item.id} style={{ color: "inherit", textDecoration: "none" }}>
          <div className="photo">{lowData ? <span className="dataSaverLabel">Ahorro de datos</span> : item.photos?.[0] ? <img className="productThumb" src={item.photos[0]} alt="" loading="lazy" /> : item.icon}</div>
          <div className="pad"><b>{item.title}</b><div className="price">{money(item.price, item.currency)}</div>{item.status === "sold" && <span className="tag">Vendido</span>}</div>
        </Link>)}</div> : error ? <section className="marketEmpty"><h2>No pudimos cargar las publicaciones</h2><p>{error}</p></section> : <section className="marketEmpty"><h2>{hasMoreProducts ? "No hay coincidencias entre las publicaciones cargadas" : "No hay publicaciones con esa búsqueda"}</h2><p>{hasMoreProducts ? "Carga más publicaciones para seguir buscando." : "Prueba otra palabra o vuelve a explorar las ofertas."}</p></section>}
        {hasMoreProducts && <button className="chip" disabled={loadingMoreProducts} onClick={() => void loadMoreProducts()}>{loadingMoreProducts ? "Cargando publicaciones…" : `Cargar más publicaciones (${products.length})`}</button>}
      </>}
    </main>
    <BottomNav />
  </>;
}
