import type { Metadata } from "next";
import { getSellerPurchaseOrders } from "@/lib/data/seller";
import { PurchaseOrdersClient } from "./purchase-orders-client";

export const metadata: Metadata = {
  title: "Đơn thu mua từ Farmery",
  description: "Quản lý đơn thu mua nông sản theo lô của Farmery (1P), xác nhận hoặc từ chối đơn.",
};

export default async function SellerPurchaseOrdersPage() {
  const purchaseOrders = await getSellerPurchaseOrders();
  return <PurchaseOrdersClient initialOrders={purchaseOrders} />;
}
