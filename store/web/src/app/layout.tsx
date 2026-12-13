import type { Metadata, Viewport } from "next";
import ServiceWorkerRegister from "@chopi/shared/components/service-worker-register";
import SiteFooter from "@chopi/shared/components/site-footer";
import NativeAppBridge from "@/components/native-app-bridge";
import "@chopi/shared/globals.css";

export const metadata: Metadata = {
  title: "Chopi — Compra y vende en Cuba",
  description: "Descubre ofertas locales y compra a tiendas de confianza en Cuba.",
  manifest: "/manifest.json",
};

export const viewport: Viewport = { themeColor: "#135238" };

export default function StoreLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="es"><body><ServiceWorkerRegister /><NativeAppBridge />{children}<SiteFooter /></body></html>;
}
