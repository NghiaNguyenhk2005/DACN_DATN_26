import sys
import time
from pathlib import Path

import numpy as np
import pandas as pd
import pytest

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import run_split  # noqa: E402
from run_forecast import H  # noqa: E402

MODELS = ["seasonal_naive", "sarima", "lightgbm"]
SARIMA_GRID = [((0, 1, 1), (0, 1, 1)), ((1, 1, 0), (0, 0, 0))]
LGB_GRID = [{"num_leaves": 4, "n_estimators": 20}, {"num_leaves": 8, "n_estimators": 20}]


def synthetic(n: int = 60, seed: int = 1) -> pd.Series:
    rng = np.random.default_rng(seed)
    t = np.arange(n)
    ly = 10 + 0.004 * t + 0.08 * np.sin(2 * np.pi * t / 12) + np.cumsum(rng.normal(0, 0.02, n))
    return pd.Series(np.exp(ly), index=pd.period_range("2018-01", periods=n, freq="M"))


def windows(origins):
    return [set(range(t, t + H)) for t in origins]


def test_khuc_khong_chong_nhau():
    sp = run_split.make_split(158, 24, 24)
    train = set(range(0, sp.train_end))
    val = set(range(sp.train_end, sp.test_start))
    test = set(range(sp.test_start, sp.n))
    assert not (train & val) and not (val & test) and not (train & test)
    assert train | val | test == set(range(sp.n))
    assert set().union(*windows(sp.val_origins)) == val
    assert set().union(*windows(sp.test_origins)) == test
    assert not set(sp.val_origins) & set(sp.test_origins)
    assert len(sp.val_origins) == 8 and len(sp.test_origins) == 8 and sp.train_end == 110


def test_chia_sai_bao_loi():
    with pytest.raises(ValueError):
        run_split.make_split(158, 25, 24)
    with pytest.raises(ValueError):
        run_split.make_split(100, 24, 24, min_train=72)


def test_chon_khong_dung_origin_test(monkeypatch):
    y = synthetic()
    sp = run_split.make_split(len(y), 12, 12, min_train=24)
    seen = []
    for name in ("fc_seasonal_naive", "fc_sarima", "fc_lightgbm"):
        orig = getattr(run_split, name)

        def spy(train, h, _orig=orig, **kw):
            seen.append(len(train))
            return _orig(train, h, **kw)
        monkeypatch.setattr(run_split, name, spy)
    sel = run_split.select(y, sp, MODELS, SARIMA_GRID, LGB_GRID)
    assert seen and set(seen) == set(sp.val_origins)
    assert max(seen) + H <= sp.test_start
    test_labels = {str(y.index[t - 1]) for t in sp.test_origins}
    assert not test_labels & set(sel["val_origins"])
    for recs in sel["val_recs"].values():
        assert all(r["t"] in sp.val_origins for r in recs)


def test_doi_khuc_test_khong_doi_lua_chon():
    y = synthetic()
    sp = run_split.make_split(len(y), 12, 12, min_train=24)
    y2 = y.copy()
    y2.iloc[sp.test_start:] *= 5.0
    a = run_split.select(y, sp, MODELS, SARIMA_GRID, LGB_GRID)
    b = run_split.select(y2, sp, MODELS, SARIMA_GRID, LGB_GRID)
    assert a["configs"] == b["configs"] and a["chosen"] == b["chosen"]
    assert {m: s["mape"] for m, s in a["val_stats"].items()} == {m: s["mape"] for m, s in b["val_stats"].items()}


def test_chay_nhanh_tong_hop_va_tai_lap():
    y = synthetic()
    sp = run_split.make_split(len(y), 12, 12, min_train=24)
    t0 = time.time()
    r1 = run_split.run_series(y, sp, MODELS, SARIMA_GRID, LGB_GRID)
    assert time.time() - t0 < 60
    assert r1["chosen"] in MODELS
    assert set(r1["test_stats"]) == set(MODELS)
    for st in r1["test_stats"].values():
        assert np.isfinite(st["mape"]) and st["n_forecasts"] == 12 and st["n_origins"] == 4
    r2 = run_split.run_series(y, sp, MODELS, SARIMA_GRID, LGB_GRID)
    assert r1["configs"] == r2["configs"] and r1["chosen"] == r2["chosen"]
    assert {m: s["mape"] for m, s in r1["test_stats"].items()} == {m: s["mape"] for m, s in r2["test_stats"].items()}
