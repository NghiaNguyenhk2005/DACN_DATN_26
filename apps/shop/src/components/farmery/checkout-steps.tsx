import { Fragment } from "react";
import { cn } from "@/lib/utils";

const STEPS = ["Giỏ hàng", "Giao hàng & thanh toán", "Xác nhận"];

/** Thanh bước mua hàng: Giỏ hàng, Giao hàng & thanh toán, Xác nhận. */
export function CheckoutSteps({ current }: { current: 0 | 1 | 2 }) {
  return (
    <ol className="flex flex-wrap items-center gap-x-2 gap-y-1 py-3 text-caption md:py-5 md:text-small" aria-label="Các bước mua hàng">
      {STEPS.map((label, i) => (
        <Fragment key={label}>
          <li
            aria-current={i === current ? "step" : undefined}
            className={cn(i <= current ? "font-semibold text-primary" : "text-subtle", i !== current && "max-sm:hidden")}
          >
            {i + 1}. {label}
          </li>
          {i < STEPS.length - 1 && (
            <li aria-hidden className={cn("h-px w-6 bg-line-strong", i !== current && "max-sm:hidden")} />
          )}
        </Fragment>
      ))}
    </ol>
  );
}
