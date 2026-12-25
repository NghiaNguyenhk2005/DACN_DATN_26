#!/usr/bin/env bash
# Đo browse ở nhiều mức VU (mỗi mức RUNS lượt) và oversell RUNS lượt, mỗi lượt một API mới; tồn kho trên PostgreSQL.
# Cần: pnpm db:up + pnpm db:migrate, API đã build (apps/api/dist), k6 trên PATH. Chạy từ gốc repo:
#   bash apps/perf/tools/run-levels.sh [thư mục kết quả thô]   (mặc định apps/perf/results/<thời điểm>)
set -u
ROOT="$(cd "$(dirname "$0")/../../.." && pwd)"
OUT="${1:-$ROOT/apps/perf/results/$(date +%Y%m%d-%H%M%S)}"
LEVELS="${LEVELS:-25 50 100 200}"
RUNS="${RUNS:-3}"
RUN_FROM="${RUN_FROM:-1}"   # chạy lại riêng lượt hỏng: RUN_FROM=1 RUNS=1 LEVELS=25 SKIP_OVERSELL=1
ROUNDS="${ROUNDS:-50}"
mkdir -p "$OUT"

source "$ROOT/apps/perf/tools/lib.sh"

for vus in $LEVELS; do
  for run in $(seq "$RUN_FROM" "$RUNS"); do
    run_k6 "browse-${vus}vu-r${run}" browse.js -e VUS="$vus" || exit 1
  done
done

[ -n "${SKIP_OVERSELL:-}" ] && { echo "Xong: $OUT"; exit 0; }
for run in $(seq "$RUN_FROM" "$RUNS"); do
  tag="oversell-r${run}"
  echo "== $tag $(date +%T)"
  start_api 50 "$tag" || exit 1
  pg_reset
  k6 run --quiet -e BASE_URL="$BASE_URL" -e BUYERS=50 -e ROUNDS="$ROUNDS" --summary-export "$OUT/$tag.json" "$ROOT/apps/perf/scenarios/oversell.js" > "$OUT/$tag.txt" 2>&1
  echo "k6 exit $?" >> "$OUT/$tag.txt"
  pg_top "$OUT/$tag.pg.tsv"
  stop_api || exit 1
done
echo "Xong: $OUT"
