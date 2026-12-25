"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import type { Schema } from "@farmery/contract";
import type { ActionResult } from "@/lib/problem";
import { loginHref } from "@/lib/session";
import { mutate } from "./account";
import { getProductReviews } from "./index";

const ID = /^\d{1,18}$/;
const INVALID = { ok: false, message: "Thông tin chưa hợp lệ, vui lòng tải lại trang." } as const;

export async function createReview(orderId: string, input: Schema<"ReviewInput">): Promise<ActionResult> {
  if (!ID.test(orderId) || !ID.test(input.orderItemId)) return INVALID;
  const result = await mutate(
    (api) => api.POST("/orders/{orderId}/reviews", { params: { path: { orderId } }, body: input }),
    "Chưa gửi được đánh giá.",
  );
  if (!result.ok && result.code === "UNAUTHENTICATED") redirect(loginHref(`/don-hang/${orderId}`));
  if (!result.ok) return result;
  refresh();
  return { ok: true, data: null };
}

export async function loadProductReviews(productId: string, cursor: string): Promise<ActionResult<Schema<"ProductReviews">>> {
  if (!ID.test(productId) || !/^\d{1,9}$/.test(cursor)) return INVALID;
  try {
    const data = await getProductReviews(productId, cursor);
    return data ? { ok: true, data } : INVALID;
  } catch {
    return { ok: false, message: "Chưa tải thêm được đánh giá. Vui lòng thử lại." };
  }
}
