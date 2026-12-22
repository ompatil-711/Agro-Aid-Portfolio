"""Train AgroAid's models from the datasets in Models/ and export them as JSON
that the React app runs in the browser (frontend/public/models/*.json).

    python ml/export_models.py                 # everything
    python ml/export_models.py crop soil       # only some

Needs: pandas, numpy, scikit-learn.
"""
import json
import re
import sys
from pathlib import Path

import numpy as np
import pandas as pd

ROOT = Path(__file__).resolve().parent.parent
MODELS = ROOT / "Models"
OUT = ROOT / "frontend" / "public" / "models"


def write(name, payload):
    OUT.mkdir(parents=True, exist_ok=True)
    path = OUT / f"{name}.json"
    path.write_text(json.dumps(payload, separators=(",", ":"), ensure_ascii=False), encoding="utf-8")
    print(f"{name}: {path.stat().st_size / 1024:.0f} KB", {k: v for k, v in payload.items() if k == "metrics"})


def tree_to_list(tree):
    """[feature, threshold, left, right] for a split, [p0, p1, ...] wrapped in {"p"} for a leaf."""
    t = tree.tree_

    def walk(i):
        if t.children_left[i] == -1:
            counts = t.value[i][0]
            return {"p": [round(float(c), 3) for c in counts / counts.sum()]}
        # Thresholds keep full float precision after rounding to 5 places.
        return [int(t.feature[i]), round(float(t.threshold[i]), 5), walk(t.children_left[i]), walk(t.children_right[i])]

    return walk(0)


def forest(X, y, trees, depth):
    from sklearn.ensemble import RandomForestClassifier
    from sklearn.metrics import accuracy_score, balanced_accuracy_score
    from sklearn.model_selection import StratifiedKFold, cross_val_predict

    model = RandomForestClassifier(trees, max_depth=depth, random_state=42, n_jobs=2)
    cv = StratifiedKFold(5, shuffle=True, random_state=42)
    held_out = cross_val_predict(model, X.values, y, cv=cv)
    model.fit(X.values, y)
    metrics = {
        "rows": len(X),
        "accuracy": round(float(accuracy_score(y, held_out)), 3),
        "balancedAccuracy": round(float(balanced_accuracy_score(y, held_out)), 3),
    }
    return model, metrics


def feature_ranges(X):
    return {c: [round(float(X[c].min()), 2), round(float(X[c].median()), 2), round(float(X[c].max()), 2)] for c in X}


def export_crop():
    d = pd.read_csv(MODELS / "CropRecommendation" / "Crop_Recommendation.csv").drop_duplicates()
    d.columns = ["nitrogen", "phosphorus", "potassium", "temperature", "humidity", "ph", "rainfall", "crop"]
    X, y = d.drop(columns="crop"), d["crop"]
    model, metrics = forest(X, y, 30, 10)
    q = d.groupby("crop").quantile([0.05, 0.5, 0.95]).round(1)
    write("crop", {
        "features": list(X.columns),
        "classes": list(model.classes_),
        "metrics": metrics,
        "ranges": feature_ranges(X),
        # 5th, 50th and 95th percentile of every reading, per crop
        "profiles": {c: {f: [float(v) for v in q.loc[c][f]] for f in X.columns} for c in model.classes_},
        "trees": [tree_to_list(t) for t in model.estimators_],
    })


def export_soil():
    d = pd.read_csv(MODELS / "Soil-Quality-Fertility-Prediction" / "Data" / "Raw Data.csv").drop_duplicates()
    d.columns = [c.lower() for c in d.columns]
    X, y = d.drop(columns="fertility"), d["fertility"]
    model, metrics = forest(X, y, 40, 8)
    write("soil", {
        "features": list(X.columns),
        "classes": ["Less fertile", "Fertile", "Highly fertile"],
        "metrics": metrics,
        "ranges": feature_ranges(X),
        "trees": [tree_to_list(t) for t in model.estimators_],
    })


