import "server-only";
import { cache } from "react";
import { connection } from "next/server";
import type { Schema } from "@farmery/contract";
import { createServerClient } from "@/lib/server-api";
import type { ProductQuery } from "@/lib/filters";

// Lớp dữ liệu cho Server Components: mọi trang công khai gọi API qua đây, không gọi thẳng client.
// Client chuyển IP khách sang API (xem lib/server-api.ts) nên giới hạn tần suất tính theo từng khách.
const api = createServerClient();

export class ApiUnavailableError extends Error {
  constructor(
    readonly status: number | null,
    options?: ErrorOptions,
  ) {
    super(status ? `API trả mã ${status}` : "Không kết nối được API", options);
    this.name = "ApiUnavailableError";
  }

  /** API có thao tác này trong hợp đồng nhưng chưa làm (501 NOT_IMPLEMENTED). */
  get notImplemented() {
    return this.status === 501;
  }
}

export type Sent<T> = { data?: T; error?: unknown; response: Response };

export async function send<T>(call: () => Promise<Sent<T>>): Promise<Sent<T>> {
  // Dựng theo từng request: không dựng tĩnh lúc build, trạng thái thu hồi có hiệu lực ngay.
  await connection();
  try {
    return await call();
  } catch (cause) {
    throw new ApiUnavailableError(null, { cause });
  }
}

async function required<T>(call: () => Promise<Sent<T>>): Promise<T> {
  const { data, response } = await send(call);
  if (data === undefined) throw new ApiUnavailableError(response.status);
  return data;
}

async function optional<T>(call: () => Promise<Sent<T>>): Promise<T | null> {
  const { data, response } = await send(call);
  if (data !== undefined) return data;
  // 400 ở đây là tham số đường dẫn sai định dạng (vd mã truy xuất quá ngắn) — coi như không tồn tại.
  if (response.status === 404 || response.status === 400) return null;
  throw new ApiUnavailableError(response.status);
}

export type ProductPage = { items: Schema<"ProductCard">[]; nextCursor: string | null; total: number };

// Layout và trang danh mục cùng cần cây danh mục: gộp thành một lần gọi trong mỗi request.
export const getCategories = cache((): Promise<Schema<"Category">[]> => required(() => api.GET("/categories")));

export const getDeliverySettings = cache((): Promise<Schema<"DeliverySettings">> =>
  required(() => api.GET("/shop/delivery-settings")));

export const searchProducts = (query: ProductQuery): Promise<ProductPage> =>
  required(() => api.GET("/products", { params: { query } }));

export const getProduct = (productId: string): Promise<Schema<"ProductDetail"> | null> =>
  optional(() => api.GET("/products/{productId}", { params: { path: { productId } } }));

export const getProductReviews = (productId: string, cursor?: string): Promise<Schema<"ProductReviews"> | null> =>
  optional(() => api.GET("/products/{productId}/reviews", { params: { path: { productId }, query: { cursor, limit: 5 } } }));

export const getTrace = (traceCode: string): Promise<Schema<"TraceView"> | null> =>
  optional(() => api.GET("/public/trace/{traceCode}", { params: { path: { traceCode } } }));

export const getSupplier = (supplierId: string): Promise<Schema<"SupplierProfile"> | null> =>
  optional(() => api.GET("/suppliers/{supplierId}", { params: { path: { supplierId } } }));

export const getSearchSuggest = (q: string): Promise<Schema<"SearchSuggest">> =>
  required(() => api.GET("/search/suggest", { params: { query: { q } } }));
