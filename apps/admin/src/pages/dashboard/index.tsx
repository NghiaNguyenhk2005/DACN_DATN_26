import { useEffect, useState } from "react";
import { usePermissions } from "@refinedev/core";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router";
import { Alert, Button, Card, Empty, Flex, List, Row, Skeleton, Tag, Typography } from "antd";
import dayjs from "dayjs";
import type { RoleCode, Schema } from "@farmery/contract";
import { api } from "../../lib/api";
import { fetchAll } from "../../lib/fetch-all";
import { TASK_STATUS, TASK_TYPE_LABELS } from "../../lib/labels";
import { unwrap } from "../../lib/problem";
import { StatLink } from "./stat-link";
import { InventorySummaryCard, OrderSummaryCard } from "./work-summaries";

type ReviewTask = Schema<"ReviewTask">;

const PENDING_STATUSES = ["open", "in_review"] as const;

// Hợp đồng chỉ có phân trang cursor, không trả tổng nên đọc hết các trang để đếm.
async function fetchPendingTasks(): Promise<ReviewTask[]> {
  const lists = await Promise.all(
    PENDING_STATUSES.map((status) =>
      fetchAll<ReviewTask>((cursor) =>
        unwrap(api.GET("/admin/review-tasks", { params: { query: { status, cursor, limit: 100 } } }), "Không tải được hàng đợi duyệt."),
      ),
    ),
  );
  return lists.flat();
}

const isOverdue = (t: ReviewTask) => !!t.dueAt && dayjs(t.dueAt).isBefore(dayjs());

export function DashboardPage() {
  const { data: roles } = usePermissions<RoleCode[]>({});
  const [health, setHealth] = useState<Schema<"Health"> | null | undefined>(undefined);

  useEffect(() => {
    api
      .GET("/health")
      .then(({ data }) => setHealth(data ?? null))
      .catch(() => setHealth(null));
  }, []);

  const operations = !!roles?.includes("staff_operations");
  const handlesOrders = operations || !!roles?.includes("staff_warehouse");
  const moderates = !!roles?.includes("staff_moderation");

  return (
    <Flex vertical gap={16}>
      <Flex wrap justify="space-between" align="center" gap={8}>
        <Typography.Title level={4} style={{ margin: 0 }}>
          Tổng quan
        </Typography.Title>
        {health === undefined && <Tag>API: đang kiểm tra…</Tag>}
        {health === null && <Tag color="error">API: chưa chạy</Tag>}
        {health && <Tag color="success">API: {health.status}</Tag>}
      </Flex>
      {handlesOrders && <OrderSummaryCard operations={operations} />}
      {handlesOrders && <InventorySummaryCard />}
      {moderates && <ModerationSummary />}
      {roles && !handlesOrders && !moderates && (
        <Card>
          <Typography.Text>Chọn mục trong menu để bắt đầu.</Typography.Text>
        </Card>
      )}
    </Flex>
  );
}

function ModerationSummary() {
  const { data: tasks, isLoading, isError, error } = useQuery({
    queryKey: ["dashboard", "review-tasks", "pending"],
    queryFn: fetchPendingTasks,
  });

  const overdue = tasks?.filter(isOverdue) ?? [];
  const byType = Object.entries(
    (tasks ?? []).reduce<Partial<Record<ReviewTask["taskType"], number>>>((acc, t) => {
      acc[t.taskType] = (acc[t.taskType] ?? 0) + 1;
      return acc;
    }, {}),
  ) as [ReviewTask["taskType"], number][];
  const upcoming = [...(tasks ?? [])]
    .sort((a, b) => (a.dueAt ?? "9999").localeCompare(b.dueAt ?? "9999"))
    .slice(0, 5);

  return (
    <Card
      title="Kiểm duyệt"
      extra={
        <Link to="/kiem-duyet">
          <Button>Mở hàng đợi</Button>
        </Link>
      }
    >
      {isError && <Alert type="error" showIcon message={(error as { message?: string })?.message} />}
      {isLoading ? (
        <Skeleton active />
      ) : (
        tasks && (
          <Flex vertical gap={16}>
            <Row gutter={[12, 12]}>
              <StatLink to="/kiem-duyet" title="Chờ duyệt" value={tasks.length} tone="warning" />
              <StatLink to="/kiem-duyet" title="Quá hạn" value={overdue.length} tone="danger" />
            </Row>
            {byType.length > 0 && (
              <Flex wrap gap={8}>
                {byType.map(([type, count]) => (
                  <Tag key={type}>
                    {TASK_TYPE_LABELS[type]}: {count}
                  </Tag>
                ))}
              </Flex>
            )}
            <List
              header={<Typography.Text strong>Gần hạn nhất</Typography.Text>}
              dataSource={upcoming}
              locale={{ emptyText: <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="Không còn việc chờ duyệt" /> }}
              renderItem={(t) => (
                <List.Item>
                  <Flex wrap justify="space-between" gap={8} style={{ width: "100%" }}>
                    <Link to={`/kiem-duyet/${t.id}`}>{t.title}</Link>
                    <Flex gap={8}>
                      <Tag color={TASK_STATUS[t.status].color}>{TASK_STATUS[t.status].label}</Tag>
                      <Typography.Text type={isOverdue(t) ? "danger" : "secondary"}>
                        {t.dueAt ? dayjs(t.dueAt).format("HH:mm DD/MM") : "—"}
                      </Typography.Text>
                    </Flex>
                  </Flex>
                </List.Item>
              )}
            />
          </Flex>
        )
      )}
    </Card>
  );
}
