import type { Schema } from "@farmery/contract";
import { certValidity, daysBetween } from "@/lib/decision";
import { formatDateVi, formatQty } from "@/lib/format";
import { CERT_LABELS } from "@/lib/labels";

export type OverviewCard = {
  title: string;
  /** bad: bị từ chối hoặc hết hiệu lực; warn: đang chờ nhà cung cấp; plain: không có việc */
  tone: "bad" | "warn" | "plain";
  value: number;
  unit: string;
  note: string;
  action: string;
  href: string;
};

type Input = {
  products: Schema<"SellerProduct">[];
  batches: Schema<"Batch">[];
  certifications: Schema<"SellerCertification">[];
  quotes: Schema<"QuoteRequest">[];
  waitingQuotes: Schema<"QuoteRequest">[];
  orders: Schema<"PurchaseOrder">[];
  today: string;
};

function batchCard({ batches }: Input): OverviewCard {
  const rejected = batches.filter((b) => b.status === "rejected");
  const first = rejected[0];
  return first
    ? {
        title: "Lô hàng",
        tone: "bad",
        value: rejected.length,
        unit: "lô bị từ chối",
        note: `${first.batchCode}: ${first.rejectReason ?? "chưa ghi lý do"}`,
        action: "Xem lý do",
        href: `/nha-cung-cap/lo-hang/${first.id}`,
      }
    : { title: "Lô hàng", tone: "plain", value: batches.length, unit: "lô đã khai", note: "Không có lô nào bị từ chối.", action: "Xem lô", href: "/nha-cung-cap/lo-hang" };
}

function orderCard({ orders }: Input): OverviewCard {
  const waiting = orders.filter((po) => po.status === "sent");
  const first = waiting[0];
  const href = "/nha-cung-cap/don-thu-mua";
  return first
    ? {
        title: "Đơn thu mua",
        tone: "warn",
        value: waiting.length,
        unit: "đơn chờ xác nhận",
        note: `${formatQty(first.orderedQty)} ${first.unit} · hẹn giao ${formatDateVi(first.deliveryDue)}`,
        action: "Xử lý đơn",
        href,
      }
    : { title: "Đơn thu mua", tone: "plain", value: orders.length, unit: "đơn", note: "Không có đơn nào chờ bạn.", action: "Xem đơn", href };
}

function quoteCard({ quotes, waitingQuotes }: Input): OverviewCard {
  const first = waitingQuotes[0];
  const href = "/nha-cung-cap/bao-gia";
  if (!first) return { title: "Báo giá sỉ", tone: "plain", value: quotes.length, unit: "yêu cầu", note: "Không có yêu cầu nào chờ bạn.", action: "Xem báo giá", href };
  const toQuote = first.status === "sent";
  return {
    title: "Báo giá sỉ",
    tone: "warn",
    value: waitingQuotes.length,
    unit: "yêu cầu chờ bạn",
    note: toQuote
      ? `${first.buyerName} hỏi ${formatQty(first.quantity)} ${first.saleUnit} ${first.productName}`
      : `${first.buyerName} đã ký, chờ bạn ký hợp đồng`,
    action: toQuote ? "Gửi báo giá" : "Ký hợp đồng",
    href,
  };
}

function sellingCard({ batches }: Input): OverviewCard {
  const pending = batches.filter((b) => b.status === "pending_review").length;
  return {
    title: "Đang bán",
    tone: "plain",
    value: batches.filter((b) => b.status === "approved" && !b.recalledAt).length,
    unit: "lô",
    note: pending ? `${pending} lô đang chờ duyệt, thường trong 48 giờ.` : "Không có lô chờ duyệt.",
    action: "Xem lô",
    href: "/nha-cung-cap/lo-hang?status=approved",
  };
}

function productCard({ products }: Input): OverviewCard {
  return {
    title: "Sản phẩm",
    tone: "plain",
    value: products.filter((p) => p.status === "approved").length,
    unit: "đã duyệt",
    note: "Sản phẩm đã duyệt dùng để khai báo lô.",
    action: "Quản lý sản phẩm",
    href: "/nha-cung-cap/san-pham",
  };
}

function certificationCard({ certifications, today }: Input): OverviewCard {
  const approved = certifications.filter((c) => c.status === "approved");
  const inForce = approved.filter((c) => daysBetween(today, c.expiryDate) >= 0).sort((a, b) => a.expiryDate.localeCompare(b.expiryDate));
  const problem = approved.find((c) => certValidity(c, today) !== "valid") ?? certifications.find((c) => c.status === "rejected");
  const base = { title: "Hồ sơ & chứng nhận", value: inForce.length, unit: "còn hiệu lực", action: "Xem hồ sơ", href: "/nha-cung-cap/ho-so" };
  if (!problem) {
    const next = inForce[0];
    return { ...base, tone: "plain", note: next ? `${CERT_LABELS[next.type]} đến ${formatDateVi(next.expiryDate)}` : "Chưa có chứng nhận còn hiệu lực." };
  }
  const label = CERT_LABELS[problem.type];
  if (problem.status === "rejected") return { ...base, tone: "bad", note: `Chứng nhận ${label} bị từ chối.` };
  const days = daysBetween(today, problem.expiryDate);
  return days < 0
    ? { ...base, tone: "bad", note: `Chứng nhận ${label} đã hết hiệu lực.` }
    : { ...base, tone: "warn", note: `Chứng nhận ${label} còn ${days} ngày hiệu lực.` };
}

/** Sáu ô của trang Tổng quan, theo thứ tự việc gấp trước. */
export function overviewCards(input: Input): OverviewCard[] {
  return [batchCard, orderCard, quoteCard, sellingCard, productCard, certificationCard].map((build) => build(input));
}
