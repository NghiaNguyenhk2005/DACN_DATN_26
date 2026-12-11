import { useState } from "react";
import { BellOutlined } from "@ant-design/icons";
import { useGetIdentity } from "@refinedev/core";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Badge, Button, Empty, Flex, Layout, Popover, theme, Typography } from "antd";
import dayjs from "dayjs";
import { useNavigate } from "react-router";
import type { Schema } from "@farmery/contract";
import { api } from "../lib/api";
import { unwrap } from "../lib/problem";

type Notification = Schema<"Notification">;

const QUERY_KEY = ["me", "notifications"];
const REFRESH_MS = 30_000;
/** Chỉ mở được các đường dẫn thuộc trang quản trị. */
const ADMIN_LINK = /^\/(kiem-duyet|van-hanh|kho|cau-hinh)(\/|$)/;

export function NotificationHeader() {
  const { token } = theme.useToken();
  const { data: user } = useGetIdentity<{ name: string }>();
  return (
    <Layout.Header
      style={{
        backgroundColor: token.colorBgElevated,
        display: "flex",
        justifyContent: "flex-end",
        alignItems: "center",
        gap: 16,
        padding: "0 24px",
        height: 64,
        position: "sticky",
        top: 0,
        zIndex: 1,
      }}
    >
      <NotificationBell />
      {user?.name && <Typography.Text strong>{user.name}</Typography.Text>}
    </Layout.Header>
  );
}

function NotificationBell() {
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { data, isError } = useQuery({
    queryKey: QUERY_KEY,
    queryFn: () =>
      unwrap(api.GET("/me/notifications", { params: { query: { limit: 10 } } }), "Không tải được thông báo."),
    refetchInterval: REFRESH_MS,
  });
  const reload = () => queryClient.invalidateQueries({ queryKey: QUERY_KEY });
  const markRead = useMutation({
    mutationFn: (notificationId: string) =>
      api.POST("/me/notifications/{notificationId}/read", { params: { path: { notificationId } } }),
    onSettled: reload,
  });
  const markAll = useMutation({ mutationFn: () => api.POST("/me/notifications/read-all"), onSettled: reload });
  const unread = data?.unreadCount ?? 0;

  const openItem = (item: Notification) => {
    if (!item.readAt) markRead.mutate(item.id);
    if (item.link && ADMIN_LINK.test(item.link)) {
      setOpen(false);
      navigate(item.link);
    }
  };

  return (
    <Popover
      trigger="click"
      placement="bottomRight"
      open={open}
      onOpenChange={setOpen}
      content={
        <div style={{ width: 320, maxHeight: 420, overflowY: "auto" }}>
          <Flex justify="space-between" align="center" style={{ marginBottom: 8 }}>
            <Typography.Text strong>Thông báo</Typography.Text>
            <Button type="link" size="small" disabled={unread === 0} onClick={() => markAll.mutate()}>
              Đánh dấu đã đọc tất cả
            </Button>
          </Flex>
          {isError && <Typography.Text type="warning">Không tải được thông báo.</Typography.Text>}
          {data?.items.length === 0 && <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="Chưa có thông báo" />}
          {data?.items.map((item) => (
            <Button
              key={item.id}
              type="text"
              block
              onClick={() => openItem(item)}
              style={{ height: "auto", textAlign: "left", whiteSpace: "normal", justifyContent: "flex-start", padding: 8 }}
            >
              <div>
                <Typography.Text strong={!item.readAt}>{item.title}</Typography.Text>
                <br />
                <Typography.Text type="secondary">{item.body}</Typography.Text>
                <br />
                <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                  {dayjs(item.createdAt).format("HH:mm DD/MM/YYYY")}
                </Typography.Text>
              </div>
            </Button>
          ))}
        </div>
      }
    >
      <Badge count={unread} size="small">
        <Button type="text" shape="circle" icon={<BellOutlined />} aria-label={`Thông báo, ${unread} chưa đọc`} />
      </Badge>
    </Popover>
  );
}
