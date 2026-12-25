import Link from "next/link";
import { Leaf } from "lucide-react";
import type { Schema } from "@farmery/contract";
import { defaultQty, freshness, harvestedText, LOW_STOCK, pricePerKg, todayVn } from "@/lib/decision";
import { formatVnd } from "@/lib/format";
import { CERT_LABELS } from "@/lib/labels";
import { productHref } from "@/lib/slug";
import { AddToCartButton } from "./add-to-cart";
import { SafeImage } from "./safe-image";

/**
 * Thẻ sản phẩm. Viền 1.5px #d5ddd0, bo 12px, không đổ bóng.
 * Ảnh: cao 150px (desktop) / 120px (mobile). Nút Thêm thêm 1 đơn vị bán vào giỏ.
 */
export function ProductCard({ product: p, lead }: { product: Schema<"ProductCard">; lead?: boolean }) {
  const href = productHref(p);
  const cert = p.certifications[0];
  const quickQty = p.listing ? defaultQty(p.listing.saleUnit, p.listing.available) : null;
  const soldOut = quickQty === null;
  const fresh = freshness(p.saleBatch, todayVn());
  const perKg = p.listing ? pricePerKg(p.listing.unitPrice, p.listing.saleUnit) : null;
  const lowStock = p.listing && !soldOut && p.listing.available <= LOW_STOCK;

  return (
    <article className="flex flex-col overflow-hidden rounded-card border-[1.5px] border-line-strong bg-background">
      <Link href={href} className="relative block h-[120px] md:h-[150px]" aria-label={p.name}>
        <SafeImage
          src={p.imageUrl}
          alt={p.name}
          fill
          lead={lead}
          sizes="(min-width:1280px) 20vw, (min-width:1024px) 25vw, 50vw"
          className="object-cover"
        />
        {cert && (
          <span className="absolute left-2 top-2 rounded-tag bg-primary/90 px-2 py-[3px] text-[10.5px] font-semibold text-white">
            {CERT_LABELS[cert]}
          </span>
        )}
      </Link>
      <div className="flex flex-1 flex-col gap-[5px] p-[11px] md:p-[13px]">
        <h3 className="text-[13.5px] font-semibold leading-[1.35] text-ink md:text-title">
          <Link href={href} className="text-ink hover:text-ink">
            {p.name}
          </Link>
        </h3>
        <p className="truncate text-[12px] text-muted-foreground">{p.supplier.displayName}</p>
        {fresh && fresh.daysLeft >= 0 ? (
          <p className={`flex items-center gap-[5px] text-micro font-medium ${fresh.tone === "good" ? "text-success" : "text-warning"}`}>
            <Leaf className="size-3" aria-hidden /> {harvestedText(fresh.harvestedDaysAgo)}
          </p>
        ) : (
          p.inSeason && (
            <p className="flex items-center gap-[5px] text-micro font-medium text-success">
              <Leaf className="size-3" aria-hidden /> Đang vào mùa
            </p>
          )
        )}
        <p className="mt-1 flex flex-wrap items-baseline gap-x-1.5">
          {p.listing ? (
            <>
              <span className="text-[15px] font-bold text-ink md:text-price">{formatVnd(p.listing.unitPrice)}</span>
              <span className="text-[12px] text-muted-foreground">/ {p.listing.saleUnit}</span>
            </>
          ) : (
            <span className="text-small font-semibold text-muted-foreground">Chưa mở bán</span>
          )}
        </p>
        {perKg && <p className="text-micro text-muted-foreground">≈ {formatVnd(perKg)}/kg</p>}
        {p.listing && soldOut && <p className="text-micro font-semibold text-danger">Hết hàng</p>}
        {lowStock && <p className="text-micro font-semibold text-warning">Chỉ còn {p.listing!.available.toLocaleString("vi-VN")} {p.listing!.saleUnit}</p>}
        <div className="mt-auto pt-2 md:flex md:flex-col md:items-end md:pt-[9px]">
          <AddToCartButton
            listingId={p.listing?.id ?? ""}
            quantity={quickQty ?? 1}
            disabled={soldOut}
            className="h-10 w-full rounded-[7px] border-chip bg-transparent px-[11px] text-[13px] font-semibold text-primary hover:bg-surface hover:text-primary md:h-auto md:min-h-8 md:w-auto md:py-1.5 md:text-[12px]"
          />
        </div>
      </div>
    </article>
  );
}
