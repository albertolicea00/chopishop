"use client";

import { useEffect, useState } from "react";

const DATA_SAVER_KEY = "chopi_data_saver";

function readPreference() {
  try {
    return localStorage.getItem(DATA_SAVER_KEY) === "true";
  } catch {
    return false;
  }
}

export function useDataSaver() {
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    const update = (event?: Event) => {
      const detail = (event as CustomEvent<boolean> | undefined)?.detail;
      setEnabled(typeof detail === "boolean" ? detail : readPreference());
    };
    update();
    window.addEventListener("chopi-data-saver", update);
    window.addEventListener("storage", update);
    return () => {
      window.removeEventListener("chopi-data-saver", update);
      window.removeEventListener("storage", update);
    };
  }, []);

  return enabled;
}
