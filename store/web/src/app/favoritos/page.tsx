"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import Topbar from "@chopi/shared/components/topbar";
import BottomNav from "@chopi/shared/components/bottom-nav";
import { createClient } from "@chopi/shared/lib/supabase/client";
import { getListingsByIds } from "@chopi/shared/lib/listings";
import type { Product } from "@chopi/shared/lib/product";
import { money } from "@chopi/shared/lib/formatters";
import { useDataSaver } from "@chopi/shared/hooks/use-data-saver";

export default function Favorites() {
  const lowData = useDataSaver();
  const [products, setProducts] = useState<Product[]>([]);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [signedIn, setSignedIn] = useState(true);
  const [busyIds, setBusyIds] = useState<string[]>([]);

  const load = useCallback(async () => {
    setLoading(true);
    setMessage("");
    try {
      const supabase = createClient();
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      if (authError) throw authError;
      if (!user) {
        setSignedIn(false);
        setProducts([]);
        return;
      }
      setSignedIn(true);
      const { data, error: favoritesError } = await supabase.from("favorites")
        .select("listing_id")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });
      if (favoritesError) throw favoritesError;
      setProducts(await getListingsByIds((data ?? []).map(row => row.listing_id)));
    } catch {
      setMessage("No pudimos cargar tus favoritos. Comprueba tu conexión e inténtalo otra vez.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  async function remove(id: string) {
    if (busyIds.includes(id)) return;
    setBusyIds(current => [...current, id]);
    setMessage("");
    try {
      const supabase = createClient();
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      if (authError) throw authError;
      if (!user) {
        setSignedIn(false);
        setProducts([]);
        return;
      }
      const { error } = await supabase.from("favorites").delete().eq("user_id", user.id).eq("listing_id", id);
      if (error) throw error;
      setProducts(current => current.filter(item => item.id !== id));
    } catch {
      setMessage("No pudimos quitar ese anuncio de tus favoritos. Comprueba tu conexión e inténtalo otra vez.");
    } finally {
      setBusyIds(current => current.filter(itemId => itemId !== id));
    }
  }

  return <>
    <Topbar />
    <main className="shell" style={{ paddingBottom: 90 }}>
      <div className="row spread"><div><span className="eyebrow">TU LISTA</span><h1>Mis favoritos</h1></div><span className="muted">{products.length} anuncios</span></div>
      {!loading && !signedIn && <section className="card pad"><h2>Inicia sesión para ver tus anuncios guardados.</h2><Link href="/login?next=%2Ffavoritos">Iniciar sesión</Link></section>}
      {message && <section className="card pad" role="alert"><p>{message}</p>{signedIn && <button className="chip" onClick={() => void load()}>Reintentar</button>}</section>}
      {loading ? <p>Cargando favoritos…</p> : signedIn && products.length ? <div className="marketGrid">
        {products.map(item => <article className="marketCard" key={item.id}>
          <Link href={`/p/${item.id}`} className="marketCardLink">
            <div className="marketImage">{lowData ? <span className="dataSaverLabel">Ahorro de datos</span> : item.photos?.[0] ? <img src={item.photos[0]} alt={item.title} loading="lazy" /> : <span>{item.icon}</span>}</div>
            <div className="marketCardBody"><div className="marketPrice">{money(item.price, item.currency)}</div><h3>{item.title}</h3><p className="marketLocation">{item.location}, {item.province}</p>{item.isSeeded && <span className="tag">Importado</span>}</div>
          </Link>
          <button className="favoriteButton isFavorite" disabled={busyIds.includes(item.id)} onClick={() => void remove(item.id)} aria-label={`Quitar ${item.title} de favoritos`}>♥</button>
        </article>)}
      </div> : signedIn && !message && <section className="marketEmpty"><img src="/branding/chopi-mascot.svg" alt="Caimán Chopi" /><h2>Guarda anuncios que te interesen</h2><p>Los encontrarás aquí cuando vuelvas.</p><Link className="lime" href="/">Explorar ofertas</Link></section>}
    </main>
    <BottomNav />
  </>;
}
