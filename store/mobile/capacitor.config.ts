import "dotenv/config";
import type { CapacitorConfig } from "@capacitor/cli";

const remoteUrl = process.env.CAPACITOR_SERVER_URL;
const allowedHosts = ["chopishop.vercel.app", "chopishop-admin.vercel.app", "chopishop-console.vercel.app"];

const config: CapacitorConfig = {
  appId: "com.chopishop.marketplace",
  appName: "Chopi",
  webDir: "www",
  backgroundColor: "#f6f8f7",
  loggingBehavior: "none",
  ...(remoteUrl
    ? { server: { url: remoteUrl, cleartext: false, allowNavigation: allowedHosts } }
    : {}),
};

export default config;
