import type { Schema } from "@farmery/contract";
import { api } from "../../lib/api";
import { fetchAll } from "../../lib/fetch-all";
import { unwrap } from "../../lib/problem";

export const ALL_ORDERS_KEY = ["orders", "all"];

export const loadOrders = () =>
  fetchAll<Schema<"OrderSummary">>((cursor) =>
    unwrap(api.GET("/admin/orders", { params: { query: { cursor, limit: 100 } } }), "Không tải được danh sách đơn."),
  );
