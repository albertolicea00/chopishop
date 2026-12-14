"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@chopi/shared/lib/supabase/client";
import { getActiveListings } from "@chopi/shared/lib/listings";
import type { Product } from "@chopi/shared/lib/product";
import { money } from "@chopi/shared/lib/formatters";
import { useDataSaver } from "@chopi/shared/hooks/use-data-saver";
import Topbar from "@chopi/shared/components/topbar";
import BottomNav from "@chopi/shared/components/bottom-nav";
import { CATEGORY_ICONS } from "@chopi/shared/lib/categories";
import { normalizeProvinceFilter, PROVINCES } from "@chopi/shared/lib/cuba-locations";

export default function Home() {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [province, setProvince] = useState("Toda Cuba");
  const [category, setCategory] = useState("Todas");
  const [currency, setCurrency] = useState("Todas");
  const [condition, setCondition] = useState("Todas");
  const [delivery, setDelivery] = useState(false);
  const [followingOnly, setFollowingOnly] = useState(false);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [savingFavoriteIds, setSavingFavoriteIds] = useState<string[]>([]);
  const [following, setFollowing] = useState<string[]>([]);
  const low = useDataSaver();
  const [categoryOptions, setCategoryOptions] = useState<{ name: string; icon: string | null }[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [hasMore, setHasMore] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const supabase = createClient();
      const [listings, userResult, categoryResult] = await Promise.all([
        getActiveListings(), supabase.auth.getUser(), supabase.from("categories").select("name,icon").order("sort_order"),
      ]);
      setProducts(listings);
      setHasMore(listings.length === 24);
      setCategoryOptions(categoryResult.data ?? []);
      const partialErrors: string[] = [];
      if (categoryResult.error) partialErrors.push("No pudimos cargar las categorías.");
      if (userResult.error) partialErrors.push("No pudimos cargar tus preferencias.");
      const user = userResult.data.user;
      if (user && !userResult.error) {
        const [savedResult, followedResult] = await Promise.all([
          supabase.from("favorites").select("listing_id").eq("user_id", user.id),
          supabase.from("follows").select("following_id").eq("follower_id", user.id),
        ]);
        if (savedResult.error || followedResult.error) partialErrors.push("No pudimos cargar tus favoritos o tiendas seguidas.");
        setFavorites((savedResult.data ?? []).map(row => row.listing_id));
        setFollowing((followedResult.data ?? []).map(row => row.following_id));
      } else {
        setFavorites([]);
        setFollowing([]);
      }
      setError(partialErrors.join(" "));
    } catch {
      setError("No pudimos cargar los anuncios. Comprueba tu conexión e inténtalo otra vez.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
    try {
      setProvince(normalizeProvinceFilter(localStorage.getItem("chopi_province")));
    } catch {
      setProvince("Toda Cuba");
    }
    const onProvince = (event: Event) => setProvince(normalizeProvinceFilter((event as CustomEvent<unknown>).detail));
    const onStorage = (event: StorageEvent) => {
      if (event.key === "chopi_province") setProvince(normalizeProvinceFilter(event.newValue));
    };
    window.addEventListener("chopi-province", onProvince);
    window.addEventListener("storage", onStorage);
    const params = new URLSearchParams(window.location.search);
    const initialQuery = params.get("q");
    const initialCategory = params.get("categoria");
    if (initialQuery) setQuery(initialQuery);
    if (initialCategory) setCategory(initialCategory);
    return () => {
      window.removeEventListener("chopi-province", onProvince);
      window.removeEventListener("storage", onStorage);
    };
  }, [load]);

  function chooseProvince(value: string) {
    const nextProvince = normalizeProvinceFilter(value);
    setProvince(nextProvince);
    try { localStorage.setItem("chopi_province", nextProvince); } catch { /* The current page still applies this choice. */ }
    window.dispatchEvent(new CustomEvent("chopi-province", { detail: nextProvince }));
  }

  const categories = ["Todas", ...categoryOptions.map(item => item.name)];
  const filtered = useMemo(() => products.filter(item =>
    (item.title + item.seller + item.category + item.location + item.province).toLowerCase().includes(query.toLowerCase()) &&
    (province === "Toda Cuba" || item.province === province) && (category === "Todas" || item.category === category) &&
    (currency === "Todas" || item.currency === currency) && (condition === "Todas" || item.condition === condition) &&
    (!delivery || item.delivery) && (!followingOnly || Boolean(item.sellerId && following.includes(item.sellerId))),
  ), [products, query, province, category, currency, condition, delivery, followingOnly, following]);

  const popular = useMemo(() => [...filtered].sort((a, b) => (b.favorites + b.views * 0.1) - (a.favorites + a.views * 0.1)).slice(0, 4), [filtered]);
  const categoryShelves = useMemo(() => categoryOptions
    .map(option => ({ ...option, products: filtered.filter(item => item.category === option.name).slice(0, 4) }))
    .filter(shelf => shelf.products.length > 0)
    .slice(0, 4), [categoryOptions, filtered]);

  async function loadMore() {
    if (loadingMore || !hasMore) return;
    setLoadingMore(true);
    try {
      const next = await getActiveListings(products.length);
      setProducts(current => [...current, ...next]);
      setHasMore(next.length === 24);
    } catch {
      setError("No pudimos cargar más anuncios.");
    } finally {
      setLoadingMore(false);
    }
  }

  async function toggleFavorite(listingId: string) {
    if (savingFavoriteIds.includes(listingId)) return;
    setSavingFavoriteIds(current => [...current, listingId]);
    setError("");
    const already = favorites.includes(listingId);
    try {
      const supabase = createClient();
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      if (authError) throw authError;
      if (!user) {
        router.push(`/login?next=${encodeURIComponent("/")}`);
        return;
      }
      const result = already
        ? await supabase.from("favorites").delete().eq("user_id", user.id).eq("listing_id", listingId)
        : await supabase.from("favorites").insert({ user_id: user.id, listing_id: listingId });
      if (result.error) throw result.error;
      setFavorites(current => already ? current.filter(id => id !== listingId) : [...current, listingId]);
    } catch {
      setError("No se pudo actualizar tu lista de favoritos. Comprueba tu conexión e inténtalo otra vez.");
    } finally {
      setSavingFavoriteIds(current => current.filter(id => id !== listingId));
    }
  }

  const renderCards = (items: Product[], className = "") => <div className={`marketGrid ${className}`}>
    {items.map(item => <ProductCard key={item.id} item={item} lowData={low} favorite={favorites.includes(item.id)} savingFavorite={savingFavoriteIds.includes(item.id)} onFavorite={() => void toggleFavorite(item.id)} />)}
  </div>;

  return <>
    <Topbar />
    <main className="marketShell">
      <section className="homeShowcase">
        <div className="marketHero">
          <span className="heroEyebrow">CHOPISHOP · COMPRA LOCAL</span>
          <h1>Lo que buscas,<br />está más cerca.</h1>
          <p>Descubre productos y tiendas de toda Cuba. Contacta directamente con cada vendedor.</p>
          <a className="heroCta" href="#market">Explorar ofertas <span>↓</span></a>
          <img src="/branding/chopi-mascot.svg" alt="Mascota caimán de Chopi" />
        </div>
        <section className="featuredRail" aria-labelledby="featuredTitle">
          <div className="featuredRailHeading"><div><span className="eyebrow">LO MÁS VISTO</span><h2 id="featuredTitle">Encuentra algo especial</h2></div><a href="#market">Ver todo <span aria-hidden="true">→</span></a></div>
          {loading ? <div className="featuredSkeleton" /> : popular.length ? renderCards(popular, "featuredGrid") : <div className="featuredEmpty"><span>✨</span><b>Tu próxima oferta favorita te espera</b><a href="#market">Explorar anuncios →</a></div>}
        </section>
      </section>
      <nav id="categorias" className="categoryRail" aria-label="Categorías">
        {categories.map(item => <button key={item} className={`categoryTile ${category === item ? "selected" : ""}`} onClick={() => setCategory(item)}>
          <span>{categoryOptions.find(option => option.name === item)?.icon || CATEGORY_ICONS[item] || "✨"}</span><b>{item}</b>
        </button>)}
      </nav>
      <section className="marketFilters" aria-label="Filtros de búsqueda">
        <button className={`filterPill ${followingOnly ? "active" : ""}`} onClick={() => setFollowingOnly(!followingOnly)}>♡ Siguiendo</button>
        <label className="filterPill deliveryPill"><input type="checkbox" checked={delivery} onChange={event => setDelivery(event.target.checked)} /> Domicilio</label>
        <select aria-label="Provincia" value={province} onChange={event => chooseProvince(event.target.value)}><option>Toda Cuba</option>{PROVINCES.map(item => <option key={item}>{item}</option>)}</select>
        <select aria-label="Moneda" value={currency} onChange={event => setCurrency(event.target.value)}><option value="Todas">Cualquier moneda</option><option>CUP</option><option>USD</option></select>
        <select aria-label="Estado del producto" value={condition} onChange={event => setCondition(event.target.value)}><option value="Todas">Cualquier estado</option><option>Nuevo</option><option>Como nuevo</option><option>De uso</option></select>
      </section>
      {error && <div className="marketMessage" role="alert">{error}<button onClick={() => void load()}>Reintentar</button></div>}
      <section id="market" className="marketHeading">
        <div><span className="eyebrow">SELECCIÓN PARA DESCUBRIR</span><h2>Ofertas recomendadas para ti</h2></div><div className="marketCount">{filtered.length} anuncios</div>
      </section>
      {loading ? <div className="marketGrid">{[1, 2, 3, 4, 5, 6].map(item => <article className="marketCard skeletonCard" key={item}><div className="marketImage skeleton" /><div className="marketCardBody"><div className="skeleton textSkeleton" /><div className="skeleton textSkeleton shortSkeleton" /></div></article>)}</div>
        : filtered.length ? <>{renderCards(filtered, "recommendationPanel")}
          <div className="categoryShelves">
            {categoryShelves.map(shelf => <section className="categoryShelf" key={shelf.name}>
              <div className="categoryShelfHeading"><div><span>{shelf.icon || CATEGORY_ICONS[shelf.name] || "✨"}</span><h2>Explora {shelf.name}</h2></div>
                <button onClick={() => setCategory(shelf.name)} aria-label={`Ver ${shelf.name}`}>→</button></div>
              {renderCards(shelf.products, "shelfProducts")}
            </section>)}
          </div>
        </> : <section className="marketEmpty"><img src="/branding/chopi-mascot.svg" alt="Caimán Chopi" /><h2>No hay anuncios con esos filtros</h2><p>Prueba otra búsqueda o revisa las ofertas nuevas.</p><button onClick={() => { setQuery(""); setProvince("Toda Cuba"); setCategory("Todas"); setCurrency("Todas"); setCondition("Todas"); setDelivery(false); setFollowingOnly(false); }}>Limpiar filtros</button></section>}
      {hasMore && <div className="loadMore"><button className="chip" onClick={() => void loadMore()} disabled={loadingMore}>{loadingMore ? "Cargando…" : "Cargar más anuncios"}</button></div>}
    </main>
    <BottomNav />
  </>;
}

