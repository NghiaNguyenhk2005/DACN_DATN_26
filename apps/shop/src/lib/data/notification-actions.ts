"use server";

import { refresh, revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { mutate } from "./account";

/** Đường dẫn trong thông báo mà cửa hàng mở được; thông báo cho nhân viên thuộc trang quản trị. */
const SHOP_LINK = /^\/(don-hang|nha-cung-cap)(\/[a-z0-9-]+)*$/;

export async function openNotification(notificationId: string, link: string | null): Promise<void> {
  if (!/^\d+$/.test(notificationId)) return;
  // API trả 204 không có nội dung nên không cần đọc kết quả.
  await mutate(
    (api) => api.POST("/me/notifications/{notificationId}/read", { params: { path: { notificationId } } }),
    "Chưa đánh dấu được thông báo.",
  );
  if (link && SHOP_LINK.test(link)) {
    revalidatePath("/", "layout");
    redirect(link);
  }
  refresh();
}

export async function readAllNotifications(): Promise<void> {
  await mutate((api) => api.POST("/me/notifications/read-all"), "Chưa đánh dấu được thông báo.");
  refresh();
}
