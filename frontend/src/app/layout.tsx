import type { Metadata, Viewport } from "next";
import ServiceWorkerRegister from "@/components/service-worker-register";
import SiteFooter from "@/components/site-footer";
import "./globals.css";

export const metadata: Metadata = {
  title: "Chopi — Compra y vende en Cuba",
  description: "Descubre ofertas locales y compra a tiendas de confianza en Cuba.",
  manifest: "/manifest.json",
};

export const viewport: Viewport = { themeColor: "#135238" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es">
      <body>
        <ServiceWorkerRegister />
        {children}
        <SiteFooter />
      </body>
    </html>
  );
}
