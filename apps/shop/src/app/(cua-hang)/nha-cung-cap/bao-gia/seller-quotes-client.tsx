"use client";

import { useState, useTransition } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  CreditCard,
  FileCheck2,
  FileText,
  KeyRound,
  PenLine,
  Send,
  Truck,
  XCircle,
  type LucideIcon,
} from "lucide-react";
import type { Schema } from "@farmery/contract";
import { Badge, type Tone } from "@/components/farmery/status-badge";
import { Button } from "@/components/ui/button";
import { sellerConfirmContractOtp, sellerRequestContractOtp, sellerRespondQuote } from "@/lib/data/wholesale-actions";
import { formatDateVi, formatQty, formatTimeVi, formatVnd } from "@/lib/format";
import { quoteNeedsSupplier } from "@/lib/quotes";
import { cn } from "@/lib/utils";

type QuoteRequest = Schema<"QuoteRequest">;

const STATUS: Record<string, { label: string; tone: Tone; icon: LucideIcon }> = {
  sent: { label: "Cần báo giá", tone: "warning", icon: Clock },
  quoted: { label: "Đã báo giá · Chờ khách", tone: "neutral", icon: FileCheck2 },
  accepted: { label: "Khách đồng ý · Chờ ký OTP", tone: "warning", icon: FileText },
  confirmed: { label: "Đã ký HĐ · Chờ thanh toán", tone: "neutral", icon: CreditCard },
  paid: { label: "Đã thanh toán · Giao 1 đợt", tone: "success", icon: Truck },
  completed: { label: "Đã thanh toán · Giao 1 đợt", tone: "success", icon: Truck },
  rejected: { label: "Khách từ chối", tone: "danger", icon: XCircle },
};

const primaryButton = "h-11 rounded-btn bg-cta px-4 text-small font-semibold text-white hover:bg-cta-hover";
const fieldClass = "rounded-btn border border-line-strong bg-popover px-3 py-2 text-small outline-none focus:border-primary";

