import { HttpStatus, Inject, Injectable } from "@nestjs/common";
import { createHmac, randomInt, randomUUID, timingSafeEqual } from "node:crypto";
import type { Schema } from "@farmery/contract";
import { APP_CONFIG, type AppConfig } from "../../core/app-config";
import { Clock } from "../../core/clock";
import { DemoResetRegistry, type Resettable } from "../../core/demo-reset.registry";
import { KeyedMutex } from "../../core/mutex";
import { ProblemException, RateLimitedException } from "../../core/problem";
import { SessionGate } from "../../core/session-gate";
import { TokenService } from "../../core/token.service";
import { OtpSender } from "../../integrations/otp-sender";
import { AccountRepository, type Account } from "./account.repository";
import { AddressRepository, type Address, type AddressInput } from "./address.repository";
import { decryptTotp, encryptTotp, newTotpSecret, provisioningUri, verifyTotp } from "./totp";

export type Me = Schema<"Me">;
export interface LoginResult { accessToken: string; user: Me }

const DEMO_OTP_CODE = "123456";
const OTP_TTL_MS = 10 * 60 * 1000;
const OTP_MAX_ATTEMPTS = 5;
const HOUR_MS = 3600 * 1000;
const FAILURE_WINDOW_MS = 15 * 60 * 1000;
const MAX_CHALLENGES = 10_000;
const MAX_TRACKED_EMAILS = 10_000;

interface OtpChallenge {
  email: string;
  /** HMAC của mã: bộ nhớ không giữ mã OTP ở dạng đọc được. */
  codeHash: Buffer;
  expiresAt: number;
  attemptsLeft: number;
  pendingTotpSecret?: Buffer;
  paymentScope?: string;
  /** Bước xác thực nâng của tài khoản đã bật TOTP: không gửi email, chỉ ràng buộc phiên, đơn và số tiền. */
  totp?: boolean;
}

interface PendingTotp {
  secret: Buffer;
  expiresAt: number;
  attemptsLeft: number;
}

type PaymentChallenge = { challengeId: string; expiresAt: string; devCode?: string; method: "email" | "totp" };

/** Dấu vết theo email để chặn gửi dồn dập và dò mã, tính cả email không tồn tại để không lộ tài khoản nào có thật. */
interface EmailActivity {
  requests: number[];
  failures: number[];
}

/** Bỏ dấu cách/chấm/gạch, đổi +84 thành 0, rồi kiểm đúng 10 số bắt đầu bằng 0. */
function normalizePhone(raw: string): string {
  const digits = raw.replace(/[ .-]/g, "").replace(/^\+84/, "0");
  if (!/^0[0-9]{9}$/.test(digits)) {
    throw new ProblemException(HttpStatus.BAD_REQUEST, "VALIDATION_FAILED", "Số điện thoại phải có 10 số, bắt đầu bằng 0 hoặc +84");
  }
  return digits;
}

@Injectable()
export class IdentityService implements Resettable {
  private challenges = new Map<string, OtpChallenge>();
  private activity = new Map<string, EmailActivity>();
  private readonly challengeMutex = new KeyedMutex();
  /** Email vừa dùng để đăng nhập mỗi tài khoản: GET /me trả đúng email đó dù tài khoản có nhiều bí danh. */
  private loginEmails = new Map<string, string>();
  /** Khóa TOTP đang chờ người dùng xác nhận bằng mã đầu tiên, theo tài khoản. */
  private pendingTotp = new Map<string, PendingTotp>();

  constructor(
    private readonly accounts: AccountRepository,
    private readonly addresses: AddressRepository,
    private readonly tokens: TokenService,
    private readonly otpSender: OtpSender,
    private readonly clock: Clock,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
    registry: DemoResetRegistry,
    gate: SessionGate,
  ) {
    registry.register(this);
    gate.use((userId) => this.accounts.lockState(userId));
  }

  reset(): void {
    this.challenges.clear();
    this.activity.clear();
    this.loginEmails.clear();
    this.pendingTotp.clear();
  }

  async requestOtp(rawEmail: string): Promise<{ challengeId: string; expiresAt: string; devCode?: string }> {
    return this.issueEmailOtp(rawEmail);
  }

