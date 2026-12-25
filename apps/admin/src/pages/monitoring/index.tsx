import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router";
import { Alert, App, Button, Card, Col, Empty, Flex, Row, Skeleton, Table, Tag, Typography } from "antd";
import dayjs from "dayjs";
import type { Schema } from "@farmery/contract";
import { api } from "../../lib/api";
import { problemMessage, unwrap } from "../../lib/problem";
import { currentRoles } from "../../providers/auth-provider";

type Tile = Schema<"MonitoringTile">;
type Item = Schema<"MonitoringItem">;

const REFRESH_MS = 60_000;
const BOARD_KEY = ["monitoring"];

const TILES: Record<Tile["key"], { title: string; dueLabel: string; empty: string }> = {
  expiring_lots: { title: "Lô cận hạn", dueLabel: "Hết hạn dùng", empty: "Không có lô nào sắp hết hạn." },
  trips: { title: "Chuyến trong ngày", dueLabel: "Giờ xuất bến", empty: "Mọi đơn tới giờ đều đã lên chuyến." },
  late_orders: { title: "Đơn trễ", dueLabel: "Hết khung giờ giao", empty: "Không có đơn nào trễ khung giờ." },
  complaints: { title: "Khiếu nại sắp quá hạn", dueLabel: "Hạn quyết định", empty: "Không có khiếu nại nào tới hạn." },
  alerts: { title: "Cảnh báo luật ngưỡng", dueLabel: "Lúc báo", empty: "Không có cảnh báo nào chưa xác nhận." },
};

const LEVELS: Record<Item["level"], { label: string; color: string }> = {
  critical: { label: "Quá ngưỡng", color: "red" },
  warning: { label: "Sắp tới ngưỡng", color: "gold" },
};

async function acknowledgeAlert({ kind, refId: alertId }: Item): Promise<void> {
  const params = { path: { alertId } };
  const { error, response } = kind === "search_alert"
    ? await api.POST("/admin/search-dictionary/alerts/{alertId}/acknowledge", { params: params })
    : await api.POST("/admin/monitoring/alerts/{alertId}/acknowledge", { params: params });
  if (!response.ok) throw new Error(problemMessage(error, response.status, "Chưa xác nhận được cảnh báo."));
}

export function MonitoringPage() {
  const [chosen, setChosen] = useState<Tile["key"] | null>(null);
  const { message } = App.useApp();
  const queryClient = useQueryClient();
  const board = useQuery({
    queryKey: BOARD_KEY,
    queryFn: () => unwrap(api.GET("/admin/monitoring"), "Không tải được bảng giám sát."),
    refetchInterval: REFRESH_MS,
  });
  const acknowledge = useMutation({
    mutationFn: acknowledgeAlert,
    onError: (e) => message.error(e.message),
    onSettled: () => queryClient.invalidateQueries({ queryKey: BOARD_KEY }),
  });

  const tiles = board.data?.tiles ?? [];
  const selected = tiles.find((t) => t.key === chosen) ?? tiles.find((t) => t.critical > 0) ?? tiles.find((t) => t.warning > 0) ?? tiles[0];

  return (
    <Flex vertical gap={16}>
      <Flex wrap justify="space-between" align="center" gap={8}>
        <Typography.Title level={4} style={{ margin: 0 }}>
          Bảng giám sát
        </Typography.Title>
        {board.data && (
          <Flex align="center" gap={8}>
            <Typography.Text type="secondary">Cập nhật lúc {dayjs(board.data.generatedAt).format("HH:mm:ss")}, tự làm mới mỗi phút</Typography.Text>
            <Button size="small" loading={board.isFetching} onClick={() => void board.refetch()}>
              Làm mới
            </Button>
          </Flex>
        )}
      </Flex>
      {board.isError && <Alert type="error" showIcon message={(board.error as { message?: string }).message} />}
      {board.isLoading && <Skeleton active />}
      {selected && (
        <>
          <Row gutter={[12, 12]}>
            {tiles.map((tile) => (
              <Col key={tile.key} xs={24} sm={12} lg={8} xl={6}>
                <TileCard tile={tile} active={tile.key === selected.key} onSelect={() => setChosen(tile.key)} />
              </Col>
            ))}
          </Row>
          <TileItems tile={selected} busyId={acknowledge.isPending ? acknowledge.variables.refId : null} onAcknowledge={(item) => acknowledge.mutate(item)} />
        </>
      )}
    </Flex>
  );
}

