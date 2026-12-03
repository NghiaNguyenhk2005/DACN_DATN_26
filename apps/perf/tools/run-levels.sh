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
DB_URL="${DATABASE_URL:-postgresql://farmery:farmery@localhost:5433/farmery}"
mkdir -p "$OUT"

start_api() {
  if curl -sf http://localhost:4000/api/health > /dev/null; then echo "Cổng 4000 đang có API khác" >&2; return 1; fi
  (cd "$ROOT/apps/api" && exec env RATE_LIMIT_ENABLED=false VALIDATE_RESPONSES=false DEMO_MODE=true STORAGE=memory     INVENTORY_STORAGE=prisma DATABASE_URL="$DB_URL" LOADTEST_BUYERS="${1:-0}" node dist/main.js > "$OUT/api-$2.log" 2>&1) &
  for _ in $(seq 1 60); do curl -sf http://localhost:4000/api/health > /dev/null && return 0; sleep 1; done
  echo "API không lên" >&2; return 1
}
# Tắt API theo cổng 4000 (pid của Git Bash không phải pid Windows).
stop_api() {
  if command -v powershell.exe > /dev/null; then
    powershell.exe -NoProfile -Command "Get-NetTCPConnection -LocalPort 4000 -State Listen -ErrorAction SilentlyContinue | ForEach-Object { Stop-Process -Id \$_.OwningProcess -Force }"
  else
    fuser -k 4000/tcp > /dev/null 2>&1 || true
  fi
  for _ in $(seq 1 20); do curl -sf http://localhost:4000/api/health > /dev/null || return 0; sleep 1; done
  echo "Không tắt được API" >&2; return 1
}
pg_reset() { docker exec farmery-db psql -U farmery -d farmery -qc "select pg_stat_statements_reset();" > /dev/null; }
pg_top() {
  docker exec farmery-db psql -U farmery -d farmery -At -F $'\t' -c \
    "select calls, round(mean_exec_time::numeric,2), round(total_exec_time::numeric,1), left(regexp_replace(query,'\s+',' ','g'),160) from pg_stat_statements order by total_exec_time desc limit 5;" > "$1"
}

for vus in $LEVELS; do
  for run in $(seq "$RUN_FROM" "$RUNS"); do
    tag="browse-${vus}vu-r${run}"
    echo "== $tag $(date +%T)"
    start_api 0 "$tag" || exit 1
    pg_reset
    k6 run --quiet -e VUS="$vus" --summary-export "$OUT/$tag.json" "$ROOT/apps/perf/scenarios/browse.js" > "$OUT/$tag.txt" 2>&1
    echo "k6 exit $?" >> "$OUT/$tag.txt"
    pg_top "$OUT/$tag.pg.tsv"
    stop_api || exit 1
  done
done

[ -n "${SKIP_OVERSELL:-}" ] && { echo "Xong: $OUT"; exit 0; }
for run in $(seq "$RUN_FROM" "$RUNS"); do
  tag="oversell-r${run}"
  echo "== $tag $(date +%T)"
  start_api 50 "$tag" || exit 1
  pg_reset
  k6 run --quiet -e BUYERS=50 -e ROUNDS="$ROUNDS" --summary-export "$OUT/$tag.json" "$ROOT/apps/perf/scenarios/oversell.js" > "$OUT/$tag.txt" 2>&1
  echo "k6 exit $?" >> "$OUT/$tag.txt"
  pg_top "$OUT/$tag.pg.tsv"
  stop_api || exit 1
done
echo "Xong: $OUT"
