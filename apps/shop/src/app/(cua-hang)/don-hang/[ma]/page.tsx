import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CircleCheck, CircleX, PackageCheck, TimerOff } from "lucide-react";
import type { Schema } from "@farmery/contract";
import { BackLink } from "@/components/farmery/link-button";
import { AutoRefresh } from "@/components/farmery/auto-refresh";
import { CheckoutSteps } from "@/components/farmery/checkout-steps";
import { isNotImplemented, NotReadyState } from "@/components/farmery/not-ready-state";
import { OrderReviewPanel } from "@/components/farmery/order-review-panel";
import { RebuyButton } from "@/components/farmery/rebuy-button";
import { ReturnRequestPanel } from "@/components/farmery/return-request-panel";
import { OrderTimeline } from "@/components/farmery/order-timeline";
import { RestoreCartButton, CancelOrderButton, PaymentPanel } from "@/components/farmery/payment-panel";
import { getOrder, getOrderReviews, requireViewer } from "@/lib/data/account";
import { formatDayVi, formatQty, formatSlot, formatVnd } from "@/lib/format";
import { ORDER_STATUS_LABELS } from "@/lib/labels";
import { traceHref } from "@/lib/slug";

export const metadata: Metadata = { title: "Đơn hàng" };

/** Đơn đã kết thúc hoặc đã tới tay: mua lại được các món cũ. */
const REBUY_STATUSES: readonly Schema<"OrderStatus">[] = ["delivered", "completed", "returned"];

/** Đơn còn đang chạy trên dòng thời gian: trang tự hỏi lại API mỗi 5 giây. */
const LIVE_STATUSES: readonly Schema<"OrderStatus">[] = [
  "placed",
  "paid",
  "packing",
  "on_trip",
  "handed_to_3pl",
  "delivering",
  "delivered",
  "disputed",
];

export default async function OrderPage({ params }: PageProps<"/don-hang/[ma]">) {
  const { ma } = await params;
  let found: Awaited<ReturnType<typeof getOrder>>;
  try {
    await requireViewer(`/don-hang/${ma}`);
    found = /^\d+$/.test(ma) ? await getOrder(ma) : null;
  } catch (e) {
    if (isNotImplemented(e)) return <NotReadyState />;
    throw e;
  }
  if (!found) notFound();
  const { order, apiNow } = found;

  const awaitingPayment = order.status === "placed" && order.paymentOption === "prepaid" && !!order.reserveExpiresAt;

  const reviews = order.status === "completed" ? await getOrderReviews(order.id).catch(() => null) : null;
  const justOrdered = awaitingPayment || order.status === "paid";

  return (
    <div className="pb-10">
      {LIVE_STATUSES.includes(order.status) && <AutoRefresh />}
      {justOrdered ? (
        <CheckoutSteps current={2} />
      ) : (
        <div className="py-3 md:py-4">
          <BackLink href="/don-hang">Quay lại đơn hàng của tôi</BackLink>
        </div>
      )}
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_380px] lg:items-start lg:gap-8">
        <div className="flex min-w-0 flex-col gap-5">
          {awaitingPayment ? (
            <PaymentPanel
              orderId={order.id}
              totalAmount={order.totalAmount}
              placedAt={order.placedAt}
              reserveExpiresAt={order.reserveExpiresAt!}
              cancellable={order.cancellable ?? false}
              serverNow={apiNow}
            />
          ) : (
            <StatusPanel order={order} />
          )}
          {!awaitingPayment && order.cancellable && <CancelOrderButton orderId={order.id} />}
          {!awaitingPayment && order.status !== "cancelled" && <OrderTimeline order={order} />}
          {REBUY_STATUSES.includes(order.status) && <RebuyButton orderId={order.id} />}
          {reviews && <OrderReviewPanel order={order} reviews={reviews} />}
          <ReturnRequestPanel order={order} />
          {order.invoice && (
            <section className="rounded-panel border border-border p-4">
              <h2 className="text-title font-semibold">Hóa đơn giả lập</h2>
              <p className="text-small">Mã tra cứu {order.invoice.lookupCode}</p>
              <p className="text-small">Tổng tiền {formatVnd(order.invoice.total)}</p>
            </section>
          )}
        </div>
        <OrderSummaryCard order={order} />
      </div>
    </div>
  );
}

