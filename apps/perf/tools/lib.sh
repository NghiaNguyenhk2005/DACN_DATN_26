# Hàm dùng chung cho run-levels.sh và run-stress.sh: bật/tắt API chế độ đo, theo dõi CPU/RAM, chạy một bài k6.
DB_URL="${DATABASE_URL:-postgresql://farmery:farmery@localhost:5433/farmery}"
API_PORT="${API_PORT:-4000}"
# STORAGE=prisma: cả giỏ, đơn, danh mục đều trên PostgreSQL; memory: chỉ tồn kho (cách đo cũ).
API_STORAGE="${STORAGE:-memory}"
PG_CONTAINER="${PG_CONTAINER:-$(docker compose --project-directory "$ROOT" ps -q db)}"
export BASE_URL="http://localhost:$API_PORT"
HEALTH="$BASE_URL/api/health"

start_api() {
  if curl -sf "$HEALTH" > /dev/null; then echo "Cổng $API_PORT đang có API khác" >&2; return 1; fi
  (cd "$ROOT/apps/api" && exec env PORT="$API_PORT" RATE_LIMIT_ENABLED=false VALIDATE_RESPONSES=false DEMO_MODE=true STORAGE="$API_STORAGE" \
    INVENTORY_STORAGE=prisma DATABASE_URL="$DB_URL" LOADTEST_BUYERS="${1:-0}" node dist/main.js > "$OUT/api-$2.log" 2>&1) &
  for _ in $(seq 1 60); do curl -sf "$HEALTH" > /dev/null && return 0; sleep 1; done
  echo "API không lên" >&2; return 1
}
# Tắt API theo cổng đang đo (pid của Git Bash không phải pid Windows).
stop_api() {
  if command -v powershell.exe > /dev/null; then
    powershell.exe -NoProfile -Command "Get-NetTCPConnection -LocalPort $API_PORT -State Listen -ErrorAction SilentlyContinue | ForEach-Object { Stop-Process -Id \$_.OwningProcess -Force }"
  else
    fuser -k "$API_PORT/tcp" > /dev/null 2>&1 || true
  fi
  for _ in $(seq 1 20); do curl -sf "$HEALTH" > /dev/null || return 0; sleep 1; done
  echo "Không tắt được API" >&2; return 1
}
pg_reset() { docker exec "$PG_CONTAINER" psql -U farmery -d farmery -qc "select pg_stat_statements_reset();" > /dev/null; }
pg_top() {
  docker exec "$PG_CONTAINER" psql -U farmery -d farmery -At -F $'\t' -c \
    "select calls, round(mean_exec_time::numeric,2), round(total_exec_time::numeric,1), left(regexp_replace(query,'\s+',' ','g'),160) from pg_stat_statements order by total_exec_time desc limit 5;" > "$1"
}
# Theo dõi CPU/RAM của API (chỉ Windows); tự thoát khi API tắt.
start_monitor() {
  command -v powershell.exe > /dev/null || return 0
  powershell.exe -NoProfile -ExecutionPolicy Bypass -File "$(cygpath -w "$ROOT/apps/perf/tools/monitor.ps1")" -Out "$(cygpath -w "$1")" -Port "$API_PORT" > /dev/null 2>&1 &
}
# run_k6 <tag> <file kịch bản> [tham số k6...]
run_k6() {
  local tag="$1" script="$2"
  shift 2
  echo "== $tag $(date +%T)"
  start_api 0 "$tag" || return 1
  pg_reset
  start_monitor "$OUT/$tag.res.csv"
  k6 run --quiet -e BASE_URL="$BASE_URL" "$@" --summary-export "$OUT/$tag.json" "$ROOT/apps/perf/scenarios/$script" > "$OUT/$tag.txt" 2>&1
  echo "k6 exit $?" >> "$OUT/$tag.txt"
  pg_top "$OUT/$tag.pg.tsv"
  stop_api
}
