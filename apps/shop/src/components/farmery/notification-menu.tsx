"use client";

import { useTransition } from "react";
import { Bell, CheckCheck } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { NotificationInbox } from "@/lib/data/account";
import { openNotification, readAllNotifications } from "@/lib/data/notification-actions";
import { cn } from "@/lib/utils";

const formatAt = (iso: string) =>
  new Date(iso).toLocaleString("vi-VN", {
    timeZone: "Asia/Ho_Chi_Minh",
    hour: "2-digit",
    minute: "2-digit",
    day: "2-digit",
    month: "2-digit",
  });

export function NotificationMenu({ inbox, compact }: { inbox: NotificationInbox; compact: boolean }) {
  const [pending, startTransition] = useTransition();
  const { items, unreadCount } = inbox;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className={cn(
          "relative flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-btn text-ink-2 outline-none focus-visible:ring-2 focus-visible:ring-ring md:min-w-0",
          compact && "max-md:hidden",
        )}
        aria-label={`Thông báo, ${unreadCount} chưa đọc`}
      >
        <Bell className="size-6 md:size-[20px]" aria-hidden />
        {unreadCount > 0 && (
          <span className="absolute right-0 top-1 flex h-[17px] min-w-[17px] items-center justify-center rounded-full bg-cta px-1 text-[10px] font-bold text-white md:-right-2 md:-top-1.5">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="max-h-[420px] w-80 rounded-card p-1.5">
        <DropdownMenuGroup>
          <DropdownMenuLabel className="px-2.5 py-2 text-title font-semibold text-ink">Thông báo</DropdownMenuLabel>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        {items.length === 0 && <p className="px-2.5 py-3 text-small text-muted-foreground">Chưa có thông báo.</p>}
        {items.map((item) => (
          <DropdownMenuItem
            key={item.id}
            disabled={pending}
            onClick={() => startTransition(() => openNotification(item.id, item.link))}
            className="flex min-h-11 flex-col items-start gap-0.5 px-2.5 py-2"
          >
            <span className={cn("text-title text-ink-2", !item.readAt && "font-semibold text-ink")}>{item.title}</span>
            <span className="text-small text-muted-foreground">{item.body}</span>
            <span className="text-small text-muted-foreground">{formatAt(item.createdAt)}</span>
          </DropdownMenuItem>
        ))}
        {unreadCount > 0 && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              disabled={pending}
              onClick={() => startTransition(() => readAllNotifications())}
              className="min-h-11 gap-2.5 px-2.5 text-title text-ink-2"
            >
              <CheckCheck className="size-[18px]" aria-hidden /> Đánh dấu đã đọc tất cả
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