  async requestPaymentOtp(userId: string, orderRef: string, amount: number): Promise<PaymentChallenge> {
    const account = await this.accounts.findById(userId);
    const email = account?.emails[0];
    if (!account || !email) throw new ProblemException(HttpStatus.NOT_FOUND, "NOT_FOUND", "Tài khoản chưa có email xác thực");
    const scope = JSON.stringify([userId, orderRef, amount]);
    if (account.totpSecretEnc) return this.issueTotpChallenge(email, scope);
    return { ...(await this.issueEmailOtp(email, scope)), method: "email" };
  }

  verifyPaymentOtp(userId: string, orderRef: string, amount: number, proof?: { challengeId: string; code: string }): Promise<void> {
    if (!proof) throw new ProblemException(HttpStatus.CONFLICT, "PAYMENT_OTP_REQUIRED", "Cần mã OTP để xác nhận thanh toán");
    const scope = JSON.stringify([userId, orderRef, amount]);
    return this.challengeMutex.runExclusive(proof.challengeId, async () => {
      const account = await this.accounts.findById(userId);
      if (account?.totpSecretEnc) {
        const challenge = this.liveChallenge(proof.challengeId, scope);
        if (!challenge.totp) {
          throw new ProblemException(HttpStatus.UNAUTHORIZED, "OTP_INVALID", "Tài khoản đã bật xác thực hai lớp, hãy xin mã xác thực mới");
        }
        await this.requireAccountTotp(account, proof.code, () => this.rejectCode(proof.challengeId, challenge, "TOTP_INVALID", "Mã xác thực không đúng hoặc đã dùng"));
      } else {
        this.requireEmailOtp(proof.challengeId, proof.code, scope);
      }
      this.challenges.delete(proof.challengeId);
    });
  }

  private issueTotpChallenge(email: string, paymentScope: string): PaymentChallenge {
    const now = this.clock.now().getTime();
    this.purge(now);
    this.throttleRequest(`payment:${email}`, now);
    const challengeId = randomUUID();
    const expiresAt = now + OTP_TTL_MS;
    this.challenges.set(challengeId, {
      email, codeHash: this.hash(challengeId, randomUUID()), expiresAt, attemptsLeft: OTP_MAX_ATTEMPTS, paymentScope, totp: true,
    });
    this.evictOldestChallenges();
    return { challengeId, expiresAt: new Date(expiresAt).toISOString(), method: "totp" };
  }

  /** Kiểm mã TOTP của tài khoản đã bật; mã đã dùng ở bước thời gian này hoặc sai thì gọi `reject` (luôn ném lỗi). */
  private async requireAccountTotp(account: Account, code: string, reject: () => never): Promise<void> {
    const secret = decryptTotp(account.totpSecretEnc!, account.id, this.config.jwtSecret);
    const step = verifyTotp(secret, code, this.clock.now().getTime());
    if (step === null || !(await this.accounts.consumeTotp(account.id, step))) reject();
  }

  private async issueEmailOtp(rawEmail: string, paymentScope?: string): Promise<{ challengeId: string; expiresAt: string; devCode?: string }> {
    const email = rawEmail.trim().toLowerCase();
    const now = this.clock.now().getTime();
    this.purge(now);
    this.throttleRequest(paymentScope ? `payment:${email}` : email, now);

    const account = await this.accounts.findByEmail(email);
    const challengeId = randomUUID();
    const expiresAt = now + OTP_TTL_MS;

    if (!account && this.config.demoMode) {
      throw new ProblemException(HttpStatus.NOT_FOUND, "NOT_FOUND", "Không có tài khoản với email này");
    }

    const code = this.config.demoMode && !paymentScope ? DEMO_OTP_CODE : String(randomInt(0, 1_000_000)).padStart(6, "0");
    this.challenges.set(challengeId, { email, codeHash: this.hash(challengeId, code), expiresAt, attemptsLeft: OTP_MAX_ATTEMPTS, paymentScope });
    this.evictOldestChallenges();
    try {
      await this.otpSender.send(email, code);
    } catch (error) {
      this.challenges.delete(challengeId); // không để lại challenge của mã chưa tới tay người dùng
      throw error;
    }

    return {
      challengeId,
      expiresAt: new Date(expiresAt).toISOString(),
      ...(this.config.demoMode ? { devCode: code } : {}),
    };
  }

