#!/usr/bin/env bash
# Stress (tăng request/giây theo bậc tới khi vượt ngưỡng), spike và soak; mỗi bài một API mới, tồn kho trên PostgreSQL.
# Cần như run-levels.sh. Chạy từ gốc repo: bash apps/perf/tools/run-stress.sh [thư mục kết quả thô]
set -u
ROOT="$(cd "$(dirname "$0")/../../.." && pwd)"
OUT="${1:-$ROOT/apps/perf/results/$(date +%Y%m%d-%H%M%S)-stress}"
RATES="${RATES:-100 200 400 600 800 1000 1500 2000}"
SOAK_SECONDS="${SOAK_SECONDS:-600}"
mkdir -p "$OUT"
source "$ROOT/apps/perf/tools/lib.sh"

for rate in $RATES; do
  tag="stress-${rate}rps"
  run_k6 "$tag" stress.js -e RATE="$rate" || exit 1
  # Dừng leo thang khi p95 > 2 s, lỗi > 1% hoặc không phát nổi 90% tải yêu cầu.
  node -e 'const m=require(process.argv[1]).metrics;const bad=m.http_req_duration["p(95)"]>2000||m.http_req_failed.value>0.01||m.http_reqs.rate<0.9*Number(process.argv[2]);process.exit(bad?1:0)' \
    "$(cygpath -m "$OUT/$tag.json" 2>/dev/null || echo "$OUT/$tag.json")" "$rate" || { echo "Vượt ngưỡng ở $rate req/s"; break; }
done

run_k6 spike spike.js || exit 1
run_k6 soak browse.js -e VUS=50 -e HOLD="$SOAK_SECONDS" || exit 1
echo "Xong: $OUT"
