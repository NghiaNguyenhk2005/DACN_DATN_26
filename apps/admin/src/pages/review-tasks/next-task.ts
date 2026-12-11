import type { Schema } from "@farmery/contract";
import { api } from "../../lib/api";
import { unwrap } from "../../lib/problem";

/** Việc `open` tạo sớm nhất, trừ việc đang xem; null khi hàng đợi đã hết. Đọc hết các trang vì API xếp mới trước. */
export async function findOldestOpenTask(excludeId: string): Promise<string | null> {
  let oldest: Schema<"ReviewTask"> | undefined;
  let cursor: string | undefined;
  do {
    const page = await unwrap(
      api.GET("/admin/review-tasks", { params: { query: { status: "open", limit: 100, cursor } } }),
      "Chưa tải được hàng đợi duyệt.",
    );
    for (const t of page.items) {
      if (t.id !== excludeId && (!oldest || t.createdAt < oldest.createdAt)) oldest = t;
    }
    cursor = page.nextCursor ?? undefined;
  } while (cursor);
  return oldest?.id ?? null;
}
