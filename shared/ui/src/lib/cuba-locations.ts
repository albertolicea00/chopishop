import { CUBA_LOCATIONS, PROVINCES, type Municipality, type Province } from "../../../constants/cuba-locations";

export { CUBA_LOCATIONS, PROVINCES };
export type { Municipality, Province };
export type ProvinceFilter = Province | "Toda Cuba";

export function normalizeProvinceFilter(value: unknown): ProvinceFilter {
  return value === "Toda Cuba" || (typeof value === "string" && PROVINCES.includes(value as Province))
    ? value as ProvinceFilter
    : "Toda Cuba";
}

