"use server";

import { revalidatePath } from "next/cache";
import type { Schema } from "@farmery/contract";
import type { ActionResult } from "@/lib/problem";
import { mutate } from "./account";

export async function confirmSellerPurchaseOrder(
  id: string,
): Promise<ActionResult<Schema<"PurchaseOrder">>> {
  const result = await mutate(
    (api) =>
      api.POST("/seller/purchase-orders/{id}/confirm", {
        params: { path: { id } },
      }),
    "Không thể xác nhận đơn thu mua. Vui lòng thử lại.",
  );
  revalidatePath("/nha-cung-cap/don-thu-mua");
  revalidatePath("/nha-cung-cap");
  return result;
}

export async function rejectSellerPurchaseOrder(
  id: string,
  reason?: string,
): Promise<ActionResult<Schema<"PurchaseOrder">>> {
  const result = await mutate(
    (api) =>
      api.POST("/seller/purchase-orders/{id}/reject", {
        params: { path: { id } },
        body: { reason: reason?.trim() || undefined },
      }),
    "Không thể từ chối đơn thu mua. Vui lòng thử lại.",
  );
  revalidatePath("/nha-cung-cap/don-thu-mua");
  revalidatePath("/nha-cung-cap");
  return result;
}
