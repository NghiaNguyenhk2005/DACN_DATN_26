"""Đo dịch vụ nhúng: thời gian nạp mô hình, RAM, latency và throughput theo batch size và số request đồng thời.

Chạy từ apps/ai (cần psutil): python bench.py --out ket-qua.json [--eval]; --eval chạy thêm bộ đánh giá của API.
"""

import argparse
import json
import os
import platform
import statistics
import subprocess
import sys
import threading
import time
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import psutil

PORT = 8100
TOKEN = "bench-token"
BASE = f"http://127.0.0.1:{PORT}"
QUERIES = [
    "dâu tây Đà Lạt", "rau ăn salad", "đồ uống buổi sáng", "quà biếu cho người lớn tuổi",
    "nấm nấu lẩu", "củ quả hầm canh", "trái cây giàu vitamin C", "cà phê rang xay nguyên chất",
]


def call(path: str, payload: dict | None = None) -> dict:
    data = None if payload is None else json.dumps(payload).encode()
    headers = {"Content-Type": "application/json", "X-Internal-Token": TOKEN}
    with urllib.request.urlopen(urllib.request.Request(BASE + path, data=data, headers=headers), timeout=300) as r:
        return json.load(r)


def percentile(values: list[float], p: float) -> float:
    ordered = sorted(values)
    return ordered[min(len(ordered) - 1, max(0, round(p * len(ordered) + 0.5) - 1))]


def run_load(batch: int, concurrency: int, requests: int) -> dict:
    def one(i: int) -> float | None:
        texts = [f"{QUERIES[(i + j) % len(QUERIES)]} {i}-{j}" for j in range(batch)]
        start = time.perf_counter()
        try:
            call("/embed", {"texts": texts})
        except Exception:  # noqa: BLE001 - đếm là request lỗi
            return None
        return (time.perf_counter() - start) * 1000

    start = time.perf_counter()
    with ThreadPoolExecutor(concurrency) as pool:
        results = list(pool.map(one, range(requests)))
    elapsed = time.perf_counter() - start
    ok = [r for r in results if r is not None]
    return {
        "batchSize": batch,
        "concurrency": concurrency,
        "requests": requests,
        "errorRate": round(1 - len(ok) / requests, 4),
        "latencyMs": {
            "avg": round(statistics.mean(ok), 1),
            "p50": round(percentile(ok, 0.50), 1),
            "p95": round(percentile(ok, 0.95), 1),
            "p99": round(percentile(ok, 0.99), 1),
            "max": round(max(ok), 1),
        },
        "requestsPerSecond": round(len(ok) / elapsed, 2),
        "textsPerSecond": round(len(ok) * batch / elapsed, 2),
    }


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--out", required=True)
    ap.add_argument("--eval", action="store_true")
    args = ap.parse_args()
    sys.stdout.reconfigure(encoding="utf-8")  # console Windows mặc định cp1252
    out = Path(args.out).resolve()
    env = {**os.environ, "AI_SERVICE_TOKEN": TOKEN, "AI_EMBEDDER": "real", "HF_HUB_OFFLINE": "1"}

    log = open(out.with_suffix(".service.log"), "w", encoding="utf-8")
    started = time.perf_counter()
    server = subprocess.Popen(
        [sys.executable, "-m", "uvicorn", "app.main:app_factory", "--factory", "--host", "127.0.0.1", "--port", str(PORT)],
        env=env, stdout=log, stderr=subprocess.STDOUT,
    )
    peak = {"rss": 0}
    stop = threading.Event()

    def watch() -> None:
        proc = psutil.Process(server.pid)
        while not stop.wait(0.5):
            try:
                tree = [proc, *proc.children(recursive=True)]
                peak["rss"] = max(peak["rss"], sum(p.memory_info().rss for p in tree))
            except psutil.Error:
                return

    threading.Thread(target=watch, daemon=True).start()
    try:
        while True:
            if server.poll() is not None or time.perf_counter() - started > 600:
                raise SystemExit("Dịch vụ AI không lên, xem file .service.log")
            try:
                health = call("/health")
            except OSError:
                health = {"status": "loading"}
            if health["status"] == "error":
                raise SystemExit(f"Nạp mô hình lỗi: {health.get('error')}")
            if health["status"] == "ok":
                break
            time.sleep(1)
        load_seconds = time.perf_counter() - started
        print(f"Nạp {health['model']} xong sau {load_seconds:.1f} s", flush=True)
        call("/embed", {"texts": QUERIES})  # warm-up

        scenarios = [(1, 1, 100), (1, 4, 100), (1, 8, 120), (1, 16, 160), (16, 1, 10), (64, 1, 3)]
        results = []
        for batch, concurrency, requests in scenarios:
            row = run_load(batch, concurrency, requests)
            print(json.dumps(row), flush=True)
            results.append(row)

        report = {
            "generatedAt": time.strftime("%Y-%m-%dT%H:%M:%S%z"),
            "model": health["model"],
            "dim": health["dim"],
            "machine": {
                "cpu": platform.processor(),
                "threads": os.cpu_count(),
                "ramGB": round(psutil.virtual_memory().total / 2**30, 1),
            },
            "device": "CPU",
            "modelLoadSeconds": round(load_seconds, 1),
            "peakRssMB": round(peak["rss"] / 2**20),
            "scenarios": results,
        }
        out.write_text(json.dumps(report, indent=2) + "\n", encoding="utf-8")

        if args.eval:
            api = Path(__file__).resolve().parent.parent / "api"
            subprocess.run(
                "npx jest test/ai-eval --coverage=false",
                cwd=api, shell=True, check=False,
                env={**os.environ, "AI_SERVICE_URL": BASE, "AI_SERVICE_TOKEN": TOKEN,
                     "AI_EVAL_OUT": str(out.with_name("ai-eval-at-k.json"))},
            )
    finally:
        stop.set()
        for child in psutil.Process(server.pid).children(recursive=True) if server.poll() is None else []:
            child.kill()
        server.kill()
        log.close()


if __name__ == "__main__":
    main()