function ProductCard({ item, lowData, favorite, savingFavorite, onFavorite }: { item: Product; lowData: boolean; favorite: boolean; savingFavorite: boolean; onFavorite: () => void }) {
  return <article className="marketCard"><Link href={`/p/${item.id}`} className="marketCardLink">
    <div className="marketImage">{!lowData && item.photos?.[0] ? <img src={item.photos[0]} alt={item.title} loading="lazy" /> : !lowData ? <span className="marketEmoji">{item.icon}</span> : <span className="dataSaverLabel">Ahorro de datos</span>}
      <span className="imageCondition">{item.condition}</span></div>
    <div className="marketCardBody"><div className="marketPrice">{money(item.price, item.currency)}</div><h3>{item.title}</h3>
      <p className="marketSeller">{!lowData && item.sellerAvatar && <img className="sellerAvatar" src={item.sellerAvatar} alt="" loading="lazy" />}@{item.seller} {item.isVerified && <span aria-label="Vendedor verificado">✓</span>} {item.isSeeded && <span className="tag">Importado</span>}</p>
      <p className="marketLocation">{item.location}, {item.province}</p></div>
  </Link><button className={`favoriteButton ${favorite ? "isFavorite" : ""}`} disabled={savingFavorite} aria-label={favorite ? "Quitar de favoritos" : "Guardar en favoritos"} onClick={onFavorite}>{favorite ? "♥" : "♡"}</button></article>;
}
