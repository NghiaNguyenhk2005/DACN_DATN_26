"use client";

import { Suspense, useEffect, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";

/** Chờ một nhịp mới hiện để chuyển trang nhanh không nháy vạch. */
const SHOW_AFTER_MS = 150;
/** Phòng khi điều hướng bị hủy: vạch tự tắt. */
const GIVE_UP_MS = 15_000;

/** Cú bấm rời trang gần nhất. Ghi ngay khi tệp này được nạp vì khách có thể bấm trước khi trang hydrate xong. */
let lastLeave: { from: string; at: number } | null = null;
let notify: (() => void) | null = null;
const currentUrl = () => location.pathname + location.search;

function recordLeave(e: MouseEvent) {
  const link = (e.target as Element).closest?.("a[href]") as HTMLAnchorElement | null;
  if (!link || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || link.target === "_blank") return;
  const to = new URL(link.href, location.href);
  if (to.origin !== location.origin || to.pathname + to.search === currentUrl()) return;
  lastLeave = { from: currentUrl(), at: performance.now() };
  notify?.();
}
if (typeof document !== "undefined") document.addEventListener("click", recordLeave, true);

/** Vạch chạy ở mép trên khi đang chờ trang kế tiếp, cho các trang không có khung chờ (`loading.tsx`). */
export function NavigationProgress() {
  return (
    <Suspense>
      <Bar />
    </Suspense>
  );
}

function Bar() {
  const here = `${usePathname()}?${useSearchParams()}`;
  const [leaving, setLeaving] = useState<string | null>(null);

  useEffect(() => {
    let show: ReturnType<typeof setTimeout> | undefined;
    let giveUp: ReturnType<typeof setTimeout> | undefined;
    const start = () => {
      if (!lastLeave) return;
      clearTimeout(show);
      clearTimeout(giveUp);
      const waited = performance.now() - lastLeave.at;
      show = setTimeout(() => setLeaving(here), Math.max(0, SHOW_AFTER_MS - waited));
      giveUp = setTimeout(() => {
        lastLeave = null;
        setLeaving(null);
      }, GIVE_UP_MS);
    };
    if (lastLeave && lastLeave.from !== currentUrl()) lastLeave = null;
    start();
    notify = start;
    return () => {
      notify = null;
      clearTimeout(show);
      clearTimeout(giveUp);
    };
  }, [here]);

  if (leaving !== here) return null;
  return (
    <div role="progressbar" aria-label="Đang chuyển trang" className="fixed inset-x-0 top-0 z-50 h-[3px] overflow-hidden bg-cta/20">
      <div className="h-full w-1/3 animate-nav-progress bg-cta motion-reduce:w-full motion-reduce:animate-none" />
    </div>
  );
}
