"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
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
    supabase.auth.getUser().then(({ data }) => setSignedIn(Boolean(data.user)));
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => setSignedIn(Boolean(session?.user)));
    return () => subscription.unsubscribe();
  }, []);

  function chooseProvince(value: string) {
    setProvince(value);
    window.dispatchEvent(new CustomEvent("chopi-province", { detail: value }));
  }

  async function signOut() {
    await createClient().auth.signOut();
    setSignedIn(false);
    window.location.assign("/");
  }

  return (
    <header className="top">
      <div className="topMain shell">
        <Link className="brand" href="/" aria-label="ChopiShop, inicio">
          <img className="logoImg" src="/branding/logo.svg" alt="ChopiShop" />
        </Link>
        <form action="/" className="searchForm" role="search">
          <input className="search" name="q" placeholder="¿Qué estás buscando?" aria-label="Buscar anuncios" />
          <button aria-label="Buscar">⌕</button>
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
        }}>{saving ? "◉ Ahorro" : "◉ Datos"}</button>
        {signedIn
          ? <button type="button" className="authLink" onClick={() => void signOut()}>Salir</button>
          : <Link className="authLink" href="/login">Entrar</Link>}
      </div>
      <nav className="topCategories" aria-label="Categorías populares">
        <div className="topCategoriesInner">
          <Link href="/#market">Todo</Link>
          {quickCategories.map(item => <Link key={item} href={`/?categoria=${encodeURIComponent(item)}#market`}>{item}</Link>)}
          <Link href="/dashboard/listings/new" className="sellLink">Publicar anuncio <span aria-hidden="true">＋</span></Link>
        </div>
      </nav>
    </header>
  );
}
