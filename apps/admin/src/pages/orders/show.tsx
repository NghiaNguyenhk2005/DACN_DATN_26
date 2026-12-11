import { Show } from "@refinedev/antd";
import { useShow } from "@refinedev/core";
import { useParams } from "react-router";
import { Alert, Card, Col, Descriptions, Flex, Grid, Row, Table, Tag, Typography } from "antd";
import dayjs from "dayjs";
import type { Schema } from "@farmery/contract";
import { allowedNextStep, nextOrderStep, ORDER_STATUS } from "../../lib/labels";
import { currentRoles } from "../../providers/auth-provider";
import { AdvanceCard } from "./advance-card";
import { OrderProgress } from "./order-progress";
import { ReturnCaseCard } from "./return-case-card";

type OrderDetail = Schema<"OrderDetail">;
type OrderItem = Schema<"OrderItem">;

const vnd = (n: number) => `${n.toLocaleString("vi-VN")}₫`;

const OFF_FLOW: Partial<Record<OrderDetail["status"], string>> = {
  disputed: "Khách đang khiếu nại đơn này, đơn tạm dừng cho tới khi khiếu nại được xử lý.",
  cancelled: "Đơn đã hủy, không cần xử lý tiếp.",
  returned: "Đơn đã được hoàn hàng, không cần giao tiếp.",
};

export function OrderShow() {
  const { id = "" } = useParams();
  const { query, result } = useShow<OrderDetail>({ resource: "orders", id });
  // Lúc chuyển sang đơn khác, dữ liệu đơn cũ còn được giữ tạm: chỉ dùng khi đúng id.
  const order = result?.id === id ? result : undefined;
  const next = order ? allowedNextStep(order.status, currentRoles()) : null;
  const offFlow = order ? OFF_FLOW[order.status] : undefined;
  // Màn rộng: tiến trình ở cột phải; màn hẹp: xuống cuối để hàng trong đơn nằm trên.
  const wide = Grid.useBreakpoint().lg;
  const progress = order && (
    <Card size="small" title="Tiến trình">
      <OrderProgress order={order} />
    </Card>
  );

  return (
    <Show
      title={order ? `Đơn ${order.orderCode}` : "Đơn hàng"}
      isLoading={!order && !query.isError}
      canEdit={false}
      canDelete={false}
    >
      {query.isError && <Alert type="error" showIcon message={query.error?.message} />}
      {order && (
        <Flex vertical gap={16}>
          {offFlow && <Alert type="warning" showIcon message={offFlow} />}
          {order.status === "placed" && (
            <Alert type="info" showIcon message="Đơn trả trước chưa thanh toán: chờ khách thanh toán hoặc hết 15 phút giữ chỗ." />
          )}
          {order.returnCase && <ReturnCaseCard key={order.id} orderId={order.id} returnCase={order.returnCase} />}
          <Row gutter={[16, 16]}>
            <Col xs={{ span: 24, order: 2 }} lg={{ span: 16, order: 1 }}>
              <Flex vertical gap={16}>
                <Card size="small" title={`Hàng trong đơn (${order.items.length})`}>
                  <Table<OrderItem>
                    dataSource={order.items}
                    rowKey={(i) => `${i.batchCode}-${i.productName}`}
                    pagination={false}
                    size="small"
                    summary={() => (
                      <Table.Summary.Row>
                        <Table.Summary.Cell index={0} colSpan={2}>
                          Tổng (gồm phí giao {vnd(order.shippingFee)})
                        </Table.Summary.Cell>
                        <Table.Summary.Cell index={1} align="right">
                          <Typography.Text strong>{vnd(order.totalAmount)}</Typography.Text>
                        </Table.Summary.Cell>
                      </Table.Summary.Row>
                    )}
                  >
                    <Table.Column<OrderItem>
                      title="Sản phẩm"
                      render={(_, i) => (
                        <Flex vertical>
                          {i.productName}
                          <Typography.Text type="secondary" style={{ fontSize: 12, whiteSpace: "nowrap" }}>
                            Lô {i.batchCode}
                          </Typography.Text>
                        </Flex>
                      )}
                    />
                    <Table.Column<OrderItem>
                      title="Số lượng"
                      width={90}
                      render={(_, i) => `${i.quantity.toLocaleString("vi-VN")} ${i.saleUnit ?? ""}`}
                    />
                    <Table.Column<OrderItem> dataIndex="lineTotal" title="Thành tiền" width={105} align="right" render={vnd} />
                  </Table>
                </Card>

                <Card size="small" title="Giao hàng">
                  <Descriptions size="small" column={1} bordered>
                    <Descriptions.Item label="Người nhận">
                      {order.address.recipientName} · {order.address.phone}
                    </Descriptions.Item>
                    <Descriptions.Item label="Địa chỉ">
                      {order.address.addressLine}, {order.address.ward}, {order.address.province}
                    </Descriptions.Item>
                    <Descriptions.Item label="Giao">
                      {dayjs(order.deliveryDate).format("DD/MM/YYYY")} · {order.deliverySlot}
                    </Descriptions.Item>
                    {order.deliveryNote && <Descriptions.Item label="Ghi chú giao hàng">{order.deliveryNote}</Descriptions.Item>}
                    <Descriptions.Item label="Thanh toán">
                      {order.paymentOption === "cod" ? "Tiền mặt khi nhận (COD)" : "Trả trước"}
                    </Descriptions.Item>
                    <Descriptions.Item label="Đặt lúc">{dayjs(order.placedAt).format("HH:mm DD/MM/YYYY")}</Descriptions.Item>
                  </Descriptions>
                </Card>
                {!wide && progress}
              </Flex>
            </Col>

            <Col xs={{ span: 24, order: 1 }} lg={{ span: 8, order: 2 }}>
              <Flex vertical gap={16}>
                <Card
                  size="small"
                  title="Xử lý đơn"
                  extra={<Tag color={ORDER_STATUS[order.status].color}>{ORDER_STATUS[order.status].label}</Tag>}
                >
                  {next ? (
                    <AdvanceCard key={order.id} order={order} next={next} />
                  ) : (
                    <Typography.Text type="secondary">
                      {nextOrderStep(order.status) ? "Bước tiếp theo do bộ phận vận hành thực hiện." : "Đơn không có bước nào cần chuyển."}
                    </Typography.Text>
                  )}
                </Card>
                {wide && progress}
              </Flex>
            </Col>
          </Row>
        </Flex>
      )}
    </Show>
  );
}
