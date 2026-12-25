import { ShieldCheck } from "lucide-react";
import type { Schema } from "@farmery/contract";
import { formatVnd } from "@/lib/format";
import { CERT_LABELS } from "@/lib/labels";

export type ProductDraft = { name: string; unit: string; price: string };

/** Thẻ xem trước sản phẩm theo dữ liệu đang nhập. */
export function ProductPreview({
  draft,
  category,
  certifications,
}: {
  draft: ProductDraft;
  category: string | null;
  certifications: Schema<"CertType">[];
}) {
  const price = Number(draft.price);
  return (
    <section aria-labelledby="xem-truoc">
      <h3 id="xem-truoc" className="mb-2 text-title font-bold text-ink">
        Xem trước
      </h3>
      <div className="flex flex-col gap-1.5 rounded-card border border-line bg-popover p-3.5">
        <p className="text-small text-ink-2">{category ?? "Chưa chọn danh mục"}</p>
        <p className="break-words text-title font-semibold text-ink">{draft.name.trim() || "Chưa đặt tên"}</p>
        <p className="text-title text-ink">
          <strong>{price > 0 ? formatVnd(price) : "Chưa có giá"}</strong>
          {draft.unit.trim() && <span className="text-ink-2"> / {draft.unit.trim()}</span>}
        </p>
        {certifications.length > 0 && (
          <ul className="flex flex-wrap gap-1.5">
            {certifications.map((t) => (
              <li key={t} className="inline-flex items-center gap-1 rounded-full bg-success-soft px-2.5 py-0.5 text-small font-semibold text-success">
                <ShieldCheck className="size-3.5" aria-hidden /> {CERT_LABELS[t]}
              </li>
            ))}
          </ul>
        )}
      </div>
      <p className="mt-2 text-small text-ink-2">Sản phẩm hiện cho người mua sau khi được duyệt và có lô mở bán.</p>
    </section>
  );
}
