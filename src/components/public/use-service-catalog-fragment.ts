"use client";

import { useSyncExternalStore } from "react";

function subscribe(listener: () => void) {
  window.addEventListener("hashchange", listener);
  window.addEventListener("popstate", listener);
  return () => {
    window.removeEventListener("hashchange", listener);
    window.removeEventListener("popstate", listener);
  };
}

const getSnapshot = () => window.location.hash.slice(1);
const getServerSnapshot = () => "";

export function useServiceCatalogFragment() {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
