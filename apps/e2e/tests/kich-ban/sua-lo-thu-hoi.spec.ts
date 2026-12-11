import { expect, test, type APIRequestContext } from "@playwright/test";
import { ADMIN_URL, API_URL, SHOP_URL } from "../../playwright.config";
import resetDemo from "../global-setup";
import { loginAdmin, loginShop } from "../helpers";

test.beforeEach(() => resetDemo());

type Auth = { Authorization: string };

async function apiToken(request: APIRequestContext, email: string): Promise<Auth> {
  const otp = await (await request.post(`${API_URL}/auth/otp`, { data: { email } })).json();
  const login = await request.post(`${API_URL}/auth/login`, { data: { challengeId: otp.challengeId, code: otp.devCode } });
  return { Authorization: `Bearer ${(await login.json()).accessToken}` };
}

const vnDay = (offset: number) => new Date(Date.now() + offset * 86_400_000).toLocaleDateString("sv-SE", { timeZone: "Asia/Ho_Chi_Minh" });

async function createBatch(request: APIRequestContext, seller: Auth) {
  const created = await request.post(`${API_URL}/seller/batches`, {
    headers: seller,
    data: { productId: "1", harvestDate: vnDay(0), bestBefore: vnDay(7), declaredQuantity: 10 },
  });
  expect(created.status()).toBe(201);
  return (await created.json()).id as string;
}

async function openTask(request: APIRequestContext, staff: Auth, targetId: string) {
  const tasks = await (await request.get(`${API_URL}/admin/review-tasks?status=open&limit=100`, { headers: staff })).json();
  return tasks.items.find((t: { targetId: string }) => t.targetId === targetId).id as string;
}

const reject = async (request: APIRequestContext, staff: Auth, taskId: string) =>
  expect((await request.post(`${API_URL}/admin/review-tasks/${taskId}/reject`, { headers: staff, data: { reason: "Thiếu nhật ký thu hoạch" } })).ok()).toBe(true);

const batchOf = async (request: APIRequestContext, seller: Auth, id: string) =>
  (await (await request.get(`${API_URL}/seller/batches/${id}`, { headers: seller })).json()) as { status: string; declaredQuantity: number; recalledAt?: string | null };

test("nhà cung cấp sửa sản lượng lô đang chờ duyệt rồi rút lô", async ({ page, request }) => {
  const seller = await apiToken(request, "nongdan@example.com");
  const batchId = await createBatch(request, seller);

  await loginShop(page, "nongdan@example.com");
  await page.goto(`${SHOP_URL}/nha-cung-cap/lo-hang/${batchId}`);
  await page.getByRole("button", { name: "Sửa thông tin lô" }).click();
  await page.getByLabel("Sản lượng").fill("25");
  await page.getByRole("button", { name: "Lưu thay đổi" }).click();
  await expect(page.getByRole("button", { name: "Lưu thay đổi" })).toBeHidden();
  await expect.poll(async () => (await batchOf(request, seller, batchId)).declaredQuantity).toBe(25);

  await page.getByRole("button", { name: "Rút lô" }).click();
  await expect(page).toHaveURL(`${SHOP_URL}/nha-cung-cap/lo-hang`);
  await expect.poll(async () => (await batchOf(request, seller, batchId)).status).toBe("hidden");
});

