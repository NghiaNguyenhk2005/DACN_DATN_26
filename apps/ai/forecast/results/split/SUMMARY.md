# Dự báo giá tháng: chia train / validation / test

Sinh bởi `run_split.py`; không sửa tay. MAPE, MASE, độ phủ khoảng 80% tính trên các điểm của khúc; tầm 3 tháng, bước 3 tháng. Validation 24 tháng, test 24 tháng cuối.

## Cách chia theo mặt hàng

| Mặt hàng | Train | Validation (chọn tham số, mô hình) | Test (đo một lần) | Điểm gãy được nối (khúc) |
|---|---|---|---|---|
| Chè | 12/2011–01/2021 (110 tháng) | 02/2021–01/2023 (8 origin) | 02/2023–01/2025 (8 origin) | 2021-01 (train), 2022-01 (validation) |
| Cà phê | 12/2011–01/2021 (110 tháng) | 02/2021–01/2023 (8 origin) | 02/2023–01/2025 (8 origin) | 2022-01 (validation) |
| Khoai tây | 12/2011–01/2021 (110 tháng) | 02/2021–01/2023 (8 origin) | 02/2023–01/2025 (8 origin) | không |
| Nấm | 01/2013–01/2021 (97 tháng) | 02/2021–01/2023 (8 origin) | 02/2023–01/2025 (8 origin) | 2022-01 (validation) |

Lưới chọn trên validation: SARIMA trên log giá, bậc không mùa vụ {(0,1,1), (1,1,0), (1,1,1), (2,1,1)} × mùa vụ {(0,1,1), (1,1,0), (0,0,0)} chu kỳ 12 (12 tổ hợp); LightGBM `num_leaves` {4, 8, 16} × `n_estimators` {100, 200, 400} (9 tổ hợp, learning_rate 0,05, random_state 0, một luồng, deterministic). Seasonal naive và Prophet không có tham số chọn. Tiêu chí: MAPE trên các điểm validation; mô hình chọn cho mặt hàng là mô hình (đã chỉnh tham số) có MAPE validation thấp nhất.

## Kết quả — chuỗi nối điểm gãy

### Lựa chọn trên validation

| Mặt hàng | Bậc SARIMA | Tham số LightGBM | Mô hình chọn | MAPE val (%) |
|---|---|---|---|---|
| Chè | (0,1,1)(0,0,0)12 | leaves=4,trees=100 | SARIMA | 2.05 |
| Cà phê | (1,1,1)(0,0,0)12 | leaves=4,trees=100 | SARIMA | 2.08 |
| Khoai tây | (1,1,1)(0,1,1)12 | leaves=8,trees=100 | SARIMA | 4.63 |
| Nấm | (1,1,0)(0,0,0)12 | leaves=4,trees=100 | LightGBM | 1.66 |

### Validation: MAPE % / MASE / độ phủ 80 % (in đậm: mô hình chọn)

| Mặt hàng | Seasonal naive | SARIMA | Prophet | LightGBM |
|---|---|---|---|---|
| Chè | 5.89 / 1.08 / — | **2.05 / 0.37 / 92** | 2.89 / 0.51 / 71 | 2.62 / 0.47 / 75 |
| Cà phê | 8.45 / 0.84 / — | **2.08 / 0.20 / 88** | 5.87 / 0.56 / 25 | 2.31 / 0.22 / 83 |
| Khoai tây | 15.04 / 1.88 / — | **4.63 / 0.56 / 88** | 11.22 / 1.39 / 21 | 5.03 / 0.64 / 62 |
| Nấm | 23.76 / 3.20 / — | 2.12 / 0.28 / 100 | 16.63 / 2.19 / 21 | **1.66 / 0.21 / 62** |

### Test: MAPE % / MASE / độ phủ 80 % (in đậm: mô hình chọn)

| Mặt hàng | Seasonal naive | SARIMA | Prophet | LightGBM |
|---|---|---|---|---|
| Chè | 3.62 / 0.76 / — | **1.06 / 0.22 / 100** | 2.55 / 0.52 / 50 | 1.66 / 0.34 / 79 |
| Cà phê | 12.01 / 1.57 / — | **3.35 / 0.46 / 83** | 5.51 / 0.74 / 46 | 3.49 / 0.47 / 50 |
| Khoai tây | 1.73 / 0.22 / — | **2.47 / 0.32 / 100** | 6.06 / 0.79 / 62 | 2.65 / 0.34 / 92 |
| Nấm | 4.31 / 0.53 / — | 1.45 / 0.17 / 100 | 3.19 / 0.38 / 71 | **1.56 / 0.19 / 42** |

### Mô hình chọn trên test, MAPE theo tầm

| Mặt hàng | Mô hình | MAPE | MASE | Độ phủ 80 % | MAPE t+1 | t+2 | t+3 |
|---|---|---|---|---|---|---|---|
| Chè | SARIMA | 1.06 | 0.22 | 100.0 | 0.87 | 1.13 | 1.18 |
| Cà phê | SARIMA | 3.35 | 0.46 | 83.3 | 1.46 | 1.89 | 6.71 |
| Khoai tây | SARIMA | 2.47 | 0.32 | 100.0 | 2.29 | 2.79 | 2.34 |
| Nấm | LightGBM | 1.56 | 0.19 | 41.7 | 1.31 | 1.17 | 2.21 |

### So với chế độ cũ (16 origin, 48 điểm 02/2021–01/2025, tham số cố định, chọn trên chính các điểm đo)

