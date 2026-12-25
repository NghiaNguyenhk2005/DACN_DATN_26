import { Injectable } from "@nestjs/common";

export interface LockState {
  locked: boolean;
  /** Số lần đã bị khóa; phiên cấp trước lần khóa gần nhất mang số nhỏ hơn nên hết hiệu lực. */
  lockCount: number;
}

type LockCheck = (userId: string) => Promise<LockState>;

// AuthGuard hỏi ở mỗi yêu cầu có token; mô-đun identity đăng ký cách tra trạng thái khóa.
@Injectable()
export class SessionGate {
  private check: LockCheck = async () => ({ locked: false, lockCount: 0 });

  use(check: LockCheck): void {
    this.check = check;
  }

  lockState(userId: string): Promise<LockState> {
    return this.check(userId);
  }
}
