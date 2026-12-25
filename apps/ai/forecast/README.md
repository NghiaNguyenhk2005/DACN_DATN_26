# Dự báo giá nông sản theo tháng (FR12.2)

Chạy offline, không có endpoint, không có trang admin. Đầu ra dùng cho Chương 7.

## Chạy

```bash
python -m venv .venv && .venv/Scripts/activate        # Windows; Linux/macOS: source .venv/bin/activate
pip install -r requirements.txt
python data/collect_faostat.py                         # tải và trích dữ liệu thật
python run_forecast.py                                 # ~1 phút; ghi results/forecasts.json và results/metrics.csv
python run_forecast.py --splice-threshold 0 --outdir results/raw   # chuỗi thô, không nối điểm gãy
python run_split.py                                    # chia train/validation/test, ghi results/split/ (vài phút)
pip install pytest && python -m pytest tests           # kiểm cách chia (chuỗi tổng hợp, chạy nhanh)
```

`run_forecast.py` là chế độ cũ (16 origin, tham số cố định, chọn mô hình trên chính các điểm đo); giữ để so sánh.
`run_split.py` đọc `results/` và `results/raw/` của chế độ cũ để đưa số cũ vào `results/split/SUMMARY.md`, nên chạy
hai lệnh `run_forecast.py` ở trên trước.

## Chia train / validation / test (`run_split.py`)

- Chia theo thời gian trên mỗi chuỗi: test là 24 tháng cuối (02/2023–01/2025), validation là 24 tháng trước đó
  (02/2021–01/2023), train là phần còn lại (từ 12/2011, nấm từ 01/2013, đến 01/2021). Mỗi khúc 8 origin, tầm 3 tháng.
- Validation: rolling-origin trên khúc validation để chọn bậc SARIMA (12 tổ hợp), tham số LightGBM (9 tổ hợp) và mô
  hình cho từng mặt hàng (MAPE thấp nhất). Hàm chọn cắt chuỗi tại tháng đầu khúc test trước khi chạy.
- Test: chỉ chạy cấu hình đã chốt, một lần; mỗi origin huấn luyện lại trên mọi dữ liệu trước origin.
- Chạy cả chuỗi nối điểm gãy và chuỗi thô. Điểm gãy 01/2022 nằm trong khúc validation; khúc test nằm sau mọi điểm gãy.
- Đầu ra `results/split/`: `metrics_validation.csv`, `metrics_test.csv` (cột `series` là `spliced` hoặc `raw`, cột
  `chosen` đánh dấu mô hình chọn), `grid_validation.csv` (mọi tổ hợp lưới), `selection.json`, `backtest_test.csv`,
  `SUMMARY.md`. LightGBM chạy một luồng, `deterministic`, hạt giống 0; chạy lại cho cùng số.

## Phương pháp

- Bốn mô hình: seasonal naive (mốc), SARIMA(1,1,1)(0,1,1)12 trên log giá, Prophet, LightGBM (mỗi tầm một mô hình,
  hồi quy phân vị 10% và 90% cho khoảng tin cậy). Bậc SARIMA và tham số LightGBM đặt cố định trước, không chỉnh theo
  tập kiểm tra.
- Kiểm tra ngược rolling-origin: 16 lần dự báo, mỗi lần huấn luyện trên phần đầu chuỗi rồi dự báo 3 tháng kế tiếp,
  lùi từ cuối chuỗi, bước 3 tháng (48 điểm kiểm tra mỗi mặt hàng). Mỗi mô hình được huấn luyện lại ở mỗi lần.
- Chỉ số: MAPE (gộp ba tầm, tính từng tầm), MASE so với seasonal naive trong mẫu huấn luyện, độ phủ khoảng 80%.
- Mô hình chọn cho từng mặt hàng là mô hình có MAPE thấp nhất; dự báo cuối huấn luyện trên toàn chuỗi cho 3 tháng sau
  điểm cuối (02–04/2025, đã thuộc quá khứ).
- Gãy mức giá ở FAOSTAT (xem `data/README.md`) được nối tại điểm gãy trước khi mô hình hóa. Báo cáo phải nêu rõ.

## Hạn chế đã biết

- MAPE trên chuỗi đã nối thấp hơn thực tế của chuỗi thô. So sánh hai thư mục `results/` và `results/raw/`.
- Khoảng tin cậy của Prophet và LightGBM phủ dưới 80%; của SARIMA phủ trên 80%. LightGBM có thể cho khoảng suy biến
  (cận trên bằng giá dự báo) khi phân vị 90% nhỏ hơn dự báo trung tâm.
- Chưa có biểu đồ; cần cho Chương 7.