test("lô bị từ chối: nhà cung cấp sửa và nộp lại, kiểm duyệt có việc duyệt mới", async ({ page, request }) => {
  const seller = await apiToken(request, "nongdan@example.com");
  const staff = await apiToken(request, "kiemduyet@farmery.vn");
  const batchId = await createBatch(request, seller);
  await reject(request, staff, await openTask(request, staff, batchId));

  await loginShop(page, "nongdan@example.com");
  await page.goto(`${SHOP_URL}/nha-cung-cap/lo-hang/${batchId}`);
  await expect(page.getByRole("heading", { name: "Lô bị từ chối" })).toBeVisible();
  await expect(page.getByText("Thiếu nhật ký thu hoạch")).toBeVisible();
  await page.getByRole("button", { name: "Sửa & nộp lại lô (giữ nhật ký)" }).click();
  await page.getByLabel("Sản lượng").fill("12");
  await page.getByRole("button", { name: "Lưu & gửi duyệt lại" }).click();

  await expect(page.getByRole("heading", { name: /^Chờ duyệt/ })).toBeVisible();
  const after = await batchOf(request, seller, batchId);
  expect(after).toMatchObject({ status: "pending_review", declaredQuantity: 12 });
  expect(await openTask(request, staff, batchId)).toBeTruthy();
});

test("sản phẩm bị từ chối: nhà cung cấp sửa tên rồi gửi duyệt lại", async ({ page, request }) => {
  const seller = await apiToken(request, "nongdan@example.com");
  const staff = await apiToken(request, "kiemduyet@farmery.vn");
  const created = await request.post(`${API_URL}/seller/products`, {
    headers: seller,
    data: { categoryId: "13", name: "Mâm xôi thử nghiệm", unit: "hộp" },
  });
  expect(created.status()).toBe(201);
  const productId = (await created.json()).id as string;
  await reject(request, staff, await openTask(request, staff, productId));

  await loginShop(page, "nongdan@example.com");
  await page.goto(`${SHOP_URL}/nha-cung-cap/san-pham`);
  const card = page.getByRole("listitem").filter({ hasText: "Mâm xôi thử nghiệm" });
  await expect(card.getByText("Thiếu nhật ký thu hoạch")).toBeVisible();
  await card.getByRole("button", { name: "Sửa rồi gửi duyệt lại" }).click();
  await card.getByPlaceholder("Tên sản phẩm").fill("Mâm xôi thử nghiệm đã sửa");
  await card.getByRole("button", { name: "Gửi duyệt lại" }).click();

  await expect(page.getByRole("listitem").filter({ hasText: "Mâm xôi thử nghiệm đã sửa" }).getByText("Chờ duyệt", { exact: true })).toBeVisible();
  const products = (await (await request.get(`${API_URL}/seller/products`, { headers: seller })).json()) as { id: string; name: string; status: string }[];
  expect(products.find((p) => p.id === productId)).toMatchObject({ name: "Mâm xôi thử nghiệm đã sửa", status: "pending_review" });
});

test("kiểm duyệt thu hồi lô đã duyệt: phải ghi lý do, lô bị khóa", async ({ page, request }) => {
  const seller = await apiToken(request, "nongdan@example.com");
  const staff = await apiToken(request, "kiemduyet@farmery.vn");
  const batchId = await createBatch(request, seller);
  const taskId = await openTask(request, staff, batchId);
  expect((await request.post(`${API_URL}/admin/review-tasks/${taskId}/approve`, { headers: staff })).ok()).toBe(true);

  await loginAdmin(page, "kiemduyet@farmery.vn");
  await page.goto(`${ADMIN_URL}/kiem-duyet/${taskId}`);
  await page.getByRole("button", { name: "Thu hồi lô", exact: true }).click();
  const dialog = page.getByRole("dialog");
  const confirm = dialog.getByRole("button", { name: "Xác nhận thu hồi" });
  await expect(confirm).toBeDisabled();
  await dialog.getByRole("textbox").fill("Phát hiện dư lượng thuốc bảo vệ thực vật");
  await confirm.click();

  await expect(page.getByText("Đã thu hồi lô hàng và khóa các dòng tồn liên quan.")).toBeVisible();
  await expect(page.getByText("Thu hồi lúc")).toBeVisible();
  await expect(page.getByRole("button", { name: "Thu hồi lô", exact: true })).toBeHidden();
  expect((await batchOf(request, seller, batchId)).recalledAt).toBeTruthy();
});
