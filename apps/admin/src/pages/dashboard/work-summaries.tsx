import { useQuery } from "@tanstack/react-query";
import { Alert, Card, Row, Skeleton } from "antd";
import { api } from "../../lib/api";
import { ORDER_QUEUES } from "../../lib/labels";
import { unwrap } from "../../lib/problem";
import { QUICK_FILTERS } from "../inventory/quick-filters";
import { ALL_ORDERS_KEY, loadOrders } from "../orders/load-orders";
import { StatLink } from "./stat-link";

const WAREHOUSE_QUEUES = ["can-dong-goi", "dang-dong-goi", "cho-ban-giao"];
const QUEUE_TONES: Record<string, "warning" | "danger"> = { "can-dong-goi": "warning", "khieu-nai": "danger" };

/** Số đơn theo hàng việc; thủ kho chỉ thấy các hàng phía kho. */
export function OrderSummaryCard({ operations }: { operations: boolean }) {
  const { data, isError, error } = useQuery({ queryKey: ALL_ORDERS_KEY, queryFn: () => loadOrders() });
  const queues = ORDER_QUEUES.filter((q) => q.statuses.length && (operations || WAREHOUSE_QUEUES.includes(q.key)));

  return (
    <Card title="Đơn cần xử lý">
      {isError && <Alert type="error" showIcon message={(error as { message?: string }).message} />}
      {!data && !isError && <Skeleton active />}
      {data && (
        <Row gutter={[12, 12]}>
          {queues.map((q) => (
            <StatLink
              key={q.key}
              to={`/van-hanh?hang=${q.key}`}
              title={q.label}
              value={data.filter((o) => q.statuses.includes(o.status)).length}
              tone={QUEUE_TONES[q.key]}
            />
          ))}
        </Row>
      )}
    </Card>
  );
}

export function InventorySummaryCard() {
  const { data, isError, error } = useQuery({
    queryKey: ["inventory", "holdings"],
    queryFn: () => unwrap(api.GET("/admin/inventory/holdings"), "Không tải được tồn kho."),
  });

  return (
    <Card title="Tồn kho cần để ý">
      {isError && <Alert type="warning" showIcon message={(error as { message?: string }).message} />}
      {!data && !isError && <Skeleton active />}
      {data && (
        <Row gutter={[12, 12]}>
          {QUICK_FILTERS.filter((f) => f.key !== "tat-ca").map((f) => (
            <StatLink
              key={f.key}
              to={`/kho?loc=${f.key}`}
              title={f.label}
              value={data.filter(f.match).length}
              tone={f.key === "sap-het-han" ? "warning" : "danger"}
            />
          ))}
        </Row>
      )}
    </Card>
  );
}
