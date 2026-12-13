import type { Metadata, Viewport } from "next";
import SiteFooter from "@chopi/shared/components/site-footer";
import "@chopi/shared/globals.css";

export const metadata: Metadata = { title: "Chopi · Control de tienda", description: "Administra la operación de Chopi." };
export const viewport: Viewport = { themeColor: "#135238" };

export default function StoreControlLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="es"><body>{children}<SiteFooter /></body></html>;
}
