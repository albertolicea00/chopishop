import { createClient } from "@/lib/supabase/client";
import type { Product } from "@/lib/product";

type ListingRow = {
  id: string; title: string; description: string | null; price: number; currency: "CUP" | "USD";
  is_negotiable: boolean; condition: string; province: string; municipality: string;
  delivery_available: boolean; images: { thumb_url: string; full_url: string }[];
  stock: number; status: Product["status"]; views_count: number; whatsapp_clicks: number;
  favorites_count: number; seller_id: string;
  profiles: { username: string; display_name: string; avatar_url: string | null; whatsapp: string | null; telegram: string | null; phone: string | null; rating_avg: number; reviews_count: number; is_verified: boolean };
  categories: { name: string; icon: string | null } | null;
};

export function mapListing(row: ListingRow): Product {
  return {
    id: row.id, title: row.title, description: row.description ?? "", price: Number(row.price), currency: row.currency,
    location: row.municipality, province: row.province, seller: row.profiles.username, sellerId: row.seller_id, sellerAvatar: row.profiles.avatar_url ?? undefined, sellerDisplayName: row.profiles.display_name, sellerRating: row.profiles.rating_avg, sellerReviewsCount: row.profiles.reviews_count, isVerified: row.profiles.is_verified,
    icon: row.categories?.icon ?? "📦", category: row.categories?.name ?? "Otros", condition: row.condition === "new" ? "Nuevo" : row.condition === "like_new" ? "Como nuevo" : "De uso",
    stock: row.stock, status: row.status, views: row.views_count, leads: row.whatsapp_clicks,
    favorites: row.favorites_count, negotiable: row.is_negotiable, delivery: row.delivery_available,
    phone: row.profiles.phone ?? row.profiles.whatsapp ?? "", telegram: row.profiles.telegram ?? undefined,
    photos: row.images.map(image => image.thumb_url), fullPhotos: row.images.map(image => image.full_url),
  };
}

export async function getActiveListings(offset = 0, pageSize = 24): Promise<Product[]> {
  const supabase = createClient();
  const { data, error } = await supabase.from("listings")
    .select("*, profiles!listings_seller_id_fkey(username,display_name,avatar_url,whatsapp,telegram,phone,rating_avg,reviews_count,is_verified), categories(name,icon)")
    .eq("status", "active").order("bumped_at", { ascending: false }).range(offset, offset + pageSize - 1);
  if (error) throw error;
  return ((data ?? []) as unknown as ListingRow[]).map(mapListing);
}

export async function getSellerListings(sellerId: string): Promise<Product[]> {
  const { data, error } = await createClient().from("listings")
    .select("*, profiles!listings_seller_id_fkey(username,display_name,avatar_url,whatsapp,telegram,phone,rating_avg,reviews_count,is_verified), categories(name,icon)")
    .eq("seller_id", sellerId).order("created_at", { ascending: false });
  if (error) throw error;
  return ((data ?? []) as unknown as ListingRow[]).map(mapListing);
}

export async function getListingById(listingId: string): Promise<Product | null> {
  const supabase = createClient();
  const { data, error } = await supabase.from("listings")
    .select("*, profiles!listings_seller_id_fkey(username,display_name,avatar_url,whatsapp,telegram,phone,rating_avg,reviews_count,is_verified), categories(name,icon)")
    .eq("id", listingId).maybeSingle();
  if (error) throw error;
  return data ? mapListing(data as unknown as ListingRow) : null;
}

export async function getCurrentUserId(): Promise<string | null> {
  const { data } = await createClient().auth.getUser();
  return data.user?.id ?? null;
}
