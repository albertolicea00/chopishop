"use client";

import Link from "next/link";
import { useState, type ChangeEvent, type FormEvent } from "react";
import { z } from "zod";
import Topbar from "@chopi/shared/components/topbar";
import BottomNav from "@chopi/shared/components/bottom-nav";
import { CUBA_LOCATIONS } from "@chopi/shared/lib/cuba-locations";
import { createClient } from "@chopi/shared/lib/supabase/client";

const webUrl = z.string().url().refine(value => {
  const protocol = new URL(value).protocol;
  return protocol === "https:";
}, "Usa una URL HTTPS.");

const sellerSchema = z.object({
  slug: z.string().regex(/^[a-z0-9_]{3,40}$/),
  display_name: z.string().trim().min(1).max(80),
  bio: z.string().max(500).optional(),
  province: z.string().optional(),
  municipality: z.string().optional(),
  whatsapp: z.string().max(40).optional(),
  telegram: z.string().max(40).optional(),
  phone: z.string().max(40).optional(),
  avatar_url: webUrl.optional(),
  cover_url: webUrl.optional(),
}).superRefine((seller, context) => {
  if (seller.province && !Object.prototype.hasOwnProperty.call(CUBA_LOCATIONS, seller.province)) {
    context.addIssue({ code: z.ZodIssueCode.custom, path: ["province"], message: "Provincia no reconocida." });
    return;
  }
  if (seller.municipality) {
    const municipalities = seller.province
      ? CUBA_LOCATIONS[seller.province as keyof typeof CUBA_LOCATIONS]
      : undefined;
    if (!municipalities?.some(municipality => municipality === seller.municipality)) {
      context.addIssue({ code: z.ZodIssueCode.custom, path: ["municipality"], message: "Indica un municipio de la provincia elegida." });
    }
  }
});

const importedListingSchema = z.object({
  source_ref: z.string().trim().min(1).max(500),
  seller: sellerSchema,
  category_slug: z.string().min(1).max(60),
  title: z.string().trim().min(4).max(90),
  description: z.string().max(4000).default(""),
  price: z.number().finite().min(0),
  currency: z.enum(["CUP", "USD"]),
  condition: z.enum(["new", "like_new", "used"]),
  province: z.string(),
  municipality: z.string(),
  delivery_available: z.boolean().default(false),
  is_negotiable: z.boolean().default(false),
  stock: z.number().int().min(0).default(1),
  status: z.enum(["active", "sold"]).default("active"),
  images: z.array(z.object({ thumb_url: webUrl, full_url: webUrl })).max(5).default([]),
}).refine(listing => {
  const municipalities = CUBA_LOCATIONS[listing.province as keyof typeof CUBA_LOCATIONS];
  return Boolean(municipalities?.some(municipality => municipality === listing.municipality));
}, { message: "La provincia y el municipio no coinciden.", path: ["municipality"] });

const importBatchSchema = z.array(importedListingSchema).min(1).max(200).refine(listings =>
  new Set(listings.map(listing => listing.source_ref)).size === listings.length,
{ message: "Cada source_ref debe aparecer una sola vez en el lote." });
const template = `[
  {
    "source_ref": "marketplace-origen:anuncio-123",
    "seller": {
      "slug": "tienda_ejemplo",
      "display_name": "Tienda Ejemplo",
      "province": "La Habana",
      "municipality": "Playa",
      "whatsapp": "+5355550101"
    },
    "category_slug": "telefonos-tablets",
    "title": "Teléfono de ejemplo",
    "description": "Descripción original del anuncio",
    "price": 250,
    "currency": "USD",
    "condition": "used",
    "province": "La Habana",
    "municipality": "Playa",
    "delivery_available": false,
    "is_negotiable": true,
    "stock": 1,
    "status": "active",
    "images": []
  }
]`;

