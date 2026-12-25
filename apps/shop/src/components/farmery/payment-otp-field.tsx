"use client";

import { useState, useTransition } from "react";
import type { Schema } from "@farmery/contract";
import type { ActionResult } from "@/lib/problem";
import { Button } from "@/components/ui/button";

export function PaymentOtpField({ requestOtp, onChange, disabled }: {
  requestOtp: () => Promise<ActionResult<Schema<"PaymentOtpChallenge">>>;
  onChange: (proof: Schema<"PaymentOtpProof"> | undefined) => void;
  disabled: boolean;
}) {
  const [challenge, setChallenge] = useState<Schema<"PaymentOtpChallenge">>();
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [sending, startSending] = useTransition();
  const totp = challenge?.method === "totp";

  return (
    <div className="mb-3 grid gap-2">
      <Button type="button" variant="outline" disabled={disabled || sending} onClick={() => startSending(async () => {
        const result = await requestOtp();
        if (!result.ok) { setError(result.message); return; }
        setError("");
        setChallenge(result.data);
        setCode("");
        onChange(undefined);
      })}>{challenge ? (totp ? "Xác thực lại" : "Gửi lại OTP thanh toán") : "Gửi OTP thanh toán"}</Button>
      {challenge && (
        <label className="grid gap-1 text-small">
          {totp ? "Mã từ ứng dụng xác thực" : "Mã OTP thanh toán"}
          <input className="h-11 rounded-btn border border-border px-3" autoComplete="one-time-code" inputMode="numeric"
            disabled={disabled || sending} maxLength={6} value={code} onChange={(event) => {
              const value = event.target.value.replace(/[^0-9]/g, "");
              setCode(value);
              onChange(value.length === 6 ? { challengeId: challenge.challengeId, code: value } : undefined);
            }} />
          {challenge.devCode && <span>Mã OTP demo {challenge.devCode}</span>}
        </label>
      )}
      {error && <p className="text-small text-danger" role="alert">{error}</p>}
    </div>
  );
}
