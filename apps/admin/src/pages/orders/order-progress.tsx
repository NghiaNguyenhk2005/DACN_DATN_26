import { Flex, Timeline, Typography } from "antd";
import dayjs from "dayjs";
import type { Schema } from "@farmery/contract";
import { EVENT_SOURCE_LABELS, ORDER_STATUS, ORDER_STEPS } from "../../lib/labels";

/** Các bước đơn đã qua (giờ, nguồn, ghi chú), nối tiếp là các bước còn lại in mờ. */
export function OrderProgress({ order }: { order: Schema<"OrderDetail"> }) {
  const at = (ORDER_STEPS as readonly string[]).indexOf(order.status);
  const remaining = at < 0 ? [] : ORDER_STEPS.slice(at + 1);

  return (
    <Timeline
      style={{ marginTop: 8, marginBottom: -24 }}
      items={[
        ...order.timeline.map((e) => ({
          color: "green",
          children: (
            <Flex vertical>
              <Typography.Text strong>{ORDER_STATUS[e.toStatus].label}</Typography.Text>
              <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                {dayjs(e.occurredAt).format("HH:mm DD/MM/YYYY")} · {EVENT_SOURCE_LABELS[e.source]}
              </Typography.Text>
              {e.note && <Typography.Text>{e.note}</Typography.Text>}
            </Flex>
          ),
        })),
        ...remaining.map((s) => ({
          color: "gray",
          children: <Typography.Text type="secondary">{ORDER_STATUS[s].label}</Typography.Text>,
        })),
      ]}
    />
  );
}
