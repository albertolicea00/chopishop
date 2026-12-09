export const CURRENCIES = ["CUP", "USD", "MLC"] as const;
export type Currency = (typeof CURRENCIES)[number];
export const formatPrice = (amount: number, currency: Currency) => `${new Intl.NumberFormat("es-CU", { maximumFractionDigits: 2 }).format(amount)} ${currency}`;
