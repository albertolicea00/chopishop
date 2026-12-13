export function money(price: number, currency: string): string {
  return `${new Intl.NumberFormat("es-CU").format(price)} ${currency}`;
}
