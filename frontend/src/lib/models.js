import { useEffect, useState } from 'react';

const cache = new Map();

function load(name) {
  if (!cache.has(name)) {
    const request = fetch(`/models/${name}.json`).then((res) => {
      if (!res.ok) throw new Error(`Could not load ${name}.json (${res.status})`);
      return res.json();
    });
    request.catch(() => cache.delete(name)); // let a retry fetch it again
    cache.set(name, request);
  }
  return cache.get(name);
}

/** Loads one of the files written by ml/export_models.py. */
export function useModel(name) {
  const [state, setState] = useState({ data: null, error: null });
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let live = true;
    load(name).then(
      (data) => live && setState({ data, error: null }),
      (error) => live && setState({ data: null, error }),
    );
    return () => { live = false; };
  }, [name, attempt]);
  return { ...state, retry: () => setAttempt((n) => n + 1) };
}

/** Averages the trees' votes. Returns classes sorted by probability. */
export function predict(model, values) {
  const x = model.features.map((f) => values[f]);
  const totals = model.classes.map(() => 0);
  for (const tree of model.trees) {
    let node = tree;
    while (!node.p) node = x[node[0]] <= node[1] ? node[2] : node[3];
    node.p.forEach((p, i) => { totals[i] += p; });
  }
  return model.classes
    .map((label, i) => ({ label, p: totals[i] / model.trees.length }))
    .sort((a, b) => b.p - a.p);
}

/**
 * Tries every value of each listed reading, one at a time, and returns the single
 * change that most raises the probability of `target`. Null when nothing helps much.
 */
export function bestSingleChange(model, values, target, features) {
  const chance = (v) => predict(model, v).find((c) => c.label === target).p;
  const now = chance(values);
  let best = null;
  for (const f of features) {
    const [min, , max] = model.ranges[f];
    for (let i = 0; i <= 30; i += 1) {
      const to = min + ((max - min) * i) / 30;
      const p = chance({ ...values, [f]: to });
      const move = Math.abs(to - values[f]) / (max - min);
      // On a tie, prefer the smaller change
      if (p > now + 0.15 && (!best || p > best.p + 0.02 || (p > best.p - 0.02 && move < best.move))) {
        best = { feature: f, to, p, move };
      }
    }
  }
  return best;
}

/** Turns text inputs into numbers and explains the first problem with each. */
export function readForm(fields, form) {
  const values = {};
  const errors = {};
  for (const { id, label, min, max } of fields) {
    const n = form[id] === '' ? NaN : Number(form[id]);
    if (!Number.isFinite(n)) errors[id] = `Enter a number for ${label.split(' (')[0]}.`;
    else if (n < min || n > max) errors[id] = `Use a value from ${min} to ${max}.`;
    values[id] = n;
  }
  return { values, errors, ok: Object.keys(errors).length === 0 };
}
