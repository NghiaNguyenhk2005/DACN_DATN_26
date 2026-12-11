"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { PackagePlus, PlusCircle } from "lucide-react";
import { cn } from "@/lib/utils";

const TABS = [
  { href: "/nha-cung-cap", label: "Tổng quan" },
  { href: "/nha-cung-cap/lo-hang", label: "Lô hàng", badge: "batches" },
  { href: "/nha-cung-cap/san-pham", label: "Sản phẩm" },
  { href: "/nha-cung-cap/don-thu-mua", label: "Đơn thu mua", badge: "orders" },
  { href: "/nha-cung-cap/bao-gia", label: "Báo giá sỉ", badge: "quotes" },
  { href: "/nha-cung-cap/ho-so", label: "Hồ sơ", badge: "profile" },
] as const;

type Badges = { batches: number; orders: number; quotes: number; profile: number };

/** Thông tin đầu khu; màn hẹp chỉ hiện ở trang Tổng quan để trang con thấy nội dung sớm. */
export function SellerHeading({ children }: { children: React.ReactNode }) {
  const overview = usePathname() === "/nha-cung-cap";
  return <header className={cn("mb-3 flex items-start gap-3.5 md:mb-5 md:items-center md:gap-4", !overview && "max-md:sr-only")}>{children}</header>;
}

/**
 * Điều hướng khu nhà cung cấp: màn hẹp là lưới 3 cột thấy hết mục, từ md là tab gạch chân; badge là số việc cần
 * xử lý. Hành động là nút ("Khai báo lô" cam, "Đăng sản phẩm" viền); màn hẹp nút chính dính đáy.
 */
export function SellerNav({ badges }: { badges: Badges }) {
  const pathname = usePathname();
  const creating = pathname.endsWith("/tao-moi");
  return (
    <>
      <div className="md:flex md:flex-col-reverse md:gap-2 md:border-b md:border-line xl:flex-row xl:items-end xl:justify-between xl:gap-4">
        <nav aria-label="Khu nhà cung cấp" className="grid grid-cols-3 gap-1.5 md:-mb-px md:flex md:gap-6 xl:gap-7">
          {TABS.map((tab) => {
            const active = tab.href === "/nha-cung-cap" ? pathname === tab.href : pathname.startsWith(tab.href);
            const count = "badge" in tab ? badges[tab.badge] : 0;
            return (
              <Link
                key={tab.href}
                href={tab.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "relative flex min-h-11 items-center justify-center gap-1.5 whitespace-nowrap rounded-btn border border-line-strong text-small font-semibold",
                  "md:justify-start md:rounded-none md:border-0 md:border-b-2 md:py-3 md:text-title",
                  active
                    ? "border-primary bg-primary text-white hover:text-white md:bg-transparent md:text-primary md:hover:text-primary"
                    : "text-ink-2 hover:text-ink md:border-transparent md:font-medium md:text-subtle",
                )}
              >
                {tab.label}
                {count > 0 && (
                  <span
                    className="grid min-w-5 place-items-center rounded-full bg-danger px-1.5 text-micro font-bold text-white max-md:absolute max-md:-right-1 max-md:-top-1.5"
                    aria-label={`${count} việc cần xử lý`}
                  >
                    {count}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>
        <div className="hidden flex-none items-center justify-end gap-2.5 pb-2 md:flex">
          <Link
            href="/nha-cung-cap/san-pham/tao-moi"
            className="inline-flex h-10 items-center gap-2 rounded-btn border-[1.5px] border-primary px-3.5 text-small font-semibold text-primary hover:bg-surface hover:text-primary"
          >
            <PackagePlus className="size-4" aria-hidden />
            Đăng sản phẩm
          </Link>
          <Link
            href="/nha-cung-cap/lo-hang/tao-moi"
            className="inline-flex h-10 items-center gap-2 rounded-btn bg-cta px-4 text-small font-semibold text-white hover:bg-cta-hover hover:text-white"
          >
            <PlusCircle className="size-4" aria-hidden />
            Khai báo lô
          </Link>
        </div>
      </div>

      {!creating && (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background px-4 py-2.5 pb-[max(10px,env(safe-area-inset-bottom))] md:hidden">
          <Link
            href="/nha-cung-cap/lo-hang/tao-moi"
            className="flex h-12 items-center justify-center gap-2 rounded-btn bg-cta text-title font-semibold text-white hover:bg-cta-hover hover:text-white"
          >
            <PlusCircle className="size-5" aria-hidden />
            Khai báo lô
          </Link>
        </div>
      )}
    </>
  );
}