def export_stress():
    """The training CSV is not in the repo, so the trained forest is read back out of the
    JavaScript that m2cgen generated from it (js/plant_stress_rf_model.js)."""
    src = (ROOT / "js" / "plant_stress_rf_model.js").read_text(encoding="utf-8")
    token = re.compile(
        r"if \(input\[(\d+)\] <= ([-\d.eE]+)\) \{|\} else \{|var\d+ = \[([^\]]+)\];|(\})"
    )
    body = src[src.index("{") + 1: src.index("return mulVectorNumber")]
    trees, stack, current = [], [], None

    def attach(node):
        nonlocal current
        if not stack:
            trees.append(node)
        else:
            stack[-1].append(node)

    for m in token.finditer(body):
        if m.group(1) is not None:
            stack.append([int(m.group(1)), round(float(m.group(2)), 5)])
        elif m.group(3) is not None:
            attach({"p": [round(float(v), 3) for v in m.group(3).split(",")]})
        elif m.group(4):
            attach(stack.pop())
    assert not stack and len(trees) == 100, len(trees)
    # Limits as reported by df.describe() in training_stress.ipynb
    ranges = {
        "soil_moisture": [10, 25.2, 40], "ambient_temperature": [18, 23.9, 30], "soil_temperature": [15, 19.9, 25],
        "humidity": [40, 54.7, 70], "light_intensity": [200, 617, 1000], "soil_ph": [5.5, 6.5, 7.5],
        "nitrogen": [10, 30.1, 50], "phosphorus": [10, 30, 50], "potassium": [10, 30.5, 50],
        "chlorophyll": [20, 34.4, 50], "electrochemical": [0, 0.98, 2],
    }
    write("stress", {
        "features": list(ranges),
        "classes": ["Healthy", "High stress", "Moderate stress"],
        "metrics": {"rows": 1200, "accuracy": 0.99},  # held-out score printed in training_stress.ipynb
        "ranges": ranges,
        "trees": trees,
    })


# Crops the source reports in units other than tonnes
UNITS = {"Coconut": "nuts", "Cotton(lint)": "bales", "Jute": "bales", "Mesta": "bales", "Sannhamp": "bales"}
RENAME = {
    "Cotton(lint)": "Cotton (lint)", "Moong(Green Gram)": "Moong (green gram)", "Arhar/Tur": "Arhar / tur",
    "Rapeseed &Mustard": "Rapeseed & mustard", "Gram": "Gram (chickpea)", "Cowpea(Lobia)": "Cowpea (lobia)",
    "Peas & beans (Pulses)": "Peas & beans", "Sannhamp": "Sunn hemp", "Soyabean": "Soybean", "Masoor": "Masoor (lentil)",
    "Moth": "Moth bean",
}
SMALL = {"And": "and", "Of": "of"}


def title(s):
    s = re.sub(r"\s+", " ", s.strip()).title()
    return " ".join(SMALL.get(w, w) for w in s.split(" "))