export function SellerQuotesClient({ initialQuotes }: { initialQuotes: QuoteRequest[] }) {
  // Chỉ xếp lúc mở trang để thẻ không nhảy chỗ sau khi xử lý
  const [quotes, setQuotes] = useState<QuoteRequest[]>(() =>
    [...initialQuotes].sort((a, b) => Number(quoteNeedsSupplier(b)) - Number(quoteNeedsSupplier(a))),
  );
  const [activeFormId, setActiveFormId] = useState<string | null>(null);

  const [price, setPrice] = useState<string>("");
  const [qty, setQty] = useState<string>("");
  const [deliveryDate, setDeliveryDate] = useState<string>("");
  const [note, setNote] = useState<string>("");

  const [otpId, setOtpId] = useState<string | null>(null);
  const [otpCode, setOtpCode] = useState("");
  const [otpDevHint, setOtpDevHint] = useState<string | null>(null);

  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ id: string; type: "success" | "error"; text: string } | null>(null);
  const [pending, startTransition] = useTransition();
  const total = Number(price) * Number(qty);

  const handleOpenForm = (q: QuoteRequest) => {
    setActiveFormId(q.id);
    setPrice(q.estimatedUnitPrice ? String(q.estimatedUnitPrice) : "");
    setQty(String(q.quantity));
    setDeliveryDate(q.neededBy);
    setNote("");
    setFeedback(null);
  };

  const handleSubmitQuote = (id: string) => {
    const p = Number(price);
    const numQty = Number(qty);
    if (!p || p <= 0 || !numQty || numQty <= 0 || !deliveryDate) {
      setFeedback({ id, type: "error", text: "Vui lòng nhập đầy đủ đơn giá, sản lượng và ngày giao." });
      return;
    }

    setLoadingId(id);
    setFeedback(null);
    startTransition(async () => {
      const res = await sellerRespondQuote(id, {
        proposedPrice: p,
        proposedQty: numQty,
        proposedDelivery: deliveryDate,
        note: note.trim() || undefined,
      });
      setLoadingId(null);
      if (res.ok) {
        setQuotes((prev) => prev.map((item) => (item.id === id ? res.data : item)));
        setActiveFormId(null);
        setFeedback({ id, type: "success", text: "Đã gửi báo giá cho doanh nghiệp mua sỉ." });
      } else {
        setFeedback({ id, type: "error", text: res.message });
      }
    });
  };

  const handleRequestOtp = (id: string) => {
    setLoadingId(id);
    setFeedback(null);
    setOtpCode("");
    startTransition(async () => {
      const res = await sellerRequestContractOtp(id);
      setLoadingId(null);
      if (res.ok) {
        setOtpId(id);
        setOtpDevHint(res.data.devCode ?? null);
        setFeedback({ id, type: "success", text: res.data.message });
      } else {
        setFeedback({ id, type: "error", text: res.message });
      }
    });
  };

  const handleConfirmOtp = (id: string) => {
    if (!otpCode.trim()) return;
    setLoadingId(id);
    setFeedback(null);
    startTransition(async () => {
      const res = await sellerConfirmContractOtp(id, otpCode);
      setLoadingId(null);
      if (res.ok) {
        setQuotes((prev) => prev.map((item) => (item.id === id ? res.data : item)));
        setOtpId(null);
        setOtpCode("");
        setFeedback({ id, type: "success", text: "Đã ký hợp đồng. Hai bên đã đủ chữ ký, chờ khách sỉ thanh toán." });
      } else {
        setFeedback({ id, type: "error", text: res.message });
      }
    });
  };

  return (
    <ul className="flex flex-col gap-4">
      {quotes.map((q) => {
        const isResponding = activeFormId === q.id;
        const isLoading = loadingId === q.id || pending;
        const itemFeedback = feedback?.id === q.id ? feedback : null;
        const actionNeeded = quoteNeedsSupplier(q);
        const status = STATUS[q.status];

        return (
          <li
            key={q.id}
            data-can-xu-ly={actionNeeded || undefined}
            className={cn("rounded-card border p-4", actionNeeded ? "border-warning-line bg-warning-soft" : "border-line bg-surface")}
          >
            <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-line pb-2.5">
              <div>
                <span className="text-caption font-bold text-subtle">Mã RFQ: #{q.id}</span>
                <h3 className="text-title font-semibold text-ink">{q.buyerName}</h3>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {status && (
                  <Badge tone={status.tone} icon={status.icon} className={actionNeeded ? "bg-popover" : undefined}>
                    {status.label}
                  </Badge>
                )}
                <span className="text-caption text-subtle">Gửi lúc {formatTimeVi(q.createdAt)}</span>
              </div>
            </div>

            <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-small md:grid-cols-4">
              <div>
                <dt className="text-caption text-subtle">Sản phẩm</dt>
                <dd className="font-semibold text-ink">{q.productName}</dd>
              </div>
              <div>
                <dt className="text-caption text-subtle">Sản lượng yêu cầu</dt>
                <dd className="font-medium text-ink">
                  {formatQty(q.quantity)} {q.saleUnit}
                </dd>
              </div>
              <div>
                <dt className="text-caption text-subtle">Ngày cần hàng</dt>
                <dd className="font-medium text-ink">{formatDateVi(q.neededBy)}</dd>
              </div>
              <div>
                <dt className="text-caption text-subtle">Đơn giá bậc dự kiến</dt>
                <dd className="font-medium text-ink">
                  {q.estimatedUnitPrice !== null ? `${formatVnd(q.estimatedUnitPrice)}/${q.saleUnit}` : "—"}
                </dd>
              </div>
            </dl>

            {q.note && <p className="mt-2.5 rounded-tile bg-popover px-3 py-2 text-small text-ink-2">“{q.note}”</p>}

            {q.status === "sent" && !isResponding && (
              <div className="mt-4 flex justify-end border-t border-line pt-3">
                <Button onClick={() => handleOpenForm(q)} className={primaryButton}>
                  <Send className="mr-1.5 size-4" aria-hidden /> Báo giá
                </Button>
              </div>
            )}

            {q.status === "sent" && isResponding && (
              <div className="mt-4 rounded-card border border-line-strong bg-popover p-4">
                <h4 className="text-small font-bold text-ink">Báo giá cho khách</h4>
                <p className="text-caption text-ink-2">Chỉ gửi được một lần cho mỗi yêu cầu.</p>
                <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <label className="flex flex-col gap-1 text-caption font-medium text-ink">
                    Đơn giá đề xuất (VNĐ/{q.saleUnit}) *
                    <input type="number" min={1000} value={price} onChange={(e) => setPrice(e.target.value)} placeholder="vd: 52000" className={fieldClass} />
                  </label>
                  <label className="flex flex-col gap-1 text-caption font-medium text-ink">
                    Sản lượng đáp ứng ({q.saleUnit}) *
                    <input type="number" min={1} value={qty} onChange={(e) => setQty(e.target.value)} placeholder={String(q.quantity)} className={fieldClass} />
                  </label>
                  <label className="flex flex-col gap-1 text-caption font-medium text-ink">
                    Ngày giao đề xuất *
                    <input type="date" value={deliveryDate} onChange={(e) => setDeliveryDate(e.target.value)} className={fieldClass} />
                  </label>
                </div>
                <label className="mt-2.5 flex flex-col gap-1 text-caption font-medium text-ink">
                  Ghi chú cho bên mua (quy cách, bao bì, điều kiện giao...)
                  <textarea
                    rows={2}
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="vd: Bao bì sọt nhựa 20kg có lót xốp, giao tại kho trung chuyển Farmery..."
                    className={fieldClass}
                  />
                </label>
                <p role="status" aria-label="Thành tiền" className="mt-3 rounded-btn bg-surface px-3 py-2 text-small text-ink-2">
                  Thành tiền:{" "}
                  <strong className="text-title text-ink">{total > 0 ? formatVnd(Math.round(total)) : "—"}</strong>
                </p>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <Button disabled={isLoading} onClick={() => handleSubmitQuote(q.id)} className={primaryButton}>
                    {isLoading ? "Đang gửi báo giá…" : "Gửi báo giá cho khách sỉ"}
                  </Button>
                  <Button variant="outline" onClick={() => setActiveFormId(null)} className="h-11 text-small">
                    Đóng lại
                  </Button>
                </div>
              </div>
            )}

            {q.quoteResponse && (
              <div className="mt-3 rounded-card bg-popover p-3 text-small">
                <span className="block text-caption font-bold text-primary">Báo giá bạn đã gửi:</span>
                <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-ink">
                  <span>
                    Đơn giá: <strong>{formatVnd(q.quoteResponse.proposedPrice ?? 0)}/{q.saleUnit}</strong>
                  </span>
                  <span>
                    Sản lượng: <strong>{formatQty(q.quoteResponse.proposedQty ?? 0)} {q.saleUnit}</strong>
                  </span>
                  <span>
                    Ngày giao: <strong>{formatDateVi(q.quoteResponse.proposedDelivery ?? "")}</strong>
                  </span>
                </div>
                {q.quoteResponse.note && (
                  <p className="mt-1 text-caption text-ink-2 italic">“{q.quoteResponse.note}”</p>
                )}
              </div>
            )}

            {q.contract && (
              <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-small text-ink-2">
                <span>Mã hợp đồng: <strong className="text-ink">{q.contract.contractCode}</strong></span>
                <span>Tổng giá trị: <strong className="text-ink">{formatVnd(q.contract.totalAmount ?? 0)}</strong></span>
                <span>Trạng thái HĐ: <strong className="text-ink">{q.contract.status === "concluded" ? "Đã giao kết (đủ hai chữ ký)" : "Bản nháp chờ ký"}</strong></span>
              </div>
            )}

            {q.contract && <SignatureStatus contract={q.contract} />}

            {/* Nhà cung cấp ký hợp đồng sau khi khách sỉ đã ký */}
            {q.status === "accepted" && q.contract && !q.contract.supplierSignedAt && (
              <div className="mt-3 rounded-card border border-line-strong bg-popover p-3">
                {!q.contract.buyerSignedAt ? (
                  <p className="text-small text-ink-2">Chờ khách sỉ ký trước, sau đó bạn ký xác nhận giao kết bằng mã OTP.</p>
                ) : otpId === q.id ? (
                  <div className="flex flex-wrap items-center gap-3">
                    <label className="flex items-center gap-2">
                      <KeyRound className="size-4 text-ink-2" aria-hidden />
                      <span className="text-small font-semibold text-ink">Nhập mã OTP 6 số:</span>
                      <input
                        type="text"
                        inputMode="numeric"
                        maxLength={6}
                        value={otpCode}
                        onChange={(e) => setOtpCode(e.target.value)}
                        placeholder="123456"
                        className="w-28 rounded-btn border border-line-strong bg-popover px-3 py-1.5 text-center font-mono font-bold tracking-widest text-ink outline-none focus:border-primary"
                      />
                    </label>
                    <Button disabled={isLoading || otpCode.length < 6} onClick={() => handleConfirmOtp(q.id)} className={primaryButton}>
                      {isLoading ? "Đang xác thực…" : "Xác nhận ký hợp đồng"}
                    </Button>
                    <Button variant="outline" onClick={() => setOtpId(null)} className="h-11 text-small">
                      Hủy
                    </Button>
                    {otpDevHint && (
                      <span className="text-caption text-ink-2 italic">
                        (Mã demo: <strong>{otpDevHint}</strong>)
                      </span>
                    )}
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-small text-ink">Khách sỉ đã ký. Bạn ký để hoàn tất giao kết, sau đó khách sỉ thanh toán.</span>
                    <Button disabled={isLoading} onClick={() => handleRequestOtp(q.id)} className={primaryButton}>
                      <PenLine className="mr-1.5 size-4" aria-hidden /> Ký hợp đồng
                    </Button>
                  </div>
                )}
              </div>
            )}

            {q.payment && (
              <div className="mt-1.5 flex items-center gap-1.5 text-small text-success">
                <CheckCircle2 className="size-4 flex-none" aria-hidden />
                Khách sỉ đã thanh toán {formatVnd(q.payment.amount ?? 0)} (Mã GD: {q.payment.reference})
              </div>
            )}

            {itemFeedback && (
              <div
                className={cn(
                  "mt-3 flex items-center gap-2 rounded-btn px-3 py-2 text-small",
                  itemFeedback.type === "success" ? "bg-success-soft text-success" : "bg-danger-soft text-danger-ink",
                )}
              >
                {itemFeedback.type === "success" ? (
                  <CheckCircle2 className="size-4 flex-none" aria-hidden />
                ) : (
                  <AlertCircle className="size-4 flex-none" aria-hidden />
                )}
                <span>{itemFeedback.text}</span>
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}

function SignatureStatus({ contract }: { contract: NonNullable<QuoteRequest["contract"]> }) {
  const parties = [
    { label: "Khách sỉ", signedAt: contract.buyerSignedAt },
    { label: "Nhà cung cấp", signedAt: contract.supplierSignedAt },
  ];
  return (
    <ul aria-label="Chữ ký hợp đồng" className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-caption">
      {parties.map((p) => (
        <li key={p.label} className={p.signedAt ? "text-success" : "text-subtle"}>
          {p.label}: {p.signedAt ? `đã ký lúc ${formatTimeVi(p.signedAt)}` : "chưa ký"}
        </li>
      ))}
    </ul>
  );
}
