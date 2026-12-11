import { Injectable } from "@nestjs/common";
import type { DomainEvent } from "../../core/events/events";
import { OnDomainEvent } from "../../core/events/on-domain-event";
import { CatalogService } from "../catalog/catalog.service";
import { IdentityService } from "../identity/identity.service";
import { NotificationRepository } from "./notification.repository";

type Content = { title: string; body: string; link: string };

const money = (amount: number) => `${amount.toLocaleString("vi-VN")}₫`;
const orderLink = (orderId: string) => `/don-hang/${orderId}`;

/** Đổi sự kiện nghiệp vụ thành thông báo trong web; đường dẫn theo ứng dụng của người nhận. */
@Injectable()
export class NotificationListener {
  constructor(
    private readonly repo: NotificationRepository,
    private readonly identity: IdentityService,
    private readonly catalog: CatalogService,
  ) {}

  @OnDomainEvent("OrderPlaced")
  async onOrderPlaced({ payload: p, occurredAt }: DomainEvent<"OrderPlaced">): Promise<void> {
    const next = p.paymentOption === "cod" ? "Thanh toán khi nhận hàng." : "Thanh toán trong thời hạn giữ chỗ để giữ đơn.";
    await this.send([p.userId], "OrderPlaced", occurredAt, {
      title: `Đã nhận đơn ${p.orderCode}`,
      body: `Tổng tiền ${money(p.totalAmount)}. ${next}`,
      link: orderLink(p.orderId),
    });
    await this.send(await this.identity.userIdsByRole("staff_operations"), "OrderPlaced", occurredAt, {
      title: `Đơn mới ${p.orderCode}`,
      body: `Giá trị ${money(p.totalAmount)}.`,
      link: `/van-hanh/${p.orderId}`,
    });
  }

  @OnDomainEvent("OrderCancelled")
  async onOrderCancelled({ payload: p, occurredAt }: DomainEvent<"OrderCancelled">): Promise<void> {
    const reason = p.reason ? `Lý do: ${p.reason}. ` : "";
    await this.send([p.userId], "OrderCancelled", occurredAt, {
      title: `Đơn ${p.orderCode} đã hủy`,
      body: `${reason}${p.refundDue ? "Tiền đã trả sẽ được hoàn." : "Bạn không bị trừ tiền."}`,
      link: orderLink(p.orderId),
    });
  }

  @OnDomainEvent("PaymentSucceeded")
  async onPaymentSucceeded({ payload: p, occurredAt }: DomainEvent<"PaymentSucceeded">): Promise<void> {
    await this.sendToBuyer(p.orderId, "PaymentSucceeded", occurredAt, "Thanh toán thành công", `Đã nhận ${money(p.amount)}.`);
  }

  @OnDomainEvent("Refunded")
  async onRefunded({ payload: p, occurredAt }: DomainEvent<"Refunded">): Promise<void> {
    await this.sendToBuyer(p.orderId, "Refunded", occurredAt, "Đã hoàn tiền", `Hoàn ${money(p.amount)} cho đơn của bạn.`);
  }

  @OnDomainEvent("BatchApproved")
  async onBatchApproved({ payload: p, occurredAt }: DomainEvent<"BatchApproved">): Promise<void> {
    await this.sendToSupplierOf(p.productId, "BatchApproved", occurredAt, {
      title: `Lô ${p.batchCode} đã được duyệt`,
      body: `${p.productName}: lô đã có mã truy xuất.`,
      link: `/nha-cung-cap/lo-hang/${p.batchId}`,
    });
  }

  @OnDomainEvent("ProductChanged")
  async onProductChanged({ payload: p, occurredAt }: DomainEvent<"ProductChanged">): Promise<void> {
    const review = await this.catalog.getProductReview(p.productId);
    if (!review) return;
    const name = review.product.name;
    if (p.change === "created") {
      await this.send(await this.identity.userIdsByRole("staff_moderation"), "ProductChanged", occurredAt, {
        title: "Sản phẩm mới chờ duyệt",
        body: name,
        link: "/kiem-duyet",
      });
      return;
    }
    await this.sendToSupplierOf(p.productId, "ProductChanged", occurredAt, {
      title: p.change === "approved" ? "Sản phẩm đã được duyệt" : "Sản phẩm bị từ chối",
      body: name,
      link: "/nha-cung-cap/san-pham",
    });
  }

  /** Sự kiện thanh toán không kèm người mua: tìm lại từ thông báo đặt đơn. Đơn sỉ không có nên bỏ qua. */
  private async sendToBuyer(orderId: string, eventType: string, at: string, title: string, body: string): Promise<void> {
    const link = orderLink(orderId);
    const placed = await this.repo.findByLink("OrderPlaced", link);
    if (placed) await this.send([placed.userId], eventType, at, { title, body, link });
  }

  private async sendToSupplierOf(productId: string, eventType: string, at: string, content: Content): Promise<void> {
    const review = await this.catalog.getProductReview(productId);
    if (review) await this.send(await this.identity.userIdsBySupplier(review.supplier.id), eventType, at, content);
  }

  private async send(userIds: string[], eventType: string, createdAt: string, content: Content): Promise<void> {
    for (const userId of userIds) await this.repo.add({ userId, eventType, createdAt, ...content });
  }
}