function TileCard({ tile, active, onSelect }: { tile: Tile; active: boolean; onSelect: () => void }) {
  const { title } = TILES[tile.key];
  const tint = tile.critical > 0 ? "#fff1f0" : tile.warning > 0 ? "#fffbe6" : undefined;
  return (
    <button
      type="button"
      aria-pressed={active}
      aria-label={`${title}: ${tile.critical} quá ngưỡng, ${tile.warning} sắp tới ngưỡng`}
      onClick={onSelect}
      style={{ all: "unset", boxSizing: "border-box", display: "block", width: "100%", height: "100%", cursor: "pointer" }}
    >
      <Card size="small" hoverable style={{ height: "100%", background: tint, outline: active ? "2px solid #1f6f43" : undefined }}>
        <Typography.Text strong>{title}</Typography.Text>
        <Flex gap={20} style={{ marginTop: 8 }}>
          <Count value={tile.critical} label="quá ngưỡng" color="#cf1322" />
          <Count value={tile.warning} label="sắp tới" color="#ad6800" />
        </Flex>
      </Card>
    </button>
  );
}

function Count({ value, label, color }: { value: number; label: string; color: string }) {
  return (
    <Flex align="baseline" gap={6}>
      <span style={{ fontSize: 24, fontWeight: 600, color: value > 0 ? color : undefined }}>{value}</span>
      <Typography.Text type="secondary">{label}</Typography.Text>
    </Flex>
  );
}

function TileItems({ tile, busyId, onAcknowledge }: { tile: Tile; busyId: string | null; onAcknowledge: (item: Item) => void }) {
  const { title, dueLabel, empty } = TILES[tile.key];
  const roles = currentRoles();
  const total = tile.warning + tile.critical;
  const canOpenStock = roles.includes("staff_warehouse") || roles.includes("staff_operations");

  const action = (item: Item) => {
    if (item.kind === "order") return <Link to={`/van-hanh/${item.refId}`}>Mở đơn</Link>;
    if (item.kind === "holding") return canOpenStock ? <Link to="/kho?loc=sap-het-han">Mở tồn kho</Link> : null;
    return (
      <Button size="small" loading={busyId === item.refId} onClick={() => onAcknowledge(item)}>
        Đã xem
      </Button>
    );
  };

  return (
    <Card title={title}>
      {total > tile.items.length && (
        <Alert type="info" showIcon style={{ marginBottom: 12 }} message={`Có ${total} mục, đang hiện ${tile.items.length} mục gấp nhất.`} />
      )}
      <Table<Item>
        rowKey={(i) => `${i.kind}-${i.refId}`}
        dataSource={tile.items}
        pagination={false}
        scroll={{ x: 640 }}
        locale={{ emptyText: <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={empty} /> }}
        columns={[
          { title: "Mức", dataIndex: "level", width: 140, render: (v: Item["level"]) => <Tag color={LEVELS[v].color}>{LEVELS[v].label}</Tag> },
          { title: "Mục", dataIndex: "title" },
          { title: "Chi tiết", dataIndex: "detail" },
          {
            title: dueLabel,
            dataIndex: "dueAt",
            width: 160,
            // Hạn dùng tính hết ngày: mốc là 00:00 hôm sau nên lùi một phút để hiện đúng ngày in trên lô.
            render: (v: string, item) => (item.kind === "holding" ? dayjs(v).subtract(1, "minute").format("DD/MM/YYYY") : dayjs(v).format("HH:mm DD/MM")),
          },
          { title: "", key: "action", width: 130, render: (_, item) => action(item) },
        ]}
      />
    </Card>
  );
}
