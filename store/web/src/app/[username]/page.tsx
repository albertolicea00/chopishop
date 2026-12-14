"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import Topbar from "@chopi/shared/components/topbar";
import BottomNav from "@chopi/shared/components/bottom-nav";
import ReportButton from "@chopi/shared/components/report-button";
import { createClient } from "@chopi/shared/lib/supabase/client";
import { getSellerListingPage, REVIEW_PAGE_SIZE, STOREFRONT_PAGE_SIZE } from "@chopi/shared/lib/listings";
import type { Product } from "@chopi/shared/lib/product";
import { money } from "@chopi/shared/lib/formatters";
import { useDataSaver } from "@chopi/shared/hooks/use-data-saver";

type Profile = {
  id: string;
  username: string;
  avatar_url: string | null;
  cover_url: string | null;
  display_name: string;
  bio: string | null;
  province: string | null;
  municipality: string | null;
  followers_count: number;
  rating_avg: number;
  reviews_count: number;
  is_verified: boolean;
  created_at: string;
};
type Review = { id: string; rating: number; comment: string | null; created_at: string; reviewer: { username: string } };

export default function Store() {
  const params = useParams<{ username: string }>();
  const username = params.username.replace(/^@/, "");
  const router = useRouter();
  const lowData = useDataSaver();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [activeListingCount, setActiveListingCount] = useState(0);
  const [hasMoreProducts, setHasMoreProducts] = useState(false);
  const [hasMoreReviews, setHasMoreReviews] = useState(false);
  const [loadingMoreProducts, setLoadingMoreProducts] = useState(false);
  const [loadingMoreReviews, setLoadingMoreReviews] = useState(false);
  const [viewerId, setViewerId] = useState<string | null>(null);
  const [following, setFollowing] = useState(false);
  const [savingFollow, setSavingFollow] = useState(false);
  const [submittingReview, setSubmittingReview] = useState(false);
  const [hasReviewed, setHasReviewed] = useState(false);
  const [tab, setTab] = useState<"Activos" | "Vendidos" | "Reseñas">("Activos");
  const [query, setQuery] = useState("");
  const [view, setView] = useState<"grid" | "list">("grid");
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setMessage("");
      setNotFound(false);
      setProfile(null);
      setProducts([]);
      setReviews([]);
      setActiveListingCount(0);
      setHasMoreProducts(false);
      setHasMoreReviews(false);
      setViewerId(null);
      setHasReviewed(false);
      setFollowing(false);
      try {
        const supabase = createClient();
        const { data: store, error: profileError } = await supabase.from("profiles")
          .select("id,username,display_name,bio,province,municipality,followers_count,rating_avg,reviews_count,is_verified,created_at,avatar_url,cover_url")
          .eq("username", username)
          .maybeSingle();
        if (profileError) throw profileError;
        if (!active) return;
        if (!store) {
          setNotFound(true);
          return;
        }
        setProfile(store);

        const [userResult, listingPage, activeListingResult, reviewResult] = await Promise.all([
          supabase.auth.getUser(),
          getSellerListingPage(store.id),
          supabase.from("listings").select("id", { count: "exact", head: true }).eq("seller_id", store.id).eq("status", "active"),
          supabase.from("reviews")
            .select("id,rating,comment,created_at,reviewer:profiles!reviews_reviewer_id_fkey(username)", { count: "exact" })
            .eq("seller_id", store.id)
            .order("created_at", { ascending: false }).order("id", { ascending: false }).range(0, REVIEW_PAGE_SIZE - 1),
        ]);
        if (!active) return;
        setProducts(listingPage.products);
        setHasMoreProducts(listingPage.hasMore);
        setActiveListingCount(activeListingResult.count ?? 0);
        if (activeListingResult.error) setMessage("No pudimos cargar el total de anuncios activos de esta tienda.");
        if (reviewResult.error) setMessage("No pudimos cargar las reseñas de esta tienda.");
        else {
          setReviews((reviewResult.data ?? []) as unknown as Review[]);
          setHasMoreReviews((reviewResult.data?.length ?? 0) < (reviewResult.count ?? 0));
        }

        if (userResult.error) {
          setMessage(current => [current, "No pudimos cargar todas las preferencias de esta tienda."].filter(Boolean).join(" "));
          return;
        }
        const user = userResult.data.user;
        setViewerId(user?.id ?? null);
        if (user) {
          const [followResult, priorReviewResult] = await Promise.all([
            supabase.from("follows").select("follower_id").eq("follower_id", user.id).eq("following_id", store.id).maybeSingle(),
            supabase.from("reviews").select("id").eq("seller_id", store.id).eq("reviewer_id", user.id).maybeSingle(),
          ]);
          if (!active) return;
          if (followResult.error || priorReviewResult.error) {
            setMessage(current => [current, "No pudimos cargar todas las preferencias de esta tienda."].filter(Boolean).join(" "));
          }
          setFollowing(Boolean(followResult.data));
          setHasReviewed(user.id === store.id || Boolean(priorReviewResult.data));
        }
      } catch {
        if (active) setMessage("No pudimos cargar esta tienda. Comprueba tu conexión e inténtalo otra vez.");
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => { active = false; };
  }, [username]);

  const current = useMemo(() => products.filter(item =>
    (tab === "Vendidos" ? item.status === "sold" : item.status === "active")
      && item.title.toLowerCase().includes(query.trim().toLowerCase())), [products, tab, query]);

  async function loadMoreProducts() {
    if (!profile || loadingMoreProducts || !hasMoreProducts) return;
    setLoadingMoreProducts(true);
    try {
      const page = await getSellerListingPage(profile.id, products.length, STOREFRONT_PAGE_SIZE);
      setProducts(currentProducts => [...currentProducts, ...page.products]);
      setHasMoreProducts(page.hasMore);
      setMessage("");
    } catch {
      setMessage("No pudimos cargar más publicaciones. Comprueba tu conexión e inténtalo otra vez.");
    } finally {
      setLoadingMoreProducts(false);
    }
  }

  async function loadMoreReviews() {
    if (!profile || loadingMoreReviews || !hasMoreReviews) return;
    setLoadingMoreReviews(true);
    try {
      const { data, error: reviewError, count } = await createClient().from("reviews")
        .select("id,rating,comment,created_at,reviewer:profiles!reviews_reviewer_id_fkey(username)", { count: "exact" })
        .eq("seller_id", profile.id)
        .order("created_at", { ascending: false }).order("id", { ascending: false })
        .range(reviews.length, reviews.length + REVIEW_PAGE_SIZE - 1);
      if (reviewError) throw reviewError;
      setReviews(currentReviews => [...currentReviews, ...((data ?? []) as unknown as Review[])]);
      setHasMoreReviews(reviews.length + (data?.length ?? 0) < (count ?? 0));
      setMessage("");
    } catch {
      setMessage("No pudimos cargar más reseñas. Comprueba tu conexión e inténtalo otra vez.");
    } finally {
      setLoadingMoreReviews(false);
    }
  }

  async function toggleFollow() {
    if (!profile || savingFollow) return;
    setSavingFollow(true);
    setMessage("");
    try {
      const supabase = createClient();
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      if (authError) throw authError;
      if (!user) {
        router.push(`/login?next=${encodeURIComponent(`/@${username}`)}`);
        return;
      }
      const nextFollowing = !following;
      const result = following
        ? await supabase.from("follows").delete().eq("follower_id", user.id).eq("following_id", profile.id)
        : await supabase.from("follows").insert({ follower_id: user.id, following_id: profile.id });
      if (result.error) throw result.error;
      setFollowing(nextFollowing);
      setProfile(currentProfile => currentProfile ? {
        ...currentProfile,
        followers_count: Math.max(0, currentProfile.followers_count + (nextFollowing ? 1 : -1)),
      } : currentProfile);
    } catch {
      setMessage("No se pudo actualizar tu lista de tiendas seguidas. Comprueba tu conexión e inténtalo otra vez.");
    } finally {
      setSavingFollow(false);
    }
  }

  async function submitReview(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!profile || submittingReview) return;
    setSubmittingReview(true);
    setMessage("");
    try {
      const supabase = createClient();
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      if (authError) throw authError;
      if (!user) {
        router.push(`/login?next=${encodeURIComponent(`/@${username}`)}`);
        return;
      }
      if (user.id === profile.id) {
        setMessage("No puedes dejar una reseña en tu propia tienda.");
        setHasReviewed(true);
        return;
      }

      const form = new FormData(event.currentTarget);
      const rating = Number(form.get("rating"));
      const comment = String(form.get("comment") ?? "").trim();
      const { data, error: reviewError } = await supabase.from("reviews").insert({
        seller_id: profile.id,
        reviewer_id: user.id,
        rating,
        comment,
      }).select("id,rating,comment,created_at,reviewer:profiles!reviews_reviewer_id_fkey(username)").single();

      if (reviewError) {
        if (reviewError.code === "23505") {
          setMessage("Ya publicaste una reseña para esta tienda.");
          setHasReviewed(true);
        } else throw reviewError;
        return;
      }

      const reviewCount = profile.reviews_count + 1;
      const ratingAverage = (Number(profile.rating_avg) * profile.reviews_count + rating) / reviewCount;
      setProfile(currentProfile => currentProfile ? {
        ...currentProfile,
        reviews_count: reviewCount,
        rating_avg: Math.round(ratingAverage * 10) / 10,
      } : currentProfile);
      setReviews(currentReviews => [data as unknown as Review, ...currentReviews]);
      setHasReviewed(true);
      setMessage("Gracias por compartir tu experiencia.");
      router.refresh();
    } catch {
      setMessage("No pudimos publicar tu reseña. Comprueba tu conexión e inténtalo otra vez.");
    } finally {
      setSubmittingReview(false);
    }
  }

  return <>
    <Topbar />
    <main className="shell storePage" style={{ paddingBottom: 90 }}>
      <Link href="/">← Feed</Link>
      {loading ? <p>Cargando tienda…</p> : !profile ? <div className="marketEmpty"><h1>{notFound ? "Tienda no encontrada" : "No pudimos cargar la tienda"}</h1><p>{notFound ? "No encontramos esta tienda." : message}</p></div> : <>
        <section className="storeHero">
          <div className="cover">{!lowData && profile.cover_url && <img src={profile.cover_url} alt="" />}</div>
          <div className="storeInfo">
            <div className="avatar large">{!lowData && profile.avatar_url ? <img className="profileAvatar" src={profile.avatar_url} alt="" /> : "🐊"}</div>
            <div><h1>{profile.display_name || `@${profile.username}`} {profile.is_verified && <span aria-label="Vendedor verificado">✓</span>}</h1>
              <p className="muted">@{profile.username} · {profile.municipality}, {profile.province}</p><p>{profile.bio}</p></div>
            {viewerId !== profile.id && <button className="lime" onClick={() => void toggleFollow()}>{following ? "✓ Siguiendo" : "+ Seguir tienda"}</button>}
            <ReportButton targetId={profile.id} targetType="profile" />
          </div>
          <div className="stats"><span><b>{profile.followers_count}</b> seguidores</span><span><b>{activeListingCount}</b> anuncios activos</span><span><b>{Number(profile.rating_avg).toFixed(1)} ★</b> {profile.reviews_count} reseñas</span></div>
        </section>
        {message && <p className="formNotice" role="status">{message}</p>}
        <div className="row spread storeControls">
          <div className="row">
            <button className={`chip ${tab === "Activos" ? "active" : ""}`} onClick={() => setTab("Activos")}>Catálogo activo</button>
            <button className={`chip ${tab === "Vendidos" ? "active" : ""}`} onClick={() => setTab("Vendidos")}>Vendidos</button>
            <button className={`chip ${tab === "Reseñas" ? "active" : ""}`} onClick={() => setTab("Reseñas")}>Reseñas ({profile.reviews_count})</button>
          </div>
          <div className="row"><input className="search" aria-label="Buscar en tienda" placeholder="Buscar en tienda" value={query} onChange={event => setQuery(event.target.value)} />
            <button className="chip" onClick={() => setView(view === "grid" ? "list" : "grid")}>{view === "grid" ? "☷ Lista" : "▦ Cuadrícula"}</button></div>
        </div>
        {tab !== "Reseñas" ? <div className={view === "grid" ? "grid" : "storeList"}>
          {current.map(item => <Link className="card storeProduct" href={`/p/${item.id}`} key={item.id} style={{ color: "inherit", textDecoration: "none" }}>
            <div className="photo">{lowData ? <span className="dataSaverLabel">Ahorro de datos</span> : item.photos?.[0] ? <img className="productThumb" src={item.photos[0]} alt="" loading="lazy" /> : item.icon}</div>
            <div className="pad"><b>{item.title}</b><div className="price">{money(item.price, item.currency)}</div></div>
          </Link>)}
          {!current.length && !message && <p className="muted">{hasMoreProducts ? "No hay coincidencias entre las publicaciones cargadas. Carga más para seguir buscando." : "No hay anuncios en esta sección con esa búsqueda."}</p>}
          {hasMoreProducts && <button className="chip" disabled={loadingMoreProducts} onClick={() => void loadMoreProducts()}>{loadingMoreProducts ? "Cargando publicaciones…" : `Cargar más publicaciones (${products.length})`}</button>}
        </div> : <>
          <h2>Opiniones de la comunidad</h2>
          {reviews.map(review => <article className="card pad review" key={review.id}>
            <b>{"★".repeat(review.rating)} · @{review.reviewer?.username || "comprador"}</b>
            <p>{review.comment}</p><span className="muted">{new Date(review.created_at).toLocaleDateString("es-CU")}</span>
          </article>)}
          {!hasReviewed && <form className="card formCard" onSubmit={event => void submitReview(event)}>
            <h3>Comparte tu experiencia</h3>
            <label>Valoración<select name="rating"><option value="5">5 estrellas</option><option value="4">4 estrellas</option><option value="3">3 estrellas</option><option value="2">2 estrellas</option><option value="1">1 estrella</option></select></label>
            <label>Tu reseña<textarea required name="comment" minLength={8} maxLength={1000} /></label>
            <button className="lime" disabled={submittingReview}>{submittingReview ? "Publicando…" : "Publicar reseña"}</button>
          </form>}
          {hasMoreReviews && <button className="chip" disabled={loadingMoreReviews} onClick={() => void loadMoreReviews()}>{loadingMoreReviews ? "Cargando reseñas…" : `Cargar más reseñas (${reviews.length} de ${profile.reviews_count})`}</button>}
        </>}
      </>}
    </main>
    <BottomNav />
  </>;
}
