# Đề xuất tối ưu bảng CSDL Farmery — CHỜ DUYỆT, CHƯA THỰC HIỆN

Trạng thái: **đề xuất**. Chưa có thay đổi nào trong `apps/api/prisma/**`, `schema.dbml` hay migration. Mỗi mục bên dưới cần người dùng duyệt riêng. Sau khi duyệt, việc sửa schema, migration, seed và báo cáo làm trong một gói riêng.

Ngày rà: 04/12/2026. Phạm vi rà: cả 65 bảng, 13 schema, đối chiếu với:

- `schema.dbml`;
- schema Prisma (`apps/api/prisma/schema/*.prisma`) cùng 5 migration;
- phạm vi chức năng đã chốt ở Chương 4, tức bảng "hướng phát triển / đã bỏ khỏi phạm vi" và danh sách FR.

## 1. Bối cảnh cần biết trước khi đọc tác động

Phần lớn mô-đun hiện chạy kho dữ liệu trong bộ nhớ, không đụng tới CSDL. Chỉ 8 repository đọc và ghi PostgreSQL qua Prisma, thuộc các mô-đun catalog, identity, inventory, media, payment và supplier:

- `prisma-batch`, `prisma-category`, `prisma-product`;
- `prisma-account`, `prisma-inventory`, `prisma-media`;
- `prisma-payment`, `prisma-supplier`.

Các mô-đun retail, wholesale, procurement, fulfillment, engagement, notification và operations dùng repository trong bộ nhớ. Vì vậy, đổi bảng thuộc các schema đó chủ yếu chạm tới:

- `*.prisma`, kèm một migration mới;
- `seed.ts`, nếu có dữ liệu mẫu cho bảng;
- `schema.dbml`;
- phần CSDL của báo cáo: thân mục Thiết kế CSDL, Phụ lục D/E, các hình EERD/ERD sinh từ `gen_erd.py`, và `gen_quanhe.py`.

Mã nghiệp vụ chỉ bị ảnh hưởng ở những chỗ ghi rõ.

Thang rủi ro:

- **Thấp**: bỏ cột hoặc bảng trống, không có mã đọc ghi, hoàn tác bằng migration ngược.
- **Trung bình**: phải chép dữ liệu, đổi khóa, hoặc sửa mã nghiệp vụ và kiểm thử.
- **Cao**: chạm bảng trên trục bán lẻ đang chạy Prisma, hoặc khó hoàn tác.

## 2. Tổng hợp

| Mã | Loại | Đối tượng | Khuyến nghị | Rủi ro |
|---|---|---|---|---|
| T1 | Bỏ cột | `payment.payments.escrow_status` | Nên làm | Thấp |
| T2 | Bỏ cột | `payment.commission_settlements.withholding_rate`, `withholding_amount` | Nên làm, nhưng **cần quyết trước** vì mã đang tính khấu trừ 1% | Trung bình |
| T3 | Gộp bảng | `wholesale.contract_versions` gộp vào `wholesale.contracts` | Nên làm | Trung bình |
| T4 | Gộp bảng | `wholesale.rfq_messages` gộp vào `wholesale.rfqs` (báo giá một vòng) | Cân nhắc | Trung bình |
| T5 | Bỏ cột | `identity.users.oauth_provider`, `oauth_subject` | Cân nhắc | Thấp |
| T6 | Bỏ bảng | `notification.push_subscriptions` | Cân nhắc | Thấp |
| T7 | Đổi dạng | `engagement.supplier_reputation` thành materialized view | Không gấp | Thấp |
| G1–G4 | Giữ | Bảng hướng phát triển, bảng nhiều cột, bảng chỉ thiết kế cho tìm kiếm | Giữ nguyên, lý do ở mục 4 | — |
| D1 | Đồng bộ | Lệch giữa `schema.dbml` và Prisma | Nên làm trước mọi mục khác | Thấp |

Nếu duyệt cả T1–T6, số bảng giảm từ 65 còn 62 (bớt `contract_versions`, `rfq_messages`, `push_subscriptions`) và bớt khoảng 20 cột.

