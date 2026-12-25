# DECISIONS.md — Log quyết định đã chốt (append-only)

Quy ước: không sửa/xoá mục cũ. Khi một quyết định bị đảo ngược hoặc cập nhật,
nối thêm dòng `**SỬA <ngày>:** ...` ngay dưới mục gốc.

---

### Bố cục báo cáo theo 3 phần + 6 chương — 2026-09-15
**Bối cảnh:** Nội dung cũ (3 file .tex: Tổng quan đề tài, Cơ sở lý thuyết, Quy
trình nghiệp vụ) chưa khớp bố cục đồ án chuyên ngành do giảng viên (Võ Thị
Ngọc Châu) cung cấp.
**Quyết định:** Tái cấu trúc theo bố cục chuẩn: Phần mở đầu (bìa, phiếu nhiệm
vụ, lời cảm ơn, tóm tắt, mục lục, danh mục) → Chương 1 Giới thiệu → Chương 2
Cơ sở lý thuyết → Chương 3 Phân tích & thiết kế → Chương 4 Hiện thực →
Chương 5 Đánh giá & thử nghiệm → Chương 6 Kết luận → Phần kết thúc (tài liệu
tham khảo, phụ lục). Chi tiết tiểu mục từng chương xem `INDEX.md`.
**Đánh đổi:** Cân nhắc giữ nguyên 3 file cũ và chỉ thêm phần thiếu, nhưng bị
loại vì nội dung cũ trộn lẫn nhiều chủ đề (vd so sánh đối thủ nằm chung file
"Tổng quan đề tài" thay vì thuộc Ch.2 related-work) — tái cấu trúc triệt để
giúp khớp đúng vai trò từng chương hơn.

### Đổi documentclass từ `article` sang `report` — 2026-09-15
**Bối cảnh:** Bố cục 6 chương chuẩn dùng `\chapter`, nhưng `main.tex` gốc
dùng `\documentclass{article}` (không hỗ trợ `\chapter`, chỉ có `\section`
làm cấp cao nhất).
**Quyết định:** Đổi sang `\documentclass[a4paper, 16pt]{report}`, giữ nguyên
toàn bộ package/style khác (fancyhdr, vntex, tikz cho flowcharts...). Đã
build thử bằng MiKTeX (pdflatex + bibtex), ra `main.pdf` 47 trang không lỗi.
**Đánh đổi:** Không có phương án khác khả thi — `article` không thể giả lập
`\chapter` mà không phá vỡ numbering/mục lục.

