"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Heart, Search, Store, UserRound } from "lucide-react";
import { createClient } from "@chopi/shared/lib/supabase/client";
import { normalizeProvinceFilter, PROVINCES } from "@chopi/shared/lib/cuba-locations";
import { getAppUrl, type ChopiApp } from "@chopi/shared/lib/app-urls";

const quickCategories = ["Teléfonos y Tablets", "Computación", "Ropa y Calzado", "Hogar y Muebles", "Electrodomésticos", "Vehículos y Piezas"];
const currentApp = (process.env.NEXT_PUBLIC_CHOPI_APP ?? "store") as ChopiApp;
const storeUrl = getAppUrl("store");
const homeUrl = currentApp === "store" ? "/" : storeUrl;

export default function Topbar() {
  const searchInput = useRef<HTMLInputElement>(null);
  const [saving, setSaving] = useState(false);
  const [signedIn, setSignedIn] = useState(false);
  const [province, setProvince] = useState("Toda Cuba");

  useEffect(() => {
    const supabase = createClient();
    try {
      setSaving(localStorage.getItem("chopi_data_saver") === "true");
    } catch {
      setSaving(false);
    }
    try {
      setProvince(normalizeProvinceFilter(localStorage.getItem("chopi_province")));
    } catch {
      setProvince("Toda Cuba");
    }
    supabase.auth.getUser().then(({ data }) => setSignedIn(Boolean(data.user)));
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => setSignedIn(Boolean(session?.user)));
    const onProvince = (event: Event) => setProvince(normalizeProvinceFilter((event as CustomEvent<unknown>).detail));
    const focusSearch = () => searchInput.current?.focus();
    const onStorage = (event: StorageEvent) => {
      if (event.key === "chopi_data_saver") setSaving(event.newValue === "true");
      if (event.key === "chopi_province") setProvince(normalizeProvinceFilter(event.newValue));
    };
    window.addEventListener("chopi-province", onProvince);
    window.addEventListener("chopi-focus-search", focusSearch);
    window.addEventListener("storage", onStorage);
    if (new URLSearchParams(window.location.search).has("buscar")) requestAnimationFrame(focusSearch);
    return () => {
      subscription.unsubscribe();
      window.removeEventListener("chopi-province", onProvince);
      window.removeEventListener("chopi-focus-search", focusSearch);
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  function chooseProvince(value: string) {
    const nextProvince = normalizeProvinceFilter(value);
    setProvince(nextProvince);
    try { localStorage.setItem("chopi_province", nextProvince); } catch { /* The current page still applies this choice. */ }
    window.dispatchEvent(new CustomEvent("chopi-province", { detail: nextProvince }));
  }

  async function signOut() {
    await createClient().auth.signOut();
    setSignedIn(false);
    window.location.assign("/");
  }

  return (
    <header className="top">
      <div className="headerMessage"><span>Compra local</span><i /> <span>Trato directo con vendedores</span><i /> <span>Ofertas de toda Cuba</span></div>
      <div className="topMain shell">
        <Link className="brand" href={homeUrl} aria-label="ChopiShop, inicio">
          <span className="brandWordmark">CHOPI<span>SHOP</span></span>
        </Link>
        <form action={storeUrl} className="searchForm" role="search">
          <input ref={searchInput} className="search" name="q" placeholder="¿Qué estás buscando?" aria-label="Buscar anuncios" />
          <button aria-label="Buscar"><Search size={19} strokeWidth={2.5} /></button>
        </form>
        <select aria-label="Provincia" className="chip province" value={province} onChange={event => chooseProvince(event.target.value)}>
          <option>Toda Cuba</option>
          {PROVINCES.map(item => <option key={item}>{item}</option>)}
        </select>
        <button type="button" className={`toggle dataToggle ${saving ? "saving" : ""}`} onClick={() => {
          const next = !saving;
          setSaving(next);
          try { localStorage.setItem("chopi_data_saver", String(next)); } catch { /* Storage may be disabled. */ }
          window.dispatchEvent(new CustomEvent("chopi-data-saver", { detail: next }));
        }}>{saving ? "Ahorro" : "Datos"}</button>
        <Link className="headerIconLink" href={`${storeUrl}/favoritos`} aria-label="Favoritos"><Heart size={21} /><span>Favoritos</span></Link>
        {signedIn
          ? <button type="button" className="authLink headerIconLink" onClick={() => void signOut()}><UserRound size={21} /><span>Salir</span></button>
          : <Link className="authLink headerIconLink" href="/login"><UserRound size={21} /><span>Entrar</span></Link>}
      </div>
      <nav className="topCategories" aria-label="Categorías populares">
        <div className="topCategoriesInner">
          <Link href={`${storeUrl}/#market`} className="allCategoriesLink"><Store size={15} /> Categorías</Link>
          {quickCategories.map(item => <Link key={item} href={`${storeUrl}/?categoria=${encodeURIComponent(item)}#market`}>{item}</Link>)}
          <Link href={`${getAppUrl("admin")}/dashboard/listings/new`} className="sellLink">Vender en Chopi <span aria-hidden="true">＋</span></Link>
        </div>
      </nav>
    </header>
  );
}