## 3. Chi tiết từng đề xuất

### T1. Bỏ `payment.payments.escrow_status`

- **Trước**: `payments(id, source_type, source_id, method, gateway, amount, status, gateway_txn_ref, paid_at, escrow_status, created_at)`. `escrow_status varchar NULL` được tạo từ migration khởi tạo.
- **Sau**: bỏ cột `escrow_status`; giữ nguyên 10 cột còn lại.
- **Lý do**: ký quỹ đã bỏ khỏi phạm vi (FR7.3): đơn sỉ thanh toán toàn bộ ngay sau khi ký. Không có mã nào đọc hay ghi cột này (đã grep `escrow` trong `apps/`: 0 kết quả ngoài schema). Cột trống chỉ gây hiểu nhầm là còn tính năng.
- **Tác động code**:
  - mô-đun payment: xóa trường trong `payment.prisma`;
  - migration mới `ALTER TABLE payment.payments DROP COLUMN escrow_status`;
  - `prisma-payment.repository.ts` không dùng trường này, nên chỉ cần `prisma generate`;
  - `schema.dbml`: xóa cột;
  - báo cáo: xóa dòng `escrow_status` ở bảng trục bán lẻ trong thân (Bảng 5.13), chạy lại `gen_erd.py` và `gen_quanhe.py`, rồi chạy `check_csdl_than.py`.
- **Rủi ro**: thấp. Hoàn tác bằng `ADD COLUMN`; cột luôn trống nên không mất dữ liệu.

### T2. Bỏ `withholding_rate`, `withholding_amount` ở `payment.commission_settlements`

- **Trước**: `commission_settlements(id, wholesale_order_id, supplier_id, gross_amount, commission_rate, commission_amount, withholding_rate, withholding_amount, service_invoice_id, settled_at)`.
- **Sau**: bỏ 2 cột khấu trừ. Số tiền trả nhà cung cấp tính bằng `gross_amount - commission_amount`.
- **Lý do**: khấu trừ và nộp thuế thay đã bỏ khỏi phạm vi (FR7.4, NFR8.4).
- **Phát hiện lệch phạm vi**: `wholesale.service.ts` vẫn tính `withholdingRate = 0.01` và trừ vào `netPayout`, và e2e `search-cert-wholesale.e2e-spec.ts` kiểm `withholdingRate: 0.01`, `withholdingAmount: 190000`. Mã và tài liệu đang nói hai điều khác nhau. **Cần người dùng chọn** một trong hai hướng:
  1. bỏ khấu trừ trong mã, tức là làm T2;
  2. đưa khấu trừ trở lại phạm vi, tức là sửa Chương 4.
- **Tác động code** (nếu chọn hướng 1):
  - wholesale: sửa phép tính trong `wholesale.service.ts`, schema `CommissionSettlement` trong `packages/contract/openapi.yaml` (đang có trường khấu trừ), và e2e nói trên;
  - giao diện shop/admin: không thấy dùng trường khấu trừ (grep `withholding` trong `apps/shop`, `apps/admin`: 0 kết quả);
  - payment: `payment.prisma` và migration `DROP COLUMN`;
  - `prisma-payment.repository.ts` có ghi `commissionSettlement`: rà lại mapping;
  - `schema.dbml`, Phụ lục D/E.
- **Rủi ro**: trung bình, vì đổi số tiền chi trả trong bản demo và phải sửa kiểm thử.

### T3. Gộp `wholesale.contract_versions` vào `wholesale.contracts`

- **Trước**:
  - `contracts(id, rfq_id, contract_code, agreed_qty, agreed_unit_price, total_amount, delivery_date, current_version DEFAULT 1, status, concluded_at)`;
  - `contract_versions(contract_id, version, document_file_id, document_hash, created_by, created_at)`, khóa `(contract_id, version)`;
  - `contract_confirmations(contract_id, party, version, document_hash, user_id, otp_challenge_id, confirmed_at)`, khóa `(contract_id, party)`.