def export_yield():
    d = pd.read_csv(MODELS / "YieldbyProduction" / "14.csv").dropna().drop_duplicates()
    d.columns = ["state", "crop", "district", "season", "area", "production", "yld"]
    d = d[(d.yld > 0) & (d.area > 0)]
    d = d[~d.crop.str.contains(r"^other|total", case=False)]
    d["state"] = d.state.str.replace("AS  SAM", "ASSAM").map(title)
    d["district"], d["season"] = d.district.map(title), d.season.str.strip()
    d["unit"] = d.crop.map(UNITS).fillna("t")
    d["crop"] = d.crop.replace(RENAME)

    # How well does the median of past records predict records it has not seen?
    known = np.random.RandomState(42).rand(len(d)) < 0.8
    train, test = d[known], d[~known]
    guess = pd.Series(np.nan, index=test.index)
    for keys, least in ((["state", "district", "crop", "season"], 3), (["state", "crop", "season"], 1), (["crop"], 1)):
        g = train.groupby(keys).yld.agg(["median", "size"])
        g = g[g["size"] >= least]["median"].rename("m").reset_index()
        guess = guess.fillna(pd.Series(test[keys].merge(g, how="left", on=keys)["m"].values, index=test.index))
    error = ((guess - test.yld).abs() / test.yld).median()

    crops, seasons = sorted(d.crop.unique()), ["Kharif", "Rabi", "Summer", "Autumn", "Winter", "Whole Year"]
    ci, si = {c: i for i, c in enumerate(crops)}, {s: i for i, s in enumerate(seasons)}
    num = lambda v: float(f"{v:.3g}") if v < 1000 else round(float(v))

    def table(frame):
        g = frame.groupby(["crop", "season"]).yld.quantile([0.25, 0.5, 0.75]).unstack()
        n = frame.groupby(["crop", "season"]).size()
        return [[ci[c], si[s], int(n[(c, s)]), num(r[0.25]), num(r[0.5]), num(r[0.75])] for (c, s), r in g.iterrows()]

    states = {}
    for state, sd in d.groupby("state"):
        states[state] = {"all": table(sd), "districts": {k: table(dd) for k, dd in sd.groupby("district")}}
    units = d.drop_duplicates("crop").set_index("crop").unit
    metrics = {"rows": len(d), "medianError": round(float(error), 3), "districts": int(d.groupby(["state", "district"]).ngroups)}
    write("yield", {
        "crops": crops, "units": [units[c] for c in crops], "seasons": seasons, "metrics": metrics,
        "india": table(d), "states": states,
    })

    # Small file for the home page chart: area-weighted yield of large growers
    home = {}
    for crop in ("Wheat", "Rice", "Maize", "Potato"):
        g = d[d.crop == crop].groupby("state")[["area", "production"]].sum()
        g = g[g.area >= g.area.sum() * 0.02]
        y = (g.production / g.area).round(2).sort_values(ascending=False).head(8)
        home[crop] = [[s, float(v)] for s, v in y.items()]
    write("home", {"yields": home})


def export_whatif():
    d = pd.read_csv(MODELS / "YieldPrediction" / "crop_yield.csv",
                    usecols=["Rainfall_mm", "Temperature_Celsius", "Fertilizer_Used", "Irrigation_Used",
                             "Days_to_Harvest", "Yield_tons_per_hectare"])
    # Crop, soil and weather are left out: in this dataset they change the yield by under 0.01 t/ha.
    A = np.column_stack([np.ones(len(d)), d.drop(columns="Yield_tons_per_hectare").astype(float)])
    y = d.Yield_tons_per_hectare.values
    known = np.random.RandomState(42).rand(len(d)) < 0.8
    w, *_ = np.linalg.lstsq(A[known], y[known], rcond=None)
    left = y[~known] - A[~known] @ w
    r2 = 1 - (left ** 2).sum() / ((y[~known] - y[~known].mean()) ** 2).sum()
    write("whatif", {
        "features": ["rainfall", "temperature", "fertilizer", "irrigation", "days"],
        "intercept": round(float(w[0]), 5), "weights": [round(float(v), 6) for v in w[1:]],
        "metrics": {"rows": len(d), "r2": round(float(r2), 3), "typicalError": round(float(np.sqrt((left ** 2).mean())), 2)},
    })


JOBS = {"crop": export_crop, "soil": export_soil, "stress": export_stress, "yield": export_yield, "whatif": export_whatif}

if __name__ == "__main__":
    for name in sys.argv[1:] or JOBS:
        JOBS[name]()
    # The home page quotes these figures, so they come from the exports, never typed by hand.
    metrics = {}
    for name in JOBS:
        path = OUT / f"{name}.json"
        if path.exists():
            metrics[name] = json.loads(path.read_text(encoding="utf-8"))["metrics"]
    home = json.loads((OUT / "home.json").read_text(encoding="utf-8"))
    write("home", {"yields": home["yields"], "models": metrics})