function StatusPanel({ order }: { order: Schema<"OrderDetail"> }) {
  if (order.status === "cancelled") {
    const cancelled = order.timeline.findLast((e) => e.toStatus === "cancelled");
    // Đơn trả trước chưa từng thanh toán, hủy từ lúc hết hạn giữ chỗ trở đi: báo rõ là hết giờ.
    const expired =
      order.paymentOption === "prepaid" &&
      !order.timeline.some((e) => e.toStatus === "paid") &&
      !!order.reserveExpiresAt &&
      !!cancelled &&
      Date.parse(cancelled.occurredAt) >= Date.parse(order.reserveExpiresAt);
    return (
      <section role="alert" className="rounded-panel border border-danger-line bg-danger-soft p-5 text-center md:p-7">
        {expired ? <TimerOff className="mx-auto mb-2 size-9 text-danger" aria-hidden /> : <CircleX className="mx-auto mb-2 size-9 text-danger" aria-hidden />}
        <h1 className="mb-1 text-h2-sm font-bold text-danger-ink md:text-h2">{expired ? "Đã hết thời gian giữ chỗ" : "Đơn đã hủy"}</h1>
        <p className="mb-4 text-small text-danger-ink">
          {expired
            ? "Đơn chưa được thanh toán kịp nên đã tự hủy, hàng được trả lại kho. Vui lòng đặt lại."
            : (cancelled?.note ?? "Đơn không còn hiệu lực, hàng đã được trả lại kho.")}
        </p>
        {expired ? <RestoreCartButton orderId={order.id} /> : (
          <Link href="/" className="inline-grid h-11 place-items-center rounded-btn bg-primary px-5 text-title font-semibold text-white hover:bg-primary-hover">
            Tiếp tục mua sắm
          </Link>
        )}
      </section>
    );
  }

  const paid = order.status === "paid";
  return (
    <section className="rounded-panel border border-border p-5 text-center md:p-7">
      {paid ? (
        <CircleCheck className="mx-auto mb-2 size-10 text-success" aria-hidden />
      ) : (
        <PackageCheck className="mx-auto mb-2 size-10 text-primary" aria-hidden />
      )}
      <h1 className="mb-1 font-serif text-h1-sm font-bold text-ink">{paid ? "Đặt hàng thành công" : ORDER_STATUS_LABELS[order.status]}</h1>
      <p className="mb-1 text-small text-ink-2">
        Mã đơn <strong className="text-ink">{order.orderCode}</strong>
      </p>
      <p className="mx-auto mb-5 max-w-[420px] text-small text-muted-foreground">
        {order.paymentOption === "cod"
          ? `Bạn trả ${formatVnd(order.totalAmount)} tiền mặt khi nhận hàng. `
          : paid
            ? `Đã thanh toán ${formatVnd(order.totalAmount)}. `
            : ""}
        Hàng giao {formatDayVi(order.deliveryDate).toLowerCase()}, khung {formatSlot(order.deliverySlot)}.
      </p>
      <Link href="/" className="inline-grid h-11 place-items-center rounded-btn border-[1.5px] border-primary px-5 text-title font-semibold text-primary">
        Tiếp tục mua sắm
      </Link>
    </section>
  );
}

function OrderSummaryCard({ order }: { order: Schema<"OrderDetail"> }) {
  const a = order.address;
  return (
    <aside aria-label="Thông tin đơn hàng" className="rounded-panel border border-border p-5">
      <h2 className="mb-0.5 text-h3 font-bold text-ink">Đơn {order.orderCode}</h2>
      <p className="mb-4 text-caption text-muted-foreground">
        {order.paymentOption === "cod" ? "Tiền mặt khi nhận hàng (COD)" : "Thanh toán trước"}
      </p>

      <dl className="mb-4 grid gap-3 text-small">
        <div>
          <dt className="text-caption text-muted-foreground">Giao đến</dt>
          <dd className="text-ink-2">
            <span className="font-semibold text-ink">{a.recipientName}</span> · {a.phone}
            <br />
            {a.addressLine}, {a.ward}, {a.province}
          </dd>
        </div>
        <div>
          <dt className="text-caption text-muted-foreground">Khung giờ giao</dt>
          <dd className="text-ink-2 first-letter:uppercase">
            {formatDayVi(order.deliveryDate)} · {formatSlot(order.deliverySlot)}
          </dd>
        </div>
      </dl>

      <ul className="mb-4 flex flex-col gap-2.5 border-t border-line pt-4 text-small">
        {order.items.map((i) => (
          <li key={`${i.batchCode}-${i.productName}`} className="flex justify-between gap-3">
            <span className="min-w-0 text-ink-2">
              {i.productName}{" "}
              <span className="text-muted-foreground">
                × {formatQty(i.quantity)} {i.saleUnit}
              </span>
              <Link href={traceHref(i.traceCode)} className="flex min-h-11 items-center text-caption text-primary hover:text-primary-hover">
                Lô {i.batchCode} · Xem nguồn gốc
              </Link>
            </span>
            <span className="flex-none font-semibold text-ink">{formatVnd(i.lineTotal)}</span>
          </li>
        ))}
      </ul>

      <dl className="flex flex-col gap-1.5 border-t border-line pt-4 text-small text-ink-2">
        <div className="flex justify-between gap-3">
          <dt>Tiền hàng</dt>
          <dd className="text-ink">{formatVnd(order.subtotal)}</dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt>Phí giao</dt>
          <dd className={order.shippingFee === 0 ? "text-success" : "text-ink"}>
            {order.shippingFee === 0 ? "Miễn phí" : formatVnd(order.shippingFee)}
          </dd>
        </div>
        <div className="flex justify-between gap-3 text-caption text-muted-foreground">
          <dt>Thuế GTGT (đã gồm trong giá)</dt>
          <dd>{formatVnd(order.taxAmount)}</dd>
        </div>
        <div className="mt-1.5 flex items-baseline justify-between gap-3 border-t border-line pt-3">
          <dt className="text-title text-ink">Tổng cộng</dt>
          <dd className="text-[20px] font-bold text-cta">{formatVnd(order.totalAmount)}</dd>
        </div>
      </dl>
    </aside>
  );
}
