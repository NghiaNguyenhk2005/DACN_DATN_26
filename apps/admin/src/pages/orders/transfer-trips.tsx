import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { App, Button, Card, Flex, Tag, Typography } from "antd";
import type { Schema } from "@farmery/contract";
import { api } from "../../lib/api";
import { unwrap } from "../../lib/problem";

type Trip = Schema<"RetailTransferTrip">;

const TRIPS_KEY = ["transfer-trips"];

/** Chuyến trung chuyển của kho: cho đơn đã đóng gói khởi hành, rồi bàn giao chặng cuối. */
export function TransferTrips({ queueKey, selected, onChanged }: {
  queueKey: string;
  selected: Schema<"OrderSummary">[];
  onChanged: () => void;
}) {
  const { message } = App.useApp();
  const queryClient = useQueryClient();
  const [busy, setBusy] = useState(false);
  const { data: trips = [], error } = useQuery({
    queryKey: TRIPS_KEY,
    queryFn: () => unwrap(api.GET("/admin/transfer-trips"), "Chưa tải được danh sách chuyến."),
  });

  const canDepart = selected.length > 0 && selected.every((o) => o.status === "packing");
  const showDepart = queueKey === "dang-dong-goi" || canDepart;
  const showList = queueKey === "cho-ban-giao" || queueKey === "tat-ca";

  async function change(tripId?: string) {
    setBusy(true);
    try {
      await unwrap(
        tripId
          ? api.POST("/admin/transfer-trips/{tripId}/handover", { params: { path: { tripId } } })
          : api.POST("/admin/transfer-trips", { body: { orderIds: selected.map((o) => o.id) } }),
        "Chưa cập nhật được chuyến.",
      );
      await queryClient.invalidateQueries({ queryKey: TRIPS_KEY });
      onChanged();
    } catch (e) {
      message.error((e as { message: string }).message);
    } finally {
      setBusy(false);
    }
  }

  if (!showDepart && !(showList && (trips.length || error))) return null;

  return (
    <Card size="small" title="Chuyến trung chuyển" style={{ marginBottom: 12 }}>
      <Flex vertical gap={8} align="start">
        {showDepart && (
          <Button disabled={!canDepart || busy} onClick={() => void change()}>
            Cho các đơn đã chọn khởi hành
          </Button>
        )}
        {showList && error && <Typography.Text type="danger">{(error as { message: string }).message}</Typography.Text>}
        {showList &&
          trips.map((trip: Trip) => (
            <Flex key={trip.id} gap={8} align="center" wrap>
              <span>
                {trip.code} · {trip.orderIds.length} đơn
              </span>
              {trip.status === "departed" ? (
                <Button disabled={busy} onClick={() => void change(trip.id)}>
                  Bàn giao chặng cuối
                </Button>
              ) : (
                <Tag>Đã bàn giao</Tag>
              )}
            </Flex>
          ))}
      </Flex>
    </Card>
  );
}
