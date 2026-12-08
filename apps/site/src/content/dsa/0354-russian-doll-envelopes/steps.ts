import { measureGrowth, type Approach, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";

export type Input = { envelopes: string };
export const example: Input = { envelopes: "3 5, 4 6, 4 2, 1 1, 6 7, 2 8" };
export const fields: InputField[] = [{ key: "envelopes", label: "envelopes as width height, split by commas", kind: "raw" }];

export const parseEnv = (s: string) => s.split(",").map((x) => x.trim()).filter(Boolean).map((x) => x.split(/[\s×x]+/).map(Number));

export function prepare(raw: Input): Prepared<Input> {
  const e = parseEnv(raw.envelopes);
  if (!e.length || e.length > 8) return { error: "Give 1 to 8 envelopes, like \"3 5, 4 6\"." };
  if (e.some((p) => p.length !== 2 || p.some((v) => !Number.isInteger(v) || v < 1 || v > 99))) return { error: "Each envelope is a width and a height, whole numbers from 1 to 99." };
  return { input: { envelopes: e.map(([w, h]) => `${w} ${h}`).join(", ") } };
}

type Ask = { ask?: { q: string; options: string[]; answer: number } };
const name = ([w, h]: number[]) => `${w}×${h}`;
const sortEnv = (e: number[][]) => [...e].sort((a, b) => a[0] - b[0] || b[1] - a[1]);
const sortMsg = (s: number[][]) => `Sort by width, and on equal widths put the taller first: ${s.map(name).join(", ")}. Now any envelope that fits inside another comes before it, and two of the same width can never chain, because the second is never taller.`;

const table: Approach<Input> = {
  id: "table",
  name: "Sort, then the best chain ending at each envelope",
  code: `function maxEnvelopes(env)
    sort env by width, taller first on equal width
    dp ← array of n, all 1  // chain ending at i
    for i ← 0 to n - 1
        for j ← 0 to i - 1
            if env[j] fits inside env[i]
                dp[i] ← max(dp[i], dp[j] + 1)
    return max of dp
`,
  run({ envelopes }, t) {
    const e = sortEnv(parseEnv(envelopes)), n = e.length, dp = Array(n).fill(1) as number[];
    const cells = e.map(name);
    const grid = (upTo: number, tones: Record<string, Tone> = {}) => ({ title: "dp: longest chain ending here", rows: [dp.map((v, k) => (k <= upTo ? v : ""))], colLabels: cells, tones });
    t.step({ title: "Sort", line: 2, array: cells, tones: {}, grid: grid(-1), vars: { n }, message: sortMsg(e) });
    let asked = 0;
    for (let i = 0; i < n; i++) {
      const fit: number[] = [];
      for (let j = 0; j < i; j++) { t.op(); if (e[j][0] < e[i][0] && e[j][1] < e[i][1]) fit.push(j); }
      const v = fit.length ? 1 + Math.max(...fit.map((j) => dp[j])) : 1;
      let ask: Ask = {};
      if (asked < 2 && fit.length >= 2) {
        asked++;
        const o = [`${v}`, `${fit.length + 1}`, `${v + 1}`].filter((x, k, a) => a.indexOf(x) === k);
        const opts = asked % 2 ? o : [...o].reverse();
        ask = { ask: { q: `${fit.map((j) => `${cells[j]} (chain ${dp[j]})`).join(", ")} fit inside ${cells[i]}. What's the longest chain ending with ${cells[i]}?`, options: opts, answer: opts.indexOf(`${v}`) } };
      }
      dp[i] = v;
      const tones: Record<number, Tone> = { [i]: "active" };
      for (let j = 0; j < i; j++) tones[j] = fit.includes(j) ? "compare" : "discard";
      const best = fit.find((j) => dp[j] + 1 === v);
      t.step({ ...ask, title: `${cells[i]}: ${v}`, line: 7, array: cells, tones, grid: grid(i, { [`0,${i}`]: "found", ...(best !== undefined ? { [`0,${best}`]: "compare" as Tone } : {}) }), vars: { i, [`dp[${i}]`]: v },
        message: fit.length ? `${fit.map((j) => cells[j]).join(", ")} fit${fit.length === 1 ? "s" : ""} inside ${cells[i]}. The best of them ends a chain of ${v - 1}, so ${cells[i]} ends one of ${v}.` : `Nothing before ${cells[i]} fits inside it: a chain of just 1.` });
    }
    const ans = Math.max(...dp), end = dp.indexOf(ans);
    t.step({ title: `Answer ${ans}`, line: 8, array: cells, tones: { [end]: "found" }, grid: grid(n - 1, { [`0,${end}`]: "found" }), vars: { answer: ans }, done: "found",
      message: `The longest chain has ${ans} envelopes, ending with ${cells[end]}. Each envelope checked every one before it: O(n²) time, O(n) space.` });
  },
};

const tails: Approach<Input> = {
  id: "tails",
  name: "Sort, then the smallest ending height for each length",
  code: `function maxEnvelopes(env)
    sort env by width, taller first on equal width
    tails ← empty list  // least end per length
    for each (w, h) in env
        // binary search for the first tail ≥ h
        k ← first index with tails[k] ≥ h
        if k = length(tails)
            tails.push(h)  // a longer chain
        else
            tails[k] ← h  // a lower ending
    return length(tails)
`,
  run({ envelopes }, t) {
    const e = sortEnv(parseEnv(envelopes)), cells = e.map(name), tl: number[] = [];
    const grid = (tones: Record<string, Tone> = {}) => ({ title: "tails: smallest last height for chains of length 1, 2, …", rows: [tl.length ? [...tl] : [""]], colLabels: tl.length ? tl.map((_, k) => `len ${k + 1}`) : [""], tones });
    t.step({ title: "Sort", line: 2, array: cells, tones: {}, grid: grid(), vars: {}, message: `${sortMsg(e)} With widths sorted, only heights matter: the answer is the longest strictly increasing run of heights, in order.` });
    let asked = 0;
    e.forEach(([, h], i) => {
      let lo = 0, hi = tl.length;
      while (lo < hi) { t.op(); const mid = (lo + hi) >> 1; if (tl[mid] >= h) hi = mid; else lo = mid + 1; }
      const k = lo, grow = k === tl.length, old = tl[k];
      let ask: Ask = {};
      if (asked < 2 && tl.length >= 2) {
        asked++;
        const right = grow ? `Add ${h} at the end` : `Replace ${old} with ${h}`;
        const wrong = grow ? `Replace ${tl[tl.length - 1]} with ${h}` : `Add ${h} at the end`;
        const o = asked % 2 ? [right, wrong] : [wrong, right];
        ask = { ask: { q: `tails is [${tl.join(", ")}] and the next height is ${h}. What happens?`, options: o, answer: o.indexOf(right) } };
      }
      if (grow) tl.push(h); else tl[k] = h;
      t.step({ ...ask, title: grow ? `${cells[i]}: length ${tl.length}` : `${cells[i]}: lower end`, line: grow ? 8 : 10, array: cells, tones: { [i]: "active" }, grid: grid({ [`0,${k}`]: "found" }), vars: { h, k },
        message: grow ? `Height ${h} is above every ending, so it extends the longest chain: now ${tl.length} long.` : `The first ending not below ${h} is ${old}, for chains of length ${k + 1}. A chain of that length can end at height ${h} instead, which leaves more room for later envelopes.` });
    });
    t.step({ title: `Answer ${tl.length}`, line: 11, array: cells, tones: {}, grid: grid(), vars: { answer: tl.length }, done: "found",
      message: `tails has ${tl.length} entries, so the longest chain has ${tl.length} envelopes. Sorting is O(n log n) and each binary search O(log n): O(n log n) in all.` });
  },
};

export const approaches = { table, tails };

export const growth = measureGrowth(
  [{ approach: table, slot: 1 }, { approach: tails, slot: 3 }],
  (n) => ({ envelopes: Array.from({ length: n }, (_, i) => `${i + 1} ${((i * 7) % n) + 1}`).join(", ") }),
  [4, 8, 16, 32, 64],
);
