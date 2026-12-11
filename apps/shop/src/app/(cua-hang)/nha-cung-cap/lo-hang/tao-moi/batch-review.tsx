import { AlertTriangle } from "lucide-react";

export type ReviewRow = { label: string; value: string };

/** Tóm tắt lô trước khi gửi: dùng ở cột "Xem lại" (desktop) và sheet xác nhận (màn hẹp). */
export function BatchReview({ rows, warnings }: { rows: ReviewRow[]; warnings: string[] }) {
  return (
    <div className="flex flex-col gap-3">
      <dl className="flex flex-col divide-y divide-line">
        {rows.map((r) => (
          <div key={r.label} className="flex items-baseline justify-between gap-3 py-2">
            <dt className="flex-none text-small text-ink-2">{r.label}</dt>
            <dd className="text-right text-title font-semibold text-ink">{r.value}</dd>
          </div>
        ))}
      </dl>
      {warnings.map((w) => (
        <p key={w} className="flex items-start gap-2 rounded-card border border-warning-line bg-warning-soft px-3 py-2 text-small text-ink">
          <AlertTriangle className="mt-0.5 size-4 flex-none text-warning" aria-hidden />
          <span>{w}</span>
        </p>
      ))}
      <p className="text-small text-ink-2">Chỉ sửa hoặc rút được khi lô còn chờ duyệt; duyệt rồi thì không sửa được.</p>
    </div>
  );
}
