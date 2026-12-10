"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { getActiveListings } from "@/lib/listings";
import type { Product } from "@/lib/product";
import { money } from "@/lib/formatters";
import Topbar from "@/components/topbar";
import BottomNav from "@/components/bottom-nav";
import { PROVINCES } from "@/lib/cuba-locations";

const categoryIcons: Record<string, string> = {
  "Teléfonos y Tablets": "📱", Computación: "💻", Electrodomésticos: "🧊", "Vehículos y Piezas": "🚲",
  "Ropa y Calzado": "👟", "Hogar y Muebles": "🛋️", "Alimentos y Aseo": "🛒", "Servicios y Otros": "🧰",
};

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
  const [following, setFollowing] = useState<string[]>([]);
  const [low, setLow] = useState(false);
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
      const user = userResult.data.user;
      if (user) {
        const [{ data: saved }, { data: followed }] = await Promise.all([
          supabase.from("favorites").select("listing_id").eq("user_id", user.id),
          supabase.from("follows").select("following_id").eq("follower_id", user.id),
        ]);
        setFavorites((saved ?? []).map(row => row.listing_id));
        setFollowing((followed ?? []).map(row => row.following_id));
      } else {
        setFavorites([]);
        setFollowing([]);
      }
    } catch {
      setError("No pudimos cargar los anuncios. Comprueba tu conexión e inténtalo otra vez.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
    setLow(localStorage.getItem("chopi_data_saver") === "true");
    const onSaver = () => setLow(localStorage.getItem("chopi_data_saver") === "true");
    const onProvince = (event: Event) => setProvince((event as CustomEvent<string>).detail);
    window.addEventListener("chopi-data-saver", onSaver);
    window.addEventListener("chopi-province", onProvince);
    const params = new URLSearchParams(window.location.search);
    const initialQuery = params.get("q");
    const initialCategory = params.get("categoria");
    if (initialQuery) setQuery(initialQuery);
    if (initialCategory) setCategory(initialCategory);
    return () => {
      window.removeEventListener("chopi-data-saver", onSaver);
      window.removeEventListener("chopi-province", onProvince);
    };
  }, [load]);

  const categories = ["Todas", ...categoryOptions.map(item => item.name)];
  const filtered = useMemo(() => products.filter(item =>
    (item.title + item.seller + item.category + item.location + item.province).toLowerCase().includes(query.toLowerCase()) &&
    (province === "Toda Cuba" || item.province === province) && (category === "Todas" || item.category === category) &&
    (currency === "Todas" || item.currency === currency) && (condition === "Todas" || item.condition === condition) &&
    (!delivery || item.delivery) && (!followingOnly || following.includes(item.seller)),
  ), [products, query, province, category, currency, condition, delivery, followingOnly, following]);

  const popular = useMemo(() => [...filtered].sort((a, b) => (b.favorites + b.views * 0.1) - (a.favorites + a.views * 0.1)).slice(0, 4), [filtered]);
  const popularIds = new Set(popular.map(item => item.id));
  const recommended = filtered.filter(item => !popularIds.has(item.id));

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
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      router.push(`/login?next=${encodeURIComponent("/")}`);
      return;
    }
    const already = favorites.includes(listingId);
    const result = already
      ? await supabase.from("favorites").delete().eq("user_id", user.id).eq("listing_id", listingId)
      : await supabase.from("favorites").insert({ user_id: user.id, listing_id: listingId });
    if (result.error) {
      setError(result.error.message);
      return;
    }
    setFavorites(current => already ? current.filter(id => id !== listingId) : [...current, listingId]);
  }

  const renderCards = (items: Product[]) => <div className="marketGrid">
    {items.map(item => <ProductCard key={item.id} item={item} lowData={low} favorite={favorites.includes(item.id)} onFavorite={() => void toggleFavorite(item.id)} />)}
  </div>;

  return <>
    <Topbar />
    <main className="marketShell">
      <section className="marketHero">
        <div><span className="eyebrow">TU PRÓXIMA BUENA COMPRA ESTÁ AQUÍ</span><h1>Ofertas de Cuba,<br />directo de su gente.</h1>
          <p>Tiendas locales, precios claros y contacto sin intermediarios.</p><a className="heroCta" href="#market">Explorar ofertas <span>↓</span></a></div>
        <img src="/branding/chopi-mascot.svg" alt="Mascota caimán de Chopi" />
      </section>
      <nav id="categorias" className="categoryRail" aria-label="Categorías">
        {categories.map(item => <button key={item} className={`categoryTile ${category === item ? "selected" : ""}`} onClick={() => setCategory(item)}>
          <span>{categoryOptions.find(option => option.name === item)?.icon || categoryIcons[item] || "✨"}</span><b>{item}</b>
        </button>)}
      </nav>
      <section id="market" className="marketHeading">
        <div><span className="eyebrow">SELECCIÓN LOCAL</span><h2>Descubre en Chopi</h2></div><div className="marketCount">{filtered.length} anuncios</div>
      </section>
      <section className="marketFilters" aria-label="Filtros de búsqueda">
        <button className={`filterPill ${followingOnly ? "active" : ""}`} onClick={() => setFollowingOnly(!followingOnly)}>♡ Siguiendo</button>
        <label className="filterPill deliveryPill"><input type="checkbox" checked={delivery} onChange={event => setDelivery(event.target.checked)} /> Domicilio</label>
        <select aria-label="Provincia" value={province} onChange={event => setProvince(event.target.value)}><option>Toda Cuba</option>{PROVINCES.map(item => <option key={item}>{item}</option>)}</select>
        <select aria-label="Moneda" value={currency} onChange={event => setCurrency(event.target.value)}><option value="Todas">Cualquier moneda</option><option>CUP</option><option>USD</option></select>
        <select aria-label="Estado del producto" value={condition} onChange={event => setCondition(event.target.value)}><option value="Todas">Cualquier estado</option><option>Nuevo</option><option>Como nuevo</option><option>De uso</option></select>
      </section>
      {error && <div className="marketMessage" role="alert">{error}<button onClick={() => void load()}>Reintentar</button></div>}
      {loading ? <div className="marketGrid">{[1, 2, 3, 4, 5, 6].map(item => <article className="marketCard skeletonCard" key={item}><div className="marketImage skeleton" /><div className="marketCardBody"><div className="skeleton textSkeleton" /><div className="skeleton textSkeleton shortSkeleton" /></div></article>)}</div>
        : filtered.length ? <>
          {popular.length > 0 && <section className="productSection"><div className="productSectionHeading"><div><span className="eyebrow">LO MÁS BUSCADO</span><h2>Ofertas populares en Cuba</h2></div><span>Favoritas de la comunidad</span></div>{renderCards(popular)}</section>}
          {recommended.length > 0 && <section className="productSection recommendedSection"><div className="productSectionHeading"><div><span className="eyebrow">MÁS PARA DESCUBRIR</span><h2>Ofertas recomendadas para ti</h2></div><span>Según lo que se mueve en Chopi</span></div>{renderCards(recommended)}</section>}
        </> : <section className="marketEmpty"><img src="/branding/chopi-mascot.svg" alt="Caimán Chopi" /><h2>No hay anuncios con esos filtros</h2><p>Prueba otra búsqueda o revisa las ofertas nuevas.</p><button onClick={() => { setQuery(""); setProvince("Toda Cuba"); setCategory("Todas"); setCurrency("Todas"); setCondition("Todas"); setDelivery(false); setFollowingOnly(false); }}>Limpiar filtros</button></section>}
      {hasMore && <div className="loadMore"><button className="chip" onClick={() => void loadMore()} disabled={loadingMore}>{loadingMore ? "Cargando…" : "Cargar más anuncios"}</button></div>}
    </main>
    <BottomNav />
  </>;
}

