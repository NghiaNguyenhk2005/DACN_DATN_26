import type { Metadata } from "next";
import { requireViewer } from "@/lib/data/account";
import { TotpPanel } from "./totp-panel";

export const metadata: Metadata = { title: "Bảo mật tài khoản" };

export default async function SecurityPage() {
  const viewer = await requireViewer("/tai-khoan/bao-mat");
  return (
    <div className="pb-10">
      <h1 className="py-4 font-serif text-h1-sm font-bold text-ink md:py-6 md:text-h1">Bảo mật tài khoản</h1>
      <TotpPanel enabled={viewer.totpEnabled === true} />
    </div>
  );
}
