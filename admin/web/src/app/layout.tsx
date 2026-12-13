import type { Metadata, Viewport } from "next";
import SiteFooter from "@chopi/shared/components/site-footer";
import "@chopi/shared/globals.css";

export const metadata: Metadata = { title: "Chopi · Panel de vendedor", description: "Gestiona tu tienda en Chopi." };
export const viewport: Viewport = { themeColor: "#135238" };

export default function SellerAdminLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="es"><body>{children}<SiteFooter /></body></html>;
}
