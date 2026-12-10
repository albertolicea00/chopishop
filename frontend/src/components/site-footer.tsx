import Link from "next/link";
import { Bookmark, Heart, MapPin, MessageCircle, Smartphone, Store, Wifi } from "lucide-react";

const footerGroups = [
  { title: "Compra en Chopi", links: [["Explorar ofertas", "/#market"], ["Buscar por categoría", "/#categorias"], ["Mis favoritos", "/favoritos"]] },
  { title: "Vende con Chopi", links: [["Publicar un anuncio", "/dashboard/listings/new"], ["Administrar mis anuncios", "/dashboard/listings"], ["Mi tienda", "/dashboard"]] },
  { title: "Tu cuenta y ayuda", links: [["Iniciar sesión", "/login"], ["Crear cuenta", "/registro"], ["Configuración", "/dashboard/settings"]] },
];

const appFeatures = [
  { icon: Heart, label: "Guarda tus anuncios favoritos" },
  { icon: Store, label: "Sigue tus tiendas preferidas" },
  { icon: MapPin, label: "Explora por provincia" },
  { icon: MessageCircle, label: "Contacta directamente" },
  { icon: Wifi, label: "Activa el ahorro de datos" },
  { icon: Bookmark, label: "Encuentra ofertas locales" },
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
        <section className="footerAppSection" aria-labelledby="footerAppTitle">
          <div className="footerAppInfo">
            <h2 id="footerAppTitle">Chopi en tu teléfono</h2>
            <p>Instala Chopi desde el navegador y accede desde tu pantalla de inicio.</p>
            <div className="footerInstallBadges">
              <div className="footerInstallBadge"><Smartphone /><span><small>ANDROID</small><b>Instala desde el navegador</b></span></div>
              <div className="footerInstallBadge"><Smartphone /><span><small>IPHONE</small><b>Añade a pantalla de inicio</b></span></div>
            </div>
          </div>
          <div className="footerAppFeatures">
            <h3>Compra y vende con Chopi</h3>
            <div>{appFeatures.map(({ icon: Icon, label }) => <span key={label}><Icon aria-hidden="true" />{label}</span>)}</div>
            <Link href="/#market">Descubre Chopi <span aria-hidden="true">→</span></Link>
          </div>
        </section>
        <section className="footerMarketplaceInfo" aria-label="Información sobre compras y pagos">
          <div><h3>Compra con información clara</h3><p>Revisa el perfil y los detalles de cada anuncio antes de contactar.</p></div>
          <div><h3>Pago y entrega</h3><p>Acuerda directamente con el vendedor el pago, la entrega y sus condiciones.</p></div>
          <div><h3>Conecta con Chopi</h3><p>Explora las tiendas y ofertas de tu comunidad.</p><Link href="/registro">Únete a Chopi <span aria-hidden="true">→</span></Link></div>
        </section>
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