- **Sau**:
  - `contracts` thêm `document_file_id bigint NOT NULL`, `document_hash varchar NOT NULL`, `created_by bigint NOT NULL`, và bỏ `current_version`;
  - bỏ bảng `contract_versions`;
  - `contract_confirmations` bỏ cột `version` và giữ `document_hash`, để chứng minh văn bản mà mỗi bên xác nhận trùng mã băm của hợp đồng.
- **Lý do**: hợp đồng nhiều phiên bản đã bỏ khỏi phạm vi ("hợp đồng sinh một lần"). `current_version` luôn bằng 1, nên mỗi hợp đồng có đúng một dòng phiên bản: quan hệ 1–1 bị tách thành 2 bảng vô ích.
- **Tác động code**:
  - wholesale chạy repository trong bộ nhớ (`quote-request.repository.ts`), nên không đụng Prisma lúc chạy; chỉ kiểm lại trường phiên bản trong kiểu dữ liệu;
  - `wholesale.prisma`: xóa model `ContractVersion`, bỏ `version` khỏi `ContractConfirmation`;
  - migration theo 3 bước: thêm cột, chép từ `contract_versions` (version = 1), rồi `DROP TABLE`;
  - `seed.ts`: có 1 chỗ nhắc rfq/contract, cần rà;
  - `schema.dbml`;
  - báo cáo: EERD miền đơn sỉ (`eerd-ban-si`) và lời văn mục EERD đã không còn vẽ hay nhắc phiên bản hợp đồng như một thực thể yếu (sửa ở đợt QC 04/12); còn phải sửa ERD `erd-ban-si`, Phụ lục D/E, và đổi số bảng 65 thành 64 ở mọi chỗ nhắc tổng số.
- **Rủi ro**: trung bình, vì đổi khóa và cần chép dữ liệu. Muốn mở lại nhiều phiên bản về sau thì phải tách bảng lại.

### T4. Gộp báo giá một vòng từ `wholesale.rfq_messages` vào `wholesale.rfqs`

- **Trước**:
  - `rfqs(id, business_id, supplier_id, product_id, requested_qty, quality_standard, desired_delivery, status, created_at)`;
  - `rfq_messages(id, rfq_id, sender_user_id, is_quote, proposed_qty, proposed_price, proposed_delivery, content, attachment_ids, sent_at)`.
- **Sau, phương án A** (khuyến nghị): `rfqs` thêm `quoted_qty`, `quoted_unit_price`, `quoted_delivery`, `quote_note`, `quoted_by`, `quoted_at` (đều cho phép NULL cho tới khi nhà cung cấp báo giá), rồi bỏ `rfq_messages`.
- **Sau, phương án B**: giữ `rfq_messages` nhưng chỉ cho trao đổi văn bản, bỏ `is_quote` và `proposed_*`, đưa báo giá vào `rfqs` như phương án A.
- **Lý do**: thương lượng nhiều vòng đã bỏ (FR6.2, FR6.3). Mã đang ghi nhận "báo giá 1 lượt" trong dữ liệu mẫu, nên một RFQ có tối đa một báo giá. Dòng có `is_quote = true` vì thế luôn ≤ 1 trên mỗi RFQ, và nên là cột của `rfqs`. Trao đổi tự do giữa người dùng cũng không nằm trong phạm vi (FR9.1 chỉ là trao đổi với nhân viên vận hành, hướng phát triển), nên phương án A đủ dùng.
- **Tác động code**:
  - wholesale: kiểu `QuoteRequest` (`@farmery/contract`) đã giữ báo giá như một trường lồng `quoteResponse` của yêu cầu, và repository trong bộ nhớ không có danh sách tin nhắn, nên mã hầu như không đổi;
  - `wholesale.prisma` và migration: thêm cột, chép báo giá mới nhất, rồi `DROP TABLE`;
  - `schema.dbml`;
  - báo cáo: EERD/ERD đơn sỉ, Phụ lục D/E, tổng số bảng.
