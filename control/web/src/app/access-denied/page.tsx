import { getAppUrl } from "@chopi/shared/lib/app-urls";

export default function AccessDenied() {
  return <main className="shell formShell"><section className="card formCard"><h1>Acceso no autorizado</h1><p>Tu cuenta no tiene permiso para entrar al panel de control de Chopi.</p><a href={getAppUrl("store")}>Volver al mercado</a></section></main>;
}
