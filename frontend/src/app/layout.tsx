import type { Metadata } from "next";
import "./globals.css";
import ServiceWorkerRegister from "@/components/service-worker-register";
export const metadata: Metadata = { title: "Chopi — Compra y vende en Cuba", description: "Descubre ofertas locales y compra a tiendas de confianza en Cuba.", manifest: "/manifest.json", themeColor: "#135238" };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) { return <html lang="es"><body><ServiceWorkerRegister/>{children}</body></html>; }
