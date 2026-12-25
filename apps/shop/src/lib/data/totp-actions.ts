"use server";

import { refresh } from "next/cache";
import type { Schema } from "@farmery/contract";
import { NETWORK_MESSAGE, problemMessage, type ActionResult } from "@/lib/problem";
import { createServerClient } from "@/lib/server-api";
import { authedClient, getViewer, mutate } from "./account";

const SESSION_ENDED: ActionResult<never> = { ok: false, code: "UNAUTHENTICATED", message: "Phiên đăng nhập đã hết hạn." };

/** Gửi mã OTP tới email của chính tài khoản để xác nhận trước khi cấp khóa TOTP. */
export async function sendTotpEmailCode(): Promise<ActionResult<{ challengeId: string; devCode?: string }>> {
  const viewer = await getViewer();
  if (!viewer?.email) return SESSION_ENDED;
  try {
    const { data, error, response } = await createServerClient().POST("/auth/otp", { body: { email: viewer.email } });
    if (data) return { ok: true, data: { challengeId: data.challengeId, ...(data.devCode ? { devCode: data.devCode } : {}) } };
    return { ok: false, message: problemMessage(error as Schema<"Problem"> | undefined, response.status, "Chưa gửi được mã. Vui lòng thử lại.") };
  } catch {
    return { ok: false, code: "NETWORK", message: NETWORK_MESSAGE };
  }
}

export async function startTotpSetup(challengeId: string, code: string): Promise<ActionResult<{ provisioningUri: string }>> {
  return mutate((api) => api.POST("/me/totp/setup", { body: { challengeId, code } }), "Chưa tạo được mã QR.");
}

async function noContent(
  call: (api: NonNullable<Awaited<ReturnType<typeof authedClient>>>) => Promise<{ response: Response; error?: unknown }>,
  fallback: string,
): Promise<ActionResult> {
  const api = await authedClient();
  if (!api) return SESSION_ENDED;
  try {
    const { response, error } = await call(api);
    if (response.ok) {
      refresh();
      return { ok: true, data: null };
    }
    const problem = error as Partial<Schema<"Problem">> | undefined;
    return { ok: false, code: problem?.code, message: problemMessage(problem, response.status, fallback) };
  } catch {
    return { ok: false, code: "NETWORK", message: NETWORK_MESSAGE };
  }
}

export async function confirmTotp(code: string): Promise<ActionResult> {
  return noContent((api) => api.POST("/me/totp/confirm", { body: { code } }), "Chưa bật được xác thực hai lớp.");
}

export async function disableTotp(code: string): Promise<ActionResult> {
  return noContent((api) => api.DELETE("/me/totp", { body: { code } }), "Chưa tắt được xác thực hai lớp.");
}
