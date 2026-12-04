"use client";

import { useState } from "react";
import type { Schema } from "@farmery/contract";
import {
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  DollarSign,
  FileCheck,
  ShoppingBag,
  Truck,
  XCircle,
} from "lucide-react";
import { confirmSellerPurchaseOrder, rejectSellerPurchaseOrder } from "@/lib/data/procurement-actions";
import { formatDateVi, formatQty, formatVnd } from "@/lib/format";

type PurchaseOrder = Schema<"PurchaseOrder">;

const STATUS_CONFIG: Record<
  PurchaseOrder["status"],
  { label: string; badgeClass: string; icon: typeof CheckCircle2 }
> = {
  draft: {
    label: "Bản nháp",
    badgeClass: "bg-surface-2 text-subtle border-line",
    icon: Clock,
  },
  sent: {
    label: "Chờ xác nhận",
    badgeClass: "bg-warning-soft text-warning-dot border-warning-line/60",
    icon: Clock,
  },
  supplier_confirmed: {
    label: "Đã xác nhận",
    badgeClass: "bg-primary/10 text-primary border-primary/20",
    icon: CheckCircle2,
  },
  receiving: {
    label: "Đang giao nhận",
    badgeClass: "bg-sky-50 text-sky-700 border-sky-200",
    icon: Truck,
  },
  completed: {
    label: "Đã hoàn tất",
    badgeClass: "bg-leaf-soft text-primary border-leaf-soft",
    icon: FileCheck,
  },
  cancelled: {
    label: "Đã từ chối / Hủy",
    badgeClass: "bg-danger-soft text-danger-ink border-danger-line",
    icon: XCircle,
  },
  expired: {
    label: "Quá hạn xác nhận",
    badgeClass: "bg-surface-2 text-subtle border-line",
    icon: Clock,
  },
};