function ProductCard({ item, lowData, favorite, onFavorite }: { item: Product; lowData: boolean; favorite: boolean; onFavorite: () => void }) {
  return <article className="marketCard"><Link href={`/p/${item.id}`} className="marketCardLink">
    <div className="marketImage">{!lowData && item.photos?.[0] ? <img src={item.photos[0]} alt={item.title} loading="lazy" /> : !lowData ? <span className="marketEmoji">{item.icon}</span> : <span className="dataSaverLabel">Ahorro de datos</span>}
      <span className="imageCondition">{item.condition}</span></div>
    <div className="marketCardBody"><div className="marketPrice">{money(item.price, item.currency)}</div><h3>{item.title}</h3>
      <p className="marketSeller">{item.sellerAvatar && <img className="sellerAvatar" src={item.sellerAvatar} alt="" loading="lazy" />}@{item.seller} {item.isVerified && <span aria-label="Vendedor verificado">✓</span>}</p>
      <p className="marketLocation">{item.location}, {item.province}</p></div>
  </Link><button className={`favoriteButton ${favorite ? "isFavorite" : ""}`} aria-label={favorite ? "Quitar de favoritos" : "Guardar en favoritos"} onClick={onFavorite}>{favorite ? "♥" : "♡"}</button></article>;
}
