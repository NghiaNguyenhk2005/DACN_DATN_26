import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import type { ApiClient, Schema } from "@farmery/contract";
import { NETWORK_MESSAGE, problemMessage, type ActionResult } from "@/lib/problem";
import { createServerClient } from "@/lib/server-api";
import { getSessionToken, loginHref } from "@/lib/session";
import { ApiUnavailableError, send, type Sent } from "./index";

// Lớp dữ liệu cần đăng nhập: token đọc từ cookie httpOnly, chỉ chạy phía máy chủ.

/** Client có gắn token của phiên hiện tại; null khi chưa đăng nhập. */
export async function authedClient(): Promise<ApiClient | null> {
  const token = await getSessionToken();
  return token ? createServerClient(token) : null;
}

export async function read<T>(call: (api: ApiClient) => Promise<Sent<T>>): Promise<T> {
  const api = await authedClient();
  if (!api) throw new ApiUnavailableError(401);
  const { data, response } = await send(() => call(api));
  if (data === undefined) throw new ApiUnavailableError(response.status);
  return data;
}

/** Tài khoản nhà cung cấp: có vai trò `seller` và gắn với một nhà cung cấp. */
export const isSeller = (viewer: Schema<"Me">) => viewer.roles.includes("seller") && Boolean(viewer.supplierId);

/** Người dùng của phiên hiện tại; null khi chưa đăng nhập hoặc token hết hạn. */
export const getViewer = cache(async (): Promise<Schema<"Me"> | null> => {
  const api = await authedClient();
  if (!api) return null;
  const { data, response } = await send(() => api.GET("/me"));
  if (data) return data;
  if (response.status === 401) return null;
  throw new ApiUnavailableError(response.status);
});

/** Trang cần đăng nhập: chưa đăng nhập thì chuyển /dang-nhap rồi quay lại `path`. */
export async function requireViewer(path: string): Promise<Schema<"Me">> {
  const viewer = await getViewer();
  if (!viewer) redirect(loginHref(path));
  return viewer;
}

export const getCart = cache((): Promise<Schema<"Cart">> => read((api) => api.GET("/cart")));

export const getAddresses = (): Promise<Schema<"Address">[]> => read((api) => api.GET("/me/addresses"));

/** Báo giá của giỏ hiện tại tới một địa chỉ; 422 (vd giỏ trống, ngoài vùng giao) trả câu báo lỗi. */
export async function getQuote(addressId: string): Promise<ActionResult<Schema<"CheckoutQuote">>> {
  const api = await authedClient();
  if (!api) throw new ApiUnavailableError(401);
  const { data, error, response } = await send(() => api.POST("/checkout/quote", { body: { addressId } }));
  if (data) return { ok: true, data };
  if (response.status === 422) {
    return { ok: false, message: problemMessage(error as Schema<"Problem">, 422, "Chưa tính được tiền cho đơn này.") };
  }
  throw new ApiUnavailableError(response.status);
}

export type OrderPage = { items: Schema<"OrderSummary">[]; nextCursor: string | null };

export const getMyOrders = (cursor?: string): Promise<OrderPage> =>
  read((api) => api.GET("/orders", { params: { query: { cursor, limit: 20 } } }));

/** Đơn kèm giờ của API lúc trả (header Date) để đồng hồ giữ chỗ không lệch theo máy người xem. */
export async function getOrder(orderId: string): Promise<{ order: Schema<"OrderDetail">; apiNow: number } | null> {
  const api = await authedClient();
  if (!api) throw new ApiUnavailableError(401);
  const { data, response } = await send(() => api.GET("/orders/{orderId}", { params: { path: { orderId } } }));
  if (data) return { order: data, apiNow: Date.parse(response.headers.get("date") ?? "") || Date.now() };
  if (response.status === 404 || response.status === 400) return null;
  throw new ApiUnavailableError(response.status);
}

export const getOrderReviews = (orderId: string): Promise<Schema<"OrderReview">[]> =>
  read((api) => api.GET("/orders/{orderId}/reviews", { params: { path: { orderId } } }));

/**
 * Thao tác ghi cho Server Action: lỗi trả về thành câu báo tiếng Việt thay vì ném.
 * Chưa đăng nhập hoặc token hết hạn trả `code: "UNAUTHENTICATED"` để action chuyển tới /dang-nhap.
 */
export async function mutate<T>(
  call: (api: ApiClient) => Promise<Sent<T>>,
  fallback: string,
  client?: ApiClient,
): Promise<ActionResult<T>> {
  const api = client ?? (await authedClient());
  if (!api) return { ok: false, code: "UNAUTHENTICATED", message: "Phiên đăng nhập đã hết hạn." };
  try {
    const { data, error, response } = await call(api);
    if (data !== undefined) return { ok: true, data };
    const problem = error as Partial<Schema<"Problem">> | undefined;
    if (response.status === 401 && (!problem?.code || problem.code === "UNAUTHENTICATED" || problem.code === "ACCOUNT_LOCKED")) {
      return { ok: false, code: "UNAUTHENTICATED", message: "Phiên đăng nhập đã hết hạn." };
    }
    return { ok: false, code: problem?.code, message: problemMessage(problem, response.status, fallback) };
  } catch {
    return { ok: false, code: "NETWORK", message: NETWORK_MESSAGE };
  }
}

/** Thêm vào giỏ: PUT đặt số lượng tuyệt đối nên cộng với số đang có trong giỏ. */
export async function addToCartWith(
  listingId: string,
  quantity: number,
  client?: ApiClient,
): Promise<ActionResult<Schema<"Cart">>> {
  const cart = await mutate((api) => api.GET("/cart"), "Không đọc được giỏ hàng.", client);
  if (!cart.ok) return cart;
  const current = cart.data.items.find((i) => i.listingId === listingId)?.quantity ?? 0;
  return mutate(
    (api) => api.PUT("/cart/items/{listingId}", { params: { path: { listingId } }, body: { quantity: current + quantity } }),
    "Chưa thêm được sản phẩm vào giỏ.",
    client,
  );
}

export type NotificationInbox = { items: Schema<"Notification">[]; unreadCount: number };

export type HeaderAccountData = {
  displayName: string;
  cartCount: number;
  isSeller: boolean;
  isWholesale: boolean;
  notifications: NotificationInbox | null;
};

const getInbox = (): Promise<NotificationInbox> =>
  read((api) => api.GET("/me/notifications", { params: { query: { limit: 10 } } }));

/** Tên, số món trong giỏ và thông báo cho đầu trang; lỗi API không làm hỏng đầu trang (coi như chưa đăng nhập). */
export async function getHeaderAccount(): Promise<HeaderAccountData | null> {
  try {
    const viewer = await getViewer();
    if (!viewer) return null;
    const [cart, notifications] = await Promise.all([
      viewer.roles.includes("buyer_retail") ? getCart().catch(() => null) : null,
      getInbox().catch(() => null),
    ]);
    return {
      displayName: viewer.displayName,
      cartCount: cart?.items.length ?? 0,
      isSeller: isSeller(viewer),
      isWholesale: viewer.roles.includes("buyer_wholesale"),
      notifications,
    };
  } catch {
    return null;
  }
}
