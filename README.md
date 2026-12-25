# Farmery — DACN/DATN 2026

Sàn thương mại điện tử nông sản có truy xuất nguồn gốc, chạy hai luồng: **bán sỉ** (nông dân, hợp tác xã bán thẳng
cho doanh nghiệp) và **bán lẻ** (Farmery thu mua rồi bán lại cho người tiêu dùng). Vùng thí điểm: nguồn hàng ở Lâm
Đồng, giao lẻ trong TP.HCM. Repo chứa cả báo cáo đồ án lẫn mã nguồn.

## Chạy nhanh bằng Docker

Chỉ cần Docker Desktop (hoặc Docker Engine kèm Compose từ 2.24), không cần cài Node:

```bash
git clone https://github.com/NghiaNguyenhk2005/DACN_DATN_26.git
cd DACN_DATN_26
docker compose up -d --build
```

Lần đầu cần mạng và mất khoảng 10 phút để tải và build; những lần sau nhanh hơn nhiều. Lệnh tự bật PostgreSQL, áp
migration, nạp dữ liệu mẫu rồi mở ba địa chỉ ở bảng "App" bên dưới. Đăng nhập bằng [tài khoản demo](#tài-khoản-demo).

| Việc | Lệnh Docker | Lệnh pnpm (chờ tới khi sẵn sàng) |
|---|---|---|
| Bật web + PostgreSQL | `docker compose up -d --build` | `pnpm docker:up` |
| Bật web, dữ liệu trong bộ nhớ | `docker compose -f docker-compose.yml -f docker-compose.memory.yml up -d --build api shop admin` | `pnpm docker:up:memory` |
| Bật web + PostgreSQL + dịch vụ AI | `docker compose -f docker-compose.yml -f docker-compose.ai.yml up -d --build` | `pnpm docker:up:ai` |
| Xem trạng thái, log | `docker compose ps -a`, `docker compose logs -f api` | |
| Tắt, giữ dữ liệu | `docker compose down` | `pnpm docker:down` |
| Tắt và xóa sạch dữ liệu | `docker compose down -v` | |

- Bản Docker chạy `DEMO_MODE` (OTP hiện trên màn hình, có `/api/dev/reset`) với khóa JWT mặc định công khai: chỉ để demo,
  không mở ra Internet.
- Dữ liệu PostgreSQL giữ lại giữa các lần tắt bật. Riêng bán sỉ và một phần vận hành vẫn nằm trong bộ nhớ, khởi động lại
  API là về dữ liệu mẫu.
- Trùng cổng: tạo file `.env` ở gốc repo, đặt `SHOP_PORT`, `ADMIN_PORT`, `API_PORT` hoặc `PG_PORT` (mặc định 3000, 5173,
  4000, 5433) rồi chạy lại lệnh bật. Cùng cổng với `pnpm dev`, nên tắt bên này trước khi bật bên kia.
- Dịch vụ AI mặc định dùng `AI_EMBEDDER=fake` (vector băm, nhẹ). Đặt `AI_EMBEDDER=real` để nạp BGE-M3: lần đầu tải khoảng
  2,2 GB vào volume `farmery-ai-models`, cần Docker được cấp ≥ ~3 GB RAM trống.
- Code sửa xong phải build lại; dev hằng ngày dùng `pnpm dev`.

## Cài và chạy mã nguồn để phát triển

Cần Node 22 (`.nvmrc`). pnpm 9.15.9 được ghim trong `package.json`, cài qua corepack:

```bash
corepack enable   # Windows báo EPERM: mở terminal quyền Administrator, hoặc
                  # corepack enable pnpm --install-directory <thư mục đã có trong PATH>
pnpm i
pnpm dev          # chạy đồng thời 3 app
```

| App | Địa chỉ |
|---|---|
| Ứng dụng mua hàng (`apps/shop`) | http://localhost:3000 |
| Ứng dụng nội bộ (`apps/admin`) | http://localhost:5173 |
| API (`apps/api`) | http://localhost:4000/api — Swagger ở http://localhost:4000/docs; `GET /api/health`, `POST /api/dev/reset` |

Ở `DEMO_MODE` (mặc định khi chạy cục bộ) mã OTP hiện ngay trên màn hình đăng nhập, không cần hộp thư.

### Tài khoản demo

Đăng nhập bằng email, mã OTP là `123456`; mã ký hợp đồng sỉ ở `DEMO_MODE` cũng là `123456`. Mã xác thực khi thanh toán sinh ngẫu nhiên nhưng hiện kèm trên màn hình ở
`DEMO_MODE`. Email không có trong danh sách sẽ không đăng nhập được.

| Vai trò | Email | Dùng ở |
|---|---|---|
| Khách lẻ (có sẵn địa chỉ ở TP.HCM) | `khachle@example.com` | Ứng dụng mua hàng |
| Khách lẻ từng từ chối nhận hàng COD | `khachtuchoi@example.com` | Ứng dụng mua hàng |
| Người mua sỉ (kiêm khách lẻ) | `khachsi@example.com` | Ứng dụng mua hàng |
| Nhà cung cấp (HTX Dâu tây Đà Lạt) | `seller@farmery.vn` hoặc `nongdan@example.com` | Ứng dụng mua hàng, khu nhà cung cấp |
| Nhân viên vận hành | `vanhanh@farmery.vn` | Ứng dụng nội bộ |
| Nhân viên kho | `kho@farmery.vn` | Ứng dụng nội bộ |
| Nhân viên thu mua | `thumua@farmery.vn` | Ứng dụng nội bộ |
| Nhân viên hỗ trợ | `hotro@farmery.vn` | Ứng dụng nội bộ |
| Chủ nền tảng | `chu@farmery.vn` | Ứng dụng nội bộ |
| Tài khoản tổng hợp (kiểm duyệt, vận hành, kho, chủ nền tảng) | `kiemduyet@farmery.vn` | Ứng dụng nội bộ |

Muốn đưa dữ liệu về trạng thái ban đầu giữa hai lần demo thì gọi `POST /api/dev/reset`. Danh sách đầy đủ, kể cả các
email phụ của từng tài khoản, nằm ở `apps/api/src/modules/identity/seed-accounts.ts`.

Các lệnh khác (chạy từ gốc, giống CI): `pnpm lint:spec` (kiểm `openapi.yaml`), `pnpm generate` (sinh kiểu từ hợp đồng),
`pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build`. Chạy riêng một gói: `pnpm --filter @farmery/api dev`.

Test e2e trên trình duyệt (Playwright, `apps/e2e`): lần đầu cài trình duyệt bằng
`pnpm --filter @farmery/e2e exec playwright install chromium`, sau đó `pnpm e2e`. Lệnh tự bật cả 3 app; nếu đang
`pnpm dev` thì dùng lại server đó, nên các app phải trỏ đúng API ở cổng 4000. Giao diện từng bước:
`pnpm --filter @farmery/e2e e2e:ui`.
Đổi cấu hình mặc định: sao `.env.example` của từng app (thành `.env` ở `apps/api`, `.env.local` ở shop và admin).

Chạy API trên PostgreSQL, viết endpoint mới: xem [`apps/api/README.md`](apps/api/README.md). Chạy dịch vụ AI riêng:
xem [`apps/ai/README.md`](apps/ai/README.md).

## Kiến trúc tổng quan

```
Khách, nhà cung cấp ──► apps/shop  (Next.js, :3000) ──┐
                                                       ├──► apps/api (NestJS, :4000/api) ──► bộ nhớ hoặc PostgreSQL
Nhân viên nội bộ ─────► apps/admin (Vite, :5173) ──────┘            │
                                                                    └──► apps/ai (FastAPI, 127.0.0.1:8000, nội bộ)
packages/contract: hợp đồng OpenAPI dùng chung cho cả ba nơi trên
```

- **`apps/shop`**: ứng dụng mua hàng và khu nhà cung cấp (Next.js 16, React 19, Tailwind). Gọi API từ server component
  và Server Action.
- **`apps/admin`**: ứng dụng nội bộ cho nhân viên vận hành, kho, kiểm duyệt, thu mua và chủ nền tảng (Vite, Refine,
  Ant Design).
- **`apps/api`**: NestJS 11, 13 mô-đun nghiệp vụ, mỗi mô-đun đọc ghi dữ liệu qua repository của mình. Kho dữ liệu chọn
  bằng `STORAGE=memory|prisma`: bộ nhớ (nạp từ `packages/mock-data`) để dev và test nhanh, PostgreSQL 17 + pgvector
  qua Prisma cho bản chạy thật.
- **`apps/ai`**: dịch vụ nội bộ nhúng văn bản bằng BGE-M3 cho tìm kiếm ngữ nghĩa và sản phẩm tương tự; thư mục
  `forecast/` là pipeline dự báo giá chạy offline.
- **`packages/contract`**: `openapi.yaml` là hợp đồng duy nhất; kiểu TypeScript của cả ba nơi trên sinh từ đây. API kiểm
  dữ liệu vào, ra và quyền đọc từ `x-roles` của chính file này.
- **`apps/e2e`**: test trình duyệt Playwright xuyên shop, admin và API. **`apps/perf`**: kịch bản k6 đo hiệu năng.

### Nhóm API

Mọi đường dẫn nằm dưới `/api`. Chi tiết từng endpoint ở Swagger (`/docs`) và `packages/contract/openapi.yaml`.

| Tiền tố | Dùng cho | Quyền |
|---|---|---|
| `/auth` | Đăng ký, đăng nhập OTP, TOTP cho nhân viên | Công khai |
| `/products`, `/categories`, `/suppliers`, `/search`, `/public`, `/shop` | Duyệt sản phẩm, tìm kiếm, trang truy xuất QR | Công khai |
| `/me`, `/cart`, `/checkout`, `/orders` | Tài khoản, giỏ hàng, đặt và theo dõi đơn lẻ | Đăng nhập; phần lớn vai `buyer_retail` |
| `/wholesale` | Yêu cầu báo giá, hợp đồng, thanh toán và giao hàng bán sỉ | Vai `buyer_wholesale` (riêng bước giao hàng: `seller`) |
| `/seller` | Sản phẩm, lô, nhật ký canh tác, chứng nhận, báo giá sỉ, đơn thu mua, đối soát hoa hồng | Vai `seller` |
| `/admin` | Kiểm duyệt, vận hành đơn, kho, thu mua, cấu hình nền tảng | Vai nội bộ, theo từng endpoint |
| `/media` | Tải tệp | Đăng nhập |
| `/health`, `/dev` | Kiểm tra sống; nạp lại dữ liệu mẫu (chỉ `DEMO_MODE`) | Công khai |

## Phạm vi và tài liệu

Báo cáo thiết kế đủ cả hai luồng; bản nộp cuối kỳ (nộp báo cáo trước 21/12/2026, bảo vệ 06/01/2027) hiện thực trục bán
lẻ đầu–cuối ở mức sâu, nguồn hàng rút gọn, bán sỉ tối giản. Mục nào chỉ có trong thiết kế mang nhãn *(chỉ thiết kế)*.

Phạm vi ghi ở ba nơi và phải khớp nhau: báo cáo mục 1.3.4, nhãn trong danh sách yêu cầu ở Chương 4, và bảng chi tiết
theo mã ở [`MVP.md`](MVP.md). Đổi phạm vi thì sửa cả ba và ghi vào `DECISIONS.md`.

| Cần biết | Xem |
|---|---|
| Yêu cầu nào hiện thực, yêu cầu nào chỉ thiết kế (theo mã FR/NFR); phần giả lập ở prototype | [`MVP.md`](MVP.md) |
| Giới hạn kỹ thuật, hướng phát triển | Báo cáo Chương 1 (phạm vi, giới hạn) và Chương 8 |
| Tính năng AI, ngưỡng đạt, số đo | Báo cáo Phụ lục E, J, K; [`apps/ai/README.md`](apps/ai/README.md) |
| Báo cáo đồ án (LaTeX; build trong `report/`: `pdflatex` → `biber` → `pdflatex` ×2); lịch ở `report/backmatter/kehoach.tex`, phân công theo tuần ở sheet của nhóm | `report/` |
| Phần làm thêm và số đo mới sau khi nộp báo cáo | [`bao-cao-bo-sung/`](bao-cao-bo-sung/BAO-CAO-BO-SUNG.md) |
| Thiết kế giao diện: người dùng, kiến trúc thông tin, luồng, hệ thống thiết kế, đặc tả màn hình | [`design/`](design/) |
| Quyết định đã chốt (chỉ nối thêm) | [`DECISIONS.md`](DECISIONS.md) |
| Việc đang mở | [`NOTES.md`](NOTES.md) |
| Chỉ mục từng file, từng thư mục | [`INDEX.md`](INDEX.md) |

## Quy trình git

- `main` chỉ nhận gộp từ `develop` ở các mốc; `develop` là nhánh tích hợp.
- Mỗi việc một nhánh `feat/<fe|be1|be2>-<việc>`, mỗi PR không quá một ngày công; mỗi sáng đồng bộ với `develop` bằng `git pull --rebase`, không merge `develop` ngược vào nhánh.
- PR vào `develop` cần CI xanh; người viết PR tự merge, không cần người khác duyệt (kể cả PR chạm `openapi.yaml`, nhưng vẫn báo cả nhóm).
- Gộp PR vào `develop` bằng squash (một PR một commit; nhánh nhiều người cùng làm thì dùng merge commit); `develop` vào `main` bằng merge commit. Xoá nhánh sau khi gộp, không dùng lại cho việc mới.
- Một commit một mục đích, thông điệp tiếng Việt, không tiền tố ngày. Tiêu đề PR viết theo cùng quy tắc vì thành thông điệp commit squash.
- Sau khi chốt hợp đồng (M1, 15/10), mọi thay đổi `packages/contract/openapi.yaml` đi qua PR riêng và báo cả nhóm.
