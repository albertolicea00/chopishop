import Link from "next/link";

const footerGroups = [
  { title: "Compra", links: [["Explorar anuncios", "/#market"], ["Categorías", "/#categorias"], ["Favoritos", "/favoritos"]] },
  { title: "Vende en Chopi", links: [["Publicar anuncio", "/dashboard/listings/new"], ["Mi tienda", "/dashboard"], ["Gestiona tus anuncios", "/dashboard/listings"]] },
  { title: "Tu cuenta", links: [["Iniciar sesión", "/login"], ["Crear cuenta", "/registro"], ["Configuración", "/dashboard/settings"]] },
];

export default function SiteFooter() {
  return (
    <footer className="siteFooter">
      <div className="footerInner">
        <div className="footerTop">
          <div className="footerBrandBlock">
            <Link className="footerBrand" href="/">
              <img src="/branding/logo.svg" alt="ChopiShop" />
            </Link>
            <p>Compra y vende cerca de ti, en toda Cuba.</p>
            <Link className="footerCta" href="/dashboard/listings/new">Publica tu primer anuncio <span aria-hidden="true">→</span></Link>
          </div>
          {footerGroups.map(group => (
            <nav className="footerGroup" key={group.title} aria-label={group.title}>
              <h2>{group.title}</h2>
              {group.links.map(([label, href]) => <Link href={href} key={label}>{label}</Link>)}
            </nav>
          ))}
        </div>
        <div className="footerBottom">
          <span>© {new Date().getFullYear()} ChopiShop · Hecho para Cuba</span>
          <div><Link href="/">Compra local</Link><span aria-hidden="true">·</span><Link href="/registro">Únete a la comunidad</Link></div>
        </div>
      </div>
    </footer>
  );
}