export function PurchaseOrdersClient({
  initialOrders,
}: {
  initialOrders: PurchaseOrder[];
}) {
  const [orders, setOrders] = useState<PurchaseOrder[]>(initialOrders);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleConfirm = async (id: string) => {
    setBusyId(id);
    setErrorMsg(null);
    const res = await confirmSellerPurchaseOrder(id);
    setBusyId(null);
    if (!res.ok) {
      setErrorMsg(res.message);
      return;
    }
    setOrders((prev) => prev.map((po) => (po.id === id ? res.data : po)));
  };

  const handleReject = async (id: string) => {
    setBusyId(id);
    setErrorMsg(null);
    const res = await rejectSellerPurchaseOrder(id, "Nhà cung cấp không đủ sản lượng giao đợt này.");
    setBusyId(null);
    if (!res.ok) {
      setErrorMsg(res.message);
      return;
    }
    setOrders((prev) => prev.map((po) => (po.id === id ? res.data : po)));
  };

  // Tổng giá trị các đơn còn hiệu lực (không tính đã hủy/quá hạn)
  const activeOrders = orders.filter((po) => po.status !== "cancelled" && po.status !== "expired");
  const totalValue = activeOrders.reduce((sum, po) => sum + po.totalAmount, 0);

  // Nhóm sản lượng theo đơn vị (kg, hộp) tránh cộng gộp lẫn lộn
  const volumesByUnit = activeOrders.reduce<Record<string, number>>((acc, po) => {
    acc[po.unit] = (acc[po.unit] ?? 0) + po.orderedQty;
    return acc;
  }, {});
  const volumeSummaryText = Object.entries(volumesByUnit)
    .map(([u, q]) => `${formatQty(q)} ${u}`)
    .join(" + ");

  const pendingCount = orders.filter((po) => po.status === "sent").length;
  const confirmedCount = orders.filter(
    (po) => po.status === "supplier_confirmed" || po.status === "receiving" || po.status === "completed",
  ).length;

  return (
    <div className="flex flex-col gap-6">
      <section className="rounded-panel border border-line bg-surface p-5 md:p-6">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <ShoppingBag className="size-5 text-primary" />
              <h2 className="text-h2-sm font-bold text-ink md:text-h2">
                Đơn thu mua từ Farmery (1P)
              </h2>
            </div>
            <p className="max-w-2xl text-small leading-relaxed text-ink-2">
              Farmery thu mua nông sản theo từng lô đã duyệt. Khi bạn xác nhận đơn, sản lượng tương ứng của lô
              sẽ được giữ chỗ cho đơn thu mua này.
            </p>
          </div>
          {pendingCount > 0 && (
            <div className="flex items-center gap-2 rounded-card border border-warning-line bg-warning-soft px-4 py-2.5 text-small font-semibold text-warning-dot">
              <Clock className="size-4 shrink-0" />
              <span>Có {pendingCount} đơn thu mua chờ xác nhận</span>
            </div>
          )}
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-3">
          <div className="rounded-card border border-line bg-surface-2/40 p-4">
            <div className="text-small text-subtle">Tổng giá trị hiệu lực</div>
            <div className="mt-1 text-h3 font-bold text-primary">{formatVnd(totalValue)}</div>
          </div>
          <div className="rounded-card border border-line bg-surface-2/40 p-4">
            <div className="text-small text-subtle">Sản lượng thu mua</div>
            <div className="mt-1 text-h3 font-bold text-ink">{volumeSummaryText || "0"}</div>
          </div>
          <div className="col-span-2 rounded-card border border-line bg-surface-2/40 p-4 md:col-span-1">
            <div className="text-small text-subtle">Đã xác nhận / Tổng đơn</div>
            <div className="mt-1 text-h3 font-bold text-success">
              {confirmedCount} / {orders.length}
            </div>
          </div>
        </div>
      </section>

      {errorMsg && (
        <div className="rounded-card border border-danger-line bg-danger-soft px-4 py-3 text-small text-danger-ink">
          {errorMsg}
        </div>
      )}

      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-title font-bold text-ink">
            Danh sách đơn thu mua ({orders.length})
          </h3>
          <span className="text-small text-subtle">Sắp xếp theo ngày mới nhất</span>
        </div>

        {orders.length === 0 ? (
          <div className="rounded-panel border border-dashed border-line-strong px-5 py-8 text-center text-small text-ink-2">
            Chưa có đơn thu mua nào từ Farmery.
          </div>
        ) : (
          <div className="flex flex-col gap-3.5">
            {orders.map((po) => {
              const statusConfig = STATUS_CONFIG[po.status];
              const StatusIcon = statusConfig.icon;
              const isPending = po.status === "sent";
              const isBusy = busyId === po.id;

              return (
                <div
                  key={po.id}
                  className="space-y-4 rounded-panel border border-line bg-surface p-5 transition-all hover:border-line-strong"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line/60 pb-3.5">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="font-mono text-title font-bold text-ink">{po.code}</span>
                      <span
                        className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-micro font-semibold ${statusConfig.badgeClass}`}
                      >
                        <StatusIcon className="size-3.5" />
                        {statusConfig.label}
                      </span>
                      <span className="rounded bg-surface-2 px-2 py-0.5 font-mono text-micro text-subtle">
                        Lô: {po.batchCode}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 text-small text-ink-2">
                      <Calendar className="size-4 text-subtle" />
                      <span>Hẹn giao:</span>
                      <strong className="font-semibold text-ink">
                        {formatDateVi(po.deliveryDue)}
                      </strong>
                    </div>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-4">
                    <div>
                      <div className="text-caption text-subtle">Sản phẩm thu mua</div>
                      <div className="text-body font-semibold text-ink">{po.productName}</div>
                    </div>
                    <div>
                      <div className="text-caption text-subtle">Sản lượng đặt mua</div>
                      <div className="text-body font-semibold text-ink">
                        {formatQty(po.orderedQty)} {po.unit}
                      </div>
                    </div>
                    <div>
                      <div className="text-caption text-subtle">Đơn giá thu mua</div>
                      <div className="text-body font-semibold text-primary">
                        {formatVnd(po.unitPrice)} / {po.unit}
                      </div>
                    </div>
                    <div>
                      <div className="text-caption text-subtle">Tổng thành tiền</div>
                      <div className="text-body font-bold text-cta">{formatVnd(po.totalAmount)}</div>
                    </div>
                  </div>

                  {po.note && (
                    <p className="rounded-card bg-surface-2/50 px-3.5 py-2 text-small text-ink-2">
                      Ghi chú: {po.note}
                    </p>
                  )}

                  {po.rejectReason && (
                    <p className="rounded-card border border-danger-line bg-danger-soft px-3.5 py-2 text-small text-danger-ink">
                      Lý do từ chối: {po.rejectReason}
                    </p>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line/60 pt-3 text-small text-subtle">
                    <div className="flex items-center gap-1.5">
                      <Building2 className="size-4 text-subtle" />
                      <span>
                        Điểm tiếp nhận: <strong className="text-ink-2">{po.warehouseName}</strong>
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      {isPending ? (
                        <>
                          <button
                            type="button"
                            onClick={() => handleReject(po.id)}
                            disabled={isBusy}
                            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-btn border border-danger-line px-3.5 py-2 text-small font-semibold text-danger-ink transition-colors hover:bg-danger-soft disabled:opacity-50"
                          >
                            <XCircle className="size-4" />
                            Từ chối
                          </button>
                          <button
                            type="button"
                            onClick={() => handleConfirm(po.id)}
                            disabled={isBusy}
                            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-btn bg-primary px-4 py-2 text-small font-semibold text-white transition-colors hover:bg-primary-hover disabled:opacity-50"
                          >
                            <CheckCircle2 className="size-4" />
                            {isBusy ? "Đang xử lý..." : "Xác nhận đơn thu mua"}
                          </button>
                        </>
                      ) : po.supplierConfirmedAt ? (
                        <span className="inline-flex items-center gap-1.5 text-small text-primary">
                          <DollarSign className="size-4" />
                          Đã xác nhận giữ chỗ ngày {formatDateVi(po.supplierConfirmedAt.slice(0, 10))}
                        </span>
                      ) : null}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
