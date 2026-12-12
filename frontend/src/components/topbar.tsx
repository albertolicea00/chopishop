"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Heart, Search, Store, UserRound } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { PROVINCES } from "@/lib/cuba-locations";

const quickCategories = ["Teléfonos y Tablets", "Computación", "Ropa y Calzado", "Hogar y Muebles", "Electrodomésticos", "Vehículos y Piezas"];

export default function Topbar() {
  const [saving, setSaving] = useState(false);
  const [signedIn, setSignedIn] = useState(false);
  const [province, setProvince] = useState("Toda Cuba");

  useEffect(() => {
    const supabase = createClient();
    setSaving(localStorage.getItem("chopi_data_saver") === "true");
    setProvince(localStorage.getItem("chopi_province") || "Toda Cuba");
    supabase.auth.getUser().then(({ data }) => setSignedIn(Boolean(data.user)));
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => setSignedIn(Boolean(session?.user)));
    const onProvince = (event: Event) => setProvince((event as CustomEvent<string>).detail);
    window.addEventListener("chopi-province", onProvince);
    return () => {
      subscription.unsubscribe();
      window.removeEventListener("chopi-province", onProvince);
    };
  }, []);

  function chooseProvince(value: string) {
    setProvince(value);
    localStorage.setItem("chopi_province", value);
    window.dispatchEvent(new CustomEvent("chopi-province", { detail: value }));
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
        <Link className="brand" href="/" aria-label="ChopiShop, inicio">
          <span className="brandWordmark">CHOPI<span>SHOP</span></span>
        </Link>
        <form action="/" className="searchForm" role="search">
          <input className="search" name="q" placeholder="¿Qué estás buscando?" aria-label="Buscar anuncios" />
          <button aria-label="Buscar"><Search size={19} strokeWidth={2.5} /></button>
        </form>
        <select aria-label="Provincia" className="chip province" value={province} onChange={event => chooseProvince(event.target.value)}>
          <option>Toda Cuba</option>
          {PROVINCES.map(item => <option key={item}>{item}</option>)}
        </select>
        <button type="button" className={`toggle dataToggle ${saving ? "saving" : ""}`} onClick={() => {
          const next = !saving;
          setSaving(next);
          localStorage.setItem("chopi_data_saver", String(next));
          window.dispatchEvent(new Event("chopi-data-saver"));
        }}>{saving ? "Ahorro" : "Datos"}</button>
        <Link className="headerIconLink" href="/favoritos" aria-label="Favoritos"><Heart size={21} /><span>Favoritos</span></Link>
        {signedIn
          ? <button type="button" className="authLink headerIconLink" onClick={() => void signOut()}><UserRound size={21} /><span>Salir</span></button>
          : <Link className="authLink headerIconLink" href="/login"><UserRound size={21} /><span>Entrar</span></Link>}
      </div>
      <nav className="topCategories" aria-label="Categorías populares">
        <div className="topCategoriesInner">
          <Link href="/#market" className="allCategoriesLink"><Store size={15} /> Categorías</Link>
          {quickCategories.map(item => <Link key={item} href={`/?categoria=${encodeURIComponent(item)}#market`}>{item}</Link>)}
          <Link href="/dashboard/listings/new" className="sellLink">Vender en Chopi <span aria-hidden="true">＋</span></Link>
        </div>
      </nav>
    </header>
  );
}