  login(challengeId: string, code: string, totpCode?: string): Promise<LoginResult> {
    return this.challengeMutex.runExclusive(challengeId, async () => {
      const challenge = this.requireEmailOtp(challengeId, code);
      const account = await this.accounts.findByEmail(challenge.email);
      if (!account) {
        throw new ProblemException(HttpStatus.CONFLICT, "REGISTRATION_REQUIRED", "Email đã xác minh. Nhập họ tên để tạo tài khoản.");
      }
      if (account.locked) {
        this.challenges.delete(challengeId);
        const lock = await this.accounts.findLock(account.id);
        const reason = lock ? ` Lý do: ${lock.reason}` : "";
        throw new ProblemException(HttpStatus.FORBIDDEN, "ACCOUNT_LOCKED", `Tài khoản đang bị tạm khóa.${reason}`);
      }

      if (this.isStaff(account)) {
        const encrypted = account.totpSecretEnc;
        const pending = challenge.pendingTotpSecret;
        if (!encrypted && !pending && !this.config.demoMode) {
          throw new ProblemException(HttpStatus.UNAUTHORIZED, "TOTP_SETUP_REQUIRED", "Thiết lập ứng dụng xác thực để đăng nhập nội bộ");
        }
        if (encrypted || pending) {
          if (!totpCode) {
            throw new ProblemException(HttpStatus.UNAUTHORIZED, "TOTP_REQUIRED", "Nhập mã từ ứng dụng xác thực");
          }
          const secret = encrypted ? decryptTotp(encrypted, account.id, this.config.jwtSecret) : pending!;
          const step = verifyTotp(secret, totpCode, this.clock.now().getTime());
          const accepted = step !== null && (encrypted
            ? await this.accounts.consumeTotp(account.id, step)
            : await this.accounts.enableTotp(account.id, encryptTotp(secret, account.id, this.config.jwtSecret), step));
          if (!accepted) this.rejectCode(challengeId, challenge, "TOTP_INVALID", "Mã xác thực không đúng hoặc đã dùng");
        }
      }
      if (!this.isStaff(account) && account.totpSecretEnc) {
        if (!totpCode) throw new ProblemException(HttpStatus.UNAUTHORIZED, "TOTP_REQUIRED", "Nhập mã từ ứng dụng xác thực");
        await this.requireAccountTotp(account, totpCode, () => this.rejectCode(challengeId, challenge, "TOTP_INVALID", "Mã xác thực không đúng hoặc đã dùng"));
      }
      return this.finishLogin(challengeId, challenge, account);
    });
  }

  register(challengeId: string, code: string, rawName: string): Promise<LoginResult> {
    return this.challengeMutex.runExclusive(challengeId, async () => {
      const challenge = this.requireEmailOtp(challengeId, code);
      const name = rawName.trim();
      if (!name || name.length > 120) {
        throw new ProblemException(HttpStatus.BAD_REQUEST, "VALIDATION_FAILED", "Họ tên phải có từ 1 đến 120 ký tự");
      }
      if (this.config.demoMode || await this.accounts.findByEmail(challenge.email)) {
        throw new ProblemException(HttpStatus.CONFLICT, "REGISTRATION_UNAVAILABLE", "Không thể đăng ký bằng email này");
      }
      const account = await this.accounts.register(challenge.email, name, this.clock.now());
      if (!account) throw new ProblemException(HttpStatus.CONFLICT, "REGISTRATION_UNAVAILABLE", "Không thể đăng ký bằng email này");
      return this.finishLogin(challengeId, challenge, account);
    });
  }

  setupTotp(challengeId: string, code: string): Promise<{ provisioningUri: string }> {
    return this.challengeMutex.runExclusive(challengeId, async () => {
      const challenge = this.requireEmailOtp(challengeId, code);
      const account = await this.accounts.findByEmail(challenge.email);
      if (!account || !this.isStaff(account)) {
        throw new ProblemException(HttpStatus.FORBIDDEN, "FORBIDDEN_ROLE", "Chỉ tài khoản nội bộ được thiết lập xác thực tại đây");
      }
      if (account.totpSecretEnc) {
        throw new ProblemException(HttpStatus.CONFLICT, "TOTP_ALREADY_ENABLED", "Tài khoản đã bật ứng dụng xác thực");
      }
      challenge.pendingTotpSecret ??= newTotpSecret();
      return { provisioningUri: provisioningUri(challenge.email, challenge.pendingTotpSecret) };
    });
  }

