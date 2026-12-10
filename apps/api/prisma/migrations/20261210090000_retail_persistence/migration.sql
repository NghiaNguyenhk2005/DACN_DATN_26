ALTER TABLE retail.cart_items ALTER COLUMN quantity TYPE DECIMAL(12, 3);
ALTER TABLE retail.order_items ALTER COLUMN quantity TYPE DECIMAL(12, 3),
  ADD COLUMN sale_unit VARCHAR,
  ADD COLUMN batch_code VARCHAR NOT NULL DEFAULT '',
  ADD COLUMN trace_code VARCHAR NOT NULL DEFAULT '';
ALTER TABLE retail.orders ADD COLUMN line_count INTEGER,
  ADD COLUMN cancel_reason VARCHAR;
CREATE INDEX orders_buyer_user_id_id_idx ON retail.orders (buyer_user_id, id);
CREATE INDEX orders_status_reserve_expires_at_idx ON retail.orders (status, reserve_expires_at);
CREATE TABLE retail.order_day_sequences (
  day_key VARCHAR PRIMARY KEY,
  last_number INTEGER NOT NULL
);
INSERT INTO retail.order_day_sequences (day_key, last_number)
SELECT split_part(order_code, '-', 2), MAX(split_part(order_code, '-', 3)::INTEGER)
FROM retail.orders WHERE order_code ~ '^FM-[0-9]{6}-[0-9]+$'
GROUP BY split_part(order_code, '-', 2);
SELECT setval(pg_get_serial_sequence('retail.orders', 'id'), GREATEST(
  9000, COALESCE((SELECT MAX(id) FROM retail.orders), 0),
  COALESCE((SELECT MAX(source_id) FROM payment.payments WHERE source_type = 'retail_order'), 0)
));
