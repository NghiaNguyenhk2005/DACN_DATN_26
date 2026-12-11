"use client";

import { useState } from "react";
import type { Schema } from "@farmery/contract";
import { AlertCircle, CheckCircle2, XCircle } from "lucide-react";
import { confirmSellerPurchaseOrder, rejectSellerPurchaseOrder } from "@/lib/data/procurement-actions";
import { formatDateVi, formatQty, formatVnd } from "@/lib/format";
import type { ActionResult } from "@/lib/problem";

type PurchaseOrder = Schema<"PurchaseOrder">;

const REJECT_REASONS = ["Không đủ sản lượng giao đợt này", "Không kịp ngày hẹn giao", "Đơn giá chưa phù hợp"];

const primaryClass =
  "inline-flex min-h-11 items-center justify-center gap-1.5 rounded-btn bg-cta px-4 text-small font-semibold text-white hover:bg-cta-hover disabled:opacity-50";
const dangerClass =
  "inline-flex min-h-11 items-center justify-center gap-1.5 rounded-btn border border-danger-line bg-popover px-4 text-small font-semibold text-danger-ink hover:bg-danger-soft disabled:opacity-50";
const neutralClass =
  "inline-flex min-h-11 items-center justify-center rounded-btn border border-line-strong bg-popover px-4 text-small font-medium text-ink hover:bg-surface disabled:opacity-50";

/** Xác nhận hoặc từ chối một đơn thu mua đang chờ; cả hai đều có bước xem lại trước khi gửi. */
export function PurchaseOrderActions({ po, onUpdated }: { po: PurchaseOrder; onUpdated: (po: PurchaseOrder) => void }) {
  const [step, setStep] = useState<"confirm" | "reject" | null>(null);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const open = (next: "confirm" | "reject" | null) => {
    setStep(next);
    setError(null);
  };

  const submit = async (call: () => Promise<ActionResult<PurchaseOrder>>) => {
    setBusy(true);
    setError(null);
    const res = await call();
    setBusy(false);
    if (res.ok) onUpdated(res.data);
    else setError(res.message);
  };

  if (!step) {
    return (
      <div className="flex items-center gap-2">
        <button type="button" onClick={() => open("reject")} className={dangerClass}>
          <XCircle className="size-4" aria-hidden /> Từ chối
        </button>
        <button type="button" onClick={() => open("confirm")} className={primaryClass}>
          <CheckCircle2 className="size-4" aria-hidden /> Xác nhận đơn thu mua
        </button>
      </div>
    );
  }

  return (
    <div role="group" aria-label={step === "confirm" ? "Xác nhận giữ hàng" : "Từ chối đơn"} className="w-full rounded-card border border-line-strong bg-popover p-3.5">
      {step === "confirm" ? (
        <p className="text-small text-ink">
          Xác nhận sẽ giữ <strong>{formatQty(po.orderedQty)} {po.unit}</strong> của lô <strong>{po.batchCode}</strong> cho đơn này, giao
          trước <strong>{formatDateVi(po.deliveryDue)}</strong>, giá trị <strong>{formatVnd(po.totalAmount)}</strong>.
        </p>
      ) : (
        <div className="flex flex-col gap-2">
          <label className="flex flex-col gap-1.5 text-small font-semibold text-ink">
            Lý do từ chối
            <textarea
              rows={2}
              maxLength={500}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Farmery dựa vào lý do này để đặt lại đơn phù hợp hơn"
              className="rounded-btn border border-line-strong px-3 py-2 text-small font-normal text-ink outline-none focus:border-primary"
            />
          </label>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Lý do thường gặp">
            {REJECT_REASONS.map((r) => (
              <button key={r} type="button" onClick={() => setReason(r)} className="min-h-9 rounded-full border border-line px-3 text-small text-ink-2 hover:bg-surface">
                {r}
              </button>
            ))}
          </div>
        </div>
      )}

      {error && (
        <p role="alert" className="mt-2.5 flex items-start gap-2 rounded-btn bg-danger-soft px-3 py-2 text-small text-danger-ink">
          <AlertCircle className="mt-0.5 size-4 flex-none" aria-hidden />
          {error}
        </p>
      )}

      <div className="mt-3 flex flex-wrap justify-end gap-2">
        <button type="button" onClick={() => open(null)} disabled={busy} className={neutralClass}>
          Quay lại
        </button>
        {step === "confirm" ? (
          <button type="button" onClick={() => submit(() => confirmSellerPurchaseOrder(po.id))} disabled={busy} className={primaryClass}>
            {busy ? "Đang xử lý…" : "Xác nhận giữ hàng"}
          </button>
        ) : (
          <button type="button" onClick={() => submit(() => rejectSellerPurchaseOrder(po.id, reason))} disabled={busy || !reason.trim()} className={dangerClass}>
            {busy ? "Đang gửi…" : "Gửi từ chối"}
          </button>
        )}
      </div>
    </div>
  );
}
