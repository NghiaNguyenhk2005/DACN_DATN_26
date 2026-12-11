import { expect, test, type APIRequestContext } from "@playwright/test";
import { ADMIN_URL, API_URL } from "../../playwright.config";
import resetDemo from "../global-setup";
import { loginAdmin } from "../helpers";

test.beforeEach(() => resetDemo());

async function apiToken(request: APIRequestContext, email: string) {
  const otp = await (await request.post(`${API_URL}/auth/otp`, { data: { email } })).json();
  const login = await request.post(`${API_URL}/auth/login`, { data: { challengeId: otp.challengeId, code: otp.devCode } });
  return { Authorization: `Bearer ${(await login.json()).accessToken}` };
}

const vnDay = (offset: number) => new Date(Date.now() + offset * 86_400_000).toLocaleDateString("sv-SE", { timeZone: "Asia/Ho_Chi_Minh" });

/** Khai một lô thu hoạch ngày mai rồi trả id việc duyệt của lô đó. */
async function createBatchTask(request: APIRequestContext) {
  const seller = await apiToken(request, "nongdan@example.com");
  const created = await request.post(`${API_URL}/seller/batches`, {
    headers: seller,
    data: { productId: "1", harvestDate: vnDay(1), bestBefore: vnDay(8), declaredQuantity: 10 },
  });
  expect(created.status()).toBe(201);
  const batchId = (await created.json()).id;
  const staff = await apiToken(request, "kiemduyet@farmery.vn");
  const tasks = await (await request.get(`${API_URL}/admin/review-tasks?status=open&limit=100`, { headers: staff })).json();
  return tasks.items.find((t: { targetId: string }) => t.targetId === batchId).id as string;
}

test("duyệt lô: đối chiếu nằm trên nút quyết định, duyệt xong có QR và sang được việc kế tiếp", async ({ page, request }) => {
  await createBatchTask(request);
  const taskId = await createBatchTask(request);
  const { unit } = await (await request.get(`${API_URL}/products/1`)).json();

  await loginAdmin(page, "kiemduyet@farmery.vn");
  await page.goto(`${ADMIN_URL}/kiem-duyet/${taskId}`);

  const checklist = page.locator(".ant-card", { hasText: "Đối chiếu (tự tính" }).last();
  const decision = page.getByRole("region", { name: "Quyết định duyệt" });
  await expect(checklist).toBeVisible();
  expect((await checklist.boundingBox())!.y).toBeLessThan((await decision.boundingBox())!.y);
  await expect(checklist.locator("li", { hasText: "Ngày thu hoạch" }).getByRole("img", { name: "check-circle" })).toBeVisible();
  await expect(page.getByText(`10 ${unit}`, { exact: true })).toBeVisible();

  await decision.getByRole("button", { name: "Duyệt", exact: true }).click();
  await page.locator(".ant-popconfirm").getByRole("button", { name: "Duyệt" }).click();
  await expect(page.getByText("Mã QR truy xuất")).toBeVisible();

  await decision.getByRole("button", { name: "Việc kế tiếp" }).click();
  await expect(page).toHaveURL(new RegExp(`/kiem-duyet/(?!${taskId}$)\\d+$`));
  await expect(decision.getByRole("button", { name: "Từ chối" })).toBeVisible();
});