export default function ImportListings() {
  const [json, setJson] = useState("");
  const [importing, setImporting] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function loadFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (file.size > 2_000_000) {
      setError("El archivo supera el límite de 2 MB.");
      return;
    }
    try {
      setJson(await file.text());
      setError("");
      setMessage("");
    } catch {
      setError("No pudimos leer ese archivo JSON.");
    }
  }

  async function importBatch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setImporting(true);
    setMessage("");
    setError("");

    let raw: unknown;
    try {
      raw = JSON.parse(json);
    } catch {
      setError("El contenido no es JSON válido.");
      setImporting(false);
      return;
    }
    const parsed = importBatchSchema.safeParse(raw);
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      setError(`Revisa el anuncio ${Number(issue.path[0] ?? 0) + 1}: ${issue.message}`);
      setImporting(false);
      return;
    }

    const sellerProfiles = new Map<string, string>();
    for (const listing of parsed.data) {
      const seller = listing.seller;
      const fingerprint = [seller.display_name, seller.bio, seller.province, seller.municipality, seller.whatsapp, seller.telegram, seller.phone, seller.avatar_url, seller.cover_url].join("\u0000");
      const existing = sellerProfiles.get(seller.slug);
      if (existing && existing !== fingerprint) {
        setError(`El vendedor “${seller.slug}” tiene datos diferentes en el mismo lote. Usa un solo perfil por slug.`);
        setImporting(false);
        return;
      }
      sellerProfiles.set(seller.slug, fingerprint);
    }

    const supabase = createClient();
    let categories: { id: number; slug: string }[] | null;
    let categoryError: Error | null;
    try {
      const result = await supabase.from("categories").select("id,slug");
      categories = result.data;
      categoryError = result.error;
    } catch {
      setError("No pudimos consultar las categorías. Inténtalo otra vez.");
      setImporting(false);
      return;
    }
    if (categoryError) {
      setError("No pudimos consultar las categorías. Inténtalo otra vez.");
      setImporting(false);
      return;
    }
    const categoryIds = new Map((categories ?? []).map(category => [category.slug, category.id]));
    const missingCategory = parsed.data.find(listing => !categoryIds.has(listing.category_slug));
    if (missingCategory) {
      setError(`No existe la categoría “${missingCategory.category_slug}”. Crea esa categoría antes de importar.`);
      setImporting(false);
      return;
    }

    const sellerIds = new Map<string, string>();
    let completed = 0;
    try {
      for (const listing of parsed.data) {
        let sellerId = sellerIds.get(listing.seller.slug);
        if (!sellerId) {
          const { data, error: sellerError } = await supabase.from("imported_sellers")
            .upsert(listing.seller, { onConflict: "slug" })
            .select("id")
            .single();
          if (sellerError || !data) throw sellerError ?? new Error("No se pudo guardar el vendedor importado.");
          sellerId = data.id;
          sellerIds.set(listing.seller.slug, data.id);
        }
        if (!sellerId) throw new Error("No se pudo resolver el vendedor importado.");

        const { error: listingError } = await supabase.from("listings").upsert({
          source_ref: listing.source_ref,
          is_seeded: true,
          seller_id: null,
          imported_seller_id: sellerId,
          category_id: categoryIds.get(listing.category_slug),
          title: listing.title,
          description: listing.description,
          price: listing.price,
          currency: listing.currency,
          condition: listing.condition,
          province: listing.province,
          municipality: listing.municipality,
          delivery_available: listing.delivery_available,
          is_negotiable: listing.is_negotiable,
          stock: listing.stock,
          status: listing.status,
          images: listing.images,
        }, { onConflict: "source_ref" });
        if (listingError) throw listingError;
        completed += 1;
      }
      setMessage(`Se importaron o actualizaron ${completed} publicaciones. Puedes repetir el mismo archivo sin duplicarlas.`);
    } catch {
      setError(`Se importaron ${completed} de ${parsed.data.length} publicaciones antes del error. Corrige el problema y vuelve a importar el mismo archivo; las referencias de origen evitan duplicados.`);
    } finally {
      setImporting(false);
    }
  }

  return <>
    <Topbar />
    <main className="shell formShell">
      <Link href="/admin">← Moderación</Link>
      <span className="eyebrow">CONTENIDO DE ARRANQUE</span>
      <h1>Importa publicaciones temporales</h1>
      <p className="muted">Usa perfiles de vendedor solo para mostrar las publicaciones. No se crean cuentas de acceso. Cada anuncio queda marcado para poder retirarlo cuando se cumpla el objetivo de usuarios activos.</p>
      <form className="card formCard" onSubmit={event => void importBatch(event)}>
        <label>Archivo JSON<input type="file" accept="application/json,.json" onChange={event => void loadFile(event)} /></label>
        <label>Publicaciones en formato JSON<textarea required rows={18} maxLength={2_000_000} value={json} onChange={event => setJson(event.target.value)} placeholder={template} /></label>
        <small>Hasta 200 anuncios por lote. `source_ref` debe identificar de forma estable el anuncio original. Las imágenes aceptan URL HTTP o HTTPS.</small>
        {error && <p className="formError" role="alert">{error}</p>}
        {message && <p role="status">{message}</p>}
        <button className="lime full" disabled={importing || !json.trim()}>{importing ? "Importando…" : "Importar lote"}</button>
      </form>
      <section className="section card pad"><h2>Formato esperado</h2><pre style={{ overflowX: "auto", whiteSpace: "pre-wrap" }}>{template}</pre></section>
    </main>
    <BottomNav />
  </>;
}
