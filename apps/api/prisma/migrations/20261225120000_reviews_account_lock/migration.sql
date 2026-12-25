-- Mỗi sản phẩm của một đơn chỉ đánh giá một lần, kể cả khi giao từ nhiều lô (FR5.5)
CREATE UNIQUE INDEX "reviews_order_id_product_id_key" ON "engagement"."reviews"("order_id", "product_id");
CREATE INDEX "reviews_product_id_status_id_idx" ON "engagement"."reviews"("product_id", "status", "id");

-- Lịch sử khóa, mở khóa tài khoản do quản trị viên thực hiện (FR10.1)
CREATE TYPE "identity"."account_lock_action" AS ENUM ('lock', 'unlock');
CREATE TABLE "identity"."account_lock_events" (
    "id" BIGSERIAL NOT NULL,
    "user_id" BIGINT NOT NULL,
    "action" "identity"."account_lock_action" NOT NULL,
    "reason" VARCHAR(300) NOT NULL,
    "actor_user_id" BIGINT NOT NULL,
    "created_at" TIMESTAMP(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "account_lock_events_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "account_lock_events_user_id_id_idx" ON "identity"."account_lock_events"("user_id", "id");
ALTER TABLE "identity"."account_lock_events" ADD CONSTRAINT "account_lock_events_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "identity"."users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "identity"."account_lock_events" ADD CONSTRAINT "account_lock_events_actor_user_id_fkey" FOREIGN KEY ("actor_user_id") REFERENCES "identity"."users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
