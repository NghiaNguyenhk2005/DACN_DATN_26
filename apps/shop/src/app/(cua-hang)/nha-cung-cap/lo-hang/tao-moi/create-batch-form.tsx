"use client";

import { useActionState, useId, useState, type FormEvent } from "react";
import Link from "next/link";
import { AlertCircle, AlertTriangle, Loader2, ShieldCheck } from "lucide-react";
import type { Schema } from "@farmery/contract";
import { linkButtonClass } from "@/components/farmery/link-button";
import { SafeImage } from "@/components/farmery/safe-image";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { createBatchAction } from "@/lib/data/seller-actions";
import { addDays, daysBetween, shelfDayChoices, unusualQuantityRatio } from "@/lib/decision";
import { formatDateVi, formatQty } from "@/lib/format";
import { submitKeepingValues } from "@/lib/keep-form-values";
import { CERT_LABELS } from "@/lib/labels";
import { cn } from "@/lib/utils";
import { sellerField, sellerLabel } from "../../certification-form";
import { BatchReview } from "./batch-review";

export type BatchProductOption = {
  id: string;
  name: string;
  unit: string;
  shelfDays: number;
  imageUrl: string | null;
  /** Sản lượng trung bình các lô trước (không tính lô bị từ chối); null khi chưa có lô nào */
  averageQuantity: number | null;
};

const HARVEST_CHOICES = [
  { offset: -1, label: "Hôm qua" },
  { offset: 0, label: "Hôm nay" },
  { offset: 1, label: "Ngày mai" },
];

const chip = (active: boolean) =>
  cn("min-h-10 rounded-full border px-3.5 text-small", active ? "border-chip bg-surface font-semibold text-primary" : "border-line text-ink-2");

const submitClass =
  "inline-flex h-12 items-center justify-center gap-2 rounded-btn bg-cta px-6 text-title font-semibold text-white hover:bg-cta-hover disabled:opacity-50";

const secondaryClass =
  "inline-flex h-12 items-center justify-center rounded-btn border border-line-strong px-5 text-title font-medium text-ink hover:bg-surface hover:text-ink";

function newUuid(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return "10000000-1000-4000-8000-100000000000".replace(/[018]/g, (c) =>
    (+c ^ (Math.floor(Math.random() * 16) & (15 >> (+c / 4)))).toString(16),
  );
}

