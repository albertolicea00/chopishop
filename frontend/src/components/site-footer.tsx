import Link from "next/link";

const footerGroups = [
  { title: "Compra en Chopi", links: [["Explorar ofertas", "/#market"], ["Buscar por categoría", "/#categorias"], ["Mis favoritos", "/favoritos"]] },
  { title: "Vende con Chopi", links: [["Publicar un anuncio", "/dashboard/listings/new"], ["Administrar mis anuncios", "/dashboard/listings"], ["Mi tienda", "/dashboard"]] },
  { title: "Tu cuenta y ayuda", links: [["Iniciar sesión", "/login"], ["Crear cuenta", "/registro"], ["Configuración", "/dashboard/settings"]] },
];

export default function SiteFooter() {
  return (
    <footer className="siteFooter">
      <div className="footerInner">
        <div className="footerTop">
          {footerGroups.map(group => (
            <nav className="footerGroup" key={group.title} aria-label={group.title}>
              <h2>{group.title}</h2>
              {group.links.map(([label, href]) => <Link href={href} key={label}>{label}</Link>)}
            </nav>
          ))}
          <div className="footerSellerPanel">
            <img src="/branding/chopi-mascot.svg" alt="" />
            <div><h2>Tu próximo cliente está en Cuba.</h2><p>Abre tu espacio en Chopi y muestra tus productos.</p>
              <Link href="/dashboard/listings/new">Empieza a vender <span aria-hidden="true">→</span></Link></div>
          </div>
        </div>
        <div className="footerBenefits"><span>Compra local</span><i /><span>Trato directo</span><i /><span>Vendedores de toda Cuba</span><i /><span>Marketplace hecho para Cuba</span></div>
        <div className="footerBottom">
          <Link className="footerWordmark" href="/">CHOPI<span>SHOP</span></Link>
          <span>© {new Date().getFullYear()} ChopiShop · Todos los derechos reservados</span>
          <Link href="/registro">Únete a la comunidad <span aria-hidden="true">→</span></Link>
        </div>
      </div>
    </footer>
  );
}
