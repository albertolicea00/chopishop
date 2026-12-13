"use client";

import { useEffect } from "react";
import { Capacitor } from "@capacitor/core";

export default function ServiceWorkerRegister() {
  useEffect(() => {
    if (Capacitor.isNativePlatform() || !("serviceWorker" in navigator)) return;
    void navigator.serviceWorker.register("/sw.js").catch(() => undefined);
  }, []);

  return null;
}