| Mặt hàng | Cũ: mô hình chọn, MAPE 48 điểm | Cũ: cùng mô hình, tham số cố định, MAPE trên 24 điểm test | Mới: mô hình chọn trên validation, MAPE test |
|---|---|---|---|
| Chè | SARIMA 1.79 | SARIMA 1.36 (24 điểm) | SARIMA 1.06 |
| Cà phê | SARIMA 2.66 | SARIMA 2.65 (24 điểm) | SARIMA 3.35 |
| Khoai tây | SARIMA 3.55 | SARIMA 2.47 (24 điểm) | SARIMA 2.47 |
| Nấm | LightGBM 1.78 | LightGBM 1.65 (24 điểm) | LightGBM 1.56 |

## Kết quả — chuỗi thô

### Lựa chọn trên validation

| Mặt hàng | Bậc SARIMA | Tham số LightGBM | Mô hình chọn | MAPE val (%) |
|---|---|---|---|---|
| Chè | (2,1,1)(0,0,0)12 | leaves=8,trees=100 | SARIMA | 10.06 |
| Cà phê | (1,1,0)(1,1,0)12 | leaves=4,trees=100 | LightGBM | 9.38 |
| Khoai tây | (1,1,1)(0,1,1)12 | leaves=8,trees=100 | SARIMA | 4.63 |
| Nấm | (1,1,0)(0,0,0)12 | leaves=8,trees=100 | LightGBM | 6.81 |

### Validation: MAPE % / MASE / độ phủ 80 % (in đậm: mô hình chọn)

| Mặt hàng | Seasonal naive | SARIMA | Prophet | LightGBM |
|---|---|---|---|---|
| Chè | 98.97 / 8.12 / — | **10.06 / 0.90 / 88** | 73.76 / 5.26 / 17 | 15.00 / 1.28 / 67 |
| Cà phê | 65.68 / 2.29 / — | 11.57 / 0.49 / 71 | 30.81 / 1.21 / 33 | **9.38 / 0.40 / 88** |
| Khoai tây | 15.04 / 1.88 / — | **4.63 / 0.56 / 88** | 11.22 / 1.39 / 21 | 5.03 / 0.64 / 62 |
| Nấm | 59.66 / 10.47 / — | 7.46 / 2.19 / 92 | 34.18 / 7.29 / 29 | **6.81 / 1.96 / 67** |

### Test: MAPE % / MASE / độ phủ 80 % (in đậm: mô hình chọn)

| Mặt hàng | Seasonal naive | SARIMA | Prophet | LightGBM |
|---|---|---|---|---|
| Chè | 3.62 / 0.13 / — | **1.00 / 0.03 / 100** | 19.34 / 0.67 / 38 | 3.14 / 0.11 / 71 |
| Cà phê | 12.01 / 0.48 / — | 5.98 / 0.23 / 96 | 26.42 / 0.95 / 0 | **7.90 / 0.34 / 83** |
| Khoai tây | 1.73 / 0.22 / — | **2.47 / 0.32 / 100** | 6.06 / 0.79 / 62 | 2.65 / 0.34 / 92 |
| Nấm | 4.31 / 0.48 / — | 1.45 / 0.16 / 100 | 38.88 / 4.05 / 33 | **3.31 / 0.36 / 50** |

### Mô hình chọn trên test, MAPE theo tầm

| Mặt hàng | Mô hình | MAPE | MASE | Độ phủ 80 % | MAPE t+1 | t+2 | t+3 |
|---|---|---|---|---|---|---|---|
| Chè | SARIMA | 1.00 | 0.03 | 100.0 | 0.92 | 1.04 | 1.04 |
| Cà phê | LightGBM | 7.90 | 0.34 | 83.3 | 4.02 | 7.40 | 12.26 |
| Khoai tây | SARIMA | 2.47 | 0.32 | 100.0 | 2.29 | 2.79 | 2.34 |
| Nấm | LightGBM | 3.31 | 0.36 | 50.0 | 1.22 | 1.93 | 6.79 |

### So với chế độ cũ (16 origin, 48 điểm 02/2021–01/2025, tham số cố định, chọn trên chính các điểm đo)

| Mặt hàng | Cũ: mô hình chọn, MAPE 48 điểm | Cũ: cùng mô hình, tham số cố định, MAPE trên 24 điểm test | Mới: mô hình chọn trên validation, MAPE test |
|---|---|---|---|
| Chè | LightGBM 9.63 | LightGBM 3.37 (24 điểm) | SARIMA 1.00 |
| Cà phê | SARIMA 9.67 | SARIMA 4.55 (24 điểm) | LightGBM 7.90 |
| Khoai tây | SARIMA 3.55 | SARIMA 2.47 (24 điểm) | SARIMA 2.47 |
| Nấm | SARIMA 5.13 | SARIMA 2.02 (24 điểm) | LightGBM 3.31 |

## Ghi chú

- Test không tham gia chọn: hàm chọn cắt chuỗi tại tháng đầu khúc test trước khi chạy; các origin test chỉ dùng cấu hình đã ghi ở `selection.json`. Bộ kiểm `tests/test_split.py` kiểm điều này.
- Nối điểm gãy (chuỗi nối) dò trên toàn chuỗi như chế độ cũ. Các điểm gãy đều trước khúc test nên mọi origin test chỉ dùng tỷ lệ nối đã quan sát được; với các origin validation trước 01/2022, phần lịch sử được nhân với tỷ lệ của tháng gãy về sau (đổi thang hằng số, không đổi hình dạng chuỗi).
- Chuỗi thô: khúc test nằm hoàn toàn sau điểm gãy 01/2022, nên mô hình học trên lịch sử có bước nhảy mức giá; validation chứa chính điểm gãy nên MAPE validation của chuỗi thô cao và lựa chọn bị chi phối bởi các origin quanh điểm gãy.
- Khoai tây không có điểm gãy nên kết quả hai chế độ giống nhau.