### Cấu trúc thư mục & tên file chuẩn hóa không dấu — 2026-09-15
**Bối cảnh:** File .tex gốc đặt tên tiếng Việt có dấu/space ("Cơ sở lý
thuyết.tex") — dễ lỗi encoding/path giữa các máy trong nhóm 3 người.
**Quyết định:** Chuyển sang `chapters/`, `frontmatter/`, `backmatter/` với
tên file không dấu, không space (vd `chuong1-gioithieu.tex`). 3 file .tex
gốc di chuyển vào `_archive-old-tex/` (không xoá, chỉ lưu trữ tham khảo, nội
dung đã được gộp hết vào cấu trúc mới).
**Đánh đổi:** Giữ tên tiếng Việt cũ bị loại vì rủi ro path trên máy Windows
khác nhau trong nhóm cao hơn lợi ích dễ đọc.

### Bổ sung nội dung Ch.2 (related work mở rộng) và Ch.3 (luồng vận hành, thiết kế AI) — 2026-09-15
**Bối cảnh:** Giảng viên yêu cầu bố cục cơ bản nhưng user muốn bổ sung: bảng
so sánh ~5+ sàn TMĐT (trong nước + quốc tế) có ưu/nhược điểm rõ ràng, 1 mục
phân tích research gap (ý nghĩa khoa học + thực tiễn), 1 sơ đồ làm rõ luồng
tương tác giữa B2C/B2B/Business/Admin/IT, và tích hợp AI thật (không chỉ nói
suông) để phân tích dữ liệu/ra quyết định.
**Quyết định:**
- Sàn so sánh trong nước: Shopee, Lazada, FoodMap, Buudien.vn (Postmart cũ),
  VIPO Mall.
- Sàn/mô hình so sánh quốc tế: e-Choupal, Pinduoduo (đã có sẵn) + bổ sung
  Ninjacart (Ấn Độ, B2B rau củ + ML dự báo) và Farm2Market (nghiên cứu 2025,
  blockchain + AI dự báo giá — gần nhất về ý tưởng với Farmery).
- 4 tính năng AI chốt thiết kế + hiện thực thật: (1) gợi ý sản phẩm, (2) dự
  báo nhu cầu/giá nông sản, (3) phát hiện gian lận/bất thường, (4) trợ lý ảo
  (chatbot). Thêm mục 2.3 (lý thuyết AI), 3.9 (thiết kế AI, label
  `sec:thietkeAI`), 4.3.7 (hiện thực AI, label `sec:hienthucAI`), 5.4 (đánh
  giá độ chính xác AI) tương ứng.
- Thêm mục 1.3 "Ý nghĩa khoa học và ý nghĩa thực tiễn" ở Ch.1 và mục 2.1.4
  "Phân tích khoảng trống nghiên cứu" (bảng ma trận) ở Ch.2.
- Thêm mục 3.5 "Sơ đồ tổng quan luồng vận hành hệ thống" mô tả tương tác
  giữa 5 nhóm tác nhân: nhà bán, người mua lẻ (B2C), người mua sỉ (B2B),
  quản trị viên (Admin), hệ thống/IT.
**Đánh đổi:** Không đưa toàn bộ 8 sàn ứng viên (Tiki, Sendo, Grab...) vào để
tránh bảng quá dài loãng trọng tâm — chỉ giữ 5 sàn trong nước tiêu biểu nhất
theo thị phần/độ liên quan.

### Bảng so sánh: dùng HTML → ảnh (Playwright) thay vì bảng LaTeX thuần — 2026-09-15
**Bối cảnh:** User muốn 3 bảng so sánh ở Ch.2 (sàn trong nước, sàn quốc tế,
research gap) trông trực quan như slide Canva thay vì bảng LaTeX `tabularx`
thô.
**Quyết định:** Thiết kế các trang HTML dạng thẻ so sánh (card, có màu/icon
✓✗), dùng Playwright (cài cục bộ trong project qua npm, không dùng MCP
Playwright khác vì không khả dụng trong phiên CLI này) để tự động chụp
thành PNG, nhúng vào LaTeX bằng `\includegraphics` thay bảng
`tabularx` hiện tại trong `chapters/chuong2-coso-lythuyet.tex`
(`tab:sosanhtrongnuoc`, `tab:sosanhquocte`, `tab:researchgap`).
**Đánh đổi:** Cân nhắc yêu cầu user tự thiết kế trên Canva rồi gửi ảnh về —
bị thay bằng phương án Playwright vì tự động hoá được, không cần vòng lặp
thủ công mỗi khi đổi số liệu.
**Hoàn thành 2026-09-15:** đã cài Playwright cục bộ (`package.json`,
`node_modules/` — gitignore), thiết kế 3 trang HTML ở `tools/design/`
(`so-sanh-trong-nuoc.html`, `so-sanh-quoc-te.html`, `research-gap.html`),
script `tools/render-comparison-tables.js` chụp ra `image/comparison/*.png`
(deviceScaleFactor 2 để nét khi in). Đã thay 3 bảng `tabularx` trong
`chapters/chuong2-coso-lythuyet.tex` bằng `\includegraphics` (labels
`tab:sosanhtrongnuoc`, `tab:sosanhquocte`, `tab:researchgap` — giữ nguyên
tên label dù giờ là `figure` không phải `table`, đã sửa các chỗ gọi
"Bảng~\ref{...}" thành "Hình~\ref{...}" cho khớp). Build lại sạch, 45 trang.

### Trang bìa phụ giữ nguyên giống hệt bìa chính — 2026-09-15
**Bối cảnh:** User thắc mắc vì sao bìa lặp lại 2 lần trong PDF.
**Quyết định:** Giữ nguyên — đúng yêu cầu gốc của giảng viên ("Trang bìa phụ:
Giống trang bìa chính nhưng in trên giấy trắng"), không phải lỗi. Khi in/đóng
quyển thật sẽ không thấy trùng vì bìa chính là bìa cứng ngoài cùng.
**Đánh đổi:** Không đổi.
SỬA 2026-12-20: user yêu cầu bỏ 1 trong 2 trang bìa trùng nhau trong main.pdf; đã tắt
`\input{frontmatter/biaphu}` trong main.tex (giữ file biaphu.tex, bật lại bằng cách
bỏ dấu % nếu giảng viên vẫn yêu cầu bìa phụ khi in nộp).

### Kết quả kiểm chứng số liệu Ch.1–2 và rà văn phong — 2026-09-15
**Bối cảnh:** Theo yêu cầu "vừa đủ, tránh dư thừa để bị hỏi", đã kiểm chứng
lại 6 nguồn có số liệu quan trọng nhất (IPSARD/VILAS/TheLeader/Tuổi Trẻ ở
Ch.1 §1.1; GlobalGAP/VietGAP và OCOP 2025 ở Ch.2 §2.1.1) bằng cách fetch
trực tiếp URL trong `references.bib` và đối chiếu từng con số.
**Kết luận:** Toàn bộ số liệu (khâu trung gian, % tăng giá, tỷ lệ hao hụt,
số kho lạnh, cơ cấu GlobalGAP 252/36/127/89, số liệu OCOP 18.243 sản
phẩm...) khớp chính xác 100% với nguồn — không phát hiện sai lệch nào.
Riêng câu văn có 2 từ "rất" liên tiếp ở Ch.2 §2.1.1 (nói về mức phù hợp
chính sách OCOP với Farmery) đã được tinh giản cho đỡ "quảng cáo".
**Đánh đổi:** Chỉ kiểm chứng 6/nhiều nguồn có rủi ro cao nhất (số liệu cụ
thể, dễ bị hỏi vặn) trong thời gian phiên này — các nguồn còn lại
(qd749_2020, nq57_tw, botnmt_2025, qd5943_2025, foodmap, postmart_voso_2021,
buudien_2024, vipo_nongsan_2024...) chưa được re-fetch để đối chiếu lại,
nhưng đều đã có `\cite` rõ ràng từ trước khi phiên này bắt đầu.

### Tách bullet + thêm ảnh infographic cho các đoạn văn dài, dày số liệu — 2026-09-15
**Bối cảnh:** User nhận xét nhiều đoạn văn ở Ch.1-3 quá dài, khó đọc,
đặc biệt các đoạn dồn nhiều số liệu liên tiếp (Ch.1 §1.1, Ch.2 §2.1.1
OCOP/chính sách) và các đoạn "Ngoại lệ" nhiều trường hợp trong Ch.3 §3.4.
**Quyết định:**
- Thêm 2 ảnh infographic mới (cùng pipeline Playwright đã có):
  `image/comparison/thuc-trang-chuoi-cung-ung.png` (8 stat-tile cho Ch.1
  Hình 1.1) và `image/comparison/ocop-2024-2025.png` (so sánh OCOP
  2024→2025 cho Ch.2 Hình 2.1). Nguồn HTML ở `tools/design/`.
- Ch.1 §1.1: rút gọn 4 đoạn văn xuống còn phần lập luận (vai trò thương
  lái, nguyên nhân, điểm đau Farmery can thiệp — chuyển (i)(ii)(iii) thành
  `itemize` thật), số liệu chi tiết chuyển hết vào Hình 1.1.
- Ch.2 §2.1.1: OCOP → 1 câu dẫn + Hình 2.1; 3 văn bản chính sách (749,
  NQ57, 5943) → `itemize`; VietGAP/GlobalGAP → `itemize` 2 mục.
- Ch.2 §2.1.2/2.1.3 (so sánh sàn trong/ngoài nước): cắt bớt số liệu chi
  tiết trong đoạn văn dẫn (đã trùng với thẻ so sánh dạng ảnh — xem quyết
  định "Bảng so sánh: dùng HTML → ảnh"), giữ lại phần diễn giải/bối cảnh
  không có trên ảnh (vd lịch sử đổi tên Postmart→Buudien.vn); mục 2.1.3
  chuyển hẳn sang `itemize` 4 mục thay vì 4 đoạn văn riêng.
- Ch.3 §3.1 (4 persona): tách "Nhu cầu"/"Khó khăn" thành `itemize` riêng
  thay vì 1 câu dài.
- Ch.3 §3.4 (5/6 quy trình nghiệp vụ): đoạn "Ngoại lệ" có từ 2 trường hợp
  trở lên → chuyển thành `itemize`, mỗi trường hợp 1 mục (trường hợp quản
  trị hệ thống chỉ có 1 ngoại lệ nên giữ nguyên dạng văn xuôi ngắn).
**Đánh đổi:** Không bullet hóa các đoạn lập luận/phân tích (vai trò hai mặt
của thương lái, research gap, lý thuyết SFSC/GS1/reputation...) — giữ văn
xuôi vì bullet hóa sẽ làm mất mạch lý luận, hội đồng thường đánh giá thấp
báo cáo bullet hóa quá đà. Build lại sạch, 45 trang.

### Đổi khung "mua lẻ/mua sỉ" sang "bán lẻ/bán sỉ" (góc nhìn nhà bán) + thêm luồng tiếp cận hệ thống + Phụ lục Điều khoản dịch vụ — 2026-09-15
**Bối cảnh:** User muốn quy trình nghiệp vụ trình bày theo góc nhìn nhà bán
(chủ thể chính đồ án phục vụ) thay vì góc nhìn người mua; muốn làm rõ luồng
nhà bán/người mua tiếp cận và tham gia hệ thống (liên hệ ai, thủ tục gì);
và muốn bổ sung nội dung kiểu Term of Service.
**Quyết định:**
- **Quy trình B2C/B2B đổi tên và thiết kế lại bắt đầu từ hành động nhà
  bán** (không chỉ đổi tên suông): "Quy trình mua lẻ (B2C)" →
  "Quy trình bán lẻ (B2C)" — bước 1 mới là nhà bán quản lý giá/tồn kho sản
  phẩm đã duyệt, bước cuối mới là nhà bán theo dõi doanh thu/lịch sử. "Quy
  trình mua sỉ (B2B)" → "Quy trình bán sỉ (B2B)" — bước 1 mới là nhà bán
  chủ động công bố bảng giá bán sỉ theo bậc/MOQ (thay vì bắt đầu bằng RFQ
  từ doanh nghiệp), doanh nghiệp tham chiếu bảng giá hoặc gửi RFQ tùy
  chỉnh, bước cuối mới là nhà bán theo dõi doanh thu bán sỉ.
- 2 flowchart TikZ tương ứng được vẽ lại: `flowcharts/03-mua-le.tex` →
  `flowcharts/03-ban-le.tex` (label `fig:flow-ban-le`), `flowcharts/04-mua-si.tex`
  → `flowcharts/04-ban-si.tex` (label `fig:flow-ban-si`) — file cũ chuyển
  vào `_archive-old-tex/`. Đã kiểm tra render bằng `pdftoppm` (trang 31 và
  33 của `main.pdf`), không có node/mũi tên chồng lấn.
- **Giữ nguyên** các tên actor "Người mua lẻ (B2C)"/"Người mua sỉ (B2B)"
  ở mục 3.1 (persona) và 3.5 (luồng vận hành) — đây là tên người mua (đúng
  bản chất), chỉ tên QUY TRÌNH đổi góc nhìn, không đổi tên actor.
- Thêm **mục 3.2 mới "Luồng tiếp cận và tham gia hệ thống"**
  (`sec:luongtiepcan`) mô tả kênh tiếp cận, đầu mối liên hệ, thủ tục và kết
  quả (vai trò RBAC được gán) cho cả 4 nhóm người dùng — đặt ngay sau mục
  phân tích người dùng (3.1), trước yêu cầu chức năng.
- Mỗi persona ở mục 3.1 được bổ sung dòng "Vai trò hệ thống (RBAC)" nêu
  tên role kỹ thuật (`seller`, `buyer_retail`, `buyer_wholesale`, `admin`)
  để nhất quán với mục 3.2 mới.
- Thêm **Phụ lục D — Điều khoản dịch vụ (Terms of Service)** vào
  `backmatter/phuluc.tex`: 11 điều khoản (phạm vi áp dụng, tài khoản/vai
  trò, quyền-nghĩa vụ nhà bán, quyền-nghĩa vụ người mua, phí dịch vụ,
  thanh toán/escrow, đổi trả-hoàn tiền, kiểm duyệt-xử lý vi phạm, sở hữu
  trí tuệ/dữ liệu, giới hạn trách nhiệm, thay đổi điều khoản) — soạn dựa
  trên các quy trình đã có ở Ch.3, đánh dấu TODO ở Điều 5 (mức phí cụ thể)
  vì chưa có số liệu thật.
**Đánh đổi:** Không đổi các cụm "mua lẻ/mua sỉ" khi chúng mô tả HÀNH VI
hoặc DANH TÍNH của người mua (vd "khách mua lẻ", "2 tệp khách hàng... mua
lẻ và... mua sỉ" ở Ch.2 lý thuyết B2B2C) — chỉ đổi khi cụm từ đó là TÊN
QUY TRÌNH/TÍNH NĂNG (Ch.1 mục tiêu/phạm vi, Ch.3 tiêu đề mục 3.4.3/3.4.4,
Ch.4 tên module). Build lại sạch, 47 trang.

### Fix tràn trang 2 flowchart bán lẻ/bán sỉ — 2026-09-15
**Bối cảnh:** Sau khi vẽ lại 2 flowchart theo góc nhìn nhà bán (thêm node),
chiều cao vượt `\textheight`, LaTeX cảnh báo "Float too large for page" và
hiển thị tràn ra ngoài trang.
**Quyết định:** Bọc mỗi `tikzpicture` trong `\resizebox{!}{\dimexpr\textheight-2cm\relax}{...}`
(graphicx đã có sẵn) để tự co theo chiều cao trang, giữ tỉ lệ. Áp dụng cho
cả `03-ban-le.tex` và `04-ban-si.tex`. Build lại không còn cảnh báo
"Float too large".
**Đánh đổi:** Không tách thành 2 trang/2 hình nhỏ hơn vì sẽ phá vỡ tính
liền mạch của luồng quy trình; co theo `\resizebox` đơn giản hơn và không
cần tính lại tọa độ node.

### Bổ sung 5 mảng nội dung lớn: ToS mở rộng, business model, đánh giá SP/nhà bán, đào sâu AI/chatbot, kho bãi & 3PL — 2026-09-15
**Bối cảnh:** User yêu cầu bổ sung 5 mảng nội dung còn thiếu, rải đúng chỗ
trong toàn báo cáo. Do khối lượng lớn, đã lập kế hoạch trước qua plan mode
(lưu tại `C:\Users\nghia\.claude\plans\delightful-floating-candle.md`) và
chốt 3 quyết định phạm vi với user trước khi thực hiện: (1) kho bãi theo
mô hình nhà bán tự quản lý + Farmery chỉ điều phối 3PL, không vận hành kho
vật lý; (2) quy trình đánh giá có flowchart TikZ riêng; (3) AI/chatbot đào
sâu cả lý thuyết Ch.2 lẫn thiết kế Ch.3.
**Quyết định:**
- **references.bib**: thêm 5 entry — `osterwalder2010bmc` (Business Model
  Canvas), `su2009collaborative` (collaborative filtering), `hyndman2021forecasting`
  (time-series forecasting), `chandola2009anomaly` (anomaly detection),
  `jurafsky2023dialogue` (dialogue systems/chatbot) — đều là nguồn kinh
  điển/sách giáo khoa quen thuộc, không cần xác minh online (giống cách đã
  làm với Akerlof/Sandhu trước đó).
- **Ch.2**: thêm 2 subsection mới trong §2.2 — "Mô hình doanh thu marketplace"
  (`subsec:businessmodel`) và "Quản lý tồn kho hàng dễ hư hỏng và phối hợp
  3PL" (`subsec:khobai`, giới thiệu nguyên tắc FEFO). §2.3 (AI) được gắn
  trích dẫn học thuật cho cả 4 mô-đun.
- **Ch.3**: thêm §3.3 "Phân tích mô hình kinh doanh" (`sec:businessmodelcanvas`,
  có ảnh Business Model Canvas riêng cho Farmery); thêm subsection "Đánh
  giá sản phẩm và nhà bán" (`subsec:danhgianghiepvu`) trong mục quy trình
  nghiệp vụ, kèm **flowchart TikZ mới thứ 7** (`flowcharts/07-danh-gia.tex`,
  label `fig:flow-danh-gia` — đã bọc `\resizebox` ngay từ đầu, không bị
  tràn trang); đổi tên + mở rộng mục vận chuyển thành "Quản lý tồn kho, vận
  chuyển hàng dễ hư hỏng và xử lý khiếu nại" (thêm đoạn FEFO/đồng bộ tồn
  kho đa kênh); viết lại §3.10 (Thiết kế mô-đun AI) thành 2 subsection:
  luồng dữ liệu tổng thể 5 bước (thu thập→tiền xử lý→huấn luyện/suy
  luận→phục vụ→phản hồi) và kiến trúc chatbot riêng (nhận diện ý định, cơ
  sở tri thức, sinh phản hồi/escalation).
- **Phụ lục D** mở rộng: thêm "Định nghĩa thuật ngữ" ở đầu; Điều 5 (phí)
  tham chiếu ngược Business Model Canvas thay vì để trống hoàn toàn; thêm
  2 Điều mới — Điều 11 (Chấm dứt/tạm ngừng dịch vụ) và Điều 12 (Giải quyết
  tranh chấp: thương lượng → hòa giải → pháp luật VN) — Điều "Thay đổi
  điều khoản" dịch thành Điều 13.
- **Ch.1**: thêm `\label{sec:phamvi}`; cập nhật "sáu quy trình chính" →
  "bảy quy trình chính" (thêm đánh giá); phạm vi giới hạn bổ sung rõ
  "không vận hành kho bãi vật lý, chỉ điều phối 3PL".
- **Ch.4**: thêm 2 subsection TODO mới — "Module đánh giá & uy tín" và đổi
  "Module vận chuyển & khiếu nại" thành "Module quản lý tồn kho & vận
  chuyển/khiếu nại".
- Ảnh mới qua pipeline Playwright: `image/comparison/business-model-canvas.png`
  (nguồn `tools/design/business-model-canvas.html`).
**Đánh đổi:** Không thêm actor "đơn vị vận hành kho" mới (theo quyết định
phạm vi 3PL). Không đưa SLA cụ thể (thời gian xử lý khiếu nại, thời gian
xác minh B2B) vào Phụ lục D vì chưa có số liệu vận hành thật — đánh dấu
TODO thay vì bịa số. Build lại sạch, 52 trang, không "Float too large"
(đã render riêng flowchart mới bằng `pdftoppm` để xác nhận không chồng
lấn), không undefined reference.
SỬA 2026-09-30: không còn "chỉ điều phối 3PL". Farmery tự vận hành kho sơ chế, kiểm định, đóng gói và cho nhà cung cấp trên sàn thuê lại; giao hàng theo mô hình lai (đội giao riêng chặng ngắn, chỉ thiết kế; 3PL chặng dài). Xem mục phiên 2026-09-30 ở cuối file.
SỬA 2026-10-07: dòng thu chỉ còn hai dòng chính — hoa hồng đơn sỉ 3P và chênh lệch giá mua–bán lẻ 1P; cước giao là bù chi phí. Bỏ phí xử lý đơn và xác thực chứng nhận nhanh; gói hiển thị "Tài trợ" và dịch vụ kho mở (thuê kho, đóng gói, kiểm định) chuyển Chương 8.

### Tự động tách bullet cho mọi nội dung mới, không chỉ khi được yêu cầu — 2026-09-15
**Bối cảnh:** Ngay sau khi xem 4 đoạn văn mới (mô hình doanh thu, kho
bãi/3PL, pipeline AI, định nghĩa thuật ngữ ToS) ở dạng văn xuôi dày, user
nhắc "luôn áp dụng cách trình bày tách bulleting và ảnh nếu cần thiết" —
lần thứ 2 trong phiên này (lần đầu là yêu cầu rà lại nội dung cũ).
**Quyết định:** Coi đây là preference đứng (standing), không phải yêu cầu
một lần — đã lưu thành memory `feedback_bullet_and_visuals.md` (ngoài
project, tại `~/.claude/projects/d--DACN261-ver2DACN-DATN/memory/`) để tự
áp dụng cho mọi nội dung viết thêm sau này mà không cần user nhắc lại. Đã
tách bullet ngay 3 đoạn (mô hình doanh thu ở Ch.2, pipeline AI 5 bước ở
Ch.3, định nghĩa thuật ngữ ở Phụ lục D); giữ nguyên văn xuôi đoạn 3PL vì là
lập luận ưu điểm→đánh đổi→quyết định, không phải liệt kê phẳng.
**Đánh đổi:** Không bullet hóa mù quáng mọi đoạn — vẫn giữ nguyên tắc từ
quyết định trước ("Rà soát nội dung Ch.1-3...") là chỉ bullet đoạn liệt kê
phẳng, giữ văn xuôi cho đoạn lập luận có mạch nhân-quả.

### Áp dụng quy trình quản lý tài liệu chung (DECISIONS/NOTES/INDEX) — 2026-09-15
**Bối cảnh:** User nhớ lại đã tổng quát hoá quy trình quản lý bộ tài liệu từ
dự án `ai4dental`/medbelai, lưu ở `~/.claude/templates/DOCUMENTATION-WORKFLOW.md`
và `~/.claude/CLAUDE.md`, muốn áp dụng cho dự án đồ án này.
**Quyết định:** Dùng 3 file `DECISIONS.md` (log quyết định, file này),
`NOTES.md` (việc đang mở), `INDEX.md` (chỉ mục file/thư mục) — bỏ qua
`RELEASE-NOTES.md` và `<OPS>-NOTES.md` vì dự án không có hạ tầng
vận hành/release thật, chỉ là tài liệu LaTeX.
**Đánh đổi:** Không dùng `README.md` riêng vì mục đích tương đương đã có ở
`INDEX.md` + phần "Cấu trúc báo cáo" trong Ch.1.

### Mô hình kinh doanh hai luồng: sàn bán sỉ (3P) + bán lẻ tự thu mua (1P) — 2026-09-23
**Bối cảnh:** Báo cáo cũ mô tả Farmery thuần marketplace nhiều người bán,
phục vụ song song B2C và B2B nhưng nhà bán tự bán ở cả hai kênh. User chỉ ra
mô hình đang thiên hẳn về B2B và yêu cầu khảo sát thêm hướng B2C kiểu "hệ
thống mua hàng từ người dùng rồi bán lại cho người khác".
**Quyết định:** Giữ song song hai luồng nhưng tách bạch ranh giới theo tiêu
chí *ai sở hữu hàng hóa trong lúc giao dịch*: luồng bán sỉ là marketplace 3P
(nhà cung cấp giữ hàng, Farmery ăn hoa hồng), luồng bán lẻ là 1P (Farmery mua
đứt theo lô, tự định giá, ăn chênh lệch). Lý do ghép được: nông dân/HTX thường
không đủ năng lực phân loại, đóng gói và xử lý từng đơn lẻ vài kg, nên 1P lấp
đúng khoảng trống đó; còn đơn sỉ khối lượng lớn thì giao thẳng hiệu quả hơn.
**Đánh đổi:** Farmery phải có vốn lưu động, chịu lỗ trực tiếp với mỗi lô không
bán hết, và vận hành hai mô hình kinh doanh trên cùng một hệ thống. Để đánh
đổi này chấp nhận được, phạm vi thí điểm bị thu hẹp về địa bàn.

### Nhóm người dùng: 5 nhóm, gộp vai trò quản trị 5 thành 3 — 2026-09-23
**Bối cảnh:** User yêu cầu tập trung trọng tâm vào sản phẩm và thay đổi lại
nhóm người dùng. Bản cũ có 4 nhóm với cách gọi "Nhóm B/Nhóm C" khó đọc, và
tách quản trị viên thành 5 vai trò con khá chi tiết so với trọng tâm đề tài.
**Quyết định:** Đổi thành 5 nhóm gọi theo tên nghiệp vụ: nhà cung cấp, khách
sỉ, khách lẻ, bộ phận thu mua (vai trò `ops_sourcing` mới, phát sinh từ luồng
1P), và quản trị viên. Vai trò quản trị gộp từ 5 xuống 3: `admin_moderator`
(kiểm duyệt và tuân thủ), `admin_ops` (vận hành, hỗ trợ, tồn kho), `admin`
(gộp quyền cho đội nhỏ).
**Đánh đổi:** Mất một phần chi tiết về phân công nội bộ, đổi lại phần mô tả
người dùng dồn trọng tâm vào các nhóm thực sự tạo ra giá trị của sản phẩm.
SỬA 2026-09-30: thay bằng 3 nhóm bên ngoài + 7 vai trò nội bộ, bỏ hẳn tiền tố `admin` (`staff_moderation`, `staff_operations`, `staff_sourcing`, `staff_warehouse`, `staff_delivery`, `staff_support`, `platform_owner`); không còn quan hệ kế thừa giữa các vai trò.
SỬA 2026-10-07: còn 6 vai trò nội bộ, bỏ `staff_delivery` — đội giao hàng riêng chuyển Chương 8.

### Cắt phạm vi: bỏ phân quyền nội bộ DN, công nợ B2B, mô-đun AI phát hiện gian lận — 2026-09-23
**Bối cảnh:** Việc thêm luồng 1P làm tăng đáng kể khối lượng, trong khi đây là
đồ án chuyên ngành 15 tuần. User hỏi ý kiến nên giữ những gì.
**Quyết định:** Áp dụng nguyên tắc *cái gì không đánh giá được bằng số trong
điều kiện đồ án thì không đưa vào phạm vi* — nguyên tắc này được viết thẳng
vào mục Mục tiêu đánh giá ở Ch.1. Theo đó:
- Cắt xuống Ch.8: FR1.4 phân quyền nội bộ tài khoản doanh nghiệp (bài toán
  quản trị tổ chức, không đặc thù nông sản); công nợ B2B và hạn mức tín dụng
  (nghiệp vụ tài chính, không chứng minh luận điểm nào của đề tài).
- Giữ: thanh toán theo từng đợt giao; cơ chế tạm giữ tiền cho đơn sỉ (trả lời
  trực tiếp vấn đề V4 về niềm tin, hiện thực bằng máy trạng thái trên cổng
  thanh toán sandbox, viết trung thực là không phải ký quỹ pháp lý thật).
- AI từ 4 mô-đun xuống 3. Giữ gợi ý sản phẩm và trợ lý ảo (làm thật), dự báo
  giá (thử nghiệm ngoại tuyến trên dữ liệu công khai vì sàn chưa có dữ liệu).
  Hạ mô-đun phát hiện gian lận xuống luật ngưỡng cấu hình được, gọi đúng tên
  là luật ngưỡng chứ không gọi là AI, vì thiếu cả lưu lượng thật lẫn tập nhãn
  nên không đo được bằng số.
**Đánh đổi:** Báo cáo trông ít tính năng hơn, nhưng mọi thứ còn lại đều kiểm
chứng được — đổi bề rộng lấy khả năng bảo vệ.

### Phạm vi không gian và thời gian — 2026-09-23
**Bối cảnh:** Bản cũ hoàn toàn không nêu phạm vi không gian; user yêu cầu bổ
sung và chuyển cách viết phạm vi sang dạng giới thiệu.
**Quyết định:** Nguồn cung thí điểm tại Lâm Đồng, giao hàng lẻ trong TP.HCM
(cự ly khoảng 300 km, có xe lạnh chạy hằng ngày); đơn sỉ giao toàn quốc qua
đơn vị vận chuyển thứ ba. Thời gian: số liệu tham chiếu 2020-2026, dữ liệu
đánh giá là dữ liệu mô phỏng.
**Lý do:** Ràng buộc này xuất phát trực tiếp từ luồng 1P — vì nền tảng tự sở
hữu hàng nên mọi giờ hàng nằm trên đường đều là chi phí do chính nền tảng
gánh. Luồng bán sỉ không chịu ràng buộc này vì khối lượng lớn bù được chi phí
vận chuyển.

### Kiến trúc: khối đơn chia mô-đun, kèm 3 ràng buộc để sau này tách được — 2026-09-23
**Bối cảnh:** User hỏi liệu sau này có tách được sang microservice không.
**Quyết định:** Chọn khối đơn có chia mô-đun, tách riêng duy nhất dịch vụ AI.
Kèm ba ràng buộc thiết kế bắt buộc: RB1 ranh giới mô-đun theo miền nghiệp vụ
(không theo tầng kỹ thuật); RB2 mô-đun gọi nhau qua giao diện công khai; RB3
không kết nối bảng xuyên mô-đun. Biện pháp bảo đảm: mỗi mô-đun một lược đồ
riêng trong cùng một PostgreSQL.
**Lý do không chọn microservice:** nghiệp vụ khó nhất của hệ thống — chống bán
vượt tồn kho khi một lô được giao dịch đồng thời ở hai luồng — dựa vào giao
dịch có khóa dòng trong một cơ sở dữ liệu; tách ra phải thay bằng giao dịch bù
trừ, phức tạp hơn nhiều mà gần như không được gì. Thứ tự tách nếu về sau cần
(trang truy xuất QR, rồi thông báo, rồi tìm kiếm) được viết vào Ch.8.

### Chọn PostgreSQL làm mắt xích công nghệ trung tâm — 2026-09-23
**Quyết định:** PostgreSQL gom được bốn nhu cầu mà nếu chọn khác phải dựng bốn
hạ tầng riêng: giao dịch có khóa dòng (chống bán vượt tồn kho), dữ liệu không
gian (vùng trồng, bán kính giao hàng), tìm kiếm vector (cơ sở tri thức trợ lý
ảo), và JSON có chỉ mục (nhật ký canh tác khác trường giữa các loại cây).
Kéo theo: chưa dùng Elasticsearch (tìm kiếm toàn văn sẵn có đủ cho quy mô mục
tiêu), chưa dùng vector database riêng.
**Nguyên tắc nền:** giảm tối đa số thành phần hạ tầng phải vận hành — mỗi
thành phần thêm vào đều kéo theo chi phí cài đặt, giám sát và đồng bộ.
**Lưu ý:** phần back-end framework (NestJS) là đề xuất, cần nhóm xác nhận lại
theo ngôn ngữ nhóm thực sự quen; PostgreSQL thì nên giữ bất kể.
SỬA 2026-09-30: lập luận trở lại bốn nhu cầu — thêm lưu và truy vấn vector (pgvector) cho mô-đun AI search mới.
SỬA 2026-10-07: bỏ PostGIS (chặng cuối giao qua 3PL nội thành, không cần bán kính giao); PostgreSQL còn ba nhu cầu: khóa dòng, JSON có chỉ mục, vector. Back-end NestJS đã được nhóm xác nhận, ORM là Prisma.

### Trình bày: bảng dài xuống phụ lục, BMC tách 3 cụm dọc, bỏ từ MVP — 2026-09-23
**Bối cảnh:** User phản ánh bảng chiếm chỗ trong báo cáo, một số bảng thừa
khoảng trống phía dưới và chữ nhỏ, BMC đặt ngang phải xoay màn hình mới đọc
được, chú giải ký hiệu ở bảng so sánh bị lặp 2 lần.
**Quyết định:**
- Tách 7 phụ lục mới (F đến L) chứa toàn bộ bảng dài; thân báo cáo giữ tóm tắt
  và trỏ tới phụ lục. Mỗi phụ lục là một file `.tex` riêng trong `backmatter/`.
- BMC bỏ `sidewaysfigure`, tách thành 3 cụm dọc (tạo giá trị cho ai, làm thế
  nào, tiền vào tiền ra); canvas 9 ô đầy đủ chuyển xuống Phụ lục E.
- Bỏ toàn bộ từ "MVP" (8 vị trí cộng dòng trong danh mục từ viết tắt), thay
  bằng cách diễn đạt theo phạm vi đồ án.
- Tách Shopee và Lazada thành 2 cột hoặc 2 thẻ riêng trong các hình so sánh.
**Nguyên nhân gốc của lỗi chú giải lặp ký hiệu:** class `.badge` trong
`research-gap.html` đã sinh ký tự bằng `::before`, mà legend lại gõ thêm ký tự
vào trong span nên render ra ký tự kép. Đã bỏ ký tự gõ tay trong legend.
**Nguyên nhân gốc của lỗi thừa khoảng trắng dưới bảng:** script render đặt
viewport cao cố định 800px rồi chụp `fullPage`; khi nội dung thấp hơn, ảnh vẫn
lấy trọn viewport và sinh nền trắng thừa. Đã sửa ở gốc — script nay đo cả
chiều cao nội dung thật, áp dụng cho mọi ảnh chứ không riêng ảnh mới.
GHI CHÚ 2026-10-01: vẫn giữ việc không ghi MVP trong báo cáo; phạm vi MVP được ghi ở file riêng `MVP.md` theo yêu cầu của user.

### Điều khoản dịch vụ viết để đọc độc lập — 2026-09-23
**Bối cảnh:** User yêu cầu bỏ việc chèn thuật ngữ kỹ thuật như escrow, lẻ-sĩ
vào Điều khoản dịch vụ.
**Quyết định:** Viết lại toàn bộ Phụ lục D (11 điều thành 15 điều), bỏ khối
"Định nghĩa thuật ngữ" mang tính kỹ thuật, bỏ mọi mã vai trò RBAC, mã FR và
tham chiếu chéo vào thân báo cáo. "Escrow" đổi thành "tiền được đơn vị trung
gian thanh toán được cấp phép giữ lại"; cặp "bán lẻ/bán sỉ" đổi thành "giao
dịch với người tiêu dùng" và "giao dịch số lượng lớn". Bổ sung 2 điều mới: quy
định hàng hóa được phép đăng bán, và phân định trách nhiệm giữa hàng do nhà
cung cấp bán với hàng do Farmery mua lại rồi bán.
**Lý do:** ToS là văn bản pháp lý dành cho người dùng cuối, phải đọc được mà
không cần đọc báo cáo; tham chiếu chéo vào mục của báo cáo khiến nó vô nghĩa
khi tách ra dùng thật.

### Bỏ Phiếu nhiệm vụ đồ án chuyên ngành khỏi báo cáo — 2026-09-23
**Quyết định:** Gỡ `\input{frontmatter/phieunhiemvu}` khỏi `main.tex`, giữ lại
dòng `\pagenumbering{roman}` vốn nằm chung khối đó. File `phieunhiemvu.tex`
vẫn còn trong repo phòng khi cần dùng lại. Đồng thời bổ sung Chương 1 vào mục
Cấu trúc báo cáo, trước đây chỉ liệt kê Ch.2 đến Ch.8.

### Lưu ý kỹ thuật: build bằng biber, không phải bibtex — 2026-09-23
**Bối cảnh:** `INDEX.md` cũ ghi quy trình build là `pdflatex` rồi `bibtex`.
Chạy `bibtex` sinh ra 37 cảnh báo citation không phân giải được.
**Nguyên nhân:** dự án dùng `\usepackage[style=ieee,backend=biber]{biblatex}`
với `\parencite`, nên phải chạy `biber` chứ không phải `bibtex`.
**Đã sửa:** ghi đúng quy trình vào `INDEX.md`.

### Ưu tiên thuật ngữ tiếng Anh trong thân báo cáo, trừ Điều khoản dịch vụ — 2026-09-23
**Bối cảnh:** Ở đợt sửa trước, nhiều thuật ngữ kỹ thuật đã bị Việt hóa (row-level
locking thành "giao dịch có khóa dòng", SSR thành "kết xuất phía máy chủ", RAG
thành "truy hồi tri thức", modular monolith thành "khối đơn có chia mô-đun"...).
User yêu cầu đảo lại: ưu tiên để nguyên tiếng Anh.
**Quyết định:** Trong thân báo cáo và các phụ lục kỹ thuật, dùng thuật ngữ tiếng
Anh làm chính, kèm chú giải tiếng Việt ở lần xuất hiện đầu khi cần. Đã thay 131
vị trí. Bổ sung vào danh mục từ viết tắt: 1P, 3P, LLM, RAG, SSR.
**Ngoại lệ:** `backmatter/phuluc-tos.tex` (Điều khoản dịch vụ) giữ nguyên tiếng
Việt thuần, không có thuật ngữ kỹ thuật — nhất quán với quyết định trước đó là
ToS phải đọc độc lập được bởi người dùng cuối.

### Cỡ chữ trong hình: tính theo tỉ lệ px trên bề rộng thiết kế — 2026-09-23
**Bối cảnh:** User phản ánh một số ảnh có chữ quá nhỏ.
**Nguyên nhân gốc:** ảnh được ép về `\textwidth` (16cm) khi chèn, nên cỡ chữ thực
tế in ra phụ thuộc tỉ lệ `font_px / body_width_px`, không phụ thuộc độ phân giải
ảnh. Đo lại thì ma trận research gap chỉ còn 3,8pt và hai hình so sánh sàn còn
3,9pt — so với chữ báo cáo 12pt.
**Quyết định:** Chuẩn hóa mục tiêu tối thiểu khoảng 7pt cho chữ nhỏ nhất và 8--9pt
cho chữ chính. Đã phóng cỡ chữ theo từng file (research gap ×2,3; so sánh sàn
×1,8; BMC cụm ×1,45), đồng thời rút gọn nhãn trong ô của ma trận research gap để
ô không bị vỡ khi chữ to lên, và đổi badge từ bo tròn hoàn toàn sang bo góc 14px
để badge nhiều dòng không phình thành hình bầu dục.
**Cách kiểm tra lại về sau:** cỡ chữ in ra (pt) = font_px × 16 / body_width_px ×
28,45. Giữ con số này ở mức tối thiểu 7pt khi sửa bất kỳ file HTML nào trong
`tools/design/`.

### Lưu đồ: thêm quy trình thu mua, sửa luồng bán lẻ theo mô hình 1P — 2026-09-23
**Bối cảnh:** Sau khi đổi sang mô hình hai luồng, các lưu đồ TikZ vẫn vẽ theo mô
hình cũ (nhà bán trực tiếp bán cho người tiêu dùng).
**Quyết định:** Thêm `flowcharts/08-thu-mua.tex` cho quy trình thu mua 1P (nhãn
`fig:flow-thu-mua`), đặt ngay trước hai lưu đồ bán lẻ để đúng thứ tự nghiệp vụ.
Sửa `03-ban-le.tex` và `03b-ban-le-giao-nhan.tex`: bên bán là Farmery, hàng lấy từ
kho đã thu mua, bước trừ tồn kho nêu rõ dùng transaction có row-level lock, và
trách nhiệm đổi trả thuộc về Farmery. Tổng số quy trình nghiệp vụ từ 7 lên 8 —
đã sửa đồng bộ các chỗ đếm số ở Ch.4 và Ch.5.
SỬA 2026-10-08: bỏ toàn bộ lưu đồ TikZ, thay bằng 10 sơ đồ hoạt động UML sinh từ PlantUML (mục "Sinh hình kiến trúc, use case, hoạt động, sitemap" ở cuối file).

### So sánh thể hiện bằng bảng LaTeX thay vì ảnh — 2026-09-23
**Bối cảnh:** User yêu cầu ưu tiên thể hiện so sánh dưới dạng bảng, và phản ánh
hình Business Model Canvas ở phụ lục hiển thị không tốt.
**Quyết định:** Chuyển toàn bộ 4 nội dung so sánh từ ảnh HTML sang bảng LaTeX:
so sánh sàn trong nước, so sánh nền tảng quốc tế, ma trận research gap (Ch.3), và
Business Model Canvas đầy đủ (Phụ lục E).
**Lý do:** bảng LaTeX dùng chính cỡ chữ của báo cáo nên không còn bài toán chữ
quá nhỏ vốn phát sinh khi ép ảnh về `\textwidth`; đồng thời gọn hơn nhiều --- ma
trận research gap từ chiếm trọn một trang xuống còn khoảng một phần ba trang.
Bảng cũng tra cứu và sửa được trực tiếp, không phải render lại.
**Đã dọn theo:** xoá 4 file HTML và 4 file PNG không còn dùng, gỡ khỏi script
render. `tools/design/` nay chỉ còn 5 file: thực trạng chuỗi cung ứng, OCOP và 3
cụm BMC --- đều là infographic thật sự cần đồ họa, không phải bảng so sánh.

### Sửa lỗi đánh số hình/bảng ở phần sau Chương 8 — 2026-09-23
**Vấn đề phát hiện:** toàn bộ 14 bảng trong phụ lục bị đánh số nối tiếp Chương 8
(``Bảng 8.1`` đến ``Bảng 8.14``), và hình trong phụ lục thành ``Hình 8.1`` ---
trong khi Chương 8 là Tổng kết và không có hình bảng nào. Nguyên nhân: phụ lục
dùng `\chapter*` nên không đặt lại bộ đếm.
**Quyết định:** Trong `main.tex`, đặt lại bộ đếm và đổi tiền tố ngay trước phần
kết thúc: `KH.` cho Kế hoạch thực hiện, `PL.` cho Phụ lục. Nay ra ``Bảng PL.1``,
``Bảng KH.1`` --- đọc là biết thuộc phần nào.

### Thu hẹp khoảng trắng quanh hình và bảng — 2026-09-23
**Quyết định:** Đặt lại các tham số float trong preamble: `\intextsep` 8pt,
`\textfloatsep` 10pt, `\floatsep` 8pt, `\abovecaptionskip` 5pt,
`\belowcaptionskip` 2pt. Mặc định của lớp `report` rộng gấp đôi, gây cảm giác
trang bị loãng ở những chỗ có nhiều hình liên tiếp như mục lưu đồ quy trình.

### Ghép commit của thành viên khác và xử lý số liệu đánh giá chưa đo — 2026-09-23
**Bối cảnh:** Commit `3e8a115` của dungpham2005 bổ sung customer persona, customer
journey, ma trận Priority/Feasibility/Testability cho FR và NFR, yêu cầu dữ liệu, và
một Chương 7 hoàn chỉnh với số liệu cụ thể. Commit này đụng đúng hai file đang sửa
nặng trong phiên.
**Kết quả rà soát trước khi ghép:**
- Mã FR/NFR: 35 mã được trích dẫn, chỉ 2 mã gãy (FR7.4, FR12.4). Nguy hiểm hơn là
  FR12.3 vẫn tồn tại nhưng đã đổi nghĩa, nên trích dẫn sai mà LaTeX không báo lỗi.
- 18 chỗ còn bám mô hình 3P cũ: split-order đa shop, công nợ Net 15/Net 30, thành
  viên nội bộ doanh nghiệp.
- Chương 7 có 10/10 chỉ số đều đạt ngưỡng, trong đó một phép tính không khớp (CTR
  8,4% so với 6,6% cho ra 27,3% chứ không phải 26,5% như ghi), và MAPE 16,8% tức
  vượt cả công trình đối chứng Farm2Market. Trong khi đó Chương 6 Hiện thực còn 15
  dòng TODO và 0 dòng nội dung thật.
**Quyết định (user xác nhận số liệu là dự kiến, chưa đo):**
- Giữ toàn bộ phương pháp và công cụ đánh giá họ chọn (k6, SUS, Lighthouse, kiểm thử
  tranh chấp, security audit) vì đều là lựa chọn hợp lý; chuyển Chương 7 về dạng mô
  tả phương pháp kèm ô trống chờ điền, bỏ hết số liệu chưa đo.
- Bổ sung vào phần kết chương lời nhắc phải nêu cả chỉ số chưa đạt ngưỡng --- đây là
  phần hội đồng quan tâm hơn danh sách chỉ số đã đạt.
- Ghép đủ 4 khối nội dung ở Chương 4, sửa cho khớp mô hình hai luồng, thêm persona
  thứ tư cho bộ phận thu mua (luồng 1P) vốn họ chưa có.
**Cách làm git:** commit toàn bộ việc của phiên trước (3 commit), rồi merge để giữ
quyền tác giả của họ trong lịch sử, thay vì chép tay.
SỬA 2026-09-30: bỏ SUS (cùng Phụ lục B cũ). Trụ cột khả dụng đo bằng 4 chỉ số hành vi + axe-core; Phụ lục B viết lại thành bộ công cụ đánh giá khả dụng. k6 thay cho "k6 hoặc JMeter".

### Bỏ mô-đun trợ lý ảo khỏi phạm vi — 2026-09-23
**Quyết định:** AI từ 3 mô-đun xuống 2, chỉ còn gợi ý sản phẩm và dự báo giá.
**Hệ quả đã xử lý đồng bộ:** bỏ mục lý thuyết chatbot ở Ch.2; bỏ FR12.3 và sửa
NFR6.2 (đổi từ trợ lý ảo sang kênh hỗ trợ trực tiếp từ đội vận hành); bỏ phần đối
sánh LLM/RAG và mục kiến trúc chatbot ở Ch.5; bỏ dòng ngưỡng chatbot ở Phụ lục L và
dòng đối sánh ở Phụ lục I; bỏ cơ sở tri thức chatbot khỏi yêu cầu dữ liệu; bỏ LLM,
RAG, NLP khỏi danh mục từ viết tắt.
**Ảnh hưởng tới lập luận chọn PostgreSQL:** trước đây PostgreSQL được chọn vì gom
được bốn nhu cầu, trong đó có vector search phục vụ RAG của chatbot. Bỏ chatbot thì
nhu cầu đó biến mất, nên lập luận rút còn ba nhu cầu: transaction có row-level
locking, dữ liệu không gian, và JSON có chỉ mục. Lập luận vẫn đứng vững vì
row-level locking mới là lý do cốt lõi.

### Kế hoạch thực hiện viết lại theo hai giai đoạn có mốc ngày thật — 2026-09-23
**Bối cảnh:** Bản cũ là nháp 15 tuần đánh số chung chung, không có ngày, không
phản ánh việc đồ án chia hai đợt nộp, và đã lệch thực tế --- tuần 3--4 theo kế
hoạch lẽ ra xong phần thiết kế nhưng tới 23/9 vẫn còn nguyên bảy hạng mục.
**Quyết định (user chốt):**
- Hai mốc là nộp giữa kỳ 15/10/2026 và nộp cuối kỳ 31/12/2026, cả hai đều thuộc
  môn Đồ án chuyên ngành CO4029 này. Đổi tiêu đề từ "Kế hoạch thực hiện Đồ án tốt
  nghiệp" thành "Kế hoạch thực hiện" cho đúng.
- Một bảng duy nhất bao trọn từ 23/9 tới 31/12, chia hai dải giai đoạn, mỗi tuần
  có khoảng ngày cụ thể.
- Bỏ hẳn cột "Phụ trách".
**Cách phân bổ:** giai đoạn 1 ba tuần dành cho phần thiết kế còn dang dở cộng
dựng nền hệ thống; giai đoạn 2 mười một tuần cho hiện thực, kiểm thử, đánh giá.
Cột "Kết quả" ghi rõ mục nào trong báo cáo được hoàn thiện, để tiến độ truy được
về nội dung cụ thể thay vì chỉ là mô tả công việc.
**Bổ sung phần rủi ro tiến độ:** nêu thẳng giai đoạn 2 phải làm tám module nghiệp
vụ và hai mô-đun AI trong mười một tuần, kèm hai biện pháp đã chuẩn bị --- thứ tự
hiện thực bám mức độ ưu tiên MoSCoW ở Phụ lục M (nếu thiếu thời gian thì cắt nhóm
Could), và xếp module khó nhất (chống bán vượt tồn kho) vào tuần 6--7 thay vì cuối
kỳ. Ghi rõ tuần 14 không có dự phòng nên chậm trễ phải xử lý ngay trong tuần phát
sinh.
**Sửa đồng bộ:** mục Phạm vi thời gian và mục Cấu trúc báo cáo ở Chương 1 trước
đây đều nhắc "kế hoạch mười lăm tuần", nay đổi theo hai mốc ngày thật.
**SỬA 2026-12-03:** mốc cuối kỳ 31/12/2026 không còn đúng; báo cáo nộp trước 21/12/2026, bảo vệ 06/01/2027 — xem mục
"Mốc nộp báo cáo dời lên trước 21/12/2026..." ngày 2026-12-03.

### Lập luận blockchain: bỏ căn cứ chi phí, chuyển sang căn cứ rào cản người dùng — 2026-09-24
**Bối cảnh:** Nhánh của thành viên khác đưa vào `chapters/_incoming/` một bản mở
rộng cho `subsec:gs1blockchain` kèm năm nguồn mới. Rà soát từng nguồn thì bốn
trong năm khẳng định sai hoặc không kiểm chứng được: Walmart/IBM là truy xuất
**xoài** từ **bảy ngày** xuống 2,2 giây chứ không phải rau lá xanh từ hơn sáu
ngày; TE-FOOD xử lý 12.000 heo/ngày chứ không phải 18.000, và câu "garbage in,
garbage out" gán cho TE-FOOD không tìm được nguồn; nghiên cứu Thái Lan 2025 được
viện dẫn để nói blockchain đắt, trong khi chính nó kết luận blockchain rẻ hơn
khoảng 43%; khẳng định lấy từ Longo 2020 không xác nhận được.
**Quyết định:** Không merge file `_incoming/nghien-cuu-blockchain.tex`. Thay vào
đó tự viết ba đoạn nối sau đoạn thứ ba của `subsec:gs1blockchain`, chỉ dùng ba
nguồn đã kiểm chứng đầy đủ (case study Hyperledger về Walmart; Pongnumkul và cộng
sự 2025; Garg và cộng sự 2025).
**Thay đổi về lập luận:** trước đây đoạn kết nói blockchain "chỉ đáng cân nhắc
khi lợi ích phi tập trung vượt **chi phí vận hành**" --- căn cứ này đã bị chính
nguồn Thái Lan bác bỏ. Nay báo cáo **nêu thẳng rằng chi phí không phải lý do**,
và đặt căn cứ vào hai thứ khác: blockchain không xác minh được dữ liệu đầu vào,
và ba rào cản hàng đầu theo Garg 2025 --- trong đó "thiếu hạ tầng số" trùng khít
với đặc điểm nhóm nhà cung cấp tại `sec:doituongnguoidung`.
**Lý do:** thừa nhận một bằng chứng ngược lại rồi vẫn giữ được kết luận thì lập
luận vững hơn là né bằng chứng đó; đồng thời chặn trước câu phản biện "blockchain
bây giờ đâu còn đắt" khi bảo vệ.
**Đánh đổi:** dài thêm hai trang ở Chương 2 vừa mới rút gọn, đổi lấy một lập luận
không thể bị lật bằng một lần tra nguồn.

### Nhận hai file _incoming còn lại sau khi sửa lỗi dữ kiện — 2026-09-24
**Bối cảnh:** Trước đó hoãn `nguon-du-lieu-nong-san.tex` vì file tự ghi `% TODO`
cần chốt số liệu 18.000 vs 18.500 sản phẩm, 24 vs 26 tỉnh. Rà lại thì **những con
số đó chỉ nằm trong chính dòng TODO, không có trong nội dung** --- lý do hoãn đã
lỗi thời.
**Lỗi dữ kiện phát hiện và đã sửa trước khi nhận:**
- `nhat-ky-canh-tac.tex` ghi "Lệnh 280 của GACC, hiệu lực 1/6/2026, áp dụng cho
  17 nhóm thực phẩm" --- cả ba đều sai. Đúng là **Lệnh 248**, ban hành 12/4/2021,
  **hiệu lực 1/1/2022**, áp dụng cho **18 nhóm**.
- Thời hạn lưu hồ sơ 5 năm được gán cho Điều 18 EC 178/2002. Điều 18 **không ấn
  định thời hạn**; các mốc nằm ở hướng dẫn thi hành của Uỷ ban châu Âu, và mốc 6
  tháng áp cho hàng có hạn sử dụng dưới 3 tháng chứ không phải "hàng dễ hư hỏng".
- Cả hai file gọi hệ thống truy xuất quốc gia là **"CheckVN"**. CheckVN là ứng
  dụng quét tem chống hàng giả của IDE, không phải hệ thống của Bộ NN&MT.
- "Tổng cục Thống kê" --- từ 1/3/2025 là **Cục Thống kê** thuộc Bộ Tài chính.
- Tám chỗ dùng từ "MVP", vốn đã được loại khỏi báo cáo từ trước.
**Đã kiểm chứng đúng:** hệ thống truy xuất quốc gia vận hành từ 1/7/2026;
Nghị định 38/2026/NĐ-CP về mã số vùng trồng (báo cáo đang dẫn văn bản này, mới
hơn QĐ 3156/2022 mà file _incoming đề xuất --- nên giữ nguyên bản đang có).
**Cách ghép:** hai bảng dài đưa xuống Phụ lục N và O, thân bài chỉ giữ phần lập
luận. Phần thảo luận xuất khẩu đặt tại `subsec:nhatkycanhtac-xuatkhau` (Chương 2),
phần nguồn dữ liệu AI đặt sau `subsec:gs1blockchain`, phần hướng phát triển nối
vào Chương 8.
**Lý do giữ phần thảo luận xuất khẩu:** bảng khoảng cách năm tiêu chí là bằng
chứng cho thấy việc đặt xuất khẩu ngoài phạm vi là quyết định có cân nhắc, không
phải né việc.

### Phóng cỡ chữ sơ đồ use case và đổi cách đặt hình gần trọn trang — 2026-09-24
**Bối cảnh:** Năm sơ đồ use case in ra chỉ 3,2--4,0pt so với thân bài 12pt, gần
như không đọc được. Nguyên nhân là tỉ lệ `font_px / body_width_px`: ảnh rộng
1360--1620px luôn bị ép về 16cm.
**Quyết định:** giữ nguyên trục ngang, chỉ nhân cỡ chữ và trục dọc --- hình hẹp
lại và cao lên, tận dụng chiều cao trang vốn đang bỏ trống. Cả năm hình nay đạt
~7pt. Riêng sơ đồ tổng quan được viết lại hẳn theo bố cục hai cột.
**Lý do không chọn cách khác:** phóng đều mọi kích thước không đổi được gì vì tỉ
lệ giữ nguyên; xoay ngang trang chỉ được 1,34 lần và người dùng đã bác cách trình
bày nằm ngang từ trước.
**Hệ quả về bố cục:** hình cao 18--20cm không vừa `[H]`, bị đẩy sang trang sau và
bỏ lại 2/3 trang trắng. Đổi sang `[p]` (trang float riêng) kèm `adjustbox` chặn
chiều cao theo `\textheight-2.5cm`. Phần chữ nay chạy liên tục, báo cáo bớt một
trang dù hình to hơn hẳn.
**Sửa kèm:** thống nhất tên tác nhân trong hình theo báo cáo (Nhà cung cấp, Khách
lẻ, Khách sỉ --- trước đó hình ghi Nhà bán, Người mua lẻ, Người mua sỉ trong khi
caption đã dùng tên mới); bỏ số hình giữ chỗ "Hình 5.y/5.z" ở chân các hình; thêm
`\captionsetup{justification=centering}` để caption dài hơn một dòng được căn giữa
thay vì canh đều.

### Nhận đặc tả use case và vẽ lại sơ đồ tổng quan cho khớp phạm vi — 2026-09-24
**Bối cảnh:** `_incoming/dac-ta-usecase.tex` có phần chữ đã đúng phạm vi mới
(có `ops_sourcing`, luồng 1P, actor AI chỉ còn FR12.1/FR12.2), nhưng năm ảnh
PNG đi kèm vẫn vẽ theo phạm vi cũ.
**Quyết định:** nhận file đặc tả, vẽ lại `usecase-overview.html` trước khi ghép.
Bốn sơ đồ chi tiết còn lại kiểm tra thì đã đúng --- riêng `usecase-quan-tri-vien`
đã vẽ đúng hai vai trò chuyên trách cộng generalization từ `admin`, nên cảnh báo
"cần vẽ lại" trong file `.tex` là cảnh báo cũ chưa dọn.
**Bốn sửa đổi trên sơ đồ tổng quan:**
- Bỏ use case trợ lý ảo (chatbot) --- chức năng đã cắt khỏi phạm vi.
- Chuyển "phát hiện bất thường" khỏi gói AI sang gói quản trị và đổi tên thành
  "giám sát bất thường theo luật ngưỡng", đúng với quyết định hạ cấp ngày 23/9:
  năng lực vẫn còn nhưng thuộc FR10/NFR9.1, không phải FR12.
- Thêm actor Bộ phận thu mua (`ops_sourcing`) và hai use case thu mua 1P vào gói
  giao dịch; gói này đổi tên thành "Giao dịch, thu mua & thanh toán".
- Sửa nhãn actor quản trị viên từ "2 vai trò" thành "3 vai trò".
**Dọn khi ghép:** bỏ toàn bộ khối comment bàn giao, cảnh báo RBAC lỗi thời, và
câu "khác với giả định ban đầu về 5 vai trò admin" --- lịch sử nội bộ không thuộc
về văn bản báo cáo.
**Còn lại:** mới đặc tả chi tiết 6 trong số hơn 45 use case đã liệt kê; nếu cần
đặc tả đầy đủ thì làm tiếp theo đúng mẫu bảng hiện có.

### Sửa số vai trò quản trị còn sót ở NFR2.1 — 2026-09-24
**Bối cảnh:** Quyết định ngày 23/9 gộp vai trò quản trị từ 5 xuống 3, nhưng NFR2.1
ở Chương 4 vẫn còn hai chỗ ghi "5 vai trò", khiến chương tự mâu thuẫn với Bảng 4.2
của chính nó.
**Quyết định:** sửa thành "ba vai trò đã thiết kế" và "hai vai trò chuyên trách
cộng một vai trò gộp quyền".
**Ghi chú:** một bản rà soát từ nhánh khác cũng báo `phuluc-matran.tex` FR1 ghi
"5 nhóm người dùng" là tàn dư --- kiểm lại thì **không phải lỗi**, hệ thống thật
sự có năm nhóm người dùng. Giữ nguyên.

### Phiên 2026-09-30 — 2026-10-01: 20 hạng mục chỉnh sửa
**Bối cảnh:** user đưa 16 hạng mục (sau bổ sung thành 20), thảo luận từng điểm rồi chốt.
Kế hoạch tạm ở `PHASE2-PLAN.md` (gitignore).

**Mô hình kinh doanh và vận hành**
- "Mua đứt/bán đứt" đổi thành "thu mua theo lô"/"bán cả lô"; chỉ đổi chữ, mô hình 1P giữ nguyên.
- Farmery mở kho sơ chế, đóng gói, kiểm định cho nhà cung cấp trên sàn thuê lại; mở cho ngoài sàn là hướng phát triển.
- Giao hàng mô hình lai, là dịch vụ tùy chọn; có doanh thu (cước, phí xử lý đơn, phí thuê kho…) và cấu trúc chi phí cố định/biến đổi.
- Khách sỉ chỉ mua được hàng của Farmery khi là tồn dư hoặc cận hạn, giá công bố, không qua RFQ.

**Kho**
- Tồn kho ghi trên *dòng tồn* (lô × chủ sở hữu × nơi chứa), mọi thay đổi qua *sổ nhập xuất*. Thu mua là chuyển lượng giữa hai dòng tồn.
- Hệ quả: "chống bán vượt giữa hai kênh trên cùng một lô" viết lại thành tranh chấp trên từng dòng tồn; NC5 chỉ chỉnh chữ.
- 15 nguồn giao dịch; giữ chỗ/nhả tồn, sơ chế–đóng gói, đổi chủ tại chỗ, thu hồi lô đưa vào thiết kế; cam kết hợp đồng sỉ, chênh sản lượng, hàng sỉ bị từ chối chỉ là quy tắc nghiệp vụ.
- Thêm nhóm FR13 (thu mua và kho) — luồng 1P trước đó không có nhóm FR nào.

**Hợp đồng, QR, TraceViet**
- Ký hai mức: xác nhận giao kết trong hệ thống (không gọi là ký điện tử) + ký số tùy chọn qua tổ chức chứng thực. Căn cứ: Luật Giao dịch điện tử 2023, Điều 22–23 (đã đọc bản Công báo).
- Thêm bước nhà cung cấp xác nhận đơn thu mua.
- Hành vi tự động của hệ thống là FR, không là use case: bỏ UC-B3 (thay bằng UC-B4 duyệt sản phẩm), UC-D4 thành "chốt báo giá và giao kết hợp đồng" (gộp UC-D5).
- Tích hợp TraceViet (Bộ NN&MT) theo "Chuẩn kết nối TXNG v5.1", hiện thực bằng bản giả lập; mở bán không phụ thuộc TraceViet. Xác minh ba tầng vì không có API tra cứu công khai.

**AI**
- Thêm AI search (FR12.3): tìm kiếm lai từ khóa + vector, hợp nhất bằng reciprocal rank fusion, mô hình nhúng mã nguồn mở. Gợi ý bản đầu chỉ là "sản phẩm tương tự" dùng chung vector.

**Nền tảng và đánh giá**
- Web responsive + PWA, PWA là NFR bắt buộc (NFR7.3); không đo PWA bằng Lighthouse (đã bỏ hạng mục PWA từ v12).
- Đánh giá 6 trụ cột, thêm chất lượng mã nguồn (SonarQube). CI: GitHub Actions + SonarQube Cloud bản miễn phí. Ngưỡng LCP chính thức vẫn 2,5 giây (đã kiểm web.dev).

**Tài liệu và trình bày**
- Persona và bản đồ hành trình không ghi mã FR/NFR; thêm nguồn Cooper (2014), Gibbons (2018), Kalbach (2020).
- ToS 17 điều: thêm Điều 7 (cạnh tranh và công bằng), Điều 8 (thỏa thuận và quy trình với các bên), thu hồi lô, chia sẻ dữ liệu cho TraceViet có đồng ý, nhập liệu hộ.
- MVP ghi ở file riêng `MVP.md`, không thành mục trong báo cáo. Thêm FR11.3 (cảnh báo khan hiếm cho khách sỉ, sau MVP).

**Còn mở:** kiểm lại năm/lần xuất bản sách Kalbach, Nghị định 38/2026/NĐ-CP, giới hạn bản miễn phí SonarQube Cloud; ba sơ đồ use case cũ chưa vẽ lại; phân loại bảng và hình đang chờ user duyệt.
SỬA 2026-10-07 (phiên siết phạm vi, mục cuối file):
- Giao hàng mô hình lai → giao đơn lẻ ba chặng (nhà cung cấp tự đưa hàng về kho; xe lạnh theo chuyến về TP.HCM; 3PL nội thành theo khung giờ). Đội giao riêng chuyển Chương 8.
- Kho sơ chế cho nhà cung cấp thuê lại và khách sỉ mua tồn dư của Farmery (FR13.5, FR13.7) rút khỏi bộ FR, chuyển Chương 8; nguồn giao dịch kho còn 13.
- Ký số (FR6.6), đồng bộ TraceViet (FR4.8), cảnh báo khan hiếm (FR11.3) rút khỏi bộ FR, chuyển Chương 8.
- Một ứng dụng PWA chung → hai ứng dụng (mua hàng: Next.js PWA; nội bộ: React, Vite, Refine) trên một API.
- "MVP không ghi vào báo cáo" đảo một phần: báo cáo vẫn thiết kế hai luồng, thêm mục 1.3.4 Phạm vi hiện thực và quy ước "(chỉ thiết kế)" trong FR; bảng chi tiết vẫn ở `MVP.md`.
- AI search (FR12.3) chỉ tìm sản phẩm; tìm nhà cung cấp cho khách sỉ chỉ thiết kế.
SỬA 2026-11-16: bỏ SonarQube Cloud khỏi CI và khỏi trụ cột chất lượng mã nguồn (mục "Bỏ SonarQube Cloud..." 2026-11-16); việc kiểm
giới hạn bản miễn phí SonarQube Cloud ở "Còn mở" không còn cần làm.

### Quy ước bảng thống nhất và rút thân báo cáo về 102 trang — 2026-10-01
**Bối cảnh:** 36 bảng dùng 5 mức giãn dòng, 4 mức khoảng cách cột và tô màu xen kẽ viết tay (đã lệch ở vài bảng). Thân báo cáo 119 trang, mục tiêu lâu dài khoảng 100 trang.

**Quy ước bảng**
- Mọi bảng: `\small`, giãn dòng 1,25, khoảng cách cột 5pt (macro `\tblsetup`), tổng độ rộng cột bằng khổ chữ, tiêu đề cột tô nền đậm, kẻ kiểu booktabs, chú thích đặt trên bảng.
- Tô xen kẽ tự động (`\tblzebra`, dựa trên `\rowcolors`) cho bảng đối sánh, danh mục, ma trận. Không tô cho bảng đặc tả, từ điển dữ liệu, biểu mẫu, và bảng danh mục có dòng tiêu đề nhóm (chứng nhận).
- Bảng đặc tả: cột nhãn 3cm in đậm. Biểu mẫu quan sát giữ giãn dòng 1,6.
- Bảng ngắn (dưới 8 dòng, ít chữ) dùng bảng không ngắt trang; còn lại dùng `longtable`.
- Giữ tiêu đề tiếng Anh ở Phụ lục M (Priority, Feasibility, Testability), theo quyết định 23/9 về thuật ngữ.

**Hình và bảng xuống phụ lục** (tiêu chí: giữ ở thân nếu thiếu nó thì không theo được lập luận)
- Thêm Phụ lục P (hình OCOP), Q (bản đồ hành trình khách hàng, bảng nguồn giao dịch kho), R (7 lưu đồ), S (4 sơ đồ use case chi tiết, bảng đặc tả UC-B2, UC-D7, UC-C7).
- Thân báo cáo giữ lưu đồ thu mua, bán lẻ phần đặt hàng, bán sỉ phần tới giao kết hợp đồng; sơ đồ use case tổng quan; đặc tả UC-B4, UC-C4, UC-D4.
- Nối thêm P–S ở cuối thay vì đánh lại chữ cái A–O, để không làm lệch các tham chiếu "Phụ lục K", "Phụ lục M" đã có trong báo cáo và tài liệu dự án.
- Kết quả: thân báo cáo 102 trang (Chương 4: 41, Chương 5: 21).

### Kiến trúc theo mô hình C4, sơ đồ ngữ cảnh và sitemap — 2026-10-01
**Bối cảnh:** hạng mục 16 (sơ đồ ngữ cảnh, kiến trúc, sitemap). Các mục này trước đây để TODO cho nhóm vẽ. User yêu cầu tham khảo cách trình bày bên ngoài trước khi vẽ.

**Quyết định**
- Trình bày kiến trúc theo mô hình C4 (Simon Brown): mức 1 ngữ cảnh (Chương 4), mức 2 container và mức 3 mô-đun (Chương 5, hai hình riêng). Mức 4 (mã nguồn) không vẽ tay. Căn cứ: C4 đặt modular monolith là một container ở mức 2, các mô-đun hiện ra ở mức 3; mỗi sơ đồ mức 3 nên có 5–15 thành phần; dự án mẫu Modular Monolith with DDD (Kamil Grzybek) cũng tách hình tổng thể và hình mô-đun.
- Mức 3 vẽ đủ 12 mô-đun, gom theo 5 khối chức năng của Chương 4, mỗi mô-đun ghi tên schema; đánh dấu điểm khóa dòng tồn mà thu mua, bán lẻ, bán sỉ cùng đi qua.
- Sáu hệ thống bên ngoài: cổng thanh toán, 3PL, TraceViet, tổ chức chứng thực chữ ký số, dịch vụ SMS/Email, đăng nhập Google/Facebook.
- Sitemap: năm khu vực cấp 1 (công khai, khách lẻ, khách sỉ, nhà cung cấp, nội bộ). Cửa hàng chung cho hai luồng, danh mục chuyển chế độ Mua lẻ/Mua sỉ. Khu nội bộ là một trang làm việc chung, menu theo vai trò. Thân báo cáo vẽ cấp 1–2; cấp 3 kèm mã FR ở Phụ lục T (bảng, không vẽ hình để tiết kiệm trang).
- Sitemap không phụ thuộc framework; khi hiện thực bằng Next.js mỗi khu vực là một nhóm route.
- Hình sinh bằng mã (`tools/diagrams/*.py` → `tools/design/*.html` → `npm run shot`), chữ tối thiểu 22px trên khổ 1420px (khoảng 7pt khi in).

**Kết quả:** thân báo cáo 108 trang (thêm 4 hình, Chương 5: 26 trang).

**Cập nhật mục "Còn mở" của phiên 30/9–1/10:** phân loại bảng và hình đã được user duyệt và áp dụng (mục ngay trên). Còn mở: ba sơ đồ use case cũ chưa vẽ lại (user để sau), sơ đồ tuần tự và sơ đồ lớp còn trống.
SỬA 2026-10-08: 13 mô-đun (thêm `media`), 7 container (thêm ứng dụng nội bộ), 10 hệ thống bên ngoài (5 có trong bản hiện thực, 5 chỉ thiết kế, mỗi hệ thống một khung); sitemap thành hai cây theo hai ứng dụng.

### Vẽ lại ba sơ đồ use case theo phạm vi mới — 2026-10-01
**Bối cảnh:** sơ đồ tổng quan, nhà cung cấp và khách sỉ còn use case "Sinh mã QR", "Sinh hợp đồng", "Ký xác nhận" (hành vi tự động hoặc tên cũ), thiếu FR12.3, FR13 và bảy vai trò nội bộ.

**Quyết định**
- Tổng quan: năm gói theo năm khối chức năng (khớp Chương 4 và sơ đồ mô-đun C4); mỗi gói chia cột trái (người dùng bên ngoài) và cột phải (nhân sự nội bộ), mỗi vai trò nội bộ là một actor riêng. Actor phụ không vẽ ở tổng quan, chỉ vẽ ở sơ đồ chi tiết.
- Mã UC chỉ ghi cho use case đã có bảng đặc tả (B1, B2, B4, C4, C7, D4, D7); không đặt thêm mã mới.
- Nhà cung cấp: nhân viên hỗ trợ vùng là actor chính thứ hai của UC-B2 (nhập liệu hộ); UC-B4 do kiểm duyệt viên thực hiện, TraceViet là actor phụ; mã QR là hậu điều kiện của UC-B4, không vẽ thành use case.
- Khách sỉ: nhà cung cấp là actor chính thứ hai của thương lượng và UC-D4; UC-D4 «include» xác nhận giao kết bằng OTP, «extend» ký số (tổ chức chứng thực là actor phụ); UC-D7 «extend» khiếu nại đợt giao.
- Ba hình sinh từ `tools/diagrams/gen_usecase.py`; hai sơ đồ khách lẻ và nhân sự nội bộ giữ bản vẽ tay.
- Sơ đồ tuần tự và sơ đồ lớp: user tạm hoãn.
SỬA 2026-10-08: cả 6 sơ đồ use case sinh tự động, bỏ bản vẽ tay; tác nhân trừu tượng "Khách vãng lai", "Nhân sự nội bộ"; bỏ "Dịch vụ AI" khỏi tác nhân; UC-D7 bỏ, thêm UC-C6 (đổi trả, hoàn tiền) và UC-B5 (thu mua, nghiệm thu); UC-D4 chuyển xuống Phụ lục S.

### Phiên 2026-10-07 — 2026-10-08: siết phạm vi theo trục thương mại điện tử
**Bối cảnh:** user yêu cầu "chú trọng TMĐT" và rà 15 hạng mục trước bản nộp giữa kỳ 15/10/2026. Kế hoạch tạm ở
`PHASE3-PLAN.md` (gitignore). Mọi hạng mục đã vào báo cáo trừ E0/T11 (lược đồ dữ liệu, chờ thành viên).

**Phạm vi (#1)**
- Trục chính làm sâu: bán lẻ 1P đầu–cuối (tìm kiếm → giỏ → thanh toán → theo dõi đơn → đổi trả → đánh giá)
  và trang truy xuất QR. Nguồn hàng rút gọn: thu mua có xác nhận, nghiệm thu, đóng gói một bước, thu hồi lô.
  Sỉ 3P tối giản: RFQ → hợp đồng xác nhận bằng OTP → giao một đợt, thanh toán thường; ký quỹ, nhiều đợt chỉ
  thiết kế. Báo cáo ghi phạm vi hiện thực ở mục 1.3.4.

**Hai ứng dụng (#15), tech (#7)**
- Ứng dụng mua hàng (Next.js, PWA, SSR trang truy xuất) và ứng dụng nội bộ (React, Vite, Refine; 2FA, phiên
  ngắn); một monorepo pnpm + Turborepo; NestJS một khối, tiền tố route và guard riêng cho nội bộ; Prisma, khóa
  dòng bằng `SELECT … FOR UPDATE` viết thô trong mô-đun tồn kho.

**Pháp lý, thuế (#2)**
- Bảng "văn bản → nghĩa vụ → tác động thiết kế" ở mục 2.2; NFR8.1–8.5 viết lại; hóa đơn điện tử đơn lẻ ở mức
  giả lập; khấu trừ thuế thay cho người bán sỉ là hộ, cá nhân chỉ thiết kế.
- Đính chính nguồn khi kiểm văn bản gốc: xác thực người bán là Luật TMĐT 2025 Điều 17 k1c (không phải Điều 15);
  lưu dữ liệu hợp đồng ≥ 3 năm (Điều 16 k2b, 17 k2i), dữ liệu nhãn và chứng từ ≥ 5 năm (NĐ 37/2026);
  nhãn hàng hóa theo NĐ 37/2026 (thay NĐ 43/2017, 111/2021); nội dung bắt buộc của chính sách theo NĐ 248/2026
  (thay NĐ 52/2013, 85/2021); Điều 27 chỉ áp cho nền tảng nước ngoài; "không phải kê khai nộp GTGT" chỉ đúng
  khi bán doanh nghiệp cho doanh nghiệp, bán lẻ nông sản chưa chế biến chịu 5%.

**Dòng thu (#3), đổi trả (#13), giao hàng (#11), phụ trợ (#5)**
- Xem các dòng SỬA 2026-10-07 ở mục 2026-09-15 (dòng thu) và mục phiên 30/9–1/10 (giao hàng).
- Bộ chính sách 10 mục ở Phụ lục U, toàn văn kiểm hàng, đổi trả–hoàn tiền, bảo mật. Đổi trả hàng tươi: đồng
  kiểm khi nhận; thời hạn theo nhóm hàng (rau lá 24 giờ, củ quả 48 giờ, hàng khô 7 ngày); không đổi ý với hàng
  tươi; hoàn tiền không cần trả hàng dưới ngưỡng. Cam kết: tiếp nhận 24 giờ, quyết định 3 ngày làm việc, hoàn
  tiền 7 ngày làm việc; xác minh hồ sơ nhà cung cấp 5 ngày làm việc.
- COD có điều kiện; giờ chốt đơn; dòng thời gian 8 trạng thái; bỏ chat tự do, FR9.1 là trao đổi gắn với đơn
  hoặc khiếu nại; thêm mua lại (FR5.6), báo vào mùa (FR5.7); bỏ theo dõi gian hàng.

**AI (#8), tệp (#12)**
- FR12.1 đo bằng Precision@5 ≥ 0,6 trên ≥ 50 sản phẩm gán nhãn tay (thay CTR); FR12.2 chỉ dự báo giá, cho
  nhân viên thu mua, chạy offline; FR12.3 nêu tên BGE-M3, phía từ khóa thêm `unaccent` và trigram.
- Mô-đun `media` (13 mô-đun), upload qua đường dẫn ký trước thẳng lên MinIO; quét virus chỉ thiết kế.

**User xác nhận ở Bước 0 của phiên 8/10**
- Giữ NFR7.3 bỏ cả thao tác kho ngoại tuyến (ứng dụng nội bộ không phải PWA) và NFR8.5 tách 3 năm / 5 năm.
- Giữ ToS Điều 12: vi phạm nghiêm trọng thì ẩn tin, lô ngay; khóa tài khoản người bán có hiệu lực sau 5 ngày
  báo trước (Luật TMĐT Điều 17 k2g), trừ yêu cầu của cơ quan nhà nước. Giữ các chi tiết tự đề xuất trong
  Phụ lục U.1, U.3.
- Giữ ngưỡng Precision@5 ≥ 0,6; Phụ lục I ghi rõ cột nhận xét là nhận định của nhóm, chưa phải số liệu đo.

**Thêm trong lúc triển khai (cần user rà khi đọc lại)**
- SMS thành chỉ thiết kế ở Chương 4 cho khớp mục 5.2 và `MVP.md`.
- Dịch vụ AI không đọc cơ sở dữ liệu: nhận `ProductChanged`, trả vector qua sự kiện `ProductEmbedded`.
- Mã UC mới UC-C6, UC-B5; giữ nguyên các mã cũ còn dùng.
- MoSCoW: 11 nhóm Must, 2 nhóm Should (FR9, FR12), không còn Could; dự báo giá là hạng mục Challenging duy nhất.

**Kết quả:** 236 trang; thân báo cáo tr. 1–127 (trước phiên: 1–108).

### Sinh hình kiến trúc, use case, hoạt động, sitemap — 2026-10-08
**Quyết định**
- Mọi hình sinh từ mã, không sửa PNG: `tools/diagrams/gen_c4.py`, `gen_usecase.py`, `gen_sitemap.py`
  (svgkit → HTML → `npm run shot`) và `tools/uml/*.puml` (PlantUML → `npm run uml`).
- Quy ước mũi tên (theo góp ý của user): hai chiều khi bên được gọi trả dữ liệu nghiệp vụ về, nhãn "phần gửi;
  phần nhận về"; một chiều khi chỉ gửi đi; mũi tên chạm biên một khung áp cho mọi phần tử trong khung, chạm một
  phần tử là lời gọi của riêng phần tử đó; không gom nhiều nhánh vào một trục; mỗi hệ thống bên ngoài một khung
  riêng, hệ thống chỉ thiết kế vẽ nét đứt xám.
- Use case: mỗi quan hệ tác nhân–use case là một đường riêng, sắp thứ tự use case để không cắt nhau.
- Sơ đồ hoạt động dùng PlantUML 1.2026.8 (jar không commit, tải bằng `npm run uml:setup`). Cỡ chữ 19 trong
  `_style.iuml` vì lề cố định của lane không co theo cỡ chữ. Bản này không nhận ký hiệu `:...<`/`:...>`, nên sự
  kiện thời gian dùng biểu tượng `<&timer>`, tín hiệu webhook dùng `<&transfer>`.
- Hình luồng một đơn lẻ dùng svgkit, không dùng PlantUML: bản PlantUML 7 lane rộng tới mức chữ còn ~5pt.
- Kiểm cỡ chữ in ra: hình gần trọn trang đặt `[p]` với giới hạn `\textheight−1,6 cm`; chữ nhỏ nhất ≥ 7pt.

**Đánh đổi:** PlantUML tự dàn bố cục nên khó ép chữ lớn; đổi lại nguồn `.puml` ngắn, dễ sửa khi quy trình đổi.
SỬA 2026-10-08 (cùng ngày, sau góp ý của user "activity chưa đẹp, viền gần nhau khó nhìn"): bỏ PlantUML, 10 sơ đồ hoạt động sinh bằng `tools/diagrams/gen_activity.py` (svgkit) — lane tô màu theo loại tác nhân, tiêu đề lane nền đậm, lề rộng quanh hộp, nhãn điều kiện ngắn có nền, chi tiết ngoại lệ chuyển xuống ghi chú dưới hình; ký hiệu UML chuẩn cho sự kiện thời gian (đồng hồ cát) và nhận tín hiệu (hình cờ lõm). Khung lồng nhau ở C4 mức 3 và use case tổng quan bỏ nét đứt, giãn khoảng cách, bỏ khung "13 mô-đun" thừa. Thân báo cáo giữ 2 sơ đồ hoạt động (thu mua, đặt hàng); giao ba chặng và đổi trả chuyển Phụ lục R → thân còn tr. 1–125.

### Lược đồ CSDL 13 schema, ERD và Phụ lục K sinh từ `schema.dbml` — 2026-10-13
**Quyết định**
- User chốt "thay luôn" bản ERD/`schema.dbml` của thành viên (`65936c6`, `b4ce420`, vẫn theo mô hình cũ), không
  chờ trả lời. `schema.dbml` viết lại thành 13 schema trùng 13 mô-đun (`schema.table`), 65 bảng, 565 cột.
- Khóa ngoại chỉ giữa hai bảng cùng schema (38 FK). Tham chiếu xuyên schema ghi trong note cột dạng
  `→ schema.bảng`, không tạo FK vật lý — đúng RB3; bộ sinh đọc dấu này để in Phụ lục K và vẽ nét đứt.
- Vai trò tách ra `identity.user_roles` (một tài khoản nhiều vai trò, 9 mã, bỏ `staff_delivery`); tệp qua
  `media.media_files`, bảng khác giữ định danh (`*_file_id`, `bigint[]`). Giá bán lẻ nằm ở `retail.listings`
  do nhân viên thu mua đặt; `catalog.products` chỉ còn giá tham khảo nhà cung cấp khai (FR4.1).
- Phần chỉ thiết kế không có bảng riêng: giao nhiều đợt (FR6.5), ký số. Ký quỹ (FR7.3) và khấu trừ thuế
  (FR7.4) chỉ giữ cột. Bỏ `debts`, `business_members`, `delivery_installments`, `store_followers`, chat tự do,
  bảng gợi ý cá nhân hóa và hành vi người dùng (để sau phần hiện thực).
- ERD tách hai hình `[p]` (nền tảng chung + nguồn cung + vận hành; giao dịch + sau bán) thay một hình xoay
  ngang: 65 bảng trên một trang thì chữ dưới 7pt. Hình chỉ ghi tên bảng; không vẽ đường tới `identity.users`,
  `media.media_files`; đường xuyên schema chỉ vẽ theo danh sách chọn tay trong `gen_erd.py`.
- Phụ lục K sinh tự động, đủ 13 schema (~30 trang, `\footnotesize`) thay cho 4 nhóm cốt lõi viết tay, để
  không bao giờ lệch lược đồ. Bỏ `image/ERD.png`.

**Đánh đổi:** báo cáo dài thêm khoảng 25 trang ở phụ lục; nếu cần rút, lọc bớt cột hiển nhiên (`id`,
`created_at`) trong `gen_erd.py` thay vì sửa tay `phuluc-csdl.tex`.

### Tách báo cáo vào `report/`, gốc repo dành cho mã nguồn — 2026-10-13
**Quyết định**
- Toàn bộ báo cáo LaTeX (`main.tex`, `chapters/`, `backmatter/`, `frontmatter/`, `image/`, `tools/`,
  `references.bib`, `schema.dbml`, `package.json` Playwright, `_archive-old-tex/`, `prism-uploads/`) chuyển vào
  `report/`. Build và sinh hình chạy trong `report/`; đường dẫn nội bộ của báo cáo không đổi.
- Gốc repo giữ tài liệu dự án dùng chung (`README.md`, `INDEX.md`, `DECISIONS.md`, `NOTES.md`, `MVP.md`) và dành
  chỗ cho monorepo pnpm + Turborepo (`apps/`, `packages/`) của giai đoạn prototype.
- `report/package.json` đứng riêng (npm), không đưa vào pnpm workspace, để tooling báo cáo không kéo theo
  dependency của mã nguồn và ngược lại.
- `slide-pack/`, `review/` (gitignore, bản làm việc cục bộ) giữ ở gốc.

**Đánh đổi:** một commit rename lớn — ai còn thay đổi báo cáo chưa gộp phải rebase; diff qua mốc này cần
`git diff -M`. Chọn cùng một repo thay vì tách repo vì `MVP.md`, `DECISIONS.md` là nguồn chung của cả báo cáo
lẫn mã, và mục 5.2 đã chốt monorepo.

### Lược đồ tuần tự và lược đồ lớp (mục 5.3.3, 5.3.4) — 2026-10-13
**Quyết định** (user chọn phương án đề xuất ở cả hai câu hỏi)
- Lược đồ tuần tự ở **mức mô-đun**, cùng đường đời và màu với hình luồng một đơn lẻ; hình đó giữ nguyên ở 5.3.1.
  Ký hiệu UML: gọi nét liền đầu đặc, trả về nét đứt đầu mở, sự kiện nét đứt tím, khung `alt`/`loop`.
- Bốn luồng: đặt hàng + thanh toán (ba nhánh: trả trước, COD, thất bại/quá 15 phút) và RFQ → hợp đồng → xác nhận
  OTP ở thân; đăng/duyệt lô–QR và đánh giá ở Phụ lục W mới (theo lệ nối chữ cái cuối, không đánh lại).
- Lược đồ lớp chỉ phủ trục bán lẻ + nguồn cung: 17 lớp, mỗi lớp ứng một bảng của `schema.dbml`; phương thức là
  thao tác nghiệp vụ (`advance`, `reserve`/`consume`/`release`); liên kết xuyên mô-đun nét đứt (chỉ giữ định danh).
- Hệ quả lên văn bản: thêm sự kiện `RfqUpdated` (wholesale → notification) vào Phụ lục V; cột "Gọi tới" của
  `tab:module-io` thêm `wholesale` → `identity` (OTP), `media`; `engagement` → `retail`; `operations` →
  `engagement`. Hình C4 mức 3 không vẽ thêm các lời gọi này — câu dẫn đổi thành "chỉ vẽ các lời gọi trực tiếp
  chính", bảng là nguồn đầy đủ.
- Bảng màu năm khối dời vào `svgkit.BLK`, dùng chung cho C4, ERD, tuần tự, lớp (ERD trước đó tô lệch màu C4).

**Đánh đổi:** vị trí lớp/bảng đặt tay theo lưới nên thêm lớp phải sửa tọa độ trong bộ sinh; đổi lại kiểm soát
được chỗ giao cắt và giữ mọi hình ≤ 21,1 cm cao, chữ ≥ 7pt.

### Hợp đồng API prototype và tham số demo — 2026-10-13
**Quyết định**
- Hợp đồng viết trước ở `packages/contract/openapi.yaml`, là nguồn kiểu chung cho FE và BE. Thư mục `api contract`
  (báo cáo nghiên cứu v6) giữ làm tham khảo; phần đồng bộ TraceViet, SSE, chuỗi băm không vào prototype.
- ID trong API là chuỗi chữ số, CSDL giữ `bigint` theo `schema.dbml`; trang công khai tra theo `qr_token`.
- Lô có thể khai trước khi thu hoạch: `harvest_date` là ngày dự kiến cho tới khi thu hoạch, để nhật ký từ lúc gieo
  trồng có lô để gắn vào. Không tách thêm thực thể "mùa vụ".
- Tham số nạp sẵn: COD tối đa 1.000.000đ; giờ chốt đơn 16:00; khung giờ giao 8–11h, 14–17h, 18–21h; phí giao
  25.000đ, miễn phí từ 300.000đ tiền hàng; giữ chỗ 15 phút.
- Thuế GTGT 5% khi Farmery (doanh nghiệp, luồng 1P) bán nông sản chưa chế biến hoặc chỉ sơ chế thông thường cho cá
  nhân — Luật Thuế GTGT 48/2024/QH15, Nghị định 181/2025/NĐ-CP sửa bởi Nghị định 359/2025/NĐ-CP. Bán cho doanh
  nghiệp, hợp tác xã ở khâu thương mại thì không phải kê khai, tính nộp (liên quan luồng sỉ, chưa làm).
- Giá niêm yết đã gồm thuế; `taxAmount` là phần thuế tách ra để hiển thị và in hóa đơn, không cộng thêm.

**Đánh đổi:** thuế suất lấy từ bài phân tích của Tạp chí Kinh tế Tài chính và văn bản được dẫn trong đó, chưa đối chiếu
nguyên văn Nghị định 359/2025; hàng đã chế biến (một phần hàng khô, sản phẩm OCOP) chịu thuế suất khác và chưa mô
hình ở prototype.
SỬA 2026-10-13 (cùng ngày): mọi đường dẫn nằm dưới tiền tố `/api` (khai ở `servers`), nội bộ ở `/api/admin`;
`POST /auth/otp` chỉ nhận email vì SMS chỉ thiết kế; thêm `GET /health` (40 thao tác) — xem mục "Chuẩn bị prototype
làm nền MVP".

### Thư viện giao diện: shadcn/ui cho shop, Ant Design 5 cho admin — 2026-10-13
**Quyết định**
- Ứng dụng mua hàng (Next.js App Router): shadcn/ui + Tailwind, hợp với Server Components.
- Ứng dụng nội bộ (Refine): Ant Design 5 qua `@refinedev/antd` — tích hợp đầy đủ nhất (bảng, form, trang đăng nhập,
  Inferencer); hai thành viên BE tự dựng được màn Kho, Cấu hình. Mẫu tham khảo: Refine Finefoods.
- FE chỉnh token của antd (màu chính, bo góc, font) theo bảng màu của shop để hai ứng dụng không lệch quá xa; bảng
  trên màn hẹp cuộn ngang hoặc ẩn cột phụ (NFR7.3).
- Loại Mantine, Chakra (gói Refine còn bám Mantine v5, Chakra v2 tại 13/10) và MUI cho shop (phải `use client`
  nhiều chỗ). Phương án shadcn/ui cho cả hai bị loại vì admin phải ráp tay nhiều hơn trong 8 ngày.

**Đánh đổi:** hai hệ thiết kế, FE phải nắm cả Tailwind lẫn API của antd; `@refinedev/antd` cần antd v5 trong khi
antd đã lên v6, nâng bản phụ thuộc Refine.

### Khung monorepo prototype và phiên bản phụ thuộc — 2026-10-13
**Quyết định**
- pnpm 9.15.9 (qua corepack, ghim ở `packageManager`) + Turborepo 2.11.5; workspace `apps/*`, `packages/*`, `report/`
  đứng ngoài. Node 22 (`.nvmrc`, `engines >=22.12 <23`). Mọi gói trực tiếp ghim đúng bản (`save-exact`), chọn bản
  đã phát hành ít nhất 2 tuần tính tới 13/10; gói do `shadcn init` tự kéo bản mới hơn thì hạ về bản đủ tuổi.
- **TypeScript 5.9.3** cho cả workspace: openapi-typescript 7.13 (bản mới nhất) chỉ nhận TS `^5`, typescript-eslint
  8.71 nhận `<6.1`. Không dùng TS 6/7.
- **NestJS 11** (core 11.2.6, cli 11.0.24, swagger 11.4.7), không dùng 12: `@nestjs/cli` 12 mang sẵn TS `~6.0`,
  `@nestjs/schematics` 12 đòi TS `>=6` và Node `^22.22.3` — xung đột với openapi-typescript và Node 22.19 đang cài.
  Nhánh 11 vẫn được vá (11.2.7 ra 30/9); CLI 11 dùng đúng TS 5.9.3.
- **React 19.2.8** cho cả shop và admin — bản create-next-app 16.3.6 ghim; Refine 5, `@refinedev/antd` 6, antd 5
  nhận `^19`.
- shop: Next 16.3.6, Tailwind 4.3.3, shadcn/ui style base-nova (Base UI 1.8.0; gói `cn` của shadcn thay clsx +
  tailwind-merge). Font Be Vietnam Pro vì có bộ chữ tiếng Việt (Geist mặc định chỉ có `latin`).
- admin: Vite 8.3.1, `@refinedev/core` 5.0.12 + `@refinedev/antd` 6.0.3, **antd 5.29.3** (gói Refine cần `^5.23`),
  **react-router 7.18.4** (`@refinedev/react-router` 2 cần `^7`, chưa nhận 8), `@ant-design/v5-patch-for-react-19`
  để antd 5 chạy đúng trên React 19 (mẫu Finefoods cũng dùng).
- **ESLint 9.39.5**: eslint-config-next 16 kéo eslint-plugin-react, -import, -jsx-a11y, cả ba chỉ nhận tới `^9`.
- contract: Swagger ở `/docs` đọc nguyên `openapi.yaml`, không sinh spec từ code. Kiểu sinh bằng openapi-typescript
  không commit, CI sinh lại. Gói nội bộ build bằng tsup ra ESM + CJS vì Nest chạy CommonJS còn Next, Vite dùng ESM.
- Kiểm spec bằng Redocly `recommended`; hạ `operation-summary` xuống cảnh báo (8 thao tác thiếu `summary`, chờ rà
  ở M1), tắt `info-license` và `no-server-example.com` (dự án nội bộ, server cố ý là localhost).
- Hợp đồng thêm `GET /health` (thao tác thứ 40, công khai) để CI, giám sát và FE kiểm API sống qua client có kiểu.
- `turbo.json` đặt `agentGuidance: false`: turbo không tự ghi `AGENTS.md` vào gốc repo khi AI agent chạy lệnh.
  `apps/shop/AGENTS.md` do `next dev` tự sinh thì giữ và commit, vì xóa đi Next lại tạo lại.

**Đánh đổi:** ESLint 9 đã hết hỗ trợ (npm báo deprecated) — lên 10 khi eslint-config-next bỏ các plugin cũ. pnpm 9
không có `minimumReleaseAge` (có từ pnpm 10.16), nên quy tắc 2 tuần chỉ áp cho gói trực tiếp, gói bắc cầu theo
lockfile. Lên Nest 12 về sau phải kéo cả workspace lên TS 6, chờ openapi-typescript nhận TS 6. Bundle admin 1,2 MB
(antd chưa tách chunk), chấp nhận cho ứng dụng nội bộ ở prototype.
SỬA 2026-10-13 (cùng ngày): `operation-summary` trả về mức lỗi sau khi bổ sung đủ `summary`; `MockStore` dùng
chung thay bằng repository theo mô-đun; dữ liệu mẫu đổi sang Lâm Đồng — xem mục "Chuẩn bị prototype làm nền MVP".

### Chuẩn bị prototype làm nền MVP — 2026-10-13
**Quyết định** (user duyệt theo đề xuất)
- Prototype là nền của MVP, không viết lại. Ở mốc 21/10 rà bốn điều kiện (`MVP.md` mục 6): code nghiệp vụ đi qua
  repository; luật nghiệp vụ có test; lối tắt demo chỉ nằm sau `DEMO_MODE`; API và hai ứng dụng khớp hợp đồng. Cùng
  mốc đó so tốc độ thật với khối lượng còn lại để cắt phạm vi sớm nếu cần.
- **OTP chỉ gửi qua email.** FR1.2 và quy trình đăng ký ở Chương 4 từng ghi "qua số điện thoại hoặc email" trong khi
  SMS chỉ thiết kế, nên MVP không gửi được OTP tới số điện thoại. Số điện thoại khai để liên hệ, giao hàng, chưa xác
  minh. Đã sửa Chương 4, Phụ lục T, note `identity.users` (Phụ lục K sinh lại) và `POST /auth/otp`.
- **Tiền tố `/api` cho mọi đường dẫn, ứng dụng nội bộ gọi `/api/admin`.** Báo cáo (bảng container, hình C4) ghi
  `/api` và `/staff`, hợp đồng dùng `/admin` không tiền tố. Chọn đổi `servers` của hợp đồng + `setGlobalPrefix`
  (2 dòng) thay cho đổi tên 13 đường dẫn; báo cáo và hai hình C4 đổi `/staff` thành `/api/admin`.
- **Dữ liệu demo theo vùng thí điểm của báo cáo** (Lâm Đồng → TP.HCM): dâu tây Đà Lạt thay xoài cát Hòa Lộc, để
  kịch bản demo khớp nguồn cung và luồng giao ba chặng. Dữ liệu giả không dùng thông tin người thật.
- **Xác thực hai lớp của nội bộ dùng TOTP** (cột `totp_secret_enc` đã có), không phụ thuộc SMS; prototype thay bằng
  OTP cố định.
- **Nền `apps/api`:**
  - Kiểm dữ liệu vào, và cả phản hồi khi không phải production, theo `openapi.yaml` bằng express-openapi-validator
    5.6.2 (chạy được với OpenAPI 3.1). Đường dẫn ngoài hợp đồng trả 404 `NOT_IN_CONTRACT`; có trong hợp đồng mà chưa
    làm trả 501 `NOT_IMPLEMENTED`.
  - `AuthGuard` đọc `security` và `x-roles` thẳng từ hợp đồng, không có decorator vai trò riêng, nên quyền chỉ khai
    một nơi. JWT ký thật (`@nestjs/jwt` 11.0.2, `JWT_SECRET`).
  - Lỗi theo RFC 9457 (`ProblemException` kèm `code`); `Idempotency-Key` cho POST, giữ trong bộ nhớ.
  - Khung đủ 13 mô-đun theo `tab:module-io`; `catalog` là mẫu controller → service → repository. Dịch vụ ngoài sau
    interface (`OtpSender`, `PaymentGateway`) kèm bản giả. Cấu hình qua biến môi trường (`.env.example`).
  - Test e2e bằng jest 30.5.2 + supertest 7.3.0, chạy trong CI (`pnpm test`).
- Giữ Nest 11 tới demo; đợt nâng 12 xét sau 21/10 (`NOTES.md`). Ghi chú phát hành Nest 12 cho biết app CommonJS vẫn
  chạy và có `nest upgrade`, nên nâng muộn không đắt.
- `ReviewTaskDetail` thiếu dữ liệu cho việc duyệt sản phẩm, hồ sơ nhà cung cấp, chứng nhận: phải chốt ở M1 (15/10),
  không để sau, vì MVP có cả ba loại duyệt.

**Đánh đổi:** kiểm phản hồi theo hợp đồng làm endpoint trả sai schema báo 500 ngay khi dev — chủ ý để lộ lệch sớm,
tắt được bằng `VALIDATE_RESPONSES=false`. Idempotency chưa chặn hai yêu cầu đồng thời cùng key (chuyển Redis ở giai
đoạn 2). Tuần 5 trong kế hoạch dồn cả thay lớp lưu trữ lẫn mô-đun tài khoản, là tuần dễ trễ nhất. `main.pdf` chưa
build lại sau các sửa đổi báo cáo.
SỬA 2026-11-16: Redis không còn nằm trong bản nộp, kể cả cho Idempotency: Redis chuyển sang *(chỉ thiết kế)* (mục "Bus sự kiện trong
tiến trình..." 2026-11-16); Idempotency-Key vẫn lưu trong bộ nhớ của tiến trình.

### Giao diện công khai `apps/shop`: token, route, dữ liệu — 2026-10-16
**Quyết định** (user chốt theo đề xuất). Đánh dấu **[tạm — prototype]** là lối tắt chỉ dùng tới demo 21/10, phải
thay ở MVP; mục không đánh dấu là cách làm giữ lâu dài.
- Giao diện theo gói handoff Claude Design (`design_handoff_farmery_nextjs`, nằm ngoài repo): lấy nguyên token màu,
  thang chữ, bo góc, khoảng cách, breakpoint, logo SVG và bố cục 390px. Font Be Vietnam Pro (UI) + Lora (tiêu đề).
  Chỉ có bản sáng, bỏ khối `.dark` của shadcn. Component của gói chỉ là điểm khởi đầu, chép vào
  `src/components/farmery/` rồi sửa theo hợp đồng; bỏ `lib/types.ts` của gói, kiểu lấy từ `Schema<K>`.
- shadcn style base-nova (Base UI, prop `render` thay `asChild`); thêm `checkbox`, `tabs`, `sheet`, `switch`,
  `skeleton` bằng `shadcn@4.21.0`, không kéo gói npm mới. Thêm `qrcode.react` 4.2.0 (phát hành 11/12/2024, peer
  React `^19`, không có phụ thuộc).
- Route: `(cua-hang)/` (trang chủ, `danh-muc/[slug]`, `san-pham/[slug]`, `tim-kiem`) dùng chung đầu/chân trang;
  `truy-xuat/[ma]` có layout gọn riêng và `not-found.tsx`. Hợp đồng không có slug nên đường dẫn dạng `ten-<id>`
  (vd `/san-pham/dau-tay-hana-da-lat-hop-500g-1`): chỉ đọc số id ở cuối, phần chữ để dễ đọc. Trang truy xuất tra
  theo `traceCode` (`TRC-...`), không theo mã `FRM-...` của bản thiết kế.
- Dữ liệu: trang công khai là Server Component, gọi API qua `src/lib/data/` (chỉ chạy phía máy chủ, client có kiểu
  của `@farmery/contract`); 404 → `notFound()`, mất kết nối/5xx → `error.tsx` báo lỗi rõ ràng. Mọi trang gọi API
  dùng `await connection()` để không bị dựng tĩnh lúc build và để trạng thái thu hồi có hiệu lực ngay. "Xem thêm"
  theo `nextCursor` qua Server Action.
- Lớp dữ liệu tạm đọc `@farmery/mock-data` khi API trả 501 đã được duyệt nhưng **không làm**: PR #26 của BE1 (16/10)
  đã làm đủ năm thao tác công khai, không còn thao tác nào trả 501. Shop không phụ thuộc `mock-data`.
- Theo giới hạn của hợp đồng: bộ lọc chứng nhận, vùng trồng mỗi nhóm chọn một (`cert`, `region` chỉ nhận một giá
  trị); bỏ số đếm theo bộ lọc, tổng số, sắp xếp, phân trang số; thêm nút gạt "Còn hàng" (`inStock`). Chứng nhận dùng
  trường `valid` của API, không tự tính từ ngày hết hạn. Thu hồi theo `recall.recalled`.
- Nhật ký đính chính: dòng `superseded` giữ nguyên, chữ mờ, huy hiệu "Đã được đính chính"; dòng `isCorrection` có
  huy hiệu "Bản đính chính" và câu ghi chú chung. Không xoá dòng cũ.
- Màu warning/danger/cta-hover dùng như gói đề xuất; nút "Quét" ở ô tra nguồn gốc ẩn.
- **[tạm — prototype]** Danh sách vùng trồng của bộ lọc là hằng số (Đà Lạt, Đơn Dương, Lạc Dương, Đức Trọng) ở
  `src/lib/filters.ts`; API khớp `region` kiểu chứa chuỗi, bỏ dấu. MVP: lấy từ dữ liệu vùng trồng thật.
- **[tạm — prototype]** Link tới trang chưa làm (mở gian hàng, tra cứu đơn, trợ giúp, liên hệ, gian hàng nhà cung
  cấp, nút "Liên hệ hỗ trợ" khi thu hồi) đang ẩn; hiện lại khi có trang.
- **[tạm — prototype]** Nút Thêm, Thêm vào giỏ, Mua ngay đúng vị trí thiết kế nhưng chưa gắn hành động (nối giỏ hàng
  ở phiên sau).
- **[tạm — prototype]** Nội dung theo tham số demo gõ cứng trong component: "Giao tại TP.HCM · Miễn phí giao từ
  300.000₫ · Đặt trước 16:00", thanh toán trực tuyến hoặc COD tới 1.000.000₫, hoàn tiền phần hư hỏng trong 24 giờ.
  MVP: đọc từ cấu hình hệ thống. Nhãn bộ lọc giá là "Khoảng giá" (đơn vị bán khác nhau), không phải "Giá mỗi kg".
- **[tạm — prototype]** Ảnh lấy từ trang web ngoài theo `mock-data`; `images.remotePatterns` liệt kê đúng các host
  đang dùng, ảnh lỗi hoặc host lạ hiện ô thay thế thay vì vỡ trang. Ảnh hero trang chủ là ảnh sản phẩm vào mùa đầu
  tiên API trả về. MVP: ảnh tự lưu (MinIO) và ảnh hero riêng.
- **[tạm — prototype]** QR ở tab nhật ký của trang chi tiết dựng từ host của request + `/truy-xuat/{traceCode}`
  (`ProductDetail` không có `traceUrl`). MVP: dùng tên miền cấu hình.

**Đánh đổi:** chọn một giá trị mỗi nhóm lọc lệch thiết kế (cho chọn nhiều); đổi sang mảng phải qua PR sửa
`openapi.yaml` riêng. Mọi trang gọi API đều dựng theo từng request, không tận dụng cache tĩnh — chấp nhận ở prototype.
Ghi chú đính chính không có giá trị cũ → mới, ngày sửa, người sửa như thiết kế vì `PublicFarmingLog` không có các
trường này.
SỬA 2026-10-17: bổ sung khi dựng trang (PR trang chủ–tìm kiếm, chi tiết–truy xuất). **[tạm — prototype]** Danh mục cha
hiện thành từng khối theo danh mục con, vì `GET /products?categoryId=` của API chưa gồm danh mục con; danh mục lá có
bộ lọc đầy đủ. Trang chi tiết lấy lô đang bán có hạn dùng sớm nhất cho ô thông tin lô và tab nhật ký (nhật ký qua
`GET /public/trace/{traceCode}` của lô đó, ảnh nhà cung cấp qua `GET /suppliers/{id}`); ô "Đóng gói" của thiết kế
đổi thành "Hạn dùng", bỏ "đã bán" và dấu xác minh nhà cung cấp vì hợp đồng không có. Dòng nhật ký có ảnh thì hiện
tối đa ba ảnh nhỏ (thiết kế không có). Đầu trang bản điện thoại ở trang danh mục, chi tiết gọn một hàng (kính lúp thay
ô tìm kiếm) theo "Farmery Mobile". Hàng [Bộ lọc][Sắp xếp] bản điện thoại thành [Bộ lọc][Còn hàng]. Link Đăng nhập,
Giỏ hàng ở đầu trang giữ lại dù trang chưa có (làm ở phiên 17/10).
SỬA 2026-10-17 (lần 2): danh sách vùng trồng **[tạm — prototype]** đổi sang địa giới cấp xã mới (Nghị quyết
1671/NQ-UBTVQH15, hiệu lực 1/7/2025): Đà Lạt, Lang Biang, Đơn Dương, Hiệp Thạnh, thay cho tên huyện đã bỏ (Đơn Dương,
Lạc Dương, Đức Trọng cũ). `growingRegion` trong `mock-data` do BE1 đổi theo (`NOTES.md`). `NOTES.md` của repo này được
commit cùng mã nguồn để cả nhóm đọc chung — ngoại lệ so với quy ước chung không commit ghi chú nội bộ (user chốt).

### Luồng khách lẻ `apps/shop`: đăng nhập, giỏ hàng, thanh toán — 2026-10-17
**Quyết định** (user chốt theo đề xuất). **[tạm — prototype]** là lối tắt chỉ dùng tới demo 21/10.
- **Phiên:** JWT của API nằm trong cookie httpOnly `farmery_token` (SameSite=Lax, 8 giờ khớp hạn JWT). Server Action
  đăng nhập đặt cookie, đăng xuất xoá. `Secure` chỉ bật khi trang chạy https, để demo trên điện thoại qua
  `http://<IP LAN>` vẫn giữ được phiên. Mọi lời gọi cần token chạy phía máy chủ: đọc qua `src/lib/data/account.ts`,
  ghi qua Server Action. Client Component không bao giờ cầm token, trình duyệt không gọi thẳng API có token.
- **Bảo vệ trang:** `src/proxy.ts` kiểm nhanh có cookie hay không cho `/gio-hang`, `/thanh-toan`, `/don-hang/*`.
  Kiểm thật nằm ở `requireViewer()`: trang gọi `GET /me`, 401 thì chuyển `/dang-nhap?next=…`. Server Action tự
  kiểm lại theo cách đó.
- **Chưa đăng nhập mà bấm Thêm hoặc Mua ngay:** chuyển `/dang-nhap?next=…&them=<listingId>:<số lượng>`. Đăng nhập
  xong, action tự thêm vào giỏ rồi quay lại trang cũ; Mua ngay thì sang `/thanh-toan`. Thêm không được thì sang
  `/gio-hang?loi=<mã>` kèm câu báo lỗi.
- **Thêm vào giỏ cộng dồn:** `PUT /cart/items/{id}` đặt số lượng tuyệt đối, nên action đọc giỏ rồi đặt lại bằng số
  cũ cộng số mới (hai lời gọi).
- **Thanh toán:** địa chỉ đang chọn nằm trên URL (`?dia-chi=`) để Server Component lấy báo giá. Mọi số tiền lấy từ
  `POST /checkout/quote`. COD bị khoá kèm `codReason`; khung giờ có `available: false` bị khoá. `Idempotency-Key`
  sinh phía máy chủ mỗi lần mở trang, vì `crypto.randomUUID` của trình duyệt chỉ có trong secure context.
- **COD và đếm ngược làm đúng theo hợp đồng:** đơn COD hợp lệ sang `paid`, vào màn "Đặt hàng thành công". Đồng hồ
  giữ chỗ chỉ có ở đơn trả trước, tại `/don-hang/[ma]` (trang đơn hàng ngày 18/10 dùng lại route này). Bước 4 của
  kịch bản demo: cho thấy COD đang mở với đơn dưới ngưỡng, rồi chọn trả trước để thấy đồng hồ.
- **Đồng hồ** đếm tới `reserveExpiresAt`, bù lệch theo header `Date` của phản hồi `GET /orders/{id}`. Hết giờ thì
  tải lại trang. Đơn trả trước chưa từng `paid`, bị huỷ từ lúc hết hạn trở đi, hiện "Đã hết thời gian giữ chỗ".
- **API trả 501:** hiện "Chức năng đang được hoàn thiện", không dựng dữ liệu giả trong shop. Luồng được kiểm bằng
  server giả theo hợp đồng nằm ngoài repo, không commit; chạy lại trên API thật khi BE2 xong.
- Thêm `dropdown-menu` của shadcn (Base UI, không thêm gói npm) cho menu tài khoản ở đầu trang.
- **[tạm — prototype]** Màn nhập OTP hiện `devCode` khi API trả về (chỉ có khi bật `DEMO_MODE`).
- **[tạm — prototype]** Ô tỉnh/thành của form địa chỉ điền sẵn "TP. Hồ Chí Minh" (vùng giao thí điểm). MVP: chọn
  từ danh mục đơn vị hành chính.

**Đánh đổi:** thao tác có token phải đi thêm một chặng qua máy chủ Next; đổi lại token không lộ khi bị XSS và Server
Component dựng được tên, giỏ. Đổi địa chỉ là một lần điều hướng (báo giá lại phía máy chủ), không gọi báo giá từ
client. Nhận diện "hết giờ giữ chỗ" dựa vào việc API giữ lại `reserveExpiresAt` sau khi tự huỷ (`NOTES.md`).

### Ứng dụng nội bộ `apps/admin`: đăng nhập, menu theo vai trò, Kiểm duyệt — 2026-10-21
**Quyết định** (làm theo Prompt 1 của phân công 21/10). **[tạm — prototype]** là lối tắt chỉ dùng tới demo.
- **Đăng nhập** hai bước ở màn riêng (`src/pages/login`), thay `AuthPage` dựng sẵn của Refine vốn chỉ có email + mật
  khẩu: `POST /auth/otp` → `POST /auth/login`. Tài khoản không có vai trò `staff_*` hay `platform_owner` bị từ chối
  ngay ở bước đăng nhập. Token và bản `Me` lưu `localStorage`; `GET /me` làm mới vai trò mỗi lần Refine đọc danh tính;
  API trả 401 thì xoá phiên, về `/login`.
- **Quyền theo hợp đồng:** mỗi resource khai `meta.roles` chép từ `x-roles` của thao tác chính;
  `accessControlProvider` ẩn mục menu và chặn vào thẳng URL (màn 403). API vẫn là nơi kiểm thật.
- **`dataProvider`** ánh xạ từng resource tới thao tác của hợp đồng qua client `@farmery/contract`, resource chưa
  khai trả "Chức năng đang được hoàn thiện". Bảng antd phân trang theo số trang, API theo cursor: provider nhớ cursor
  đầu mỗi trang theo bộ lọc và báo tổng giả (`trang × cỡ + 1` khi còn trang sau) để bảng hiện nút trang sau; bảng
  dùng phân trang `simple`.
- **Kiểm duyệt:** hàng đợi `/kiem-duyet` (mặc định lọc "Chờ duyệt", lọc loại việc, hạn xử lý quá hạn tô đỏ), chi tiết
  `/kiem-duyet/:id` hiện lô, chứng nhận của nhà cung cấp, nhật ký (dòng bị đính chính gạch ngang, dòng đính chính có
  nhãn). Duyệt qua hộp xác nhận; từ chối bắt buộc lý do 5–1000 ký tự như hợp đồng. Duyệt xong hiện QR dựng từ
  `batch.traceUrl` của API (`qrcode.react` 4.2.0, cùng bản shop). Chỉ hiển thị chi tiết cho việc duyệt lô; loại khác
  hiện thông báo chưa hỗ trợ.
- Dịch các chữ dựng sẵn của Refine sang tiếng Việt bằng `i18nProvider` tối giản.
- **[tạm — prototype]** Màn đăng nhập hiện `devCode` khi API trả về (chỉ có khi bật `DEMO_MODE`).
- **[tạm — prototype]** Token nằm ở `localStorage` (ứng dụng SPA, không có máy chủ riêng để giữ cookie httpOnly như
  shop). MVP: cookie httpOnly qua API hoặc BFF, kèm TOTP cho nhân sự nội bộ.

**Đánh đổi:** tổng giả làm bảng không hiện được tổng số trang; đi thẳng tới trang N phải tải lần lượt các trang
trước. Vai trò hiển thị menu đọc từ bản `Me` đã lưu, có thể cũ tới lần làm mới kế tiếp, nhưng API vẫn chặn nên không
lộ quyền.

### Khu nhà cung cấp `apps/shop`: theo đúng cách làm của luồng khách lẻ — 2026-10-21
**Quyết định** (Prompt 2 của phân công 21/10; giữ nguyên giao diện BE1 dựng ở PR #31, #32).
- `/nha-cung-cap/*` vào `proxy.ts` như `/gio-hang`; layout gọi `requireViewer()` và chỉ mở cho tài khoản có vai trò
  `seller` kèm `supplierId` (`isSeller`), tài khoản khác thấy khối "Khu dành cho nhà cung cấp", không chuyển trang.
- Bỏ dữ liệu dự phòng gõ cứng và nhánh gọi API không token trong `lib/data/seller.ts`: đọc qua `read()` của
  `account.ts`, ghi qua `mutate()`; 401 về đăng nhập, lô không có (404) → `not-found.tsx` riêng, lỗi khác →
  `error.tsx`.
- Đầu khu lấy tên, vùng trồng, mã vùng trồng, chứng nhận còn hiệu lực từ `GET /me` + `GET /suppliers/{id}`; bỏ các
  câu khẳng định không có trong dữ liệu ("Đã xác thực VietGAP", "từ 2024", "kết quả xét nghiệm"...).
- QR ở trang chi tiết lô in `batch.traceUrl` của API (bản cũ ghép từ `window.location`, lệch giữa máy chủ và trình
  duyệt). Nút "Khu nhà cung cấp" ở đầu trang chỉ hiện với tài khoản nhà cung cấp.

### Đơn hàng của khách và màn Vận hành đơn — 2026-10-21
**Quyết định** (Prompt 3 của phân công 21/10; dựng theo hợp đồng trong lúc API phần giao dịch còn trả 501).
- Shop: `/don-hang` liệt kê đơn (`GET /orders`, "Xem đơn cũ hơn" theo `nextCursor` trên URL `?sau=`), link "Đơn hàng"
  trong menu tài khoản. `/don-hang/[ma]` thêm "Hành trình đơn hàng" tám bước: bước đã qua lấy giờ và ghi chú từ
  `timeline`; khiếu nại, hoàn hàng hiện thành dải cảnh báo; đơn huỷ giữ khối báo huỷ cũ, không hiện dòng thời gian.
  Thanh bước mua hàng chỉ hiện ngay sau khi đặt (chờ thanh toán hoặc `paid`), đơn cũ có link về danh sách.
- Đơn còn đang chạy (`paid` → `delivered`, `disputed`) tự hỏi lại API mỗi 5 giây bằng `router.refresh()` theo kế
  hoạch prototype (SSE để giai đoạn 2); dừng hỏi khi tab bị ẩn.
- Admin: resource "Vận hành đơn" (`/van-hanh`, vai trò `staff_operations`, `staff_warehouse` theo `x-roles`), lọc
  theo trạng thái, chi tiết đơn có tám bước, hàng trong đơn, nhật ký trạng thái kèm nguồn. Nút chỉ hiện đúng bước kế
  tiếp hợp đồng cho phép (không cho `placed`, `completed` và các nhánh), ghi chú không bắt buộc tối đa 500 ký tự.
- Kiểm bằng server giả theo hợp đồng nằm ngoài repo (không commit), chuyển các thao tác khác sang API thật.
### Test e2e trên trình duyệt bằng Playwright, gói riêng `apps/e2e` — 2026-10-21
**Quyết định:**
- Gói `@farmery/e2e` (`@playwright/test` 1.63.0, cùng bản với `report/`), chỉ Chromium. Hai project `shop`, `admin`
  theo `baseURL`; spec đặt ở `tests/shop/`, `tests/admin/`, đặt tên theo màn (vd `dang-nhap.spec.ts`).
- `webServer` bật api + shop + admin ở cổng mặc định; ngoài CI thì dùng lại server đang chạy. Không dùng cổng riêng
  cho e2e vì Next 16 khoá `.next/dev`, không chạy được hai `next dev` trong cùng `apps/shop`.
- API giữ dữ liệu trong bộ nhớ nên chạy một worker, tuần tự; `globalSetup` gọi `POST /api/dev/reset` (cần
  `DEMO_MODE`). Đăng nhập trong test đọc `devCode` hiện trên màn, không gõ cứng.
- Script là `e2e`, không phải `test`: `pnpm test` và CI hiện tại không chạy trình duyệt; `typecheck` của gói vẫn
  chạy trong CI. Script gốc `pnpm e2e` build contract + mock-data qua turbo rồi gọi Playwright.
**Đánh đổi:** dùng lại server đang chạy nhanh hơn nhưng phụ thuộc cấu hình của server đó: shop/admin đang trỏ API
khác (vd server giả cổng 4100) thì mọi bước gọi API trong test báo "Không kết nối được máy chủ". Chưa thêm bước e2e
vào CI.

### Quy trình git: squash vào develop, đồng bộ bằng rebase, bỏ tiền tố ngày — 2026-10-27
**Quyết định:**
- Gộp PR vào `develop` bằng squash (nhánh nhiều người cùng làm: merge commit); `develop` vào `main` bằng merge commit.
- Đồng bộ nhánh feature với `develop` bằng `git pull --rebase`; không merge `develop` ngược vào nhánh. Xoá nhánh sau khi gộp.
- Thông điệp commit và tiêu đề PR bằng tiếng Việt, một mục đích, không tiền tố ngày (`19/10: …`), không bắt buộc
  Conventional Commits.
- Quy tắc cho Claude: chỉ push nhánh feature, không force-push, không `--no-verify`, không tự merge PR.
**Bối cảnh:** README đã ghi "rebase mỗi sáng" nhưng log có nhiều merge commit `develop` vào nhánh (`3e919e9`, `670de36`,
`d820575`), `pull.rebase` đang `false`; commit kiểu `19/10: …` và hai commit trùng thông điệp (`8bd9d4d`, `124c424`).
**Đánh đổi:** squash gộp công của nhiều người trong một nhánh chung nên có ngoại lệ merge commit; dùng lại nhánh đã
squash sẽ xung đột với chính squash commit của nó nên phải xoá nhánh.

SỬA 2026-10-27: bỏ yêu cầu "một người duyệt" (README cũ) và ngoại lệ FE + BE cùng duyệt cho PR chạm `openapi.yaml`: CI xanh là đủ,
người viết PR tự merge; mọi thành viên đã là collaborator. Quy tắc "không tự merge PR" ở trên chỉ còn áp dụng cho Claude: chỉ
merge khi người dùng nói rõ. Lý do: nhóm nhỏ, duyệt chéo làm chậm; đánh đổi là không còn chốt kiểm người thứ hai, nên
PR sửa hợp đồng vẫn phải báo cả nhóm ở kênh chung.
SỬA 2026-11-16: quy tắc "`develop` vào `main` bằng merge commit" đã bị vi phạm ở #43 và #45 (squash), gây xung đột kéo dài; xem mục
"Merge vào `main` phải là merge commit..." 2026-11-16.


### Sửa báo cáo theo rà soát 28/10: ba nhãn trạng thái, làm rõ Web Push, ERD 11 hình — 2026-10-28
**Quyết định:**
- Ba nhãn trạng thái dùng toàn báo cáo: Đã hiện thực; Chỉ thiết kế (đặc tả đầy đủ, cố ý không làm); Để sau prototype
  (thuộc MVP, chưa làm ở prototype). FR2.2, FR3.3 (nhắc gia hạn), FR4.7, FR5.3, FR5.5, FR5.7, FR9.2, FR10.4, FR11.2 và thông báo
  đẩy của FR11.1 gán "Để sau prototype".
- Web Push là chuẩn của trình duyệt (Push API, khóa VAPID); endpoint nằm ở dịch vụ đẩy do hãng trình duyệt vận hành, Farmery không
  có hợp đồng riêng. Prototype hỏi lại trạng thái đơn mỗi 5 giây; MVP dùng Web Push. Trong 5 hệ thống ngoài thuộc MVP, mã hiện chỉ
  có 2 đứng sau interface kèm bản giả (cổng thanh toán, gửi OTP).
- "Chịu 100 người dùng đồng thời" thuộc NFR1.1; NFR2.2 giữ nghĩa mở rộng ngang (chỉ thiết kế). Phụ lục M bổ sung NFR3.6, NFR5, NFR8.
- Kiểm duyệt viên xác minh hồ sơ khách sỉ; eKYC trong phạm vi đồ án là duyệt thủ công ảnh giấy tờ; hạn duyệt lô mặc định 48 giờ,
  cấu hình được; kiểm duyệt chứng nhận ba tầng.
- Tên gọi: "máy chủ nghiệp vụ" (thay "ứng dụng lõi"), "chào giá lô", "doanh nghiệp mua sỉ", "nhập liệu thay nhà cung cấp",
  "Hàng đợi sự kiện và cache (Redis)".
- ERD trình bày thành 11 hình: ma trận phụ thuộc giữa 13 schema và 10 hình theo schema (khóa, cột định danh, mô tả một dòng).
**Bối cảnh:** rà soát liên chương tìm thấy nhãn "chỉ thiết kế" mang hai nghĩa, Web Push vừa "có trong hiện thực" vừa "chỉ thiết kế",
NFR2.2 hai nghĩa; ERD hai hình 31 và 34 bảng chữ nhỏ khó đọc.
**Đánh đổi:** báo cáo dài thêm khoảng 20 trang do mỗi hình ERD một trang; hình use case và sitemap dùng một chú thích chung cho cả
hai nhãn nét đứt thay vì thêm một kiểu nét thứ ba.
SỬA 2026-11-16: tên gọi "Hàng đợi sự kiện và cache (Redis)" chỉ còn đúng với kiến trúc thiết kế; bản nộp dùng bus trong tiến trình
(mục "Bus sự kiện trong tiến trình..." 2026-11-16). Báo cáo (Phụ lục V, Chương 5) chưa sửa theo, làm ở tuần 9.

### Bộ tài liệu thiết kế FE và 10 hạng mục UI/UX — 2026-11-05
**Quyết định** (user chốt theo đề xuất):
- Tài liệu thiết kế giao diện đặt ở `design/` (doc sống, commit): 7 file theo quy trình designer → FE dev (người dùng và
  hành trình, kiến trúc thông tin, luồng tác vụ, hệ thống thiết kế, đặc tả màn hình, nội dung và thuật ngữ, quy ước FE)
  và một file rà soát hiện trạng (`08`). Code lệch tài liệu thì sửa code hoặc sửa tài liệu kèm một dòng ở đây.
- Tìm kiếm: tầng 1 làm ngay — `GET /search/suggest` (gợi ý sản phẩm, danh mục, vùng trồng; tách cụm lọc "hữu cơ",
  "dưới 200k", "Đơn Dương" thành bộ lọc; gợi ý sửa từ), ô tìm kiếm thành combobox có tìm gần đây, trang tìm kiếm chuyển
  câu có cụm lọc sang URL có bộ lọc và giữ link "tìm đúng nguyên văn". Ngữ nghĩa qua interface `SemanticSearch`, bản
  prototype là từ điển khái niệm nông sản trong Node; vector BGE-M3 theo §5.2 báo cáo cân nhắc sau, thay bản cài đặt,
  giữ hợp đồng.
- Chứng nhận thuộc nhà cung cấp. Nhập ở tab "Hồ sơ & chứng nhận" bất kỳ lúc nào, và nhập tại chỗ (sheet) khi đăng sản
  phẩm thiếu chứng nhận; bước khai lô hiện chứng nhận đi kèm (chỉ đọc), cảnh báo nếu hết hiệu lực trước hạn sử dụng.
  Chứng nhận mới "Chờ duyệt", qua việc duyệt loại `certification`. Thêm `GET/POST /seller/certifications`;
  `ProductInput.certifications` phải là loại nhà cung cấp đã khai.
- Khu nhà cung cấp: tab là nơi đến (Tổng quan · Lô hàng · Sản phẩm · Hồ sơ & chứng nhận, gạch chân, badge việc cần xử
  lý), hành động là nút ("Khai báo lô" cam, "Đăng sản phẩm" viền; mobile nút chính dính đáy). Trang đầu khu là Tổng quan
  có "Việc cần làm".
- Nút Duyệt/Từ chối của admin chuyển từ header sang thanh quyết định dính đáy vùng nội dung, kèm bảng đối chiếu tự tính
  (chỉ tham khảo) và lý do từ chối mẫu.
- Mua sỉ (3P): `ProductDetail.wholesale` (bậc giá, lượng tối thiểu, ngày chuẩn bị); khung mua có nút gạt Mua lẻ | Mua sỉ
  khi có bảng giá sỉ; `POST /wholesale/quote-requests` (vai trò `buyer_wholesale`) gửi cho **nhà cung cấp** của sản
  phẩm, nhà cung cấp xem ở `GET /seller/quote-requests` — theo FR6.1, khác phương án ban đầu "admin xem" vì luồng sỉ do
  nhà cung cấp phản hồi. Phản hồi, thương lượng, hợp đồng (FR6.2–6.4) vẫn thuộc MVP. Tài khoản mẫu `khachsi@example.com`.
- Thuật ngữ (bảng ở `design/06`): chứng nhận "Còn hiệu lực / Sắp hết hiệu lực / Hết hiệu lực"; nông sản "Hạn sử dụng";
  trạng thái "Chờ duyệt / Đã duyệt / Bị từ chối" (nút là "Duyệt", "Từ chối"); chính tả dấu kiểu cũ "hủy, khóa" theo báo
  cáo và locale `vi_VN` của antd.
- Thông tin hỗ trợ quyết định: thẻ và trang sản phẩm có độ tươi theo lô bán trước (`ProductCard.saleBatch`), giá quy
  đổi theo kg, "Chỉ còn N" khi tồn ≤ 10, hiệu lực chứng nhận đến ngày nào, ước tính giao theo giờ chốt 16:00 [tạm —
  prototype]. Trang chủ có "Mua theo danh mục" (lưới 5 cột desktop, slider snap mobile); `Category` thêm `imageUrl`,
  `productCount`.
- Dữ liệu mẫu: thêm 9 sản phẩm, lô đã duyệt cho 15 sản phẩm đang "Hết hàng", một lô bị từ chối và một yêu cầu báo giá cho
  demo; `growingRegion` theo địa giới mới; `createSeed()` dời ngày lô, nhật ký theo ngày chạy (mốc viết dữ liệu 16/10/2026)
  để demo luôn có hàng còn hạn.
**Bối cảnh:** rà soát (`design/08`) thấy thuật ngữ lệch giữa shop và admin, khu nhà cung cấp trộn tab với hành động và
dùng màu ngoài token, nhà cung cấp không có chỗ nhập chứng nhận, `POST /seller/products` trả 501, 14/30 sản phẩm mẫu
"Hết hàng".
**Đánh đổi:** sửa hợp đồng ở 6 chỗ trong một PR — phải báo cả nhóm. Dời ngày dữ liệu mẫu làm ngày hiển thị khác nhau
giữa các ngày chạy (test không phụ thuộc ngày mẫu). Hiểu câu tìm bằng luật (regex) chỉ bắt được mẫu câu đã liệt kê.

### Ô số lượng gõ tự do theo đơn vị bán — 2026-11-05
**Quyết định:** khung mua và giỏ hàng dùng chung `QuantityInput`: gõ tự do + nút −/+. Đơn vị bán "kg" nhập lẻ tới
0,1 kg (100 g), nút bước 0,5 kg; đơn vị đóng gói (hộp, túi, gói, bó, khay) chỉ số nguyên. "1,5" và "1.5" đều hiểu là
1,5. Số sai quy tắc hoặc vượt tồn được làm tròn, kẹp lại và báo câu giải thích, không chặn im lặng.
**Bối cảnh:** khung mua chỉ có nút −/+ bước 1, không gõ được, nên không mua được 1,5 kg dù hợp đồng và API đã nhận số
lượng tới 3 chữ số thập phân.
**Đánh đổi:** quy tắc nhận diện cân theo chuỗi `saleUnit === "kg"`; MVP nên có trường "bán theo cân" và bước số lượng
trong tin bán thay vì đoán từ chữ.

### Tìm kiếm sản phẩm: hai bộ tìm gộp bằng RRF, khớp theo từ, bộ đánh giá — 2026-11-06
**Quyết định:**
- `GET /products?q=` chạy hai bộ tìm song song rồi hợp nhất bằng RRF có trọng số (`Σ w / (60 + hạng)`), giống kiến
  trúc Ch.5 §5.2 nhưng chạy trong bộ nhớ: `KeywordSearch` (bản sau: `unaccent` + trigram) và `SemanticSearch` (bản sau:
  BGE-M3 + pgvector). Interface mới trả `{productId, score}[]` — đổi từ `expand(q): string[]` vì bản vector trả sản
  phẩm, không trả từ. Repository không tự chấm điểm nữa, nhận `rankedIds` rồi lọc cứng + phân trang giữ thứ tự.
- Từ khóa: khớp theo từ, không theo chuỗi con. Bậc: cụm trong tên 100, gõ liền ("dautay") 90, cụm trong danh mục lá 80,
  đủ từ ở tên/danh mục 70, cụm ở mô tả 40. Chỉ trả tầng tốt nhất có kết quả (tên → danh mục → mô tả). Tiền tố chỉ với
  từ ≥ 3 ký tự. Gõ có dấu thì so có dấu ("đồ" ≠ "đỏ"), gõ không dấu thì so bỏ dấu.
- Khớp gần đúng chỉ là đường lùi khi cả hai bộ tìm rỗng: từ ≥ 3 ký tự sai 1, ≥ 7 ký tự sai 2, đảo hai ký tự kề tính
  là 1 lỗi; chỉ giữ kết quả ít lỗi nhất. Khớp từ khóa chỉ ở mô tả có trọng số 0,5 khi gộp.
- Khái niệm ngữ nghĩa trỏ vào **danh mục** (gồm cả sản phẩm đăng sau), tên sản phẩm chỉ dùng cho trường hợp đặc thù,
  thêm chứng nhận (quà biếu → OCOP). "Rau sạch" trỏ về danh mục rau, không trỏ về chứng nhận.
- Bộ đánh giá `apps/api/test/search-eval/` chạy trong e2e, khóa ngưỡng chặn hồi quy: bộ chính 36 câu và bộ kiểm tra độc
  lập 18 câu (viết sau bản cài đặt đầu, không dùng để chỉnh).

| Đo trên 39 sản phẩm mẫu | P@5 | R@10 | MRR | Độ sạch | Câu ngoài danh mục trả rỗng |
|---|---|---|---|---|---|
| Trước (bộ chính) | 0,60 | 0,76 | 0,70 | 0,27 | 0/3 |
| Sau (bộ chính — từ điển viết khi đã biết nhãn, số lạc quan) | 1,00 | 1,00 | 1,00 | 0,99 | 3/3 |
| Sau (bộ kiểm tra độc lập) | 0,87 | 0,92 | 0,89 | 0,85 | 1/3 |

**Bối cảnh:** khớp chuỗi con hai chiều trên cả mô tả làm "nướng" ra 36/39 sản phẩm, "củ" ra dâu tây 100 điểm; lớp ngữ
nghĩa chỉ chạy khi từ khóa không khớp nên gần như không bao giờ chạy (NOTES 2026-10-16, design/08 X8).
**Đánh đổi:** từ điển khái niệm viết tay — câu ngoài từ điển ("quà tết") không được mở rộng, đây là phần bản vector
phải giải. Đường lùi gần đúng còn nhiễu với âm tiết ngắn ("gạo" ra "gà", "cá hồi" ra "hộp"). Bậc và trọng số chọn theo
bộ đánh giá nhỏ, cần đo lại khi có dữ liệu thật.
SỬA 2026-11-06: bổ sung số "trước" của bộ kiểm tra độc lập (đo trên code cũ, cùng 18 câu): P@5 0,47 · R@10 0,67 ·
MRR 0,60 · độ sạch 0,18 · câu ngoài danh mục trả rỗng 0/3. So sánh công bằng là 0,47 → 0,87 (P@5), 0,18 → 0,85 (độ
sạch); dòng "Trước (bộ chính)" ở bảng trên đo trên bộ câu khác.

### Chốt 5 yêu cầu phụ thành chỉ thiết kế, FR11.2 làm nếu kịp — 2026-11-06
**Quyết định:**
- FR2.2 thống kê cho nhà cung cấp, FR4.7 báo cáo sai danh mục, FR5.3 mã giảm giá, FR9.2 yêu thích, FR10.4 báo cáo tổng
  quan đổi nhãn từ *(để sau prototype)* sang *(chỉ thiết kế)*: Chương 4 (từng FR, `tab:chi-thiet-ke`, bảng các khâu
  kiểm duyệt theo giai đoạn), Phụ lục sitemap và ma trận FR, `MVP.md`.
- FR11.2 (cảnh báo chứng nhận hết hạn, tồn thấp, kèm phần nhắc gia hạn của FR3.3) giữ *(để sau prototype)*; là việc phụ
  tuần 10 của Nghĩa, không kịp thì đổi sang *(chỉ thiết kế)* trước khi nộp.
- MT7 (Chương 1) đổi thành "kiểm duyệt và giám sát vi phạm; thiết kế phần báo cáo thống kê".
- §1.3.4 Phạm vi hiện thực không đổi: không mục nào trong số trên nằm trong ba mức ở đó.
**Bối cảnh:** báo cáo gắn *(để sau prototype)* (tức cam kết làm) cho các mục này trong khi `MVP.md` xếp chúng vào "để sau
MVP"; phân công tuần 8–10 trên sheet nhóm không có chỗ cho chúng. Bản nộp cuối kỳ không bắt buộc là MVP đầy đủ.
**Đánh đổi:** bỏ phần "báo cáo thống kê" của MT7 khỏi phần hiện thực. Đổi lại giữ thời gian tuần 12–13 cho bộ test case,
kiểm thử tải, chống bán vượt và thử khả dụng; các mục này không có chỉ số đánh giá ở Chương 7, đúng nguyên tắc chọn
phạm vi ở §1.2 (không đo được bằng số thì không đưa vào). Đặc tả, lược đồ CSDL và sitemap của các mục vẫn giữ.

### Hai nhãn trạng thái; cắt phần kết nối bên ngoài để trả nợ Prisma — 2026-11-06
**Quyết định:**
- Báo cáo bỏ nhãn *(để sau prototype)*, chỉ còn hai trạng thái: hiện thực (mặc định, không ghi chú) và
  *(chỉ thiết kế)*. Giai đoạn prototype đã qua; báo cáo nộp ngày 31/12 mô tả trạng thái của bản nộp. Mục nào trễ thì
  đổi sang *(chỉ thiết kế)* trước khi nộp, không giữ nhãn trung gian.
- Chuyển sang *(chỉ thiết kế)*: kết nối cổng VNPay thử nghiệm (FR7.1 dùng `DemoPaymentGateway` sau interface, vẫn đủ
  COD có điều kiện, hoàn tiền, hóa đơn giả lập, hoa hồng); kết nối GHN thử nghiệm và webhook (ba chặng vẫn đủ trạng
  thái, chặng cuối do nhân viên cập nhật); thông báo đẩy Web Push (FR11.1 còn thông báo trong web và email); FR11.2
  cùng phần nhắc gia hạn của FR3.3; FR9.1 trao đổi theo đơn; FR5.7 đăng ký báo khi có hàng hoặc vào mùa (khối "Sắp vào
  mùa" chỉ hiển thị).
- Dự báo giá FR12.2 chỉ chạy offline và đo MAPE, không làm endpoint, không làm trang admin.
- Bán sỉ một vòng phản hồi giá (chấp nhận hoặc từ chối), không thương lượng nhiều vòng; giao một đợt như cũ.
- Giữ hiện thực: Prisma + PostgreSQL (pgvector), chống bán vượt, thu mua và nhập kho, `POST /media`, đổi trả và hoàn
  tiền, đánh giá, mua lại, tìm kiếm ngữ nghĩa, sản phẩm tương tự, SonarQube, PWA và ghi nhật ký khi mất sóng, TOTP.
  Nếu tuần 10 vẫn căng thì ghi nhật ký khi mất sóng (NFR7.3) là mục cắt tiếp theo.
**Bối cảnh:** lớp lưu trữ Prisma (tuần 5 trong `kehoach.tex`) chưa bắt đầu, sheet nhóm dời sang tuần 8–10. Chương 7
cần PostgreSQL cho `pg_stat_statements`, kiểm thử chống bán vượt có khóa dòng và pgvector, nên Prisma không cắt được;
phải gỡ việc ở chỗ khác. Các mục cắt đều phụ thuộc dịch vụ bên ngoài hoặc không có chỉ số ở Chương 7.
**Đánh đổi:** demo không có thanh toán và vận đơn thật, theo dõi đơn không có thông báo đẩy; FR9 không còn mục nào
hiện thực. Đổi lại Khải bỏ được việc đăng ký và chờ duyệt VNPay, GHN; tuần 8–10 có chỗ cho Prisma và bộ test case.
Các phần cắt đều đã có interface hoặc bảng dữ liệu, chỉ cần thay phần kết nối khi làm tiếp.
Bổ sung cùng ngày, sau khi rà toàn báo cáo:
- Đổi trả không có FR9.1: khách ghi lý do và ảnh trên yêu cầu, nhân viên vận hành ghi kết quả hoặc yêu cầu bổ sung trên
  chính yêu cầu, mỗi lần đổi trạng thái gửi email. FR9 giữ mức Should, hiện chỉ ở mức thiết kế.
- Hợp đồng sỉ sinh một lần từ báo giá đã chấp nhận, kèm mã băm, xác nhận bằng OTP qua email; sai thì hủy và tạo yêu cầu
  mới. Sửa bản nháp nhiều phiên bản là chỉ thiết kế.
- Sản phẩm tương tự hiển thị 5 (khớp hợp đồng API và Precision@5). Kết quả dự báo giá không ghi vào
  `procurement.price_forecasts`; bảng này chỉ thiết kế.
- Phụ lục D (Điều khoản dịch vụ) mô tả nền tảng đầy đủ, không cắt theo bản nộp; riêng mã xác nhận giao kết gửi qua email.
- `tab:kiemduyet-giaidoan` giữ cột trạng thái với hai giá trị. NFR7.1 giữ, đo trên lớp tích hợp với bản giả lập.
  NFR7.3 bỏ phần "nhận thông báo đẩy". Theo dõi đơn ở bản nộp: hỏi lại định kỳ, chuông thông báo trong web, email.
- Phản hồi công khai dưới đánh giá do Farmery thực hiện (bán lẻ 1P), không phải nhà cung cấp; sửa các chỗ lệch.
SỬA 2026-11-16: SonarQube bị bỏ khỏi danh sách "giữ hiện thực" (mục "Bỏ SonarQube Cloud..." 2026-11-16); email của FR11.1 chuyển
từ "giữ hiện thực" sang "làm nếu còn thời gian, không kịp thì chỉ thiết kế" (mục "Ghi bổ sung các quyết định ngày 16/11" cuối file).

### Phản hồi công khai dưới đánh giá chỉ thiết kế; NFR7.1 đo trên bản giả lập — 2026-11-16
**Quyết định:**
- Phần phản hồi công khai của Farmery dưới đánh giá (FR5.5) chuyển sang *(chỉ thiết kế)*. Viết đánh giá, điểm uy tín và
  gắn cờ đánh giá nghi vấn vẫn hiện thực.
- NFR7.1 giữ: lời gọi qua interface `PaymentGateway` có thời gian chờ 5 giây, thử lại 2 lần có giãn cách; bản giả lập
  có tham số độ trễ để kiểm ca vượt ngưỡng. Giao Khải ở tuần 8 trên sheet nhóm.
- `kehoach.tex` dòng tuần 5 ghi rõ các việc đã dời (TOTP, SonarQube, chứng nhận và tệp, nhật ký khi mất sóng), không
  để bảng khẳng định việc chưa làm.
**Bối cảnh:** sau khi rà báo cáo, phần phản hồi đánh giá được ghi là hiện thực nhưng chưa có trong mã nguồn và chưa giao
cho ai; tuần 10 của Khải đã kín. NFR7.1 mất đối tượng đo khi kết nối VNPay chuyển chỉ thiết kế.
**Đánh đổi:** FR5.5 thiếu một phần tương tác của bên bán; đổi lại không phải sửa hợp đồng và thêm màn hình admin. NFR7.1
đo trên bản giả lập chỉ chứng minh cơ chế chờ và thử lại, không đo độ trễ của cổng thật.

### Bỏ SonarQube Cloud; chất lượng mã đo bằng Jest và ESLint, hiệu năng đo bằng k6 — 2026-11-16
**Quyết định:**
- Không nối SonarQube Cloud vào CI. Trụ cột chất lượng mã nguồn ở Ch.7 đo bằng typecheck, ESLint và độ phủ Jest của phần
  nghiệp vụ lõi; ngưỡng độ phủ tối thiểu là cổng chặn trong CI.
- Đo hiệu năng và chống bán vượt bằng Grafana k6 (NFR1.1, NFR1.2, NFR4.1), chạy trên PostgreSQL thật sau khi retail và
  inventory chuyển sang Prisma; số đo trên bản lưu trong bộ nhớ không dùng làm bằng chứng.
- SỬA 2026-11-16 (mục 2026-11-06 "Hai nhãn trạng thái"): SonarQube bị bỏ khỏi danh sách giữ hiện thực.
**Bối cảnh:** SonarQube cần tạo tổ chức, dự án và secret `SONAR_TOKEN` (NOTES 2026-10-13, chưa ai làm) trong khi tuần 8–10
trên sheet đã kín; ba công cụ thay thế đều đã chạy trong CI. Mốc đóng băng nội dung 15/12, báo cáo nộp 31/12.
**Đánh đổi:** mất các chỉ số độ phức tạp, tỷ lệ trùng lặp và nợ kỹ thuật; đổi lại không phụ thuộc dịch vụ ngoài và bớt một
việc cấu hình. Ngưỡng độ phủ đặt sau khi đo độ phủ hiện tại, việc khoảng nửa ngày ở tuần 8.
Bổ sung 2026-11-16 (sau khi đo): ngưỡng đặt ở statements 88 / branches 70 / functions 90 / lines 89 cho toàn `apps/api/src` (`pnpm test`
chạy `jest --coverage`), thấp hơn số đo cùng ngày 91,46 / 73,21 / 93,79 / 92,81 để chặn tụt chứ không phải mục tiêu; branches là điểm yếu.
Ngưỡng áp cho mọi file `src/**/*.ts` (không chỉ "phần nghiệp vụ lõi" như viết ở trên), trừ client Prisma sinh ra và các file chỉ
chạy được khi có PostgreSQL. Chỉ `apps/api` có Jest nên các gói khác chưa có ngưỡng; CI GitHub đã chạy cổng này và qua.

### Nền Prisma + PostgreSQL: Prisma 7.10.1, schema trong apps/api, seed hẹp — 2026-11-16
**Quyết định:**
- Prisma ghim 7.10.1 (bản ổn định; tag `latest` trên npm lúc đó là 8.0.0-rc.33, bản RC). Dùng driver adapter `@prisma/adapter-pg`.
- Schema đặt ở `apps/api/prisma/schema/`: `base.prisma` (generator, datasource, danh sách 13 schema) và mỗi mô-đun một file
  `<mô-đun>.prisma`; không tạo package riêng vì chỉ `apps/api` dùng cơ sở dữ liệu. Bản nháp sinh một lần từ
  `report/schema.dbml` (65 bảng, 41 enum, 565 cột, đối chiếu khớp); từ nay `.prisma` là nguồn chính, dbml còn dùng cho báo cáo.
- PostgreSQL 17 kèm pgvector (`pgvector/pgvector:pg17`) chạy bằng `docker-compose.yml` ở cổng 5433 (đổi bằng `PG_PORT`; máy dev có PostgreSQL cài sẵn chiếm 5432); migration tạo extension `vector`,
  `unaccent`, `pg_trgm`, hàm bọc `f_unaccent`, chỉ mục HNSW cho vector, trigram và tsvector cho tìm từ khóa, và CHECK
  `stock_holdings` (tồn và giữ chỗ không âm, giữ chỗ không vượt tồn).
- `STORAGE=memory|prisma` (mặc định `memory`); `storageProvider(Token, InMemoryX, PrismaX)` chọn lớp lưu trữ lúc khởi động.
  `STORAGE=prisma` thiếu `DATABASE_URL` thì từ chối khởi động. Mới có `CategoryRepository` bản Prisma làm thí điểm.
- Seed (`pnpm db:seed`, chạy lại được) chỉ nạp danh mục và tài khoản kèm vai trò. Nhà cung cấp, sản phẩm, lô, nhật ký canh tác,
  tồn kho để cùng repository của chúng ở tuần 9.
- CI thêm job `ci-pg` (PostgreSQL thật: migrate, seed hai lần, test `STORAGE=prisma`); job `ci` giữ chạy bản bộ nhớ.
  Client Prisma sinh bằng `pnpm generate` (không commit) và bị loại khỏi cổng độ phủ Jest cùng các file `prisma-*.ts`
  (chỉ chạy được khi có PostgreSQL).
**Bối cảnh:** lớp lưu trữ Prisma là việc chặn cả nhóm ở tuần 8 (W8-5) và là điều kiện để k6 đo trên PostgreSQL (NFR1.1, NFR1.2, NFR4.1).
**Đánh đổi:** hai mô hình dữ liệu song song (bộ nhớ và PostgreSQL) cho tới khi chuyển hết repository; seed hẹp nên
`STORAGE=prisma` chưa chạy được toàn bộ API, chỉ danh mục. Đổi lại nền dựng xong sớm, nhóm viết repository từng mô-đun độc lập.
Bổ sung 2026-11-16 (sau khi chạy thật trên PostgreSQL 17 và job `ci-pg` qua):
- Prisma 7.10.1 không khai báo được chỉ mục HNSW nên `migrate dev` luôn đề xuất xóa chỉ mục vector; phải xóa tay dòng DROP INDEX đó khỏi
  migration mới, và không đưa `migrate diff --exit-code` vào CI vì sẽ đỏ vì lý do này. Chỉ mục GIN của tsvector đã khai nên khớp.
- Hiện có hai nguồn mô tả cấu trúc bảng: `schema.prisma` (chạy thật) và `schema.dbml` (sinh Phụ lục K và ERD, mục 2026-10-13). Chưa có kiểm tự
  động lệch; sửa cấu trúc bảng phải sửa cả hai.

### Bus sự kiện trong tiến trình, 17 sự kiện khai kiểu theo Phụ lục V — 2026-11-16
**Quyết định:**
- Bản nộp dùng bus trong tiến trình (`@nestjs/event-emitter` 3.1.0), không dùng Redis. Phụ lục V và mục "Hàng đợi sự kiện và cache (Redis)"
  mô tả Redis nên Redis là phần *(chỉ thiết kế)*; cổng `EventBus` (`core/events/event-bus.ts`) cho phép thay bản Redis mà không sửa nơi gọi.
  Việc sửa Phụ lục V và Ch.5 làm ở tuần 9.
- Thư viện ghim 3.1.0, không phải 12.0.3: dòng 12.x chỉ phát hành ESM (`"type": "module"`), `apps/api` biên dịch CommonJS và Jest không nạp được.
- Phong bì `{ id, name, occurredAt, payload }`; `EventPayloads` khai kiểu đủ 17 sự kiện, `EVENT_NAMES` đối chiếu với Phụ lục V bằng test để mã và báo cáo không lệch.
- `publish` chờ mọi bên nhận xử lý xong rồi mới trả (xử lý tuần tự trong cùng tiến trình, kết quả xác định, test không phải đợi); lỗi ở bên nhận được
  ghi log và không ném về bên phát. Không thử lại. `@OnDomainEvent` bỏ qua bản gửi lại theo (id sự kiện, bên nhận); lỗi thì lần gửi lại chạy lại.
  Bộ nhớ chống lặp mất khi khởi động lại (giữ tối đa 10.000 mục).
- Chuyển một lời gọi trực tiếp sang sự kiện làm mẫu: `approveBatch` phát `BatchApproved`, `InventoryEvents` nhận và mở dòng tồn. Các lời gọi
  trực tiếp còn lại (giữ chỗ, trừ tồn, tạo giao dịch thanh toán) giữ nguyên theo Phụ lục V.
- Đã phát tại điểm có mã: `BatchApproved`, `ProductChanged` (tạo, duyệt, từ chối), `OrderPlaced`, `OrderCancelled` (khách hủy và quá hạn giữ chỗ),
  `PaymentSucceeded`, `Refunded`. 11 sự kiện còn lại mới khai kiểu, chờ mô-đun phát được hiện thực.
**Bối cảnh:** W8-6 chặn cả nhóm: notification, AI và payment cần điểm cắm trước khi viết bên nhận. Bốn mô-đun còn rỗng (engagement,
fulfillment, notification, procurement) nên phần lớn bên nhận chưa tồn tại.
**Đánh đổi:** không bền qua khởi động lại và không có thử lại, chưa chứng minh được giao nhận qua tiến trình khác; đổi lại không thêm
hạ tầng. Bên nhận chạy đồng bộ nên bên nhận chậm làm chậm yêu cầu của bên phát (chấp nhận được ở quy mô đồ án).
SỬA 2026-11-16 (rà soát): các bên nhận của cùng một sự kiện chạy ĐỒNG THỜI, không tuần tự như ghi ở trên: `emitAsync` của eventemitter2
gọi mọi bên nhận rồi chờ `Promise.all`. `publish` vẫn chỉ trả khi tất cả xong; bên nhận không được giả định thứ tự giữa các bên nhận.

### Hình ERD theo miền: định tuyến trực giao, trục dọc theo bảng cha, ký hiệu chân chim đủ tùy chọn — 2026-11-16
**Quyết định:**
- `report/tools/diagrams/gen_erd.py` định tuyến lại các hình ERD theo miền: đoạn thẳng ≥ 50px ra khỏi mép bảng trước khi rẽ,
  mỗi bảng cha một trục dọc trong rãnh giữa hai cột (rãnh tự giãn theo số trục, bảng giữ nguyên 410px), đầu nối phía cha
  tách nhau ≥ 20px và ưu tiên dòng `id`, điểm neo phụ đặt ở vùng tiêu đề bảng; chỗ cắt nhau vẽ dấu bắc cầu.
- Ký hiệu: phía cha `||` (khóa ngoại NOT NULL) hoặc `o|` (cho phép NULL); phía con `o<` (không hoặc nhiều), `o|` khi quan hệ 1-1;
  khóa ngoại tự tham chiếu vẽ vòng nhỏ sát mép bảng; tham chiếu định danh (RB3) giữ nét đứt, đậm hơn bản cũ.
- Bộ kiểm tra V1-V5 chạy trong generator mỗi lần sinh hình; có vi phạm V1/V2/V3/V5 thì thoát mã 1.
- Giữ ngưỡng lược đường tới bảng có từ 4 bảng con trỏ vào.
**Bối cảnh:** hình cũ rẽ cách mép 12px trong khi chân chim dài 19px, các đường vào cùng bảng cha lệch nhau 7px nên ký hiệu chồng
nhau; đo trên 10 hình: V1 (rẽ sát mép) 27, V2 (đoạn chồng/sát) 13, V3 (ký hiệu chạm đường khác) 31, V4 (điểm cắt) 36. Sau khi sửa:
V1 = V2 = V3 = V5 = 0, V4 = 24, trong đó 3 điểm do vòng tự tham chiếu mà bản cũ không vẽ.
**Đánh đổi:** chiều rộng hình tăng từ 960 lên 1002px nên chữ co khoảng 4% khi ép về 16 cm; phía con đổi từ một-hoặc-nhiều sang
không-hoặc-nhiều vì cơ sở dữ liệu không ép mỗi bản ghi cha có bản ghi con. Điểm neo phụ ở vùng tiêu đề thay vì dòng cột,
tránh đọc nhầm là quan hệ của cột đó; đổi lại điểm neo không còn cùng hàng với `id`.

### Ghi bổ sung các quyết định ngày 16/11: ToS có ghi nhận đồng ý, email FR11.1 làm nếu kịp, máy demo — 2026-11-16
**Quyết định:**
- Trang công khai `/dieu-khoan` (nguồn Phụ lục D) làm kèm ghi nhận đồng ý khi đăng ký nhà cung cấp và khách sỉ: hộp chọn, lưu phiên bản
  và thời điểm đồng ý trên tài khoản, cần sửa hợp đồng API. Ước lượng 3 ngày công thay vì 2 nếu chỉ hiển thị trang.
- SỬA mục 2026-11-06 (FR11.1 "còn thông báo trong web và email"): email của FR11.1 hạ từ "giữ hiện thực" xuống "làm nếu còn thời gian, không
  kịp thì đổi sang *(chỉ thiết kế)*"; thông báo trong web giữ nguyên.
- Máy demo là máy của Nghĩa. Đo mô hình BGE-M3 trên máy này (CPU, bản đầy đủ): nạp 51 giây, đỉnh working set 2,2 GB, đỉnh cam kết bộ nhớ
  4,9 GB; chạy được khi đóng bớt ứng dụng (cần khoảng 3 GB trống). Khi demo làm nóng mô hình trước và giữ đường lùi từ điển khái niệm.
**Bối cảnh:** tuần 8–10 của Nghĩa trên sheet nhóm đã kín (nền Prisma, bus sự kiện, dịch vụ AI, tìm kiếm vector, PWA, test case), cộng thêm
việc báo cáo thì quá tải nên phải hạ mức việc nào không có chỉ số ở Chương 7. Máy demo chưa từng được xác định nên chưa có số bộ nhớ thật.
**Đánh đổi:** ToS thêm một ngày và một thay đổi hợp đồng API; email FR11.1 có thể rơi xuống chỉ thiết kế thì báo cáo phải đổi nhãn trước 15/12.
Số đo độ trễ BGE-M3 chưa dùng được (lúc đo RAM trống chỉ khoảng 2,5 GB nên bị đẩy sang swap); chỉ số bộ nhớ ở trên đáng tin, độ trễ phải đo lại khi máy rảnh.

### Merge vào `main` phải là merge commit; nối lại lịch sử `main` sau hai lần squash — 2026-11-16
**Quyết định:**
- PR `develop → main` chỉ gộp bằng "Create a merge commit", không squash, không rebase (quy tắc đã ghi ngày 2026-10-27, nay nhắc lại vì đã bị
  vi phạm). Mô tả mọi PR vào `main` ghi dòng cảnh báo này ở đầu.
- Nối lại lịch sử bằng PR #67: một merge kiểu `ours` có cây thư mục đúng bằng `develop`, cha là `develop` và `main`, gộp bằng merge commit;
  sau đó PR #68 `develop → main` không xung đột và `main` có cùng cây với `develop`.
- Sau mỗi lần gộp bằng merge commit, `main` hơn `develop` đúng một commit (chính merge commit đó); chấp nhận, không cần đồng bộ ngược.
- Nếu lịch sử lệch lần nữa mà `main` không có nội dung riêng (kiểm: cây của `main` trùng cây của một commit trong `develop`), dựng commit nối bằng
  `git commit-tree origin/develop^{tree} -p origin/develop -p origin/main` rồi gộp bằng merge commit; không force-push `main`.
**Bối cảnh:** #43 và #45 (`develop → main`) bị squash nên `main` có commit `ad531aa` không nối với lịch sử `develop`; khi `develop` đi thêm 30 commit,
merge vào `main` xung đột 81 điểm trong ít nhất 40 file (báo cáo, e2e, admin, shop) dù cây của `main` trùng từng byte với `75e9b1f` của `develop`.
**Đánh đổi:** hai lần squash cũ vẫn nằm trong lịch sử `main` (không sửa vì không force-push). Repo vẫn cho phép squash và rebase, `main` và
`develop` không có branch protection nên GitHub không chặn nếu bấm nhầm; có thể dùng ruleset giới hạn kiểu gộp cho `main` (chưa làm).

### Dịch vụ AI nội bộ: POST /embed bằng BGE-M3, EmbeddingProvider ở API, bản băm cho test — 2026-11-23
**Quyết định:**
- `apps/ai` (Python, FastAPI) có `GET /health` và `POST /embed` (1–64 câu, vector 1024 chiều đã chuẩn hóa L2). Mô hình nạp ở luồng
  nền: `/health` báo `loading`, `/embed` trả 503 cho tới khi xong. Token nội bộ `AI_SERVICE_TOKEN` bắt buộc, gửi ở header
  `X-Internal-Token`; hợp đồng mô tả ở `apps/ai/README.md`, không vào `openapi.yaml`.
- Phía API: `EmbeddingProvider` (abstract) với `HttpEmbeddingProvider` (hết hạn 2 giây, chia lô 64, lỗi ném
  `EmbeddingUnavailableError`) và `HashingEmbeddingProvider` cho test. Có `AI_SERVICE_URL` + `AI_SERVICE_TOKEN` thì bật,
  không thì provider là `null` và nơi dùng lùi về từ điển khái niệm; đặt URL mà thiếu token thì từ chối khởi động.
- Bộ băm của Python và của API dùng cùng thuật toán và cho cùng vector (test API kiểm bằng một vector tính từ bản Python).
- Không thêm `package.json` vào `apps/ai` (kế hoạch ban đầu muốn để `turbo dev` gọi `uv run`): thêm sẽ biến nó thành thành viên
  pnpm workspace, làm `pnpm install --frozen-lockfile` lệch lockfile và kéo `uv` vào job `ci`. Python có job `ai` riêng ở CI.
- `ruff` bỏ qua `forecast/` (mã dự báo giá có bộ kiểm riêng sau này).
**Bối cảnh:** W8-8 trong kế hoạch tuần 8, chặn tìm kiếm ngữ nghĩa, sản phẩm tương tự và các chỉ số AI của bảng 5.7.
**Đánh đổi:** `turbo dev` chưa khởi động được dịch vụ AI (chạy tay bằng `uvicorn`); CI không kiểm mô hình thật, chỉ bộ nhúng
băm, nên chất lượng nhúng thật chỉ kiểm bằng lần chạy tay với BGE-M3 (đã làm ngày 23/11, xem `apps/ai/README.md`).

### Tìm theo vector BGE-M3 trộn từ điển khái niệm; sản phẩm tương tự theo láng giềng vector — 2026-11-23
**Quyết định:**
- `VectorSemanticSearch` (chỉ mục vector trong bộ nhớ, nhúng khi khởi động ở nền, nhúng lại khi nghe `ProductChanged`) chạy khi có
  `EmbeddingProvider`; chưa dựng xong chỉ mục hoặc dịch vụ AI lỗi thì lùi về từ điển khái niệm, không trả 5xx.
- Tham số chốt (`search/vector-config.ts`): `MIN_SIM = 0,45`; từ điển khái niệm trộn vào nhánh vector với trọng số 0,5 (KHÔNG bỏ
  từ điển); `MIN_SIM_SIMILAR = 0,5`; tối đa 50 kết quả vector; sản phẩm tương tự hiển thị 5 (trước là 4).
- Văn bản nhúng mỗi sản phẩm: tên, đường dẫn danh mục (cha > lá), vùng trồng, chứng nhận, mô tả. Thử bỏ mô tả, bỏ vùng và chứng
  nhận, chỉ tên và danh mục: không biến thể nào hơn rõ rệt (Precision@5 sản phẩm tương tự 0,51–0,63 so với 0,65 của bản đầy đủ có đường dẫn cha).
**Số đo (BGE-M3 thật, dữ liệu mẫu 39 sản phẩm; nDCG@10 / Recall@10 / P@5 / câu ngoài danh mục trả rỗng):**
- Bộ chính (33 câu trong danh mục + 3 ngoài): chỉ từ khóa 0,59/0,56/0,58/1,00; từ khóa + từ điển 1,00/1,00/1,00/1,00; từ khóa + vector
  0,69/0,67/0,65/1,00; bản chốt (vector + từ điển 0,5) 0,95/0,97/0,90/1,00.
- Bộ độc lập (15 + 3): 0,62/0,61/0,61/0,33; 0,89/0,92/0,87/0,33; 0,64/0,68/0,61/0,33; bản chốt 0,88/0,92/0,85/0,33.
- Bộ mở rộng (10 + 2, câu từ điển không có khóa, gán nhãn trước khi chạy): 0,02/0,02/0,02/0,50; 0,52/0,52/0,50/0,50; 0,53/0,63/0,47/0,50;
  bản chốt 0,67/0,74/0,55/0,50.
- Độ trễ `/products?q=` với 66 câu chưa có trong bộ nhớ đệm: p50 129 ms, p95 173 ms, max 251 ms (một máy, tuần tự, dịch vụ AI cục bộ);
  p95 dưới 1 giây.
- Sản phẩm tương tự (39 sản phẩm gán nhãn tay): Precision@5 cùng danh mục 0,52 (chỉ 33% sản phẩm đủ 5 gợi ý) lên vector 0,65 (100% đủ 5).
  Kết quả không đổi khi ngưỡng giữa 0,3 và 0,6.
**Bối cảnh:** kế hoạch giả định một ngưỡng cosine đủ để câu ngoài danh mục trả rỗng. Đo thực tế: cosine cao nhất của câu ngoài danh mục
là 0,38–0,46, trong khi sản phẩm liên quan của câu trừu tượng ("nướng", "trẻ em", "làm sinh tố") chỉ 0,30–0,45; chỉ 23 trên 48 câu có
cosine liên quan thấp nhất vẫn cao hơn cosine nhiễu cao nhất. Ngưỡng 0,5 trả rỗng cả ba câu ngoài danh mục nhưng bỏ phần lớn câu trừu tượng;
0,4 giữ câu trừu tượng nhưng để lọt câu ngoài danh mục (bộ chính còn 0,33). 0,45 là mức lớn nhất không làm tệ hơn bản không vector ở việc
chặn câu ngoài danh mục.
**Đánh đổi:** bản chốt thấp hơn bản từ khóa + từ điển một chút trên bộ chính (0,95 so với 1,00) và bộ độc lập (0,88 so với 0,89), vì từ điển
được viết khi đã biết nhãn của hai bộ đó; đổi lại hơn rõ trên bộ mở rộng (0,67 so với 0,52) và không còn phụ thuộc hoàn toàn vào việc người viết từ
điển đoán đủ khái niệm. Hơn bản chỉ từ khóa +61% (chính), +42% (độc lập) về nDCG@10, Recall@10 không thấp hơn; đạt mốc Phụ lục L. Giới hạn: 39 sản
phẩm là quá ít để có ý nghĩa thống kê; nhãn gán tay một người; bộ mở rộng chỉ 10 câu; sản phẩm tương tự 0,65 chỉ vừa qua mốc 0,6.

### Dự báo giá theo tháng trên giá FAOSTAT của bốn mặt hàng; dữ liệu mô phỏng chỉ để thử pipeline — 2026-11-23
**Quyết định:**
- FR12.2 đổi từ chuỗi tuần sang chuỗi THÁNG. Nguồn huấn luyện: FAOSTAT Producer Prices, giá nhà sản xuất của Việt Nam
  (đồng trên tấn), 33 mặt hàng đủ 161 tháng từ 03/2011 đến 01/2025.
- Phạm vi đo MAPE: bốn mặt hàng khớp sản phẩm Farmery là khoai tây, nấm, chè, cà phê (8 trên 30 sản phẩm trong
  `mock-data`). Dâu tây, cà chua, xà lách, ớt chuông, bơ và các mặt hàng đặc trưng Đà Lạt không có trong FAOSTAT nên không
  đo được; báo cáo ghi rõ điều này ở Chương 7 và Phụ lục O.
- Bản tin giá tuần của Trung tâm Khuyến nông Lâm Đồng (đọc được 6 kỳ liên tục 18/11 → 30/12/2025, chưa thấy kỳ 2026)
  chỉ làm bằng chứng giá trong nước; được thu thập ít, mỗi dòng kèm URL bài và ghi nguồn.
- `apps/ai/forecast/data/nong_san_prices.csv` (1350 dòng, sinh bằng `random.seed(42)`) là dữ liệu MÔ PHỎNG: giữ để thử
  pipeline, đổi cột nguồn thành `simulated`, không dùng đo MAPE và không trích làm số liệu báo cáo.
- Ngưỡng MAPE dưới 20% ở Phụ lục L giữ nguyên, đo trên chuỗi tháng.
**Bối cảnh:** hạn chốt nguồn 18/11 đã qua. Kiểm 23/11: không nguồn mở nào có chuỗi tuần đủ dài (SARIMA, Prophet cần khoảng
104 tuần để học mùa vụ năm); app "Giá nông sản Lâm Đồng" và VNSAT tải dữ liệu bằng JavaScript, chưa xác nhận được lịch sử
hay khả năng tải. Tệp mô phỏng ghi cột nguồn là tên cơ quan thật (Sở Công Thương, Cục Thống kê, Bộ NN&PTNT) cho số tự sinh.
**Đánh đổi:** dự báo phủ ít sản phẩm hơn kế hoạch ban đầu và là giá cấp quốc gia, không phải giá Đà Lạt; đổi lại có chuỗi
161 điểm để đo mùa vụ có ý nghĩa thống kê và nguồn dữ liệu mở kiểm chứng được. FAOSTAT dừng ở 01/2025, nên mô hình không
phản ánh giá 2025–2026. Nếu Dũng mở được endpoint lịch sử của app Lâm Đồng thì cân nhắc bổ sung chuỗi tuần (ghi SỬA mục này).

### Tinh giản báo cáo: thân Ch.1–8 còn khoảng 78 trang, phụ lục còn A–F — 2026-11-23
**Quyết định:**
- Mục tiêu độ dài chỉ tính thân Ch.1–8 (khoảng 75 trang); kết quả 78 trang (Ch.1 5, Ch.2 8, Ch.3 5, Ch.4 24, Ch.5 23,
  Ch.6 7, Ch.7 3, Ch.8 3). Tổng PDF từ 290 xuống 181 trang.
- Bỏ "Kết chương" ở Ch.2, 4, 5, 7; Ch.3 đổi thành "3.4 Khoảng trống nghiên cứu". Mục lục chỉ in tới cấp section.
- Phụ lục từ 21 mục (A–W) xuống 6 mục: A khảo sát khả dụng · B điều khoản và chính sách (gộp D, U) · C truy vết yêu cầu ·
  D từ điển dữ liệu và ERD theo miền (gộp K, kèm 10 ERD chuyển từ Ch.5) · E ngưỡng và ma trận (gộp L, M) · F đối sánh AI.
  Đã bỏ khỏi bản build: BMC đầy đủ (E), F–H, N–P, Q–T, V, W; hai phụ lục A, C cũ chỉ là TODO. BMC giờ là một bảng ở 4.1.1.
- Ch.4: FR/NFR đổi từ đoạn văn sang bảng `tab:fr`, `tab:nfr` (giữ nguyên mã), persona thành bảng; Ch.5: 8 sơ đồ hoạt động,
  5 use case chi tiết, sitemap cấp 3, 2 lược đồ tuần tự phụ không còn trong báo cáo; các mục 5.3.7–5.3.9 (API, UI/UX,
  test case, mới chỉ có TODO) chuyển sang mục 6.2.
**Bối cảnh:** báo cáo 290 trang, phụ lục chiếm 40%; nhiều phụ lục lặp nội dung đã có ở thân. Mức cắt do người dùng chọn
(mục tiêu 75 trang cho thân).
**Đánh đổi:** mất chi tiết minh họa (sơ đồ hoạt động, use case, sitemap cấp 3) — ảnh và file sinh vẫn còn trong
`report/image/comparison/` và `report/tools/`. Khi Ch.6 và Ch.7 điền nốt số liệu, thân sẽ vượt 75 trang vài trang.
**SỬA 2026-11-23:** các mục DECISIONS trước ngày này nhắc "Phụ lục K", "L", "O", "D", "U" theo chữ cái cũ; chữ cái mới là
D (từ điển dữ liệu), E (ngưỡng), B (điều khoản, chính sách); Phụ lục O (nguồn dữ liệu) đã bỏ, nội dung nằm ở mục 2.4.

SỬA 23/11 (mục "Dự báo giá theo tháng..."): (1) "33 mặt hàng đủ 161 tháng" sai: 161 là số quan sát, trong đó 4 điểm đầu
là theo quý (2011); chuỗi tháng liên tục là 158 tháng từ 12/2011 (khoai tây, chè, cà phê) và 145 tháng từ 01/2013 (nấm).
(2) Cả ba chuỗi chè, cà phê, nấm gãy mức giá chưa rõ nguyên nhân giữa 12/2021 và 01/2022 dù mọi dòng mang cờ chính thức A
(cà phê 36,1 triệu xuống 13,7 triệu đồng/tấn; chè 24,4 triệu xuống 9,3 triệu; nấm 30,2 triệu lên 113,9 triệu); chè còn
một bước nhảy ở 01/2021; khoai tây không bị. `run_forecast.py` nối chuỗi tại điểm gãy (ngưỡng |ln tỷ lệ| > 0,5) và ghi vào
`forecasts.json`; kết quả chuỗi thô lưu ở `results/raw/`. Số đo MAPE trên chuỗi đã nối tốt hơn chuỗi thô, báo cáo phải nêu
cả hai và nói rõ chưa tra được nguyên nhân gãy. Kết quả lần chạy đầu (bốn mô hình, 16 lần dự báo 3 tháng): SARIMA hoặc
LightGBM thắng seasonal naive ở cả bốn mặt hàng.
**SỬA 2026-11-23 (lượt 2):** Phụ lục D rút từ điển từng cột (khoảng 31 trang) còn bảng mô tả 65 bảng (mục đích, số cột, khóa), đủ cột ở
`report/schema.dbml`; kèm 10 ERD theo miền, Phụ lục D còn 20 trang, tổng PDF 160 trang. Đã xóa ảnh và HTML của các hình không còn dùng
(8 sơ đồ hoạt động, 5 use case chi tiết, 3 cụm BMC, luồng đơn lẻ, OCOP, 2 tuần tự phụ).
**SỬA 2026-11-24:** Phụ lục V (danh mục sự kiện) được giữ lại thành **Phụ lục G**: `apps/api/test/events.e2e-spec.ts` đọc `report/backmatter/phuluc-sukien.tex` để kiểm 17 tên sự kiện trong mã khớp báo cáo, nên xóa file làm CI đỏ. Phụ lục nay là A–G; nội dung đã sửa từ "phát vào Redis" thành bus sự kiện trong tiến trình.
**SỬA 2026-12-03:** giới hạn báo cáo nâng lên tối đa 150 trang phần thân (không tính phụ lục); mục tiêu "thân khoảng 75
trang" ở trên không còn là ràng buộc — xem mục ngày 2026-12-03.


SỬA 24/11 (mục "Dự báo giá theo tháng..."): "8 trên 30 sản phẩm" sai vì mới đếm 30 sản phẩm đầu của dữ liệu mẫu; thực tế dữ liệu mẫu có 39 sản phẩm
và 10 sản phẩm khớp bốn mặt hàng FAOSTAT (khoai tây 1, nấm 4, chè 2, cà phê 3), 29 sản phẩm không có mặt hàng tương ứng.

### Ghi nhật ký canh tác ngoại tuyến chuyển sang chỉ thiết kế (NFR7.3) — 2026-11-27
**Quyết định:**
- Hàng đợi trên máy, tự gửi lại khi có mạng và chống ghi trùng bằng `Idempotency-Key` cho nhật ký canh tác chuyển sang *(chỉ thiết kế)*.
- Giữ phần đã có mã: bản nháp biểu mẫu nhật ký lưu `localStorage` khi mất mạng (chỉ khôi phục khi mở lại, không tự gửi). Giữ PWA vỏ ứng dụng
  (cài được, trang báo mất mạng, service worker giữ trang đã xem) làm NFR7.3 hiện thực. NFR7.3 mới đo bằng: cài được lên màn hình chính, hiện trang
  báo khi mất mạng, bản nháp còn khi mở lại; không đo đồng bộ ngoại tuyến.
- Sửa đồng bộ: Chương 4 (mô tả, bảng NFR, `tab:chi-thiet-ke`), Chương 5, 6, 8, Phụ lục A.6, ngưỡng và ma trận NFR7.3, `kehoach.tex`, `MVP.md`, `README.md`, VIVA.
**Bối cảnh:** điểm quyết định 27/11 (kế hoạch 16/11 mục 2): sau 16/11 không có dòng mã nào của hàng đợi ngoại tuyến trên `develop` hay nhánh nào đã đẩy lên;
việc giao cho Dũng ở tuần 10, mà phần `catalog`, `supplier`, `media` lên Prisma của tuần 9 cũng chưa thấy.
**Đánh đổi:** nhà cung cấp mất sóng ngoài đồng chỉ giữ được bản nháp rồi phải gửi lại thủ công khi có mạng; đổi lại không cam kết thứ chưa có mã và giải phóng
một người cho các mục bắt buộc. Làm tiếp khi có thời gian: service worker, hàng đợi bền, kiểm thử đồng bộ không trùng trên hai điện thoại thật.
SỬA 27/11: các mục trước nhắc ghi nhật ký khi mất sóng là việc hiện thực (NFR7.3, mục "cắt tiếp theo") đã lỗi thời theo mục này.

### Dựng k6 trước, đo trên bản bộ nhớ có nhãn rõ; thêm người mua giả cho kiểm thử tải — 2026-11-24
**Quyết định:**
- Kịch bản k6 nằm ở `apps/perf/` (browse: tải tăng dần tới 100 VU; oversell: nhiều người mua cùng đặt trên dòng tồn 8). Dựng và chạy ngay trên
  `STORAGE=memory`, không chờ Prisma. Mọi số đo từ nền này phải ghi nhãn "đo trên bản bộ nhớ" ở Chương 7 và không dùng làm bằng chứng cho PostgreSQL.
- Kịch bản oversell chỉ đo tranh chấp của đơn lẻ trên cùng dòng tồn. Kịch bản hợp đồng sỉ và đơn thu mua cùng giành tồn bỏ khỏi phạm vi đo vì
  wholesale chưa gọi `InventoryService` và `ProcurementModule` còn rỗng; ghi là hạn chế ở Chương 7.
- Thêm biến `LOADTEST_BUYERS=n` (0..1000, mặc định 0, chỉ cho phép khi `DEMO_MODE=true`) nạp n tài khoản người mua giả `loadtest-buyer-NNN@loadtest.example`
  (id 4001..) vào kho bộ nhớ. Không đổi `SEED_ACCOUNTS` nên `prisma/seed.ts` không nạp chúng vào PostgreSQL.
- SỬA 2026-11-24 (mục 2026-11-16 "hiệu năng đo bằng k6"): phần "chạy trên PostgreSQL thật" chưa thực hiện được. Hiện chỉ `CategoryRepository` có bản Prisma,
  retail/inventory/catalog/wholesale vẫn ở bộ nhớ và trong mã không có `SELECT ... FOR UPDATE` (chống bán vượt hiện là `KeyedMutex` trong tiến trình).
  Quyết định 16/11 vẫn là đích; kịch bản giữ nguyên để chạy lại khi các mô-đun chuyển sang Prisma.
**Bối cảnh:** khảo sát API ngày 24/11 cho thấy hai điều kiện của quyết định 16/11 chưa có. Mốc đóng băng nội dung 15/12 nên cần có kịch bản và số đo
sơ bộ sớm, tránh dồn việc vào tuần 13.
**Đánh đổi:** có số đo và kịch bản chạy lại được từ bây giờ, nhưng số đo chưa chứng minh được khóa dòng của PostgreSQL và chưa đo `pg_stat_statements`.
Chương 7 hiện còn nói "khóa bi quan `SELECT ... FOR UPDATE`" — phải sửa cho khớp thực tế khi điền kết quả. Thêm `LOADTEST_BUYERS` là một biến cấu hình nữa
phải nhớ tắt ngoài môi trường thử (đã chặn khi `DEMO_MODE=false`).
Kết quả sơ bộ trên máy Nghĩa (bộ nhớ, RATE_LIMIT và VALIDATE_RESPONSES tắt): browse đạt ngưỡng (p95 khoảng 10 ms, lỗi 0%); oversell 50 vòng × 50 người mua
giả: 188 đơn nhận, 2312 đơn bị từ chối, 0 bán vượt. Đây là số thử, chưa phải số báo cáo (chưa lặp 3 lượt, chưa ghi cấu hình máy).

Bổ sung 2026-11-27 (mục k6 ngày 24/11): đã chạy 3 lượt mỗi kịch bản (oversell 50 vòng × 50 người mua: 190/180/182 đơn nhận, 0 bán vượt; browse tới 100 VU: p95 luồng duyệt 6,5–10,6 ms, lỗi 0%)
và điền Ch.7. Ch.6 mục "Khóa dòng tồn" đã sửa từ "áp dụng FOR UPDATE" thành "hiện là KeyedMutex, đích là FOR UPDATE" cho khớp mã. Ch.5 (bảng chọn công nghệ) giữ nguyên vì chỉ nêu quyết định thiết kế.

### Tồn kho chạy trên PostgreSQL với khóa dòng FOR UPDATE; chế độ hỗn hợp INVENTORY_STORAGE — 2026-11-27
**Quyết định:**
- Chuyển riêng mô-đun tồn kho sang PostgreSQL (`PrismaInventoryRepository`); giỏ, đơn, danh mục, wholesale vẫn ở bộ nhớ. Chống bán vượt trên PostgreSQL bằng `SELECT ... FOR UPDATE` trong transaction,
  khóa theo thứ tự id, `CHECK stock_holdings_qty_check` là chốt chặn cuối. `InventoryRepository` đổi thành các thao tác ghi nguyên tử (`openFromBatch`, `reserve`, `settle`); phần tính FEFO và quy tắc khép giữ chỗ tách ra `stock-math.ts` dùng chung hai kho.
- Ba thay đổi lược đồ đã duyệt: số lượng tồn `Decimal(12,3)` (khớp `round3` của mã, giỏ tối thiểu 0,001); thêm `returned` vào `reservation_status`; thêm 6 cột chụp thông tin lô vào `stock_holdings`
  (`product_id`, `listing_id`, `batch_code`, `product_name`, `harvest_date`, `best_before`) kèm chỉ mục `listing_id`, `batch_id`.
- Thêm `INVENTORY_STORAGE` (mặc định theo `STORAGE`) để chạy hỗn hợp; `DemoResetRegistry.resetAll()` đổi sang bất đồng bộ để đặt lại được kho PostgreSQL (TRUNCATE rồi nạp lại dữ liệu mẫu, chỉ `DEMO_MODE`).
- SỬA 2026-11-27 (mục 2026-11-24 "Dựng k6 trước"): phần "chạy trên PostgreSQL" đã thực hiện được cho riêng tồn kho; số đo trên bộ nhớ vẫn giữ làm cột đối chiếu.
**Bối cảnh:** NFR1.2 và NFR4.1 chỉ cần tồn kho có khóa dòng thật; chuyển cả retail và catalog không kịp mốc đóng băng 15/12. Plan làm giàu `HoldingRecord` từ catalog bị bỏ vì `CatalogModule` đã import `InventoryModule` (vòng phụ thuộc), nên chụp thông tin lô vào chính dòng tồn.
**Đánh đổi:** thông tin lô lặp ở dòng tồn (bất biến sau khi duyệt lô, riêng tên sản phẩm có thể lệch nếu đổi sau). Giữ chỗ (PostgreSQL) và ghi đơn (bộ nhớ) chưa chung giao dịch. Cần thêm một `ci-pg` bước chạy bài kiểm tích hợp `inventory-pg`.
Kết quả (máy Nghĩa, PostgreSQL 17 trong Docker, 3 lượt, API mới mỗi lượt): oversell 188/197/186 đơn nhận, 0 bán vượt trong 150 vòng × 50 yêu cầu; browse p95 luồng duyệt 125–372 ms, lỗi 0%; truy vấn chậm nhất là câu `FOR UPDATE` theo tin bán (trung bình 13,5–25,7 ms, phần lớn là đợi khóa). Bỏ `FOR UPDATE` thì bài kiểm đỏ (tổng giữ chỗ 58/75/77 trên tồn 8).

### Chốt phạm vi cuối kỳ trước mốc đóng băng 15/12 (chỉ thiết kế và bản mỏng) — 2026-12-02
**Quyết định:**
- Chốt các mục chuyển sang *(chỉ thiết kế)* theo rà soát 28/11:
  - Email theo trạng thái đơn (`FR11.1`, chỉ giữ thông báo trong web).
  - Điểm uy tín và luật gắn cờ đánh giá (`FR5.5`, chỉ giữ gửi đánh giá và điểm trung bình).
  - Đóng gói một bước, in tem QR đơn vị bán lẻ, ghi hao hụt (`FR13.4`).
  - Giao diện vận đơn, thanh toán trước một bước, giữ chỗ do người bán cấu hình.
  - Ghi nhận đồng ý điều khoản và xem/sửa/xóa dữ liệu cá nhân (`FR1.6`, chỉ giữ trang `/dieu-khoan`).
  - Quy tắc số lượng lấy từ tin bán; chọn nhiều chứng nhận trên sản phẩm.
  - Tìm kiếm trên PostgreSQL (`pgvector`, HNSW); chuyển `wholesale` và `operations` (cấu hình, `review-task`) sang Prisma.
- Chốt các mục làm **bản mỏng**: đơn thu mua (`FR13.1`, đã hiện thực `ProcurementModule` có cả bản bộ nhớ và Prisma, nối trang `/nha-cung-cap/don-thu-mua`), nghiệm thu và nhập tồn (`FR13.2`), thu hồi lô (`FR13.6`), giao ba chặng, đổi trả hoàn tiền, đánh giá, mua lại, thông báo web.
- Thống nhất một pipeline dự báo giá duy nhất tại `apps/ai/forecast/run_forecast.py` và kết quả `apps/ai/forecast/results/`, xóa bản `evaluate_forecasts.py` và `forecasts.json` cũ.
**Bối cảnh:** dồn việc ưu tiên trục chính trước mốc đóng băng tính năng 15/12, bảo đảm mọi mô-đun có mã nguồn thật, test đầy đủ và không cam kết tính năng chưa hoàn thiện trong báo cáo.
**Đánh đổi:** một số cấu hình nâng cao và tự động hóa chuyển sang hướng phát triển Chương 8; dữ liệu bán sỉ (`wholesale`) và vận hành (`operations`) giữ ở kho bộ nhớ.

### Mốc nộp báo cáo dời lên trước 21/12/2026, bảo vệ 06/01/2027; thân báo cáo tối đa 150 trang — 2026-12-03
**Quyết định (theo thông báo mới, user báo 03/12):**
- Báo cáo hoàn thiện và nộp **trước 21/12/2026** (hạn thực tế 20/12), thay mốc cuối kỳ 31/12/2026.
- Bảo vệ lúc **7h30 ngày 06/01/2027**. Sau khi nộp báo cáo vẫn được làm tiếp phần hiện thực tới ngày bảo vệ.
- Giới hạn độ dài: **tối đa 150 trang phần thân** Ch.1–8, không tính phụ lục.
- `kehoach.tex`: tuần 12 (11–17/12) gộp kiểm thử với thử khả dụng và đo đánh giá (Ch.7, trước ở tuần 13); tuần 13
  rút còn 18–20/12 cho Ch.8, rà soát, nộp; bỏ tuần 14 cũ. Thêm dải "Sau mốc nộp báo cáo" (21/12–5/1: làm tiếp hiện
  thực, slide, diễn tập) và dòng bảo vệ 6/1; thêm một ý rủi ro tiến độ về mốc nộp sớm. Ch.1 mục phạm vi thời gian sửa theo.
**Bối cảnh:** mốc mới sớm hơn kế hoạch 10 ngày; phần thử khả dụng, đo đánh giá và viết Ch.8 vốn xếp trong 18–31/12.
Mốc đóng băng nội dung nội bộ 15/12 (plan phân công) giữ nguyên, 16–20/12 thành đệm.
**Đánh đổi:** báo cáo chỉ mô tả cái đã chạy lúc nộp; phần code làm thêm sau 21/12 chỉ xuất hiện trong demo, nên khi bảo
vệ phải nói rõ phần nào có sau bản nộp. Giới hạn 150 trang thân rộng hơn nhiều so với hiện tại (khoảng 78 trang), không
cần cắt thêm vì độ dài.
**Sửa đồng bộ:** `README.md` (mốc "Bản nộp cuối kỳ"), `INDEX.md` (mô tả `kehoach.tex`), `VIVA-HOI-DAP.md`, `VIVA-TOMTAT.md`
(kế hoạch, bảng tổng hợp).

### Báo cáo mô tả phạm vi sẽ hoàn thiện trước buổi bảo vệ; nhãn phạm vi theo bản chất; văn phong tự nhiên — 2026-12-03
**Quyết định (user chốt 03/12):**
- Báo cáo nộp trước 21/12 mô tả các chức năng nhóm **sẽ hoàn thiện theo kế hoạch trước buổi bảo vệ 06/01/2027**
  (bước xác thực nâng khi thanh toán, từ điển tìm kiếm tự bổ sung, kiểm thử tải nhiều mức, Lighthouse), không chỉ
  phần đã chạy lúc nộp. Số đo chỉ ghi khi đã đo thật.
- Nhãn phạm vi phải đúng bản chất: **chỉ thiết kế** khi báo cáo có thiết kế đầy đủ; **hướng phát triển** khi chỉ được
  nhắc tới; phần **đã bỏ** thì xoá hoặc ghi rõ đã bỏ kèm lý do.
- Văn phong: pha trộn văn xuôi giải thích + gạch đầu dòng khi liệt kê; không đưa số PR, đường dẫn file, tên hàm/biến/
  endpoint không cần thiết; được đưa đoạn code minh họa khi giúp hiểu cơ chế.
- Báo cáo hoàn thiện tối đa trước **thứ 7 05/12**; 06–15/12 code tiếp và cập nhật số đo.
- Thử khả dụng với nông dân/HTX và PWA trên điện thoại thật: không tổ chức, ghi chỉ thiết kế; tải nền khi demo: video
  quay sẵn.
- SỬA 2026-12-03 (mục "Mốc nộp báo cáo dời lên trước 21/12/2026..."): ý "báo cáo chỉ mô tả cái đã chạy được lúc nộp"
  được thay bằng quyết định trên.
**Bối cảnh:** báo cáo đọc như nhật ký code (khoảng 170 tên mã trong thân); nhãn "chỉ thiết kế" (khoảng 125 lần) bị dùng
cả cho phần chỉ nhắc tới hoặc đã bỏ.
**Đánh đổi:** chức năng mô tả mà chưa kịp xong trước bảo vệ sẽ thành điểm yếu khi bị hỏi; phải bám điểm quyết định
10/12 và sửa báo cáo nếu cắt.

### Cải thiện UX khu nhà cung cấp và trang quản trị — 2026-12-11
**Quyết định** (user duyệt plan và mockup 10/12):
- Khu nhà cung cấp có 6 mục, thêm tab "Báo giá sỉ". Tổng quan là lưới ô theo mục, nền chỉ đổi màu khi có việc. Điện
  thoại thay hàng tab cuộn bằng lưới 3 cột. Bỏ thanh giao hàng, dãy danh mục và footer của người mua trong khu này.
- Thao tác gửi rồi không sửa được phải có bước xem lại: khai lô, xác nhận đơn thu mua; từ chối đơn thu mua bắt buộc
  ghi lý do (trước đây gửi một câu cố định).
  SỬA 2026-12-11: sau khi ghép `develop`, lô còn chờ duyệt (hoặc bị từ chối) đã sửa được và lô chờ duyệt rút được; bước xem lại khi khai lô vẫn giữ vì lô đã duyệt thì không sửa được.
- Ngày thu hoạch được khai trước tối đa 2 ngày theo giờ Việt Nam, cùng một ngưỡng ở form, đối chiếu admin và API.
- Chuyển trang trong nội dung dùng nút, không dùng link chữ kèm mũi tên.
- Admin: danh sách đơn theo hàng đợi công việc; chuyển bước hàng loạt gọi API từng đơn, không đổi hợp đồng; Tổng quan
  theo vai trò.
- SỬA 2026-12-11 (mục "Bộ tài liệu thiết kế FE và 10 hạng mục UI/UX — 2026-11-05"): hàng tab khu nhà cung cấp 4 mục và
  khối "Việc cần làm" dạng danh sách được thay bằng quyết định trên.
**Bối cảnh:** rà bằng trình duyệt thấy tab trên điện thoại bị khuất, tiêu đề form khai lô nằm quá nửa màn đầu, gửi lô
không có bước xem lại, trang quản trị thừa khoảng trắng và không cho biết còn bao nhiêu việc.
**Đánh đổi:** khu nhà cung cấp không còn đường tắt tới danh mục mua (về trang chủ qua logo); ô tìm kiếm trên điện thoại
thu thành biểu tượng. Chuyển bước hàng loạt có thể thành công một phần, nên phải báo kết quả từng đơn.

### README rút theo khung cửa vào; phạm vi chỉ ghi ở MVP.md và báo cáo — 2026-12-11
**Quyết định:**
- `README.md` chỉ giữ: giới thiệu, cài và chạy (pnpm, Docker), kiến trúc tổng quan kèm bảng nhóm API, link sang tài liệu,
  quy trình git. Các bảng phạm vi theo FR, AI, NFR, giới hạn kỹ thuật, hướng phát triển và mục "Hiện trạng mã nguồn" bỏ khỏi README.
- Phạm vi hiện thực: `MVP.md` (theo mã) cùng báo cáo mục 1.3.4 và Chương 4; giới hạn kỹ thuật và hướng phát triển: báo
  cáo Chương 1 và Chương 8; tính năng AI và ngưỡng đạt: báo cáo Phụ lục E, J, K và `apps/ai/README.md`.
- Dòng mốc prototype (M1–M3, đóng băng 20/10, demo 21/10) chuyển nguyên văn sang `MVP.md` mục 6.
**Bối cảnh:** các bảng phạm vi trong README trùng `MVP.md` và đã lệch sau đợt siết phạm vi 28/11 (còn ghi VNPay, GHN,
Web Push, đóng gói một bước là hiện thực; còn mô tả nhãn *(để sau prototype)* đã bỏ từ 06/11; trỏ ngưỡng đạt sang Phụ
lục L trong khi đó là danh mục API). Mục "Hiện trạng" dừng ở 06/11. Đây là bước 3 của mục `2026-11-27-c` trong quy ước chung.
**Đánh đổi:** người mới vào repo phải mở thêm `MVP.md` để thấy phạm vi; bù lại chỉ còn một nơi phải sửa khi đổi phạm vi.

### Bỏ Phiếu nhiệm vụ và Kế hoạch thực hiện khỏi báo cáo — 2026-12-12
**Quyết định:**
- Xóa `frontmatter/phieunhiemvu.tex` (đã gỡ khỏi `main.tex` từ 2026-09-23, trước đó giữ phòng khi dùng lại); nhóm không dùng phiếu nhiệm vụ trong báo cáo.
- Gỡ `\input{backmatter/kehoach}` và khối đếm bảng/hình `KH.` khỏi `main.tex`; câu cuối mục bố cục ở Chương 1 bỏ nhắc kế hoạch. File `backmatter/kehoach.tex` giữ nguyên trong repo làm tài liệu riêng.
**Bối cảnh:** hai mục này không nằm trong yêu cầu nộp của báo cáo.
**Đánh đổi:** báo cáo không còn lịch tuần và bảng rủi ro tiến độ; `MVP.md` vẫn trỏ tới `kehoach.tex` cho thứ tự cắt khi chậm tiến độ.

### Chỉnh báo cáo theo góp ý ngày 19/12: phụ lục tự đánh chữ, giới hạn 150 trang, Chương 8 có kế hoạch — 2026-12-19
**Quyết định:**
- Giới hạn 150 trang tính phần thân cộng tài liệu tham khảo. Để vừa: danh sách 61 yêu cầu chức năng (`tab:fr`) chuyển xuống phụ lục yêu cầu, thân Chương 4 giữ bảng 13 nhóm; danh mục tài liệu tham khảo in cỡ chữ nhỏ, giãn dòng đơn và bỏ `\nocite{*}` (chỉ in nguồn được trích dẫn).
- Chữ cái phụ lục đánh tự động (`\apdxsection`), thân bài tham chiếu bằng `\ref`; thứ tự phụ lục theo lần đầu được nhắc trong thân. Bỏ "Phần chưa hiện thực", thêm checklist FR/NFR và Phân công nhiệm vụ; mục 2.3, 2.4 cũ và lược đồ tuần tự phụ chuyển xuống phụ lục.
- Chương 1–4 không dùng mã FR/NFR trước mục Yêu cầu hệ thống, không tham chiếu tới mục chương sau, không ghi nhãn trạng thái hiện thực; trạng thái chỉ còn ở checklist, Chương 6–8.
- Thiết kế API chuyển từ Chương 6 sang Chương 5; mục 6.2 là "Kiểm thử", có ảnh kết quả lần chạy CI.
- Chương 8: bỏ mục Hạn chế, thay bằng đối sánh ba tầng (mục tiêu tổng quát, V1–V4, MT1–MT7) và Kế hoạch hoàn thiện có tiêu chí đo được.
- Thuật ngữ: dùng "hybrid search" (không dùng "tìm kiếm lai"), "kiểm thử đầu--cuối", "thử khả dụng".
**Bối cảnh:** danh sách góp ý ngày 19/12/2026 về bố cục, hướng logic tham chiếu và cách trình bày kết quả.
**Đánh đổi:** người đọc phải mở phụ lục để xem từng mã FR; tài liệu tham khảo chữ nhỏ hơn thân bài.

### Chương 5–7 gọn theo mục, bảng kết quả có ngưỡng và mức kết luận — 2026-12-19
Tags: #status/active #type/decision #area/report
**Quyết định:**
- Chương 5 và 6 chỉ chia tới `\subsection`: mỗi phần thiết kế (kiến trúc, giao diện, tuần tự và lớp, CSDL, API, AI, chính sách) là một `\section`; không có mục nào chỉ có một tiểu mục.
- Bỏ phần giải thích chung chung (quy tắc ánh xạ EERD sang quan hệ theo giáo trình, quy ước ký hiệu mũi tên); mục lược đồ quan hệ chỉ nêu 4 quyết định riêng của Farmery.
- Thiết kế API có nội dung chính: bảng API của trục bán lẻ (bước, thao tác, vai trò, lỗi nghiệp vụ) và một ví dụ yêu cầu, phản hồi đặt đơn. Giá trị trong ví dụ là minh họa.
- Chương 6 có mục "Giao diện đã hiện thực" với ảnh chụp ứng dụng nội bộ và kênh nhà cung cấp ngày 11/12/2026.
- Cách chia dữ liệu và ngưỡng nghiệm thu AI chuyển từ Chương 5 sang đầu mục đánh giá AI ở Chương 7.
- Bảng kết quả ở Chương 7: Lighthouse tách thành 2 bảng (điểm hạng mục; chỉ số thời gian), đủ cột M và D, có dòng ngưỡng, số chưa đạt in đậm màu đỏ, có đoạn "Cách đọc kết quả" trước bảng. Bảng theo nhóm FR dùng 3 mức (Đạt / Đạt một phần / Không xét) và cột "Chưa có ca". Bảng NFR có cột Ngưỡng, Kết quả đo và 5 mức kết luận có định nghĩa (Đạt / Một phần / Chưa đạt / Chưa đo / Không áp dụng).
- Không xoay ngang trang nào: sau khi rút gọn ô, các bảng vừa khổ dọc.
**Bối cảnh:** góp ý ngày 19/12 (đợt 2): hai chương thiết kế và hiện thực chia quá sâu, nhiều giải thích không cần thiết, thiếu nội dung chính; bảng nhiều số nhưng không giải thích thang đo, bảng front-end thiếu cột desktop, ô dài dòng, giá trị định tính khó đánh giá.
**Đánh đổi:** kết luận NFR1.1 ở phía máy chủ nay ghi cả số đợt đo lại trên PostgreSQL (p95 1,1–2,0 s ở 200 VUs), kém đẹp hơn con số 50 ms của đợt đầu nhưng khớp với phần thân Chương 7.

### Báo cáo chỉ dùng hai nhãn, thuật ngữ kỹ thuật giữ tiếng Anh, Chương 5 còn 6 mục — 2026-12-19
Tags: #status/active #type/decision #area/report
**Quyết định:**
- Trạng thái trong toàn báo cáo (chữ, bảng, chú giải hình) chỉ có hai nhãn: *hiện thực* và *hướng phát triển*. Bỏ "đã thiết kế, chưa hiện thực", "hiện thực tối giản", "đã bỏ khỏi phạm vi"; phần mới chạy luồng chính ghi "hiện thực luồng chính". Checklist dùng \iyes (trọn) / \ipart (hiện thực, một phần là hướng phát triển) / \ino (hướng phát triển): FR 22/21/18, NFR 10/13/3 + 1 không phát sinh. Script sơ đồ sinh đúng hai nhãn; `gen_erd.py` chuẩn hóa ghi chú cũ của `schema.dbml` khi sinh, sitemap bỏ trạng thái "trong phạm vi, chưa có màn hình".
- Thuật ngữ giữ tiếng Anh: source code, open source, hash, cardholder data, nhóm lựa chọn công nghệ (Storefront, Backend framework, ORM, Database...). Thống nhất "mô-đun" (không dùng "module").
- Chương 5 gom thành 6 mục: Phân tích, Giải pháp, Thiết kế hệ thống, CSDL, API và tích hợp (chính sách bên thứ ba là mục con), AI. CSDL giải thích vì sao có 13 schema và 67 bảng, đặt 3 EERD trong thân, gộp phân lớp với cách lưu xuống bảng, bỏ câu quy tắc ánh xạ và hình ví dụ giỏ hàng.
- Tham chiếu tới chương sau trong Chương 1–5 chuyển vào footnote; footnote cho thuật ngữ và nguồn công thức (3P/1P, B2B/B2C, MOQ, 3PL, eKYC, INP, median, công thức giá vốn).
- Phần kiểm thử, đánh giá không ghi ngày đo, ngày chạy (ảnh minh chứng ở phụ lục vẫn giữ ngày).
- Để giữ 150 trang: bảng hiệu năng suy luận và đối chứng Multilingual-E5 chuyển sang phụ lục BGE-M3; đường cong @k và bảng sai số theo tầm dự báo sang phụ lục minh chứng; hai EERD tài khoản và tồn kho chung một trang.
**Bối cảnh:** góp ý ngày 19/12/2026 (đợt 3).
**Đánh đổi:** thân bài cộng tài liệu tham khảo còn dư 1 trang; mọi bổ sung sau phải bù bằng cách chuyển nội dung xuống phụ lục. `gen_erd`, `gen_usecase`, `gen_quanhe`, `gen_api` vẫn sinh tiêu đề phụ lục kiểu cũ, chạy lại phải khôi phục các file `.tex` phụ lục tương ứng.

### Khu nhà cung cấp chạy trọn trên PostgreSQL, CI kiểm Playwright ở cả hai kiểu lưu trữ — 2026-12-25
Tags: #status/active #type/decision #area/api #area/ci
**Quyết định:**
- Migration `20261225100000_seller_persistence` chỉ thêm cột và nới NOT NULL: lý do từ chối (sản phẩm, lô, chứng nhận, đơn thu mua), loại chứng nhận và cờ vào mùa của sản phẩm, ngày tạo của lô và chứng nhận, kho nhận và ghi chú của đơn thu mua, đơn vị bán của bậc giá sỉ; chứng nhận được phép chưa gắn tệp minh chứng.
- Mã lô duy nhất trên toàn sàn, không chỉ trong một nhà cung cấp, vì mã này in trên tem truy xuất.
- Job CI `e2e-pg` chạy trọn bộ Playwright với `STORAGE=prisma` và coi là điều kiện để gộp; job `e2e` (bộ nhớ) giữ nguyên.
- `wholesale` và `operations` vẫn ở bộ nhớ theo chốt 28/11; phần này không đổi.
**Bối cảnh:** test chạy bằng bộ nhớ đều đạt nhưng bản PostgreSQL trả lỗi hoặc mất dữ liệu ở khu nhà cung cấp, vì chưa có ca nào chạy khu này trên PostgreSQL.
**Đánh đổi:** mỗi lượt CI thêm một job khoảng 10 phút; ảnh mẫu trong dữ liệu demo vẫn là đường dẫn ngoài, máy không có mạng thì không hiện ảnh.

### Đánh giá, mua lại, khóa tài khoản, PWA và bảng giám sát: cách làm ở bản hiện thực — 2026-12-25
Tags: #status/active #type/decision #area/api #area/shop #area/admin
**Quyết định:**
- Đánh giá (FR5.5): chỉ đơn hoàn tất, mỗi sản phẩm trong đơn một lần; tên người đánh giá được che bớt; chưa nhận ảnh vì API media mới trả thông tin tệp, chưa phục vụ ảnh.
- Khóa tài khoản (FR10.1): token mang số lần tài khoản đã bị khóa lúc cấp, lệch với hiện tại thì bị từ chối. Nhờ vậy khóa là thu hồi mọi phiên cũ và mở khóa không làm phiên cũ sống lại. Khóa không tự dừng đơn đang xử lý hay tin bán.
- PWA (NFR7.3): service worker chỉ giữ trang báo mất mạng, không lưu trang đã xem, để khách không thấy giá, tồn hoặc trạng thái thu hồi đã cũ.
- Bảng giám sát (FR10.5): năm ô, chín ngưỡng nằm trong cấu hình nền tảng. Đơn phải lên chuyến tối hôm trước ngày giao, không sớm hơn chuyến đầu tiên sau giờ chốt; giờ xuất bến mặc định 18:00 và không được sớm hơn giờ chốt.
- Luật tỷ lệ (FR10.2): khiếu nại trên đơn giao trong 7 ngày (10%), hủy trên đơn đặt trong 24 giờ (30%), cần ít nhất 5 đơn; xác nhận xong thì luật đó im 24 giờ tính từ lúc lập cảnh báo.
- Hạn quyết định đổi trả đổi từ 48 giờ sang 3 ngày làm việc cho khớp cam kết ở quy trình 9; chưa trừ ngày lễ.
**Bối cảnh:** rà mã với danh sách yêu cầu sau khi nộp báo cáo thấy các mục này ghi là hiện thực hoặc nằm trong kế hoạch giai đoạn một nhưng mã chưa có.
**Đánh đổi:** quy trình hiện không có trạng thái "giao thất bại" và bước "tiếp nhận khiếu nại", nên ô đơn trễ chỉ xét khung giờ và ô khiếu nại chỉ xét hạn quyết định. Mỗi yêu cầu có token thêm một truy vấn đọc trạng thái khóa.

### Bỏ khung chờ ở trang chủ, tìm kiếm, danh mục, chi tiết sản phẩm; ảnh đầu trang tải ưu tiên cao — 2026-12-25
Tags: #status/active #type/decision #area/shop
**Quyết định:**
- Bốn nhóm trang trên không dùng `loading.tsx`; khi chuyển trang chậm hơn 150 ms thì hiện vạch chạy ở mép trên. Các khu cần đăng nhập vẫn giữ khung chờ.
- Ảnh chính đầu trang dùng `loading="eager"` và `fetchPriority="high"` (thuộc tính `priority` ở Next 16 chỉ tải trước, không nâng mức ưu tiên).
**Bối cảnh:** LCP trên điện thoại 2,6–3,0 s, vượt ngưỡng 2,5 s của NFR1.1. React giữ khung chờ khoảng 300 ms trước khi thay bằng nội dung thật, nên nội dung đã về vẫn hiện muộn. Lighthouse cấu hình điện thoại, trung vị 3 lượt, cùng máy: trang chủ 2,90 → 1,91 s, tìm kiếm 2,95 → 1,76 s, chi tiết 3,02 → 1,90 s, truy xuất 2,59 → 1,97 s; CLS bằng 0.
**Đánh đổi:** khi máy chủ phản hồi chậm, khách thấy trang cũ kèm vạch chạy thay vì khung xám của trang mới.
SỬA 2026-12-25: vạch bật tắt thẳng trên DOM, không dùng trạng thái React. Bản đầu nằm trong `Suspense` (vì đọc `useSearchParams`), khách bấm lúc trang đang hydrate thì vạch không hiện (tái hiện 9/10 lần; sau sửa 0/10).

### Gộp lượt đọc danh mục, tồn và lô bán trước khi chạy trên PostgreSQL — 2026-12-25
Tags: #status/active #type/decision #area/api #area/perf
**Quyết định:**
- Các yêu cầu tới cùng lúc dùng chung một lượt đọc danh sách sản phẩm công khai, lượng còn bán được và lô bán trước. Yêu cầu chỉ ghép vào lượt chưa bắt đầu, nên dữ liệu luôn được đọc sau thời điểm yêu cầu tới; không dùng cache có hạn. Trong giao dịch thì đọc riêng.
- Công cụ đo tải nhận `STORAGE` và `PG_CONTAINER` để đo trọn bản PostgreSQL trên cơ sở dữ liệu riêng.
**Bối cảnh:** ở 200 người dùng đồng thời, mỗi lượt tìm, liệt kê, xem chi tiết đều đọc và dựng lại cả danh mục; tiến trình Node dùng hết một nhân CPU trong khi PostgreSQL gần như rảnh. k6, 3 lượt liên tiếp, cùng máy: p95 1,77 / 1,83 / 1,90 s → 0,58 / 0,54 / 0,46 s; thông lượng khoảng 105 → 173 yêu cầu/giây; 0 lỗi. Đo với 39 sản phẩm mẫu, không bật dịch vụ AI.
**Đánh đổi:** kết quả dùng chung nên bên nhận không được sửa tại chỗ. Mỗi lượt vẫn đọc cả danh mục, khi có hàng nghìn sản phẩm thì phải chuyển lọc và phân trang xuống PostgreSQL.

### Đo lại sản phẩm tương tự trên 53 sản phẩm; báo cáo sau khi nộp viết riêng — 2026-12-25
Tags: #status/active #type/decision #area/ai #area/docs
**Quyết định:**
- 14 sản phẩm thêm chỉ nằm trong bộ đo, không vào dữ liệu mẫu, để số đo 39 sản phẩm của báo cáo đã nộp vẫn chạy lại được và dữ liệu trình diễn không đổi.
- Nhãn 14 sản phẩm này là bản nháp do Claude gán trước khi đo; chưa có người duyệt thì chỉ báo là số tạm tính.
- `report/` giữ nguyên bản đã nộp; nội dung sau ngày nộp ghi ở `bao-cao-bo-sung/`.
**Bối cảnh:** BGE-M3 thật, Precision@5 (chia cho 5): chung 0,657; 39 sản phẩm cũ 0,687; 14 sản phẩm mới 0,571; chỉ cùng danh mục 0,596. Trần theo nhãn 0,85 → 0,95 nên không so trực tiếp với 0,56 của báo cáo.
**Đánh đổi:** tập đo có sản phẩm khách không thấy trên trang.
SỬA 2026-12-25: thành viên nhóm đã xem và duyệt nhãn của 14 sản phẩm, không đổi nhãn nào; 0,657 là số chính thức của tập 53 sản phẩm. Khi duyệt có thấy tập nhãn thiếu cặp tỏi tây với cải thảo và súp lơ trắng (thêm vào ước khoảng 0,665); giữ nguyên để không sửa nhãn sau khi đã thấy kết quả.

### Bản Docker mặc định chạy PostgreSQL, bật bằng một lệnh `docker compose up -d --build` — 2026-12-25
Tags: #status/active #type/decision #area/deploy
**Quyết định:**
- `docker-compose.yml` gồm đủ `db`, `migrate`, `api`, `shop`, `admin`; bỏ `docker-compose.pg.yml` và lệnh `pnpm docker:up:pg`. Bản giữ dữ liệu trong bộ nhớ chuyển thành file ghép thêm `docker-compose.memory.yml`; dịch vụ AI vẫn là file ghép thêm vì image khoảng 2 GB.
- `pnpm dev` không đổi, vẫn mặc định `STORAGE=memory`.
- Bước migrate + seed dùng chung image với API, bỏ image migrate riêng gần 3 GB: `prisma` chuyển sang `dependencies` của `apps/api`; seed chuyển vào `src/system/prisma-seed.ts` để biên dịch cùng API, chạy bằng `node`, không cần `tsx` hay tsconfig trong image. Chỉ `api` khai build, `migrate` dùng lại image (hai dịch vụ cùng build một tên image bị lỗi "already exists").
- Bỏ tên container cố định `farmery-db` để hai bản clone trên một máy không đụng nhau; cổng PostgreSQL chỉ mở cho chính máy đó; đổi cổng bằng biến trong `.env` ở gốc.
- Seed không đặt lại trạng thái tài khoản mẫu, vì nay chạy mỗi lần bật và sẽ tự mở khóa tài khoản đang bị khóa. Muốn về dữ liệu gốc thì gọi `POST /api/dev/reset`.
- CI có job `docker` build và bật đúng lệnh trong README rồi gọi thử.
**Bối cảnh:** mục tiêu là clone về, build container là chạy được ngay. Trước đó lệnh bật mặc định có khởi động PostgreSQL nhưng API vẫn lưu trong bộ nhớ, muốn dùng PostgreSQL phải ghép thêm file.
**Đánh đổi:** bản này vẫn chỉ để demo (OTP hiện trên màn hình, khóa JWT công khai); đưa lên server cần cấu hình riêng. Bán sỉ và một phần vận hành vẫn ở bộ nhớ nên mất khi khởi động lại API. Mỗi lượt CI thêm một job build image.
