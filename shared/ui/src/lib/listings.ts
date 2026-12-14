import { createClient } from "@chopi/shared/lib/supabase/client";
import type { Product } from "@chopi/shared/lib/product";

type ListingRow = {
  id: string; title: string; description: string | null; price: number; currency: "CUP" | "USD";
  is_negotiable: boolean; condition: string; province: string; municipality: string;
  delivery_available: boolean; images: { thumb_url: string; full_url: string }[];
  stock: number; status: Product["status"]; views_count: number; whatsapp_clicks: number;
  favorites_count: number; seller_id: string | null; imported_seller_id: string | null; is_seeded: boolean;
  profiles: { username: string; display_name: string; avatar_url: string | null; whatsapp: string | null; telegram: string | null; phone: string | null; rating_avg: number; reviews_count: number; is_verified: boolean } | null;
  imported_sellers: { slug: string; display_name: string; avatar_url: string | null; whatsapp: string | null; telegram: string | null; phone: string | null } | null;
  categories: { name: string; icon: string | null } | null;
};

const listingSelect = "id,title,description,price,currency,is_negotiable,condition,province,municipality,delivery_available,images,stock,status,views_count,whatsapp_clicks,favorites_count,seller_id,imported_seller_id,is_seeded,profiles!listings_seller_id_fkey(username,display_name,avatar_url,whatsapp,telegram,phone,rating_avg,reviews_count,is_verified),imported_sellers!listings_imported_seller_id_fkey(slug,display_name,avatar_url,whatsapp,telegram,phone),categories(name,icon)";
export const STOREFRONT_PAGE_SIZE = 24;
export const REVIEW_PAGE_SIZE = 20;
export const INVENTORY_PAGE_SIZE = 50;

export type ListingPage = { products: Product[]; total: number; hasMore: boolean };

export function mapListing(row: ListingRow): Product {
  const seller = row.profiles ?? row.imported_sellers;
  return {
    id: row.id, title: row.title, description: row.description ?? "", price: Number(row.price), currency: row.currency,
    location: row.municipality, province: row.province, seller: row.profiles?.username ?? row.imported_sellers?.slug ?? "chopi", sellerId: row.seller_id ?? undefined, sellerSlug: row.imported_sellers?.slug, isSeeded: row.is_seeded,
    sellerAvatar: seller?.avatar_url ?? undefined, sellerDisplayName: seller?.display_name,
    sellerRating: row.profiles?.rating_avg, sellerReviewsCount: row.profiles?.reviews_count,
    isVerified: row.profiles?.is_verified ?? false,
    icon: row.categories?.icon ?? "📦", category: row.categories?.name ?? "Otros", condition: row.condition === "new" ? "Nuevo" : row.condition === "like_new" ? "Como nuevo" : "De uso",
    stock: row.stock, status: row.status, views: row.views_count, leads: row.whatsapp_clicks,
    favorites: row.favorites_count, negotiable: row.is_negotiable, delivery: row.delivery_available,
    phone: seller?.phone ?? seller?.whatsapp ?? "", telegram: seller?.telegram ?? undefined,
    photos: row.images.map(image => image.thumb_url), fullPhotos: row.images.map(image => image.full_url),
  };
}

export async function getActiveListings(offset = 0, pageSize = 24): Promise<Product[]> {
  const supabase = createClient();
  const { data, error } = await supabase.from("listings")
    .select(listingSelect)
    .eq("status", "active").order("bumped_at", { ascending: false }).order("id", { ascending: false }).range(offset, offset + pageSize - 1);
  if (error) throw error;
  return ((data ?? []) as unknown as ListingRow[]).map(mapListing);
}

export async function getSellerListings(sellerId: string): Promise<Product[]> {
  const { data, error } = await createClient().from("listings")
    .select(listingSelect)
    .eq("seller_id", sellerId)
    .order("created_at", { ascending: false }).order("id", { ascending: false });
  if (error) throw error;
  return ((data ?? []) as unknown as ListingRow[]).map(mapListing);
}

export async function getSellerInventoryPage(sellerId: string, offset = 0, pageSize = INVENTORY_PAGE_SIZE): Promise<ListingPage> {
  const { data, error, count } = await createClient().from("listings")
    .select(listingSelect, { count: "exact" })
    .eq("seller_id", sellerId)
    .order("created_at", { ascending: false }).order("id", { ascending: false })
    .range(offset, offset + pageSize - 1);
  if (error) throw error;
  const products = ((data ?? []) as unknown as ListingRow[]).map(mapListing);
  const total = count ?? products.length;
  return { products, total, hasMore: offset + products.length < total };
}

export async function getSellerListingPage(sellerId: string, offset = 0, pageSize = STOREFRONT_PAGE_SIZE): Promise<ListingPage> {
  const { data, error, count } = await createClient().from("listings")
    .select(listingSelect, { count: "exact" })
    .eq("seller_id", sellerId).in("status", ["active", "sold"])
    .order("created_at", { ascending: false }).order("id", { ascending: false })
    .range(offset, offset + pageSize - 1);
  if (error) throw error;
  const products = ((data ?? []) as unknown as ListingRow[]).map(mapListing);
  const total = count ?? products.length;
  return { products, total, hasMore: offset + products.length < total };
}

export async function getImportedSellerListings(importedSellerId: string, offset = 0, pageSize = STOREFRONT_PAGE_SIZE): Promise<ListingPage> {
  const { data, error, count } = await createClient().from("listings")
    .select(listingSelect, { count: "exact" })
    .eq("imported_seller_id", importedSellerId)
    .in("status", ["active", "sold"])
    .order("created_at", { ascending: false }).order("id", { ascending: false })
    .range(offset, offset + pageSize - 1);
  if (error) throw error;
  const products = ((data ?? []) as unknown as ListingRow[]).map(mapListing);
  const total = count ?? products.length;
  return { products, total, hasMore: offset + products.length < total };
}

export async function getListingById(listingId: string): Promise<Product | null> {
  const supabase = createClient();
  const { data, error } = await supabase.from("listings")
    .select(listingSelect)
    .eq("id", listingId).maybeSingle();
  if (error) throw error;
  return data ? mapListing(data as unknown as ListingRow) : null;
}

export async function getListingsByIds(listingIds: string[]): Promise<Product[]> {
  if (!listingIds.length) return [];
  const { data, error } = await createClient().from("listings")
    .select(listingSelect)
    .in("id", listingIds);
  if (error) throw error;
  const products = ((data ?? []) as unknown as ListingRow[]).map(mapListing);
  const productById = new Map(products.map(product => [product.id, product]));
  return listingIds.map(id => productById.get(id)).filter((product): product is Product => Boolean(product));
}

export async function getCurrentUserId(): Promise<string | null> {
  const { data } = await createClient().auth.getUser();
  return data.user?.id ?? null;
}
