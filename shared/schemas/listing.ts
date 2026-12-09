export type Currency = "CUP" | "USD" | "MLC";
export type ListingCondition = "new" | "like_new" | "used";
export type ListingStatus = "active" | "paused" | "sold" | "archived";
export interface ListingInput { title: string; description?: string; price: number; currency: Currency; province: string; municipality: string; categoryId?: number; condition: ListingCondition; deliveryAvailable: boolean; }
export function validateListing(value: ListingInput): string[] {
  const errors: string[] = [];
  if (value.title.trim().length < 4) errors.push("El título debe tener al menos 4 caracteres.");
  if (!Number.isFinite(value.price) || value.price < 0) errors.push("El precio debe ser válido.");
  if (!value.province || !value.municipality) errors.push("Indica provincia y municipio.");
  return errors;
}
