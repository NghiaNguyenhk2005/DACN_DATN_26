"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { Schema } from "@farmery/contract";
import { Edit3, RotateCcw, Trash2 } from "lucide-react";
import { updateSellerBatchAction, withdrawSellerBatchAction } from "@/lib/data/catalog-seller-actions";

export function BatchEditActions({ batch }: { batch: Schema<"Batch"> }) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [harvestDate, setHarvestDate] = useState(batch.harvestDate);
  const [bestBefore, setBestBefore] = useState(batch.bestBefore);
  const [declaredQuantity, setDeclaredQuantity] = useState(String(batch.declaredQuantity));
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  if (batch.status !== "pending_review" && batch.status !== "rejected") return null;

  const isRejected = batch.status === "rejected";

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const qty = Number(declaredQuantity);
    if (!(qty > 0)) {
      setMsg("Sản lượng phải lớn hơn 0.");
      return;
    }
    setBusy(true);
    setMsg(null);
    const res = await updateSellerBatchAction(batch.id, {
      harvestDate,
      bestBefore,
      declaredQuantity: qty,
    });
    setBusy(false);
    if (!res.ok) {
      setMsg(res.message);
      return;
    }
    setEditing(false);
    router.refresh();
  };

  const handleWithdraw = async () => {
    setBusy(true);
    setMsg(null);
    const res = await withdrawSellerBatchAction(batch.id);
    setBusy(false);
    if (!res.ok) {
      setMsg(res.message);
      return;
    }
    router.push("/nha-cung-cap/lo-hang");
  };

  return (
    <div className="mt-4 space-y-3 border-t border-line/70 pt-3">
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setEditing((v) => !v)}
          disabled={busy}
          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-btn border border-line bg-white px-3.5 py-1.5 text-small font-semibold text-ink hover:bg-surface disabled:opacity-50"
        >
          {isRejected ? <RotateCcw className="size-4" /> : <Edit3 className="size-4" />}
          {isRejected ? "Sửa & nộp lại lô (giữ nhật ký)" : "Sửa thông tin lô"}
        </button>
        {batch.status === "pending_review" && (
          <button
            type="button"
            onClick={handleWithdraw}
            disabled={busy}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-btn border border-danger-line bg-white px-3.5 py-1.5 text-small font-semibold text-danger-ink hover:bg-danger-soft disabled:opacity-50"
          >
            <Trash2 className="size-4" />
            Rút lô
          </button>
        )}
      </div>

      {msg && <p className="text-small text-danger-ink">{msg}</p>}

      {editing && (
        <form onSubmit={handleSave} className="grid gap-3 rounded-card border border-line bg-surface p-4 sm:grid-cols-3">
          <label className="flex flex-col gap-1 text-small">
            <span className="font-medium text-ink-2">Ngày thu hoạch</span>
            <input
              type="date"
              required
              value={harvestDate}
              onChange={(e) => setHarvestDate(e.target.value)}
              className="rounded-btn border border-line bg-white px-3 py-2 text-small text-ink"
            />
          </label>
          <label className="flex flex-col gap-1 text-small">
            <span className="font-medium text-ink-2">Hạn sử dụng</span>
            <input
              type="date"
              required
              value={bestBefore}
              onChange={(e) => setBestBefore(e.target.value)}
              className="rounded-btn border border-line bg-white px-3 py-2 text-small text-ink"
            />
          </label>
          <label className="flex flex-col gap-1 text-small">
            <span className="font-medium text-ink-2">Sản lượng</span>
            <input
              type="number"
              step="0.01"
              min="0.01"
              required
              value={declaredQuantity}
              onChange={(e) => setDeclaredQuantity(e.target.value)}
              className="rounded-btn border border-line bg-white px-3 py-2 text-small text-ink"
            />
          </label>
          <div className="flex items-center gap-2 sm:col-span-3">
            <button
              type="submit"
              disabled={busy}
              className="inline-flex min-h-[38px] items-center rounded-btn bg-primary px-4 py-1.5 text-small font-semibold text-white hover:bg-primary-hover disabled:opacity-50"
            >
              {busy ? "Đang lưu..." : isRejected ? "Lưu & gửi duyệt lại" : "Lưu thay đổi"}
            </button>
            <button
              type="button"
              onClick={() => setEditing(false)}
              className="inline-flex min-h-[38px] items-center rounded-btn border border-line px-3.5 py-1.5 text-small font-medium text-ink-2 hover:bg-white"
            >
              Hủy
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
