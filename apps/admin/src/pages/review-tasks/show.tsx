import { useEffect, useState } from "react";
import { Show } from "@refinedev/antd";
import { useInvalidate, useShow } from "@refinedev/core";
import { useNavigate, useParams } from "react-router";
import { QRCodeSVG } from "qrcode.react";
import {
  Alert,
  App,
  Button,
  Card,
  Col,
  Descriptions,
  Empty,
  Flex,
  Image,
  Input,
  List as AntList,
  Modal,
  Row,
  Space,
  Tag,
  Timeline,
  Typography,
} from "antd";
import dayjs from "dayjs";
import type { Schema } from "@farmery/contract";
import { api } from "../../lib/api";
import { ACTIVITY_LABELS, CERT_LABELS, REVIEW_STATUS, TASK_STATUS, TASK_TYPE_LABELS } from "../../lib/labels";
import { unwrap } from "../../lib/problem";
import { ChecklistCard, DecisionBar } from "./decision";
import { findOldestOpenTask } from "./next-task";
import { REJECT_TEMPLATES, reviewChecks } from "./review-checks";

type ReviewTaskDetail = Schema<"ReviewTaskDetail">;
type BatchReview = NonNullable<ReviewTaskDetail["batch"]>;
type ProductReview = NonNullable<ReviewTaskDetail["product"]>;
type SupplierProfileReview = NonNullable<ReviewTaskDetail["supplierProfile"]>;
type CertificationReview = NonNullable<ReviewTaskDetail["certification"]>;
type Certification = Schema<"Certification">;

const fmtDate = (v: string) => dayjs(v).format("DD/MM/YYYY");
const fmtTime = (v: string) => dayjs(v).format("HH:mm DD/MM/YYYY");