- **Rủi ro**: trung bình, vì đổi cấu trúc. Hoàn tác được, nhưng mất lịch sử nhiều tin nhắn nếu có.

### T5. Bỏ `identity.users.oauth_provider`, `oauth_subject`

- **Trước**: 2 cột `varchar NULL`. `password_hash` cho phép NULL vì tài khoản chỉ đăng nhập mạng xã hội không có mật khẩu.
- **Sau**: bỏ 2 cột. Có thể đặt `password_hash NOT NULL`, sau khi kiểm dữ liệu không có dòng trống.
- **Lý do**: đăng nhập Google/Facebook (FR1.1) là hướng phát triển. Mã không đọc hay ghi 2 cột này (grep `oauth` trong `apps/`: 0 kết quả ngoài schema).
- **Tác động code**:
  - identity: `identity.prisma`, migration `DROP COLUMN`;
  - `prisma-account.repository.ts`: chỉ cần generate lại; nếu đổi `password_hash` thành NOT NULL thì rà luồng tạo tài khoản;
  - `schema.dbml`;
  - báo cáo: 2 dòng trong Bảng 5.13 ở thân, mô tả cột `password_hash`.
- **Rủi ro**: thấp. Khi làm FR1.1 nên thiết kế lại bằng một bảng `identity.oauth_accounts` (một tài khoản liên kết nhiều nhà cung cấp) thay vì 2 cột trên `users`. Đây cũng là lý do bỏ chúng bây giờ không gây thiệt.

### T6. Bỏ `notification.push_subscriptions`

- **Trước**: `push_subscriptions(id, user_id, endpoint, p256dh, auth_secret, user_agent, created_at, revoked_at)`.
- **Sau**: bỏ bảng. Kênh `push` trong enum kênh thông báo giữ hoặc bỏ tùy cách viết Chương 8.
- **Lý do**: Web Push (FR11.1) là hướng phát triển. Bảng trống và không có mã dùng.
- **Tác động code**:
  - notification chạy trong bộ nhớ: `notification.prisma`, migration `DROP TABLE`;
  - `schema.dbml`;
  - báo cáo: ERD `erd-thong-bao-tep`, Phụ lục D/E, tổng số bảng.
- **Rủi ro**: thấp. Lý do cân nhắc giữ: bảng là thiết kế sẵn cho hướng phát triển, và báo cáo đang ghi "Web Push (chỉ thiết kế / hướng phát triển)". Nếu bỏ thì phải sửa các câu đó cho khớp.

### T7. `engagement.supplier_reputation` thành materialized view

- **Trước**: bảng `supplier_reputation(supplier_id, score, valid_review_count, computed_at)`, tính lại từ `engagement.reviews`.
- **Sau**: `MATERIALIZED VIEW engagement.supplier_reputation`, làm mới theo lịch hoặc sau khi duyệt đánh giá.
- **Lý do**: đây là dữ liệu dẫn xuất. Bảng thường có thể lệch với `reviews` nếu quên tính lại.
- **Tác động code**:
  - engagement chạy trong bộ nhớ;
  - migration tạo view; Prisma đọc qua `view` (preview feature) hoặc truy vấn thô;
  - `schema.dbml` không biểu diễn được view, phải ghi chú.
- **Rủi ro**: thấp. Lợi ích nhỏ khi dữ liệu còn ít, nên **không gấp**.

## 4. Đã xét và đề nghị giữ nguyên

- **G1. Bảng hướng phát triển**: `retail.restock_subscriptions` (FR5.7), `engagement.review_replies` (FR5.5), `engagement.wishlist_items` (FR9.2), `fulfillment.messages` (FR9.1), `retail.vouchers` (FR5.3), `notification.preferences`.
  - Bảng nhỏ, đúng chuẩn và không kéo theo ràng buộc với trục bán lẻ.
  - Xóa rồi thêm lại khi làm tiếp tốn công hơn để nguyên.
  - Chỉ cần báo cáo ghi đúng nhãn "hướng phát triển" (Phụ lục D đã có).
