import Link from "next/link";
import { linkButtonClass } from "@/components/farmery/link-button";
import { ReviewStatusBadge } from "@/components/farmery/status-badge";
import { getSellerBatches, getSellerCertifications, getSellerProducts, getSellerPurchaseOrders, getSellerQuoteRequests } from "@/lib/data/seller";
import { todayVn } from "@/lib/decision";
import { formatDateVi, formatQty } from "@/lib/format";
import { quoteNeedsSupplier } from "@/lib/quotes";
import { cn } from "@/lib/utils";
import { overviewCards, type OverviewCard } from "./overview-cards";

const CARD_TONE: Record<OverviewCard["tone"], { card: string; button: string }> = {
  bad: { card: "border-danger-line bg-danger-soft", button: "bg-danger text-white hover:text-white hover:opacity-90" },
  warn: { card: "border-warning-line bg-warning-soft", button: "bg-warning text-white hover:text-white hover:opacity-90" },
  plain: { card: "border-line-strong", button: "border-[1.5px] border-primary text-primary hover:bg-surface hover:text-primary" },
};

/** Tổng quan khu nhà cung cấp: lưới ô theo mục (đổi màu khi có việc) → lô gần đây → quy trình (khi chưa có lô). */
export default async function SellerOverviewPage() {
  const [products, batches, certifications, quotes, orders] = await Promise.all([
    getSellerProducts(),
    getSellerBatches(),
    getSellerCertifications().catch(() => []),
    getSellerQuoteRequests().catch(() => []),
    getSellerPurchaseOrders().catch(() => []),
  ]);
  const units = new Map(products.map((p) => [p.id, p.unit]));
  const cards = overviewCards({
    products,
    batches,
    certifications,
    quotes,
    waitingQuotes: quotes.filter(quoteNeedsSupplier),
    orders,
    today: todayVn(),
  });

  return (
    <div className="flex flex-col gap-7">
      <section aria-labelledby="viec-can-lam">
        <h2 id="viec-can-lam" className="sr-only">
          Việc cần làm
        </h2>
        <ul className="grid grid-cols-2 gap-2.5 lg:grid-cols-3 lg:gap-3.5">
          {cards.map((c) => (
            <li key={c.title} data-tone={c.tone} className={cn("flex flex-col gap-1.5 rounded-card border p-3 sm:p-4", CARD_TONE[c.tone].card)}>
              <h3 className="text-title font-semibold text-ink">{c.title}</h3>
              <p className="text-ink">
                <span className="mr-1.5 text-h1 font-bold">{c.value}</span>
                <span className="text-small text-ink-2">{c.unit}</span>
              </p>
              <p className="line-clamp-2 text-small text-ink-2">{c.note}</p>
              <Link
                href={c.href}
                className={cn("mt-auto inline-flex min-h-11 items-center justify-center rounded-btn px-3.5 text-center text-small font-semibold sm:self-start", CARD_TONE[c.tone].button)}
              >
                {c.action}
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="lo-gan-day">
        <div className="mb-3 flex items-center justify-between gap-3">
          <h2 id="lo-gan-day" className="text-h2-sm font-bold text-ink md:text-h2">
            Lô gần đây
          </h2>
          <Link href="/nha-cung-cap/lo-hang" className={linkButtonClass.neutral}>
            Xem tất cả lô
          </Link>
        </div>
        {batches.length === 0 ? (
          <div className="rounded-card border border-dashed border-line-strong px-5 py-6 text-small text-ink-2">
            <p className="mb-3 font-semibold text-ink">Chưa có lô nào. Ba bước để bắt đầu bán:</p>
            <ol className="list-inside list-decimal space-y-1">
              <li>Khai báo lô thu hoạch: ngày thu hoạch, hạn sử dụng, sản lượng.</li>
              <li>Kiểm duyệt viên xem lô, nhật ký và chứng nhận — thường trong 48 giờ.</li>
              <li>Lô được duyệt có mã QR để in tem; ghi tiếp nhật ký canh tác cho người mua xem.</li>
            </ol>
          </div>
        ) : (
          <ul className="divide-y divide-line rounded-card border border-line">
            {batches.slice(0, 5).map((b) => (
              <li key={b.id}>
                <Link href={`/nha-cung-cap/lo-hang/${b.id}`} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3 text-ink hover:bg-surface hover:text-ink">
                  <span className="font-mono text-small font-semibold">{b.batchCode}</span>
                  <span className="min-w-0 flex-1 basis-48 text-small text-ink-2">{b.productName}</span>
                  <span className="text-caption text-ink-2">
                    {formatQty(b.declaredQuantity)} {units.get(b.productId) ?? ""} · thu hoạch {formatDateVi(b.harvestDate)}
                  </span>
                  <ReviewStatusBadge status={b.status} />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
