"use client";

const BAR_ID = "vach-chuyen-trang";
/** Chờ một nhịp mới hiện để chuyển trang nhanh không nháy vạch. */
const SHOW_AFTER_MS = 150;
/** Phòng khi điều hướng bị hủy: vạch tự tắt. */
const GIVE_UP_MS = 15_000;
const CHECK_EVERY_MS = 100;

let watcher: ReturnType<typeof setInterval> | undefined;
const currentUrl = () => location.pathname + location.search;

function showBar(visible: boolean) {
  const bar = document.getElementById(BAR_ID);
  if (bar) bar.hidden = !visible;
}

function onLeave(e: MouseEvent) {
  const link = (e.target as Element).closest?.("a[href]") as HTMLAnchorElement | null;
  if (!link || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || link.target === "_blank") return;
  const from = currentUrl();
  const to = new URL(link.href, location.href);
  if (to.origin !== location.origin || to.pathname + to.search === from) return;
  const since = performance.now();
  clearInterval(watcher);
  watcher = setInterval(() => {
    const waited = performance.now() - since;
    const done = currentUrl() !== from || waited > GIVE_UP_MS;
    if (done) clearInterval(watcher);
    showBar(!done && waited >= SHOW_AFTER_MS);
  }, CHECK_EVERY_MS);
}
if (typeof document !== "undefined") document.addEventListener("click", onLeave, true);

/**
 * Vạch chạy ở mép trên khi đang chờ trang kế tiếp, cho các trang không có khung chờ (`loading.tsx`).
 * Bật tắt thẳng trên DOM: khách bấm lúc trang đang hydrate thì React chưa kịp chạy hiệu ứng của thành phần này.
 */
export function NavigationProgress() {
  return (
    <div
      id={BAR_ID}
      hidden
      suppressHydrationWarning
      role="progressbar"
      aria-label="Đang chuyển trang"
      className="fixed inset-x-0 top-0 z-50 h-[3px] overflow-hidden bg-cta/20"
    >
      <div className="h-full w-1/3 animate-nav-progress bg-cta motion-reduce:w-full motion-reduce:animate-none" />
    </div>
  );
}
