import type { Schema } from "@farmery/contract";
import { api } from "../../lib/api";
import { fetchAll } from "../../lib/fetch-all";
import { unwrap } from "../../lib/problem";

export const ALL_ORDERS_KEY = ["orders", "all"];

/** Mọi đơn; `q` lọc theo mã đơn hoặc số điện thoại giao hàng. */
export const loadOrders = (q?: string) =>
  fetchAll<Schema<"OrderSummary">>((cursor) =>
    unwrap(api.GET("/admin/orders", { params: { query: { q: q || undefined, cursor, limit: 100 } } }), "Không tải được danh sách đơn."),
  );
