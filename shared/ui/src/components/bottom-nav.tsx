"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { getAppUrl, type ChopiApp } from "@chopi/shared/lib/app-urls";

const app = (process.env.NEXT_PUBLIC_CHOPI_APP ?? "store") as ChopiApp;

export default function BottomNav() {
  const path = usePathname();
  const storeUrl = getAppUrl("store");
  const adminUrl = getAppUrl("admin");
  const controlUrl = getAppUrl("control");
  const links = app === "control" && path.startsWith("/platform")
    ? [["⌂", "Configuración", `${controlUrl}/platform/config`], ["▣", "Mercado", storeUrl]]
    : app === "admin"
    ? [["⌂", "Panel", `${adminUrl}/dashboard`], ["▦", "Anuncios", `${adminUrl}/dashboard/listings`], ["＋", "Publicar", `${adminUrl}/dashboard/listings/new`], ["⚙", "Tienda", `${adminUrl}/dashboard/settings`]]
    : app === "control"
      ? [["⌂", "Control", `${controlUrl}/admin`], ["⇧", "Importar", `${controlUrl}/admin/importar`], ["▣", "Mercado", storeUrl]]
      : [["⌂", "Feed", `${storeUrl}/`], ["⌕", "Buscar", `${storeUrl}/?buscar=1`], ["＋", "Publicar", `${adminUrl}/dashboard/listings/new`], ["♡", "Guardados", `${storeUrl}/favoritos`], ["◉", "Mi tienda", `${adminUrl}/dashboard`]];

  return <nav className="nav">{links.map(([icon, label, url]) => {
    const active = new URL(url).pathname === path;
    return <Link className={active ? "navActive" : ""} href={url} key={url} onClick={label === "Buscar" && app === "store" && path === "/" ? () => window.dispatchEvent(new Event("chopi-focus-search")) : undefined}><b>{icon}</b><span>{label}</span></Link>;
  })}</nav>;
}
