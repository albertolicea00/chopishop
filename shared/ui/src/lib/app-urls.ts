export type ChopiApp = "store" | "admin" | "control";

const productionUrls: Record<ChopiApp, string> = {
  store: "https://chopishop.vercel.app",
  admin: "https://chopishop-admin.vercel.app",
  control: "https://chopishop-console.vercel.app",
};

const developmentPorts: Record<ChopiApp, number> = { store: 3000, admin: 3001, control: 3002 };

export function getAppUrl(app: ChopiApp): string {
  const configuredUrl = app === "store"
    ? process.env.NEXT_PUBLIC_STORE_URL
    : app === "admin"
      ? process.env.NEXT_PUBLIC_ADMIN_URL
      : process.env.NEXT_PUBLIC_CONTROL_URL;

  if (configuredUrl) return configuredUrl.replace(/\/$/, "");
  if (process.env.NODE_ENV === "development") return `http://localhost:${developmentPorts[app]}`;
  return productionUrls[app];
}
