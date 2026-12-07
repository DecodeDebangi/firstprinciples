import { measureGrowth, type Approach, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";

export type Input = { k: number; prices: number[] };

export const example: Input = { k: 2, prices: [4, 1, 5, 3, 6, 2, 4] };

export const fields: InputField[] = [
  { key: "k", label: "most trades k", kind: "number" },
  { key: "prices", label: "price each day", kind: "numbers" },
];

export function prepare(raw: Input): Prepared<Input> {
  if (!raw.prices.length || raw.prices.length > 8) return { error: "Use 1 to 8 days so the animation fits." };
  if (raw.prices.some((x) => !Number.isInteger(x) || x < 0 || x > 99)) return { error: "Prices are whole numbers from 0 to 99." };
  if (!Number.isInteger(raw.k) || raw.k < 1 || raw.k > 3) return { error: "Use k from 1 to 3 so the table fits." };
  return { input: raw };
}

type Ask = { ask?: { q: string; options: string[]; answer: number } };
type T = Parameters<Approach<Input>["run"]>[1];

const tableOf = (f: number[][], filled: (t: number, j: number) => boolean, tones: Record<string, Tone>) =>
  ({ title: "f[t][j]: best with at most t trades by day j", rows: f.map((r, t) => r.map((v, j) => (filled(t, j) ? v : ""))), rowLabels: f.map((_, t) => `t=${t}`), colLabels: f[0].map((_, j) => j), tones });

export const pairsCode = (sig: string) => `function maxProfit(${sig})  // p: the prices
    n ← length(p)
    // f[t][j]: best with ≤ t trades by day j
    f ← k + 1 rows of n zeros
    for t ← 1 to k
        for j ← 1 to n - 1
            f[t][j] ← f[t][j - 1]  // no sale on j
            for i ← 0 to j - 1  // buy i, sell j
                gain ← f[t - 1][i] + p[j] - p[i]
                f[t][j] ← max(f[t][j], gain)
    return f[k][n - 1]
`;

export function pairsRun(k: number, p: number[], t: T) {
  const n = p.length, f = Array.from({ length: k + 1 }, () => Array(n).fill(0));
  let at = [1, 0];
  const filled = (r: number, j: number) => r === 0 || j === 0 || r < at[0] || (r === at[0] && j <= at[1]);
  t.step({ title: "Row 0 and day 0", line: 4, array: p, grid: tableOf(f, filled, {}), vars: { k },
    message: `f[t][j] is the best profit using at most t trades by day j, holding nothing. With 0 trades, or on day 0, it's 0. A trade ending on day j was bought on some day i, after the best with one trade fewer: f[t - 1][i] + p[j] - p[i].` });
  for (let r = 1; r <= k; r++) {
    for (let j = 1; j < n; j++) {
      let bi = -1;
      f[r][j] = f[r][j - 1];
      for (let i = 0; i < j; i++) { t.op(); const g = f[r - 1][i] + p[j] - p[i]; if (g > f[r][j]) { f[r][j] = g; bi = i; } }
      at = [r, j];
      t.step({ title: `f[${r}][${j}] = ${f[r][j]}`, line: 10, array: p, pointers: { j }, tones: { [j]: "active", ...(bi >= 0 ? { [bi]: "compare" } : {}) }, grid: tableOf(f, filled, { [`${r},${j}`]: "found", ...(bi >= 0 ? { [`${r - 1},${bi}`]: "compare" } : { [`${r},${j - 1}`]: "compare" }) }), vars: { t: r, j },
        message: bi >= 0 ? `${r} trade${r === 1 ? "" : "s"} by day ${j}: buy on day ${bi} at ${p[bi]} after f[${r - 1}][${bi}] = ${f[r - 1][bi]}, sell at ${p[j]}: ${f[r][j]}. (All ${j} buy days were tried.)` : `No trade ending on day ${j} beats f[${r}][${j - 1}] = ${f[r][j]}. (All ${j} buy days were tried.)` });
    }
  }
  t.step({ title: `Answer ${f[k][n - 1]}`, line: 11, array: p, grid: tableOf(f, () => true, { [`${k},${n - 1}`]: "found" }), vars: { answer: f[k][n - 1] }, done: "found",
    message: `The best with at most ${k} trade${k === 1 ? "" : "s"} is ${f[k][n - 1]}. k rows of n days, each trying every buy day: O(k · n²).` });
}

export const runningCode = (sig: string) => `function maxProfit(${sig})  // p: the prices
    n ← length(p)
    f ← k + 1 rows of n zeros
    for t ← 1 to k
        buy ← -p[0]  // best f[t - 1][i] - p[i]
        for j ← 1 to n - 1
            f[t][j] ← max(f[t][j - 1], buy + p[j])
            buy ← max(buy, f[t - 1][j] - p[j])
    return f[k][n - 1]
`;

export function runningRun(k: number, p: number[], t: T) {
  const n = p.length, f = Array.from({ length: k + 1 }, () => Array(n).fill(0));
  let at = [1, 0], asked = 0;
  const filled = (r: number, j: number) => r === 0 || j === 0 || r < at[0] || (r === at[0] && j <= at[1]);
  t.step({ title: "Row 0 and day 0", line: 3, array: p, grid: tableOf(f, filled, {}), vars: { k },
    message: "Selling on day j after buying on day i gives f[t - 1][i] - p[i] + p[j]. Only the best f[t - 1][i] - p[i] over earlier days matters, so keep it as a running number, buy, instead of trying every i." });
  for (let r = 1; r <= k; r++) {
    let buy = -p[0];
    for (let j = 1; j < n; j++) {
      t.op();
      const keep = f[r][j - 1], sell = buy + p[j];
      f[r][j] = Math.max(keep, sell);
      let ask: Ask = {};
      if (asked < 3 && sell !== keep && j > 1) { asked++; const right = `${f[r][j]}`, wrong = `${Math.min(keep, sell)}`; const opts = asked % 2 ? [right, wrong] : [wrong, right]; ask = { ask: { q: `t = ${r}, day ${j}: no sale keeps ${keep}; selling at ${p[j]} gives ${buy} + ${p[j]} = ${sell}. What is f[${r}][${j}]?`, options: opts, answer: opts.indexOf(right) } }; }
      const b0 = buy;
      buy = Math.max(buy, f[r - 1][j] - p[j]);
      at = [r, j];
      t.step({ ...ask, title: `f[${r}][${j}] = ${f[r][j]}`, key: sell > keep, line: 8, array: p, pointers: { j }, tones: { [j]: sell > keep ? "found" : "active" }, grid: tableOf(f, filled, { [`${r},${j}`]: "found", [`${r - 1},${j}`]: "compare" }), vars: { t: r, j, buy },
        message: `Sell on day ${j}: ${b0} + ${p[j]} = ${sell}; no sale: ${keep}. f[${r}][${j}] = ${f[r][j]}. Then buying on day ${j} would leave f[${r - 1}][${j}] - ${p[j]} = ${f[r - 1][j] - p[j]}${buy > b0 ? `, a better buy: ${buy}` : `; buy stays ${buy}`}.` });
    }
  }
  t.step({ title: `Answer ${f[k][n - 1]}`, line: 9, array: p, grid: tableOf(f, () => true, { [`${k},${n - 1}`]: "found" }), vars: { answer: f[k][n - 1] }, done: "found",
    message: `The best with at most ${k} trade${k === 1 ? "" : "s"} is ${f[k][n - 1]}. One pass per trade count: O(k · n).` });
}

const pairs: Approach<Input> = { id: "pairs", name: "Every buy day", code: pairsCode("k, p"), run: ({ k, prices }, t) => pairsRun(k, prices, t) };
const running: Approach<Input> = { id: "running", name: "Running best buy", code: runningCode("k, p"), run: ({ k, prices }, t) => runningRun(k, prices, t) };

export const approaches = { pairs, running };

export const growth = measureGrowth(
  [{ approach: pairs, slot: 1 }, { approach: running, slot: 3 }],
  (n) => ({ k: 2, prices: Array.from({ length: n }, (_, i) => (i * 7) % 11) }),
  [8, 16, 32, 64, 128],
);
