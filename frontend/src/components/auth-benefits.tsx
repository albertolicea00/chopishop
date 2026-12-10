import { MapPin, MessageCircle, ShieldCheck, Store } from "lucide-react";

const benefits = [
  { icon: ShieldCheck, title: "Vendedores locales", detail: "Tiendas de toda Cuba" },
  { icon: MapPin, title: "Ofertas cerca de ti", detail: "Busca por provincia" },
  { icon: MessageCircle, title: "Trato directo", detail: "Habla con vendedores" },
  { icon: Store, title: "Tu tienda en Chopi", detail: "Gestiona tus anuncios" },
];

export default function AuthBenefits() {
  return <div className="authBenefits" aria-label="Ventajas de Chopi">
    {benefits.map(({ icon: Icon, title, detail }) => <div key={title}>
      <Icon aria-hidden="true" /><span><b>{title}</b><small>{detail}</small></span>
    </div>)}
  </div>;
}