/** Form khai báo lô: bên phải là bản xem lại; màn hẹp thì bấm gửi mở sheet xác nhận. */
export function CreateBatchForm({
  products,
  initialProductId,
  certifications,
  today,
}: {
  products: BatchProductOption[];
  initialProductId?: string;
  certifications: Schema<"SellerCertification">[];
  today: string;
}) {
  const formId = useId();
  const [state, formAction, isPending] = useActionState(createBatchAction, null);
  // Idempotency key ổn định trong vòng đời render, tránh gửi trùng khi mạng chập chờn
  const [idempotencyKey] = useState(() => newUuid());
  const linked = products.find((p) => p.id === initialProductId);
  const [productId, setProductId] = useState(linked?.id ?? products[0]?.id ?? "");
  const [choosingProduct, setChoosingProduct] = useState(!linked);
  const product = products.find((p) => p.id === productId);
  const [harvestDate, setHarvestDate] = useState(today);
  const [shelfDays, setShelfDays] = useState(product?.shelfDays ?? 7);
  const [quantity, setQuantity] = useState("");
  const [confirming, setConfirming] = useState(false);

  if (!product) {
    return (
      <p className="rounded-card border border-dashed border-line-strong px-5 py-6 text-small text-ink-2">
        Chưa có sản phẩm nào được duyệt. <Link href="/nha-cung-cap/san-pham/tao-moi">Đăng sản phẩm</Link> trước, sản phẩm được duyệt mới
        khai báo lô được.
      </p>
    );
  }

  const bestBefore = addDays(harvestDate, shelfDays);
  const approved = certifications.filter((c) => c.status === "approved");
  const lapsing = bestBefore ? approved.filter((c) => c.expiryDate < bestBefore) : [];
  const lapseText = (c: Schema<"SellerCertification">) =>
    `${CERT_LABELS[c.type]} hết hiệu lực ngày ${formatDateVi(c.expiryDate)}, trước hạn sử dụng của lô.`;
  const amount = Number(quantity);
  const ratio = unusualQuantityRatio(amount, product.averageQuantity);
  const quantityWarning = ratio
    ? `Sản lượng gấp khoảng ${ratio} lần trung bình các lô trước (${formatQty(Math.round(product.averageQuantity! * 10) / 10)} ${product.unit}). Kiểm tra lại trước khi gửi.`
    : null;

  const rows = [
    { label: "Sản phẩm", value: product.name },
    { label: "Ngày thu hoạch", value: harvestDate ? formatDateVi(harvestDate) : "Chưa chọn" },
    { label: "Hạn sử dụng", value: bestBefore ? formatDateVi(bestBefore) : "Chưa chọn" },
    { label: "Sản lượng", value: amount > 0 ? `${formatQty(amount)} ${product.unit}` : "Chưa nhập" },
    { label: "Chứng nhận", value: approved.length ? approved.map((c) => CERT_LABELS[c.type]).join(", ") : "Chưa có" },
  ];
  const warnings = [...lapsing.map(lapseText), ...(quantityWarning ? [quantityWarning] : [])];

  const send = submitKeepingValues(formAction);
  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    if (!confirming && !window.matchMedia("(min-width: 1024px)").matches) {
      e.preventDefault();
      setConfirming(true);
      return;
    }
    setConfirming(false);
    send(e);
  };

  return (
    <>
      <form id={formId} action={formAction} onSubmit={onSubmit} className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start">
        <input type="hidden" name="idempotencyKey" value={idempotencyKey} />
        <div className="flex min-w-0 flex-col gap-5">
          {state && !state.ok && state.message && (
            <p role="alert" className="flex items-start gap-2.5 rounded-card border border-danger-line bg-danger-soft px-4 py-3 text-small text-danger-ink">
              <AlertCircle className="mt-0.5 size-5 flex-none text-danger" aria-hidden />
              <span>
                <strong className="font-semibold">Chưa gửi được lô.</strong> {state.message}
              </span>
            </p>
          )}

          {choosingProduct ? (
            <label className="flex flex-col gap-1.5">
              <span className={sellerLabel}>
                Sản phẩm <span className="text-danger">*</span>
              </span>
              <select
                name="productId"
                value={productId}
                onChange={(e) => {
                  setProductId(e.target.value);
                  setShelfDays(products.find((p) => p.id === e.target.value)?.shelfDays ?? 7);
                }}
                required
                className={sellerField}
              >
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </label>
          ) : (
            <div className="flex flex-wrap items-center gap-3 rounded-card border border-line bg-surface p-3">
              <input type="hidden" name="productId" value={productId} />
              {product.imageUrl && (
                <span className="relative size-14 flex-none overflow-hidden rounded-tile border border-line">
                  <SafeImage src={product.imageUrl} alt="" fill sizes="56px" className="object-cover" />
                </span>
              )}
              <div className="min-w-48 flex-1">
                <p className="text-title font-semibold text-ink">{product.name}</p>
                <p className="text-small text-ink-2">Bán theo {product.unit}</p>
              </div>
              <button type="button" onClick={() => setChoosingProduct(true)} className={linkButtonClass.neutral}>
                Đổi sản phẩm
              </button>
            </div>
          )}

          <div className="flex flex-col gap-1.5">
            <label htmlFor="harvestDate" className={sellerLabel}>
              Ngày thu hoạch <span className="text-danger">*</span>
            </label>
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Chọn nhanh ngày thu hoạch">
              {HARVEST_CHOICES.map(({ offset, label }) => {
                const date = addDays(today, offset);
                return (
                  <button key={label} type="button" onClick={() => setHarvestDate(date)} aria-pressed={harvestDate === date} className={chip(harvestDate === date)}>
                    {label} · {formatDateVi(date).slice(0, 5)}
                  </button>
                );
              })}
            </div>
            <input
              id="harvestDate"
              name="harvestDate"
              type="date"
              value={harvestDate}
              max={addDays(today, 2)}
              onChange={(e) => setHarvestDate(e.target.value)}
              required
              className={sellerField}
            />
            <span className="text-small text-ink-2">
              {harvestDate && <>Thu hoạch ngày {formatDateVi(harvestDate)}. </>}Khai trước được 1–2 ngày nếu sắp thu hoạch.
            </span>
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="bestBefore" className={sellerLabel}>
              Hạn sử dụng <span className="text-danger">*</span>
            </label>
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Chọn nhanh số ngày hạn sử dụng">
              {shelfDayChoices(product.shelfDays).map((d) => {
                const date = addDays(harvestDate, d);
                return (
                  <button key={d} type="button" onClick={() => setShelfDays(d)} aria-pressed={shelfDays === d} className={chip(shelfDays === d)}>
                    +{d} ngày{date && ` · ${date.slice(0, 4) === harvestDate.slice(0, 4) ? formatDateVi(date).slice(0, 5) : formatDateVi(date)}`}
                    {d === product.shelfDays && " (gợi ý)"}
                  </button>
                );
              })}
            </div>
            <input
              id="bestBefore"
              name="bestBefore"
              type="date"
              value={bestBefore}
              min={addDays(harvestDate, 1)}
              onChange={(e) => {
                const days = daysBetween(harvestDate, e.target.value);
                if (Number.isFinite(days)) setShelfDays(days);
              }}
              required
              className={sellerField}
            />
            {bestBefore && (
              <span className="text-small text-ink-2">
                Dùng đến {formatDateVi(bestBefore)}, tức {shelfDays} ngày sau thu hoạch.
              </span>
            )}
            {lapsing.map((c) => {
              const days = daysBetween(harvestDate, c.expiryDate);
              return (
                <div key={c.id} className="flex flex-col items-start gap-2 rounded-card border border-warning-line bg-warning-soft px-3 py-2.5">
                  <p className="flex items-start gap-2 text-small text-ink">
                    <AlertTriangle className="mt-0.5 size-4 flex-none text-warning" aria-hidden />
                    <span>{lapseText(c)}</span>
                  </p>
                  {days >= 1 && (
                    <button type="button" onClick={() => setShelfDays(days)} className={linkButtonClass.outline}>
                      Rút hạn sử dụng về {formatDateVi(c.expiryDate)}
                    </button>
                  )}
                </div>
              );
            })}
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="declaredQuantity" className={sellerLabel}>
              Sản lượng <span className="text-danger">*</span>
            </label>
            <span className="flex items-center rounded-btn border border-line-strong focus-within:border-primary focus-within:ring-2 focus-within:ring-ring/30">
              <input
                id="declaredQuantity"
                name="declaredQuantity"
                type="number"
                inputMode="decimal"
                min={0.001}
                step="any"
                required
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                placeholder="Ví dụ: 250 hoặc 0,5"
                className="w-full min-w-0 rounded-btn bg-transparent px-3.5 py-2.5 text-title text-ink outline-none"
              />
              <span className="flex-none px-3.5 text-title text-ink-2">{product.unit}</span>
            </span>
            <span className="text-small text-ink-2">Số đơn vị bán thu hoạch được trong lô này.</span>
            {quantityWarning && (
              <p role="status" className="flex items-start gap-2 rounded-card border border-warning-line bg-warning-soft px-3 py-2.5 text-small text-ink">
                <AlertTriangle className="mt-0.5 size-4 flex-none text-warning" aria-hidden />
                <span>{quantityWarning}</span>
              </p>
            )}
          </div>

          <section className="rounded-card border border-line p-4" aria-labelledby="cn-di-kem">
            <h3 id="cn-di-kem" className="flex items-center gap-2 text-title font-semibold text-ink">
              <ShieldCheck className="size-5 text-primary" aria-hidden /> Chứng nhận đi kèm lô
            </h3>
            {approved.length === 0 ? (
              <p className="mt-1.5 text-small text-ink-2">
                Chưa có chứng nhận đã duyệt. <Link href="/nha-cung-cap/ho-so">Khai báo chứng nhận</Link> để lô có nhãn chứng nhận.
              </p>
            ) : (
              <ul className="mt-2 flex flex-col gap-1.5">
                {approved.map((c) => (
                  <li key={c.id} className="flex flex-wrap items-center gap-x-2 text-small text-ink-2">
                    <strong className="text-ink">{CERT_LABELS[c.type]}</strong>
                    <span>hiệu lực đến {formatDateVi(c.expiryDate)}</span>
                  </li>
                ))}
              </ul>
            )}
            <p className="mt-2 text-small text-ink-2">Kiểm duyệt viên đối chiếu lô với nhật ký và chứng nhận, thường trong 48 giờ; duyệt xong lô có mã QR để in tem.</p>
          </section>
        </div>

        <aside className="flex flex-col gap-4 lg:sticky lg:top-24 lg:rounded-card lg:border lg:border-line lg:bg-surface lg:p-4">
          <section aria-labelledby="xem-lai" className="hidden lg:block">
            <h3 id="xem-lai" className="mb-1 text-title font-bold text-ink">
              Xem lại
            </h3>
            <BatchReview rows={rows} warnings={warnings} />
          </section>
          <div className="flex items-center justify-end gap-3 border-t border-line pt-5 lg:flex-col-reverse lg:items-stretch lg:border-0 lg:pt-0">
            <Link href="/nha-cung-cap/lo-hang" className={secondaryClass}>
              Hủy
            </Link>
            <button type="submit" disabled={isPending} className={submitClass}>
              {isPending ? (
                <>
                  <Loader2 className="size-4 animate-spin" aria-hidden /> Đang gửi…
                </>
              ) : (
                "Gửi duyệt"
              )}
            </button>
          </div>
        </aside>
      </form>

      <Sheet open={confirming} onOpenChange={setConfirming}>
        <SheetContent side="bottom" className="max-h-[85dvh] gap-3 overflow-y-auto rounded-t-2xl px-4 pb-4" showCloseButton={false}>
          <SheetHeader className="px-0 pb-0">
            <SheetTitle className="text-[17px] font-bold">Xem lại trước khi gửi</SheetTitle>
          </SheetHeader>
          <BatchReview rows={rows} warnings={warnings} />
          <div className="flex gap-3">
            <button type="button" onClick={() => setConfirming(false)} className={`${secondaryClass} flex-1`}>
              Sửa lại
            </button>
            <button type="submit" form={formId} className={`${submitClass} flex-1`}>
              Xác nhận gửi
            </button>
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}
