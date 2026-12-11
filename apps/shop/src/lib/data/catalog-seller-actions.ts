"use server";

import { revalidatePath } from "next/cache";
import type { Schema } from "@farmery/contract";
import type { ActionResult } from "@/lib/problem";
import { mutate } from "./account";

export async function updateSellerBatchAction(
  batchId: string,
  input: Schema<"BatchUpdateInput">,
): Promise<ActionResult<Schema<"Batch">>> {
  const result = await mutate(
    (api) =>
      api.PATCH("/seller/batches/{batchId}", {
        params: { path: { batchId } },
        body: input,
      }),
    "Không thể cập nhật thông tin lô hàng.",
  );
  revalidatePath(`/nha-cung-cap/lo-hang/${batchId}`);
  revalidatePath("/nha-cung-cap/lo-hang");
  revalidatePath("/nha-cung-cap");
  return result;
}

export async function withdrawSellerBatchAction(
  batchId: string,
): Promise<ActionResult<Schema<"Batch">>> {
  const result = await mutate(
    (api) =>
      api.POST("/seller/batches/{batchId}/withdraw", {
        params: { path: { batchId } },
      }),
    "Không thể rút lô đang chờ duyệt.",
  );
  revalidatePath(`/nha-cung-cap/lo-hang/${batchId}`);
  revalidatePath("/nha-cung-cap/lo-hang");
  revalidatePath("/nha-cung-cap");
  return result;
}

export async function updateSellerProductAction(
  productId: string,
  input: Schema<"ProductUpdateInput">,
): Promise<ActionResult<Schema<"SellerProduct">>> {
  const result = await mutate(
    (api) =>
      api.PATCH("/seller/products/{productId}", {
        params: { path: { productId } },
        body: input,
      }),
    "Không thể cập nhật và gửi duyệt lại sản phẩm.",
  );
  revalidatePath("/nha-cung-cap/san-pham");
  revalidatePath("/nha-cung-cap");
  return result;
}
