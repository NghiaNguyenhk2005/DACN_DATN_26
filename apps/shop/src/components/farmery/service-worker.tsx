"use client";

import { useEffect } from "react";

/** Đăng ký service worker để ứng dụng cài được và có trang báo khi mất mạng (NFR7.3). */
export function ServiceWorker() {
  useEffect(() => {
    if ("serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(() => undefined);
  }, []);
  return null;
}
