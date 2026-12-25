"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { Schema } from "@farmery/contract";
import { RotateCcw } from "lucide-react";
import { updateSellerProductAction } from "@/lib/data/catalog-seller-actions";

export function RejectedProductEdit({ product }: { product: Schema<"SellerProduct"> }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState(product.name);
  const [unit, setUnit] = useState(product.unit);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  if (product.status !== "rejected") return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErr(null);
    const res = await updateSellerProductAction(product.id, {
      name: name.trim(),
      unit: unit.trim(),
    });
    setBusy(false);
    if (!res.ok) {
      setErr(res.message);
      return;
    }
    setOpen(false);
    router.refresh();
  };

  return (
    <div className="border-t border-danger-line bg-danger-soft/60 px-4 py-2.5 text-small">
      {product.rejectReason && (
        <p className="text-danger-ink">
          <strong>Lý do từ chối:</strong> {product.rejectReason}
        </p>
      )}
      {!open ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="mt-1.5 inline-flex items-center gap-1.5 font-semibold text-primary hover:underline"
        >
          <RotateCcw className="size-3.5" />
          Sửa rồi gửi duyệt lại
        </button>
      ) : (
        <form onSubmit={handleSubmit} className="mt-2 flex flex-col gap-2">
          <input
            type="text"
            required
            minLength={2}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Tên sản phẩm"
            className="rounded-btn border border-line bg-white px-2.5 py-1.5 text-small text-ink"
          />
          <input
            type="text"
            required
            value={unit}
            onChange={(e) => setUnit(e.target.value)}
            placeholder="Đơn vị bán (vd: kg, hộp 500g)"
            className="rounded-btn border border-line bg-white px-2.5 py-1.5 text-small text-ink"
          />
          {err && <p className="text-caption text-danger-ink">{err}</p>}
          <div className="flex gap-2">
            <button
              type="submit"
              disabled={busy}
              className="rounded-btn bg-primary px-3 py-1 text-caption font-semibold text-white hover:bg-primary-hover disabled:opacity-50"
            >
              {busy ? "Đang gửi..." : "Gửi duyệt lại"}
            </button>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded-btn border border-line bg-white px-3 py-1 text-caption font-medium text-ink-2"
            >
              Hủy
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