  /** Bước 1 bật TOTP trong trang tài khoản: xác nhận bằng mã gửi tới email của chính tài khoản, rồi cấp khóa chờ xác nhận. */
  setupMyTotp(userId: string, challengeId: string, code: string): Promise<{ provisioningUri: string }> {
    return this.challengeMutex.runExclusive(challengeId, async () => {
      const challenge = this.requireEmailOtp(challengeId, code);
      const account = await this.accounts.findById(userId);
      if (!account || !account.emails.includes(challenge.email)) {
        throw new ProblemException(HttpStatus.FORBIDDEN, "FORBIDDEN", "Mã OTP không được gửi tới email của tài khoản này");
      }
      if (account.totpSecretEnc) throw new ProblemException(HttpStatus.CONFLICT, "TOTP_ALREADY_ENABLED", "Tài khoản đã bật ứng dụng xác thực");
      this.challenges.delete(challengeId);
      const secret = newTotpSecret();
      this.pendingTotp.set(userId, { secret, expiresAt: this.clock.now().getTime() + OTP_TTL_MS, attemptsLeft: OTP_MAX_ATTEMPTS });
      return { provisioningUri: provisioningUri(challenge.email, secret) };
    });
  }

  /** Bước 2: mã đầu tiên từ ứng dụng chứng tỏ người dùng đã quét khóa; từ đây đăng nhập và thanh toán đơn lớn cần mã TOTP. */
  async confirmMyTotp(userId: string, code: string): Promise<void> {
    const now = this.clock.now().getTime();
    const pending = this.pendingTotp.get(userId);
    if (!pending || pending.expiresAt <= now) {
      this.pendingTotp.delete(userId);
      throw new ProblemException(HttpStatus.CONFLICT, "TOTP_SETUP_REQUIRED", "Phiên thiết lập đã hết hạn, hãy thiết lập lại");
    }
    const step = verifyTotp(pending.secret, code, now);
    if (step === null) {
      pending.attemptsLeft -= 1;
      if (pending.attemptsLeft <= 0) this.pendingTotp.delete(userId);
      throw new ProblemException(HttpStatus.UNPROCESSABLE_ENTITY, "TOTP_INVALID", "Mã xác thực không đúng");
    }
    this.pendingTotp.delete(userId);
    if (!(await this.accounts.enableTotp(userId, encryptTotp(pending.secret, userId, this.config.jwtSecret), step))) {
      throw new ProblemException(HttpStatus.CONFLICT, "TOTP_ALREADY_ENABLED", "Tài khoản đã bật ứng dụng xác thực");
    }
  }

  /** Tắt TOTP cần mã hiện tại; nhân sự nội bộ bắt buộc dùng TOTP nên không tắt được. */
  async disableMyTotp(userId: string, code: string): Promise<void> {
    const account = await this.accounts.findById(userId);
    if (!account) throw new ProblemException(HttpStatus.UNAUTHORIZED, "UNAUTHENTICATED", "Tài khoản không còn tồn tại");
    if (this.isStaff(account)) throw new ProblemException(HttpStatus.FORBIDDEN, "FORBIDDEN_ROLE", "Tài khoản nội bộ bắt buộc dùng xác thực hai lớp");
    if (!account.totpSecretEnc) throw new ProblemException(HttpStatus.CONFLICT, "TOTP_NOT_ENABLED", "Tài khoản chưa bật ứng dụng xác thực");
    const key = account.emails[0] ?? account.id;
    this.assertNotLockedOut(key, this.clock.now().getTime());
    await this.requireAccountTotp(account, code, () => {
      this.recordFailure(key, this.clock.now().getTime());
      throw new ProblemException(HttpStatus.UNPROCESSABLE_ENTITY, "TOTP_INVALID", "Mã xác thực không đúng hoặc đã dùng");
    });
    await this.accounts.disableTotp(userId);
  }