- **G2. Tìm kiếm chỉ thiết kế**: `catalog.products.search_tsv` (trigger và GIN), `catalog.product_embeddings` (HNSW).
  - Bản hiện thực tìm trong bộ nhớ; full-text và pgvector trên PostgreSQL chỉ ở mức thiết kế.
  - Giữ vì đây là con đường mở rộng đã mô tả.
  - Chi phí là trigger chạy mỗi lần ghi `products`, không đáng kể ở quy mô hiện tại.
- **G3. Không tách bảng nhiều cột**: `retail.orders` (19 cột), `fulfillment.return_requests` (19 cột), `operations.staff_audit_logs` (13 cột).
  - Các cột đều phụ thuộc trực tiếp vào khóa, không có nhóm lặp, nên vẫn đạt 3NF.
  - Tách 1–1 (ví dụ phần quyết định khiếu nại) thêm phép nối mà không giảm dư thừa.
- **G4. Không gộp**: các cặp sau trông giống nhau nhưng khác vòng đời và quyền ghi.
  - `identity.otp_challenges` với bảng thiết kế mới `identity.step_up_tokens`: thử thách OTP khác với token đã đổi được sau khi qua OTP.
  - `inventory.reservations` với `inventory.stock_movements`: giữ chỗ có hạn và có thể nhả; sổ nhập xuất chỉ thêm.
  - `payment.invoices` với `payment.commission_settlements`.
  - `procurement.price_forecasts` vẫn dùng cho dự báo giá (đã có lý thuyết và kết quả trong báo cáo), nên giữ.

## 5. D1 — Đồng bộ `schema.dbml` với Prisma (nên làm trước)

Khi đối chiếu, phát hiện `schema.dbml` chậm hơn schema Prisma và migration ở các điểm sau. Danh sách được lập bằng so sánh tự động, chưa sửa vì `schema.dbml` nằm ngoài quyền của gói này.

| Bảng | Prisma và migration hiện có | `schema.dbml` hiện ghi |
|---|---|---|
| `identity.users` | có `totp_last_step` (migration identity_totp) | thiếu cột |
| `inventory.stock_holdings` | thêm `product_id`, `listing_id`, `batch_code`, `product_name`, `harvest_date`, `best_before` (bản chụp lô), và chỉ mục `(listing_id)` | thiếu 6 cột và chỉ mục |
| `inventory.stock_holdings` `qty_on_hand`, `qty_reserved`; `stock_movements.quantity`; `reservations.quantity` | `decimal(12,3)` | `decimal(12,2)` |
| enum `reservation_status` | có `returned` | thiếu giá trị |
| enum `payment_status` | có `expired` | thiếu giá trị |
| `payment.payments` | `UNIQUE (source_type, source_id)` | thiếu ràng buộc ghép |
| `payment.refunds.requested_by` | cho phép NULL | NOT NULL |

Tác động khi đồng bộ:

- Sửa `schema.dbml`.
- Chạy lại `gen_erd.py`, `gen_quanhe.py` và `check_csdl_than.py`. Script kiểm sẽ báo lệch ở `stock_holdings` (thiếu 6 dòng, kiểu số lượng) và `payments`, nên phải cập nhật Bảng 5.13 trong thân cho khớp.
- Không đụng mã.

Rủi ro thấp; chỉ là tài liệu.

## 6. Thứ tự làm nếu được duyệt

1. D1 (đồng bộ dbml), để mọi đề xuất sau có nền đúng.
2. T1, T5, T6: bỏ cột hoặc bảng trống, gộp chung một migration.
3. Quyết hướng T2 (mã hay Chương 4), rồi làm.
4. T3 và T4: cùng schema wholesale, một migration, kèm vẽ lại EERD/ERD đơn sỉ.
5. T7: để sau, khi có dữ liệu đánh giá thật.

Sau mỗi bước:

- `prisma migrate dev` trên CSDL thử;
- chạy kiểm thử của mô-đun bị chạm;
- chạy lại các script sinh hình và bảng của báo cáo, rồi build lại báo cáo.
