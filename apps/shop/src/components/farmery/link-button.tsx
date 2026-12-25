import Link from "next/link";
import { cn } from "@/lib/utils";

const BASE = "inline-flex min-h-10 items-center justify-center rounded-btn px-3.5 text-small font-semibold transition-colors";

/** Kiểu nút cho link điều hướng: `outline` cho hành động, `neutral` cho quay lại. */
export const linkButtonClass = {
  outline: cn(BASE, "border-[1.5px] border-primary text-primary hover:bg-surface hover:text-primary"),
  neutral: cn(BASE, "border border-line-strong text-ink-2 hover:bg-surface hover:text-ink"),
};

export function BackLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className={cn(linkButtonClass.neutral, "self-start")}>
      {children}
    </Link>
  );
}
