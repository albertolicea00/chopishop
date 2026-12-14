"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { Share2 } from "lucide-react";
import { Capacitor } from "@capacitor/core";
import { Share as NativeShare } from "@capacitor/share";
import Topbar from "@chopi/shared/components/topbar";
import BottomNav from "@chopi/shared/components/bottom-nav";
import ReportButton from "@chopi/shared/components/report-button";
import { createClient } from "@chopi/shared/lib/supabase/client";
import { getListingById } from "@chopi/shared/lib/listings";
import { money } from "@chopi/shared/lib/formatters";
import type { Product } from "@chopi/shared/lib/product";
import { useDataSaver } from "@chopi/shared/hooks/use-data-saver";

export default function Detail() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const lowData = useDataSaver();
  const [product, setProduct] = useState<Product | null>(null);
  const [photo, setPhoto] = useState(0);
  const [zoom, setZoom] = useState(false);
  const [favorite, setFavorite] = useState(false);
  const [following, setFollowing] = useState(false);
  const [savingFavorite, setSavingFavorite] = useState(false);
  const [savingFollow, setSavingFollow] = useState(false);
  const [error, setError] = useState("");
  const [shareMessage, setShareMessage] = useState("");

  useEffect(() => {
    let active = true;
    setProduct(null);
    setPhoto(0);
    setFavorite(false);
    setFollowing(false);
    setError("");
    setShareMessage("");
    async function load() {
      try {
        const supabase = createClient();
        const item = await getListingById(id);
        if (!active) return;
        if (!item) {
          setError("Este anuncio ya no está disponible.");
          return;
        }
        setProduct(item);
        try {
          await supabase.rpc("increment_listing_view", { listing_uuid: id });
        } catch {
          // View counts are best-effort and must not block listing actions.
        }
        const { data: { user }, error: authError } = await supabase.auth.getUser();
        if (!active) return;
        if (authError) {
          setError("No pudimos cargar tus preferencias para este anuncio.");
          return;
        }
        if (!user) return;
        const favoriteRequest = supabase.from("favorites").select("listing_id").eq("user_id", user.id).eq("listing_id", id).maybeSingle();
        const followRequest = item.sellerId
          ? supabase.from("follows").select("following_id").eq("follower_id", user.id).eq("following_id", item.sellerId).maybeSingle()
          : Promise.resolve({ data: null });
        const [saved, followed] = await Promise.all([favoriteRequest, followRequest]);
        if (!active) return;
        if (saved.error || ("error" in followed && followed.error)) {
          setError("No pudimos cargar tus favoritos o tiendas seguidas.");
        }
        setFavorite(Boolean(saved.data));
        setFollowing(Boolean(followed.data));
      } catch {
        if (active) setError("No pudimos cargar este anuncio. Comprueba tu conexión e inténtalo otra vez.");
      }
    }
    void load();
    return () => { active = false; };
  }, [id]);

  async function toggleFollow() {
    if (!product?.sellerId || savingFollow) return;
    setSavingFollow(true);
    setError("");
    try {
      const supabase = createClient();
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      if (authError) throw authError;
      if (!user) {
        router.push(`/login?next=${encodeURIComponent(`/p/${id}`)}`);
        return;
      }
      const result = following
        ? await supabase.from("follows").delete().eq("follower_id", user.id).eq("following_id", product.sellerId)
        : await supabase.from("follows").insert({ follower_id: user.id, following_id: product.sellerId });
      if (result.error) throw result.error;
      setFollowing(!following);
    } catch {
      setError("No se pudo actualizar tu lista de tiendas seguidas. Comprueba tu conexión e inténtalo otra vez.");
    } finally {
      setSavingFollow(false);
    }
  }

  async function toggleSaved() {
    if (!product || savingFavorite) return;
    setSavingFavorite(true);
    setError("");
    try {
      const supabase = createClient();
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      if (authError) throw authError;
      if (!user) {
        router.push(`/login?next=${encodeURIComponent(`/p/${id}`)}`);
        return;
      }
      const result = favorite
        ? await supabase.from("favorites").delete().eq("user_id", user.id).eq("listing_id", id)
        : await supabase.from("favorites").insert({ user_id: user.id, listing_id: id });
      if (result.error) throw result.error;
      setFavorite(!favorite);
    } catch {
      setError("No se pudo actualizar tus anuncios guardados. Comprueba tu conexión e inténtalo otra vez.");
    } finally {
      setSavingFavorite(false);
    }
  }

  function contactWhatsApp() {
    if (!product) return;
    const phone = product.phone.replace(/[^0-9]/g, "");
    if (!phone) return;
    window.open(`https://wa.me/${phone}?text=${encodeURIComponent(`Hola, vi tu anuncio '${product.title}' en Chopi y me interesa`)}`, "_blank", "noopener,noreferrer");
    void (async () => {
      try {
        await createClient().rpc("increment_whatsapp_click", { listing_uuid: id });
      } catch {
        // Counting a contact click must not interrupt the conversation.
      }
    })();
  }

  async function shareListing() {
    if (!product) return;
    const url = `${window.location.origin}/p/${id}`;
    const text = `${product.title} · ${money(product.price, product.currency)}`;
    try {
      if (Capacitor.isNativePlatform()) await NativeShare.share({ title: product.title, text, url, dialogTitle: "Compartir publicación" });
      else if (navigator.share) await navigator.share({ title: product.title, text, url });
      else {
        await navigator.clipboard.writeText(url);
        setShareMessage("Enlace copiado.");
      }
    } catch {
      setShareMessage("No se pudo compartir este anuncio.");
    }
  }

  if (!product) {
    return <><Topbar /><main className="shell marketEmpty">{error ? <><h1>Anuncio no disponible</h1><p>{error}</p><Link href="/">Volver a ofertas</Link></> : <p>Cargando anuncio…</p>}</main><BottomNav /></>;
  }

  const image = lowData ? undefined : product.photos?.[photo];
  const storeHref = product.isSeeded ? `/tiendas/${product.sellerSlug}` : `/@${product.seller}`;

  return <>
    <Topbar />
    <main className="shell detail">
      <Link href="/">← Volver a ofertas</Link>
      <div className="detailGrid">
        <div>
          <button className="heroPhoto photoButton" onClick={() => image && setZoom(true)} aria-label="Ampliar foto del anuncio">
            {lowData ? <span className="dataSaverLabel">Ahorro de datos</span> : image ? <img className="productHero" src={image} alt={product.title} /> : product.icon}
          </button>
          {!lowData && product.photos && product.photos.length > 1 && <div className="galleryThumbs">{product.photos.map((src, index) => <button key={src} aria-label={`Ver foto ${index + 1}`} className={photo === index ? "thumbSelected" : ""} onClick={() => setPhoto(index)}><img src={src} alt="" loading="lazy" /></button>)}</div>}
        </div>
        <section>
          <span className="eyebrow">{product.category} · {product.condition}</span>
          {product.isSeeded && <span className="tag">Publicación importada</span>}
          {product.status === "sold" && <span className="tag">Vendido</span>}
          <h1>{product.title}</h1>
          <div className="price big">{money(product.price, product.currency)}</div>
          <p>{product.negotiable && <span className="tag">Negociable</span>} {product.delivery && <span className="tag">🚚 Domicilio disponible</span>}</p>
          <p>{product.description}</p>
          <p className="muted">📍 {product.location}, {product.province}</p>
          <article className="sellerBox">
            <div className="avatar">{!lowData && product.sellerAvatar ? <img className="sellerAvatarLarge" src={product.sellerAvatar} alt="" /> : "🐊"}</div>
            <div>
              <b>{product.sellerDisplayName || `@${product.seller}`} {product.isVerified && <span aria-label="Vendedor verificado">✓</span>}</b>
              {product.isSeeded
                ? <div className="muted">Perfil de vendedor importado · @{product.seller}</div>
                : <div className="muted">⭐ {product.sellerRating?.toFixed(1) ?? "Nuevo"} · {product.sellerReviewsCount ?? 0} reseñas</div>}
            </div>
            <Link className="chip" href={storeHref}>Ver tienda</Link>
            {product.sellerId && <button className="chip" disabled={savingFollow} onClick={() => void toggleFollow()}>{savingFollow ? "Actualizando…" : following ? "Siguiendo" : "Seguir"}</button>}
          </article>
          <p className="muted">{product.views} vistas · {product.favorites} guardados</p>
          <button className="chip" disabled={savingFavorite} onClick={() => void toggleSaved()}>{savingFavorite ? "Actualizando…" : favorite ? "♥ Guardado" : "♡ Guardar anuncio"}</button>
          <button className="chip" onClick={() => void shareListing()}><Share2 size={16} /> Compartir</button>
          {shareMessage && <p className="muted" role="status">{shareMessage}</p>}
          {error && <p className="formError" role="alert">{error}</p>}
          <ReportButton targetId={id} targetType="listing" />
        </section>
      </div>
    </main>
    {product.status === "active" && <div className="contactBar">
      {product.phone ? <button className="lime" onClick={contactWhatsApp}>WhatsApp al vendedor</button> : <span className="chip">Contacto no disponible</span>}
      {product.phone && <a className="chip" href={`tel:${product.phone}`}>Llamar</a>}
      {product.telegram && <a className="chip" href={`https://t.me/${product.telegram}`} target="_blank" rel="noreferrer">Telegram</a>}
    </div>}
    {zoom && <div className="lightbox" onClick={() => setZoom(false)} role="dialog" aria-modal="true" aria-label="Foto del anuncio"><button aria-label="Cerrar">×</button><img src={product.fullPhotos?.[photo] || image} alt={product.title} /></div>}
    <BottomNav />
  </>;
}