  private liveChallenge(challengeId: string, paymentScope?: string): OtpChallenge {
    const now = this.clock.now().getTime();
    const challenge = this.challenges.get(challengeId);
    if (!challenge || challenge.expiresAt <= now) {
      this.challenges.delete(challengeId);
      throw new ProblemException(HttpStatus.UNAUTHORIZED, "OTP_EXPIRED", "Mã OTP đã hết hạn hoặc không còn hiệu lực, hãy gửi lại mã");
    }
    if (challenge.paymentScope !== paymentScope) {
      throw new ProblemException(HttpStatus.UNAUTHORIZED, "OTP_INVALID", "Mã OTP không dành cho thao tác này");
    }
    this.assertNotLockedOut(challenge.email, now);
    return challenge;
  }

  private requireEmailOtp(challengeId: string, code: string, paymentScope?: string): OtpChallenge {
    const challenge = this.liveChallenge(challengeId, paymentScope);
    if (challenge.totp || !this.matches(challengeId, code, challenge.codeHash)) {
      this.rejectCode(challengeId, challenge, "OTP_INVALID", "Mã OTP không đúng");
    }
    return challenge;
  }

  private rejectCode(challengeId: string, challenge: OtpChallenge, code: string, detail: string): never {
    this.recordFailure(challenge.email, this.clock.now().getTime());
    challenge.attemptsLeft -= 1;
    if (challenge.attemptsLeft <= 0) {
      this.challenges.delete(challengeId);
      throw new ProblemException(HttpStatus.UNAUTHORIZED, "OTP_EXPIRED", "Nhập sai quá số lần cho phép, hãy gửi lại mã");
    }
    throw new ProblemException(HttpStatus.UNAUTHORIZED, code, detail);
  }

  private isStaff(account: Account): boolean {
    return account.roles.some((role) => role.startsWith("staff_") || role === "platform_owner");
  }

  private async finishLogin(challengeId: string, challenge: OtpChallenge, account: Account): Promise<LoginResult> {
    this.challenges.delete(challengeId);
    this.activity.delete(challenge.email);
    this.loginEmails.set(account.id, challenge.email);
    const { lockCount } = await this.accounts.lockState(account.id);
    const accessToken = await this.tokens.sign({ id: account.id, roles: account.roles, lockCount });
    return { accessToken, user: this.toMe(account) };
  }

  async getMe(userId: string | undefined): Promise<Me> {
    const account = userId ? await this.accounts.findById(userId) : null;
    if (!account) {
      throw new ProblemException(HttpStatus.UNAUTHORIZED, "UNAUTHENTICATED", "Tài khoản không còn tồn tại");
    }
    return this.toMe(account);
  }

  listAddresses(userId: string): Promise<Address[]> {
    return this.addresses.findByUserId(userId);
  }

  async createAddress(userId: string, input: AddressInput): Promise<Address> {
    return this.addresses.create(userId, { ...input, phone: normalizePhone(input.phone) });
  }

  async updateAddress(userId: string, addressId: string, input: AddressInput): Promise<Address> {
    const address = await this.addresses.update(userId, addressId, { ...input, phone: normalizePhone(input.phone) });
    if (!address) throw new ProblemException(HttpStatus.NOT_FOUND, "NOT_FOUND", "Không tìm thấy địa chỉ");
    return address;
  }

  async removeAddress(userId: string, addressId: string): Promise<void> {
    if (!await this.addresses.remove(userId, addressId)) {
      throw new ProblemException(HttpStatus.NOT_FOUND, "NOT_FOUND", "Không tìm thấy địa chỉ");
    }
  }

  /** Dành cho mô-đun khác (retail): địa chỉ phải thuộc đúng người dùng. */
  findAddress(userId: string, addressId: string): Promise<Address | null> {
    return this.addresses.findOne(userId, addressId);
  }

  async displayName(userId: string): Promise<string | null> {
    return (await this.accounts.findById(userId))?.displayName ?? null;
  }

  userIdsByRole(role: Schema<"RoleCode">): Promise<string[]> {
    return this.accounts.findIdsByRole(role);
  }

