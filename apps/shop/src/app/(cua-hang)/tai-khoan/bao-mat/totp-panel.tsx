"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { QRCodeSVG } from "qrcode.react";
import { Button } from "@/components/ui/button";
import { confirmTotp, disableTotp, sendTotpEmailCode, startTotpSetup } from "@/lib/data/totp-actions";
import type { ActionResult } from "@/lib/problem";

const inputClass =
  "h-11 w-full max-w-xs rounded-btn border border-border bg-background px-3.5 text-center text-[18px] font-semibold tracking-[0.4em] outline-none focus-visible:border-leaf focus-visible:ring-2 focus-visible:ring-ring/40";

type Step =
  | { name: "idle" }
  | { name: "email"; challengeId: string; devCode?: string }
  | { name: "scan"; uri: string };

function secretOf(uri: string): string {
  return new URL(uri).searchParams.get("secret") ?? "";
}

/** Bật hoặc tắt xác thực hai lớp bằng ứng dụng tạo mã (FR1.7): email xác nhận, quét mã QR, nhập mã đầu tiên. */
export function TotpPanel({ enabled }: { enabled: boolean }) {
  const router = useRouter();
  const [step, setStep] = useState<Step>({ name: "idle" });
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [pending, start] = useTransition();

  const run = (action: () => Promise<ActionResult<unknown>>, onOk: (data: never) => void) =>
    start(async () => {
      const result = await action();
      if (!result.ok) {
        if (result.code === "UNAUTHENTICATED") { router.push("/dang-nhap?next=/tai-khoan/bao-mat"); return; }
        setError(result.message);
        return;
      }
      setError("");
      setCode("");
      onOk(result.data as never);
    });

  const codeField = (label: string, hint?: string) => (
    <label className="grid gap-1.5 text-small font-semibold text-ink-2">
      {label}
      <input className={inputClass} inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code} disabled={pending}
        onChange={(event) => setCode(event.target.value.replace(/[^0-9]/g, ""))} />
      {hint && <span className="font-normal text-muted-foreground">{hint}</span>}
    </label>
  );

  return (
    <section className="grid max-w-xl gap-4 rounded-card border border-border p-5" aria-labelledby="totp-title">
      <h2 id="totp-title" className="text-h3 font-semibold text-ink">Xác thực hai lớp</h2>
      <p className="text-small text-ink-2">
        {enabled
          ? "Đã bật. Khi đăng nhập và khi thanh toán đơn từ 2.000.000 đ, bạn nhập mã từ ứng dụng xác thực thay vì mã gửi qua email."
          : "Dùng ứng dụng tạo mã (Google Authenticator, Authy, ...) để bảo vệ tài khoản. Đây là lựa chọn của bạn, không bắt buộc."}
      </p>

      {enabled && (
        <form className="grid gap-3" onSubmit={(event) => { event.preventDefault(); run(() => disableTotp(code), () => router.refresh()); }}>
          {codeField("Mã hiện tại để tắt xác thực hai lớp")}
          <Button type="submit" variant="outline" disabled={pending || code.length !== 6} className="w-fit">Tắt xác thực hai lớp</Button>
        </form>
      )}

      {!enabled && step.name === "idle" && (
        <Button type="button" disabled={pending} className="w-fit"
          onClick={() => run(sendTotpEmailCode, (data: { challengeId: string; devCode?: string }) => setStep({ name: "email", ...data }))}>
          {pending ? "Đang gửi mã…" : "Bật xác thực hai lớp"}
        </Button>
      )}

      {!enabled && step.name === "email" && (
        <form className="grid gap-3" onSubmit={(event) => {
          event.preventDefault();
          run(() => startTotpSetup(step.challengeId, code), (data: { provisioningUri: string }) => setStep({ name: "scan", uri: data.provisioningUri }));
        }}>
          {codeField("Mã đã gửi tới email của bạn", step.devCode ? `Bản demo không gửi email thật. Mã của bạn: ${step.devCode}` : undefined)}
          <Button type="submit" disabled={pending || code.length !== 6} className="w-fit">Tiếp tục</Button>
        </form>
      )}

      {!enabled && step.name === "scan" && (
        <form className="grid gap-3" onSubmit={(event) => { event.preventDefault(); run(() => confirmTotp(code), () => { setStep({ name: "idle" }); router.refresh(); }); }}>
          <p className="text-small text-ink-2">Quét mã QR bằng ứng dụng xác thực, rồi nhập mã 6 số đang hiện trong ứng dụng.</p>
          <QRCodeSVG value={step.uri} size={176} aria-label="Mã QR thiết lập xác thực hai lớp" />
          <p className="text-small text-muted-foreground">Không quét được? Nhập khóa này vào ứng dụng: <code className="break-all font-semibold text-ink">{secretOf(step.uri)}</code></p>
          {codeField("Mã từ ứng dụng xác thực")}
          <Button type="submit" disabled={pending || code.length !== 6} className="w-fit">Xác nhận và bật</Button>
        </form>
      )}

      {error && <p role="alert" className="text-small text-danger">{error}</p>}
    </section>
  );
}
