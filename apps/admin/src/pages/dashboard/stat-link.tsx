import { Link } from "react-router";
import { Card, Col, Statistic } from "antd";

const TINTS = {
  warning: { background: "#fff7e6", color: "#ad4e00" },
  danger: { background: "#fff1f0", color: "#cf1322" },
};

/** Ô số liệu bấm được; chỉ đổi màu nền khi thật sự có việc (`value` > 0). */
export function StatLink({ to, title, value, tone }: { to: string; title: string; value: number; tone?: keyof typeof TINTS }) {
  const tint = tone && value > 0 ? TINTS[tone] : undefined;
  return (
    <Col xs={12} md={8} xl={6}>
      <Link to={to} style={{ display: "block", height: "100%" }}>
        <Card size="small" hoverable style={{ height: "100%", background: tint?.background }}>
          <Statistic title={title} value={value} valueStyle={tint && { color: tint.color }} />
        </Card>
      </Link>
    </Col>
  );
}