  userIdsBySupplier(supplierId: string): Promise<string[]> {
    return this.accounts.findIdsBySupplier(supplierId);
  }

  async supplierIdOf(userId: string): Promise<string | null> {
    return (await this.accounts.findById(userId))?.supplierId ?? null;
  }

  async hasRefusedCod(userId: string): Promise<boolean> {
    return (await this.accounts.findById(userId))?.refusedCod ?? false;
  }

  private hash(challengeId: string, code: string): Buffer {
    return createHmac("sha256", this.config.jwtSecret).update(`${challengeId}:${code}`).digest();
  }

  private matches(challengeId: string, code: string, expected: Buffer): boolean {
    return timingSafeEqual(this.hash(challengeId, code), expected);
  }

  private activityOf(email: string): EmailActivity {
    let entry = this.activity.get(email);
    if (!entry) {
      entry = { requests: [], failures: [] };
      this.activity.set(email, entry);
    }
    return entry;
  }

  // Chặn gửi OTP dồn dập: giãn cách tối thiểu giữa hai lần và trần mỗi giờ cho từng email.
  private throttleRequest(email: string, now: number): void {
    const entry = this.activityOf(email);
    entry.requests = entry.requests.filter((t) => now - t < HOUR_MS);
    const { resendCooldownSeconds, maxPerHour } = this.config.otp;
    const last = entry.requests.at(-1);
    if (last !== undefined && now - last < resendCooldownSeconds * 1000) {
      throw new RateLimitedException((resendCooldownSeconds * 1000 - (now - last)) / 1000, "Vừa gửi mã xong, hãy đợi một lúc rồi gửi lại");
    }
    const first = entry.requests[0];
    if (first !== undefined && entry.requests.length >= maxPerHour) {
      throw new RateLimitedException((HOUR_MS - (now - first)) / 1000, "Đã gửi quá nhiều mã cho email này, hãy thử lại sau");
    }
    entry.requests.push(now);
  }

  private recordFailure(email: string, now: number): void {
    const entry = this.activityOf(email);
    entry.failures = entry.failures.filter((t) => now - t < FAILURE_WINDOW_MS);
    entry.failures.push(now);
  }

  // Nhập sai quá nhiều lần (qua mọi challenge của email) thì khóa tạm, chặn dò mã bằng cách xin challenge mới.
  private assertNotLockedOut(email: string, now: number): void {
    const entry = this.activity.get(email);
    if (!entry) return;
    entry.failures = entry.failures.filter((t) => now - t < FAILURE_WINDOW_MS);
    const first = entry.failures[0];
    if (first !== undefined && entry.failures.length >= this.config.otp.maxFailuresPer15Min) {
      throw new RateLimitedException((FAILURE_WINDOW_MS - (now - first)) / 1000, "Nhập sai quá nhiều lần, tạm khóa đăng nhập bằng email này");
    }
  }

  // Giữ bộ nhớ có trần: bỏ challenge hết hạn, dấu vết đã cũ, và cắt bớt phần cũ nhất khi vượt trần.
  private purge(now: number): void {
    for (const [id, c] of this.challenges) if (c.expiresAt <= now) this.challenges.delete(id);
    for (const [email, a] of this.activity) {
      const recent = (t: number) => now - t < HOUR_MS;
      if (!a.requests.some(recent) && !a.failures.some(recent)) this.activity.delete(email);
    }
    while (this.activity.size > MAX_TRACKED_EMAILS) {
      const oldest = this.activity.keys().next().value;
      if (oldest === undefined) break;
      this.activity.delete(oldest);
    }
  }

  private evictOldestChallenges(): void {
    while (this.challenges.size > MAX_CHALLENGES) {
      const oldest = this.challenges.keys().next().value;
      if (oldest === undefined) break;
      this.challenges.delete(oldest);
    }
  }

  private toMe(account: Account): Me {
    return {
      id: account.id,
      displayName: account.displayName,
      email: this.loginEmails.get(account.id) ?? account.emails[0] ?? null,
      phone: account.phone,
      roles: account.roles,
      supplierId: account.supplierId,
      totpEnabled: Boolean(account.totpSecretEnc),
    };
  }
}