export function ReviewTaskShow() {
  const { id = "" } = useParams();
  const { query, result: task } = useShow<ReviewTaskDetail>({ resource: "review-tasks", id });
  const invalidate = useInvalidate();
  const { message } = App.useApp();
  const [busy, setBusy] = useState<"approve" | "reject" | "recall" | null>(null);
  const [rejectOpen, setRejectOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [recallOpen, setRecallOpen] = useState(false);
  const [recallReason, setRecallReason] = useState("");
  const [findingNext, setFindingNext] = useState(false);
  const navigate = useNavigate();

  const openNext = async () => {
    setFindingNext(true);
    try {
      const next = await findOldestOpenTask(id);
      if (!next) message.info("Đã hết việc chờ duyệt.");
      navigate(next ? `/kiem-duyet/${next}` : "/kiem-duyet");
    } catch (e) {
      message.error((e as { message: string }).message);
    } finally {
      setFindingNext(false);
    }
  };

  const decide = async (kind: "approve" | "reject") => {
    setBusy(kind);
    try {
      if (kind === "approve") {
        await unwrap(
          api.POST("/admin/review-tasks/{taskId}/approve", { params: { path: { taskId: id } } }),
          "Chưa duyệt được, vui lòng thử lại.",
        );
        message.success("Đã duyệt.");
      } else {
        await unwrap(
          api.POST("/admin/review-tasks/{taskId}/reject", {
            params: { path: { taskId: id } },
            body: { reason: reason.trim() },
          }),
          "Chưa từ chối được, vui lòng thử lại.",
        );
        message.success("Đã từ chối, lý do được gửi cho nhà cung cấp.");
        setRejectOpen(false);
        setReason("");
      }
    } catch (e) {
      message.error((e as { message: string }).message);
    } finally {
      setBusy(null);
      await invalidate({ resource: "review-tasks", invalidates: ["list", "detail"], id });
    }
  };

  const pending = task?.status === "open" || task?.status === "in_review";
  const reasonValid = reason.trim().length >= 5;
  const recallReasonValid = recallReason.trim().length >= 5;
  const canRecallBatch = Boolean(task?.batch && task.batch.batch.status === "approved" && !task.batch.batch.recalledAt);

  const recallBatch = async () => {
    if (!task?.batch) return;
    setBusy("recall");
    try {
      await unwrap(
        api.POST("/admin/batches/{batchId}/recall", {
          params: { path: { batchId: task.batch.batch.id } },
          body: { reason: recallReason.trim() },
        }),
        "Không thể thu hồi lô hàng.",
      );
      message.success("Đã thu hồi lô hàng và khóa các dòng tồn liên quan.");
      setRecallOpen(false);
      setRecallReason("");
    } catch (e) {
      message.error((e as { message: string }).message);
    } finally {
      setBusy(null);
      await invalidate({ resource: "review-tasks", invalidates: ["list", "detail"], id });
    }
  };
  const checks = task ? reviewChecks(task) : [];
  const templates = task ? (REJECT_TEMPLATES[task.taskType] ?? []) : [];

  return (
    <Show
      title={task?.title ?? "Việc duyệt"}
      isLoading={query.isLoading}
      canEdit={false}
      canDelete={false}
    >
      {query.isError && <Alert type="error" showIcon message={query.error?.message} />}
      {task && (
        <Flex vertical gap={16}>
          <Descriptions size="small" column={{ xs: 1, md: 2 }} bordered>
            <Descriptions.Item label="Loại">{TASK_TYPE_LABELS[task.taskType]}</Descriptions.Item>
            <Descriptions.Item label="Trạng thái">
              <Tag color={TASK_STATUS[task.status].color}>{TASK_STATUS[task.status].label}</Tag>
            </Descriptions.Item>
            <Descriptions.Item label="Tạo lúc">{fmtTime(task.createdAt)}</Descriptions.Item>
            <Descriptions.Item label="Hạn xử lý">{task.dueAt ? fmtTime(task.dueAt) : "—"}</Descriptions.Item>
            {task.decidedAt && <Descriptions.Item label="Quyết định lúc">{fmtTime(task.decidedAt)}</Descriptions.Item>}
            {task.decisionReason && (
              <Descriptions.Item label="Lý do từ chối">{task.decisionReason}</Descriptions.Item>
            )}
          </Descriptions>

          <Row gutter={[16, 16]}>
            <Col xs={{ span: 24, order: 2 }} lg={{ span: checks.length > 0 ? 16 : 24, order: 1 }}>
              {task.batch ? (
                <BatchSection review={task.batch} />
              ) : task.product ? (
                <ProductSection review={task.product} />
              ) : task.supplierProfile ? (
                <SupplierProfileSection review={task.supplierProfile} />
              ) : task.certification ? (
                <CertificationSection review={task.certification} />
              ) : (
                <Alert type="info" showIcon message="Màn hình chưa hiển thị chi tiết cho loại việc duyệt này." />
              )}
            </Col>
            {checks.length > 0 && (
              <Col xs={{ span: 24, order: 1 }} lg={{ span: 8, order: 2 }}>
                <div style={{ position: "sticky", top: 80 }}>
                  <ChecklistCard checks={checks} />
                </div>
              </Col>
            )}
          </Row>

          {canRecallBatch && (
            <Alert
              type="warning"
              showIcon
              message="Quản lý sự cố lô hàng (FR13.6)"
              description="Nếu phát hiện vấn đề an toàn thực phẩm, kiểm duyệt viên có thể thu hồi lô để khóa toàn bộ dòng tồn và hiện cảnh báo trên mã QR."
              action={
                <Button danger onClick={() => setRecallOpen(true)}>
                  Thu hồi lô
                </Button>
              }
            />
          )}
          <DecisionBar
            checks={checks}
            pending={pending}
            busy={busy === "recall" ? null : busy}
            isBatch={task.taskType === "batch"}
            decidedLabel={<Tag color={TASK_STATUS[task.status].color}>{TASK_STATUS[task.status].label}</Tag>}
            onApprove={() => decide("approve")}
            onReject={() => setRejectOpen(true)}
            onNext={openNext}
            findingNext={findingNext}
          />
        </Flex>
      )}

      <Modal
        title="Từ chối việc duyệt"
        open={rejectOpen}
        okText="Từ chối"
        cancelText="Hủy"
        okButtonProps={{ danger: true, disabled: !reasonValid, loading: busy === "reject" }}
        onOk={() => decide("reject")}
        onCancel={() => setRejectOpen(false)}
      >
        <Typography.Paragraph type="secondary">
          Lý do được gửi cho nhà cung cấp (5–1000 ký tự). Viết rõ điều chưa đạt và việc cần làm để nhà cung cấp sửa được.
        </Typography.Paragraph>
        {templates.length > 0 && (
          <Space wrap size={[6, 6]} style={{ marginBottom: 12 }}>
            {templates.map((t) => (
              <Tag.CheckableTag
                key={t}
                checked={reason.includes(t)}
                onChange={(on) => setReason((r) => (on ? `${r.trim()} ${t}`.trim() : r.replace(t, "").replace(/\s{2,}/g, " ").trim()))}
              >
                {t}
              </Tag.CheckableTag>
            ))}
          </Space>
        )}
        <Input.TextArea
          rows={4}
          maxLength={1000}
          showCount
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          placeholder="Ví dụ: Nhật ký thiếu lần phun thuốc ngày 10/10, đề nghị bổ sung."
        />
      </Modal>
      <Modal
        title="Thu hồi lô hàng (FR13.6)"
        open={recallOpen}
        okText="Xác nhận thu hồi"
        cancelText="Hủy"
        okButtonProps={{ danger: true, disabled: !recallReasonValid, loading: busy === "recall" }}
        onOk={recallBatch}
        onCancel={() => setRecallOpen(false)}
      >
        <Typography.Paragraph type="secondary">
          Nhập lý do thu hồi (tối thiểu 5 ký tự). Hệ thống sẽ khóa toàn bộ dòng tồn của lô và hiện cảnh báo công khai trên trang truy xuất QR.
        </Typography.Paragraph>
        <Input.TextArea
          rows={4}
          maxLength={1000}
          showCount
          value={recallReason}
          onChange={(e) => setRecallReason(e.target.value)}
          placeholder="Ví dụ: Phát hiện dư lượng thuốc bảo vệ thực vật vượt ngưỡng ở mẫu kiểm tra định kỳ."
        />
      </Modal>
    </Show>
  );
}

/** Đơn vị bán của sản phẩm; undefined khi chưa tải được (vd sản phẩm chưa công khai). */
function useProductUnit(productId: string) {
  const [loaded, setLoaded] = useState<{ productId: string; unit: string }>();
  useEffect(() => {
    let live = true;
    api
      .GET("/products/{productId}", { params: { path: { productId } } })
      .then(({ data }) => {
        if (live && data) setLoaded({ productId, unit: data.unit });
      })
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [productId]);
  return loaded?.productId === productId ? loaded.unit : undefined;
}

function BatchSection({ review }: { review: BatchReview }) {
  const { batch, supplier, logs, certifications } = review;
  const unit = useProductUnit(batch.productId);
  const sortedLogs = [...logs].sort((a, b) => a.activityDate.localeCompare(b.activityDate));

  return (
    <Flex vertical gap={16}>
      {batch.status === "approved" && batch.traceUrl && batch.traceCode && (
        <TraceQrCard traceUrl={batch.traceUrl} traceCode={batch.traceCode} />
      )}

      <Card title="Lô hàng" size="small">
        <Descriptions size="small" column={{ xs: 1, md: 2 }}>
          <Descriptions.Item label="Mã lô">{batch.batchCode}</Descriptions.Item>
          <Descriptions.Item label="Trạng thái lô">
            <Tag color={REVIEW_STATUS[batch.status].color}>{REVIEW_STATUS[batch.status].label}</Tag>
          </Descriptions.Item>
          <Descriptions.Item label="Sản phẩm">{batch.productName}</Descriptions.Item>
          <Descriptions.Item label="Sản lượng khai báo">
            {batch.declaredQuantity.toLocaleString("vi-VN")}
            {unit ? ` ${unit}` : ""}
          </Descriptions.Item>
          <Descriptions.Item label="Ngày thu hoạch">{fmtDate(batch.harvestDate)}</Descriptions.Item>
          <Descriptions.Item label="Hạn sử dụng">{fmtDate(batch.bestBefore)}</Descriptions.Item>
          <Descriptions.Item label="Nhà cung cấp">{supplier.displayName}</Descriptions.Item>
          <Descriptions.Item label="Vùng trồng">{supplier.growingRegion}</Descriptions.Item>
          {batch.recalledAt && (
            <Descriptions.Item label="Thu hồi lúc">
              <Typography.Text type="danger">{fmtTime(batch.recalledAt)}</Typography.Text>
            </Descriptions.Item>
          )}
        </Descriptions>
      </Card>

      <CertificationsCard certifications={certifications} />

      <Card title={`Nhật ký canh tác (${logs.length})`} size="small">
        {sortedLogs.length === 0 ? (
          <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="Lô chưa có nhật ký" />
        ) : (
          <Timeline
            items={sortedLogs.map((log) => ({
              color: log.superseded ? "gray" : log.supersedesId ? "orange" : "green",
              children: (
                <Flex vertical gap={4}>
                  <Space wrap size={6}>
                    <Typography.Text strong delete={log.superseded}>
                      {fmtDate(log.activityDate)} · {ACTIVITY_LABELS[log.activity]}
                    </Typography.Text>
                    {log.superseded && <Tag>Đã được đính chính</Tag>}
                    {log.supersedesId && <Tag color="orange">Bản đính chính</Tag>}
                  </Space>
                  {log.description && (
                    <Typography.Text type={log.superseded ? "secondary" : undefined}>{log.description}</Typography.Text>
                  )}
                  <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                    {log.enteredBy.displayName}
                    {log.enteredBy.onBehalf ? " (nhập hộ)" : ""} · ghi lúc {fmtTime(log.createdAt)}
                  </Typography.Text>
                  {log.imageUrls.length > 0 && (
                    <Image.PreviewGroup>
                      <Space wrap>
                        {log.imageUrls.map((url) => (
                          <Image key={url} src={url} width={72} height={72} style={{ objectFit: "cover", borderRadius: 6 }} />
                        ))}
                      </Space>
                    </Image.PreviewGroup>
                  )}
                </Flex>
              ),
            }))}
          />
        )}
      </Card>
    </Flex>
  );
}

function CertificationsCard({ certifications }: { certifications: Certification[] }) {
  return (
    <Card title="Chứng nhận của nhà cung cấp" size="small">
      <AntList
        dataSource={certifications}
        locale={{ emptyText: <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="Chưa có chứng nhận" /> }}
        renderItem={(c) => (
          <AntList.Item>
            <AntList.Item.Meta
              title={
                <Space wrap>
                  {CERT_LABELS[c.type]}
                  {c.valid ? <Tag color="green">Còn hiệu lực</Tag> : <Tag color="red">Hết hiệu lực</Tag>}
                </Space>
              }
              description={`Số ${c.certificateNumber} · ${c.issuingAuthority} · ${fmtDate(c.issuedDate)} – ${fmtDate(c.expiryDate)}`}
            />
          </AntList.Item>
        )}
      />
    </Card>
  );
}

function SupplierCard({ supplier }: { supplier: Schema<"SupplierRef"> }) {
  return (
    <Card title="Nhà cung cấp" size="small">
      <Descriptions size="small" column={{ xs: 1, md: 2 }}>
        <Descriptions.Item label="Tên">{supplier.displayName}</Descriptions.Item>
        <Descriptions.Item label="Vùng trồng">{supplier.growingRegion}</Descriptions.Item>
      </Descriptions>
    </Card>
  );
}

function DocumentLink({ url, label }: { url: string | null | undefined; label: string }) {
  return url ? (
    <Typography.Link href={url} target="_blank" rel="noreferrer">
      {label}
    </Typography.Link>
  ) : (
    <Typography.Text type="secondary">Chưa tải lên</Typography.Text>
  );
}

function ProductSection({ review }: { review: ProductReview }) {
  const { product, supplier } = review;
  return (
    <Flex vertical gap={16}>
      <Card title="Sản phẩm" size="small">
        <Descriptions size="small" column={{ xs: 1, md: 2 }}>
          <Descriptions.Item label="Tên">{product.name}</Descriptions.Item>
          <Descriptions.Item label="Trạng thái">
            <Tag color={REVIEW_STATUS[product.status].color}>{REVIEW_STATUS[product.status].label}</Tag>
          </Descriptions.Item>
          <Descriptions.Item label="Danh mục">{product.categoryName}</Descriptions.Item>
          <Descriptions.Item label="Đơn vị">{product.unit}</Descriptions.Item>
          <Descriptions.Item label="Giá bán lẻ tham khảo">
            {product.referenceRetailPrice != null ? `${product.referenceRetailPrice.toLocaleString("vi-VN")} ₫` : "—"}
          </Descriptions.Item>
          <Descriptions.Item label="Mùa vụ">{product.seasonality ?? "—"}</Descriptions.Item>
          {product.description && (
            <Descriptions.Item label="Mô tả" span={2}>
              {product.description}
            </Descriptions.Item>
          )}
        </Descriptions>
        {product.imageUrls && product.imageUrls.length > 0 && (
          <Image.PreviewGroup>
            <Space wrap style={{ marginTop: 12 }}>
              {product.imageUrls.map((url) => (
                <Image key={url} src={url} width={96} height={96} style={{ objectFit: "cover", borderRadius: 6 }} />
              ))}
            </Space>
          </Image.PreviewGroup>
        )}
      </Card>
      <SupplierCard supplier={supplier} />
    </Flex>
  );
}

function SupplierProfileSection({ review }: { review: SupplierProfileReview }) {
  const { profile, taxCode, licenseUrl } = review;
  return (
    <Flex vertical gap={16}>
      <Card title="Hồ sơ nhà cung cấp" size="small">
        <Descriptions size="small" column={{ xs: 1, md: 2 }}>
          <Descriptions.Item label="Tên">{profile.displayName}</Descriptions.Item>
          <Descriptions.Item label="Vùng trồng">{profile.growingRegion}</Descriptions.Item>
          <Descriptions.Item label="Mã số thuế">{taxCode ?? "—"}</Descriptions.Item>
          <Descriptions.Item label="Mã vùng trồng">{profile.growingAreaCode ?? "—"}</Descriptions.Item>
          <Descriptions.Item label="Giấy phép kinh doanh">
            <DocumentLink url={licenseUrl} label="Xem giấy phép" />
          </Descriptions.Item>
          <Descriptions.Item label="Sản phẩm đang có">{profile.products.length}</Descriptions.Item>
          <Descriptions.Item label="Giới thiệu" span={2}>
            {profile.description}
          </Descriptions.Item>
        </Descriptions>
      </Card>
      <CertificationsCard certifications={profile.certifications} />
    </Flex>
  );
}

function CertificationSection({ review }: { review: CertificationReview }) {
  const { certification: c, supplier, documentUrl } = review;
  return (
    <Flex vertical gap={16}>
      <Card title="Chứng nhận" size="small">
        <Descriptions size="small" column={{ xs: 1, md: 2 }}>
          <Descriptions.Item label="Loại">{CERT_LABELS[c.type]}</Descriptions.Item>
          <Descriptions.Item label="Số chứng nhận">{c.certificateNumber}</Descriptions.Item>
          <Descriptions.Item label="Cơ quan cấp">{c.issuingAuthority}</Descriptions.Item>
          <Descriptions.Item label="Hiệu lực">
            {fmtDate(c.issuedDate)} – {fmtDate(c.expiryDate)}
          </Descriptions.Item>
          <Descriptions.Item label="Bản scan">
            <DocumentLink url={documentUrl} label="Xem tài liệu" />
          </Descriptions.Item>
        </Descriptions>
      </Card>
      <SupplierCard supplier={supplier} />
    </Flex>
  );
}

function TraceQrCard({ traceUrl, traceCode }: { traceUrl: string; traceCode: string }) {
  return (
    <Card size="small" title="Mã QR truy xuất">
      <Flex wrap gap={24} align="center">
        <QRCodeSVG value={traceUrl} size={168} marginSize={2} />
        <Flex vertical gap={8}>
          <Typography.Text>
            Mã truy xuất: <Typography.Text strong copyable>{traceCode}</Typography.Text>
          </Typography.Text>
          <Typography.Link href={traceUrl} target="_blank" rel="noreferrer">
            Mở trang truy xuất
          </Typography.Link>
          <Typography.Text type="secondary" style={{ fontSize: 12, wordBreak: "break-all" }}>
            {traceUrl}
          </Typography.Text>
        </Flex>
      </Flex>
    </Card>
  );
}
