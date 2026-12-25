import type { Problem } from "@farmery/contract";
import type { HttpError } from "@refinedev/core";

const RATE_LIMITED_MESSAGE = "Bạn thao tác quá nhanh, vui lòng thử lại sau ít phút.";

const MESSAGES: Record<string, string> = {
  OTP_INVALID: "Mã OTP không đúng.",
  OTP_EXPIRED: "Mã OTP đã hết hạn, vui lòng gửi lại mã.",
  UNAUTHENTICATED: "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.",
  FORBIDDEN_ROLE: "Tài khoản của bạn không có quyền thực hiện thao tác này.",
  TASK_ALREADY_DECIDED: "Việc duyệt này đã có quyết định trước đó.",
  CONFLICT: "Việc duyệt này đã có quyết định trước đó.",
  ORDER_STATUS_CHANGED: "Đơn vừa được chuyển bước. Kiểm tra trạng thái mới trước khi thao tác lại.",
  ORDER_TRANSITION_INVALID: "Đơn ở trạng thái này không chuyển bước được. Tải lại để xem trạng thái mới nhất.",
  ACCOUNT_ALREADY_LOCKED: "Tài khoản này đã bị khóa trước đó.",
  ACCOUNT_NOT_LOCKED: "Tài khoản này đang hoạt động, không cần mở khóa.",
  CANNOT_LOCK_SELF: "Bạn không thể tự khóa tài khoản của mình.",
  NOT_FOUND: "Không tìm thấy dữ liệu yêu cầu.",
  VALIDATION_FAILED: "Thông tin chưa hợp lệ, vui lòng kiểm tra lại.",
  NOT_IMPLEMENTED: "Chức năng đang được hoàn thiện phía máy chủ.",
  RATE_LIMITED: RATE_LIMITED_MESSAGE,
};

export const NETWORK_MESSAGE = "Không kết nối được máy chủ Farmery. Vui lòng thử lại sau ít phút.";

/** Câu báo lỗi tiếng Việt theo `Problem.code`; mã lạ thì dùng câu dự phòng của từng thao tác. */
export function problemMessage(problem: Partial<Problem> | undefined, status: number, fallback: string): string {
  const known = problem?.code ? MESSAGES[problem.code] : undefined;
  if (known) return known;
  if (status === 429) return RATE_LIMITED_MESSAGE;
  if (status === 501) return "Chức năng đang được hoàn thiện phía máy chủ.";
  if (status >= 500) return "Máy chủ Farmery đang gặp sự cố. Vui lòng thử lại sau ít phút.";
  return fallback;
}

export type ApiError = HttpError & { code?: string; retryAfter?: number };

type ApiResult<T> = { data?: T; error?: unknown; response: Response };

/** Trả `data` của client openapi-fetch, hoặc ném `HttpError` để Refine báo lỗi và tự đăng xuất khi 401. */
export async function unwrap<T>(request: Promise<ApiResult<T>>, fallback: string): Promise<T> {
  let result: ApiResult<T>;
  try {
    result = await request;
  } catch {
    throw { message: NETWORK_MESSAGE, statusCode: 0 } satisfies HttpError;
  }
  if (result.data !== undefined) return result.data;
  const status = result.response.status;
  const problem = result.error as Partial<Problem> | undefined;
  const retryAfter = Number(result.response.headers.get("Retry-After"));
  const message = (status === 429 || problem?.code === "OTP_EXPIRED" || problem?.code === "ACCOUNT_LOCKED") && problem?.detail
    ? problem.detail
    : problemMessage(problem, status, fallback);
  throw {
    message,
    statusCode: status,
    code: problem?.code,
    retryAfter: Number.isFinite(retryAfter) && retryAfter > 0 ? retryAfter : undefined,
  } satisfies ApiError;
}
