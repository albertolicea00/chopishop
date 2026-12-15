export function getListingLimitErrorMessage(error: unknown, fallback: string) {
  const message = error instanceof Error ? error.message : "";
  if (message.includes("listing_daily_limit_reached")) {
    return "Alcanzaste el límite diario de publicaciones. Inténtalo mañana.";
  }
  if (message.includes("listing_active_limit_reached")) {
    return "Alcanzaste el límite de anuncios activos. Pausa o elimina alguno antes de publicar otro.";
  }
  return fallback;
}
