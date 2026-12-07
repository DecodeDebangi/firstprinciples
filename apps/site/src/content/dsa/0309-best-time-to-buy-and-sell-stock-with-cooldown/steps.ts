import { measureGrowth, type Approach, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";

export type Input = { prices: number[] };

export const example: Input = { prices: [2, 5, 1, 4, 6, 3, 7] };

export const fields: InputField[] = [{ key: "prices", label: "price each day", kind: "numbers" }];

export function prepare(raw: Input): Prepared<Input> {
  if (!raw.prices.length || raw.prices.length > 9) return { error: "Use 1 to 9 days so the animation fits." };
  if (raw.prices.some((x) => !Number.isInteger(x) || x < 0 || x > 99)) return { error: "Prices are whole numbers from 0 to 99." };
  return { input: raw };
}

type Ask = { ask?: { q: string; options: string[]; answer: number } };

const pairs: Approach<Input> = {
  id: "pairs",
  name: "Best profit by each day",
  code: `function maxProfit(p)  // p: the prices
    n ← length(p)
    f ← array of n, all 0  // best by day j
    for j ← 1 to n - 1
        f[j] ← f[j - 1]  // don't sell on day j
        for i ← 0 to j - 1  // buy on i, sell on j
            before ← f[i - 2] if i ≥ 2 else 0
            f[j] ← max(f[j], before + p[j] - p[i])
    return f[n - 1]
`,
  run({ prices: p }, t) {
    const n = p.length, f = Array(n).fill(0);
    const panel = (j: number, tones: Record<string, Tone> = {}) => ({ title: "f[j]: best profit by day j, holding nothing", rows: [f.map((v, k) => (k <= j ? v : ""))], colLabels: f.map((_, k) => k), tones });
    t.step({ title: "f[0] = 0", line: 3, array: p, grid: panel(0, { "0,0": "found" }), vars: {},
      message: "After selling you must rest a day before buying again. So a trade bought on day i can only follow a sale on day i - 2 or earlier: the profit before it is f[i - 2]." });
    for (let j = 1; j < n; j++) {
      let bi = -1;
      f[j] = f[j - 1];
      for (let i = 0; i < j; i++) { t.op(); const v = (i >= 2 ? f[i - 2] : 0) + p[j] - p[i]; if (v > f[j]) { f[j] = v; bi = i; } }
      const before = bi >= 2 ? f[bi - 2] : 0;
      t.step({ title: `f[${j}] = ${f[j]}`, line: 8, array: p, pointers: { j }, tones: { [j]: "active", ...(bi >= 0 ? { [bi]: "compare" } : {}) }, grid: panel(j, { [`0,${j}`]: "found", ...(bi >= 2 ? { [`0,${bi - 2}`]: "compare" } : {}) }), vars: { j, "f[j]": f[j] },
        message: bi >= 0 ? `Best for day ${j}: buy on day ${bi} at ${p[bi]} (after ${bi >= 2 ? `f[${bi - 2}] = ${before}` : "no earlier trades"}), sell at ${p[j]}: ${before} + ${p[j] - p[bi]} = ${f[j]}.` : `No trade ending on day ${j} does better: keep ${f[j]}.` });
    }
    t.step({ title: `Answer ${f[n - 1]}`, line: 9, array: p, grid: panel(n - 1, { [`0,${n - 1}`]: "found" }), vars: { answer: f[n - 1] }, done: "found",
      message: `The best profit is ${f[n - 1]}. Each sell day tried every buy day: O(n²).` });
  },
};

const states: Approach<Input> = {
  id: "states",
  name: "Hold, just sold, or resting",
  code: `function maxProfit(p)  // p: the prices
    hold ← -p[0], sold ← -∞, rest ← 0
    for i ← 1 to length(p) - 1
        prevSold ← sold
        sold ← hold + p[i]  // sell today
        hold ← max(hold, rest - p[i])  // or buy
        rest ← max(rest, prevSold)  // free to buy
    return max(sold, rest)
`,
  run({ prices: p }, t) {
    let hold = -p[0], sold = -Infinity, rest = 0, asked = 0;
    const show = (x: number) => (x === -Infinity ? "-∞" : x);
    t.step({ title: "Day 0", line: 2, array: p, pointers: { i: 0 }, tones: { 0: "active" }, vars: { hold, sold: show(sold), rest },
      message: `Three states at the end of a day: hold (own a share), sold (sold today, so tomorrow is a rest day) and rest (no share, free to buy). Each holds the best profit for that state. Day 0: buying gives hold = ${hold}.` });
    for (let i = 1; i < p.length; i++) {
      t.op();
      const [h0, s0, r0] = [hold, sold, rest];
      sold = h0 + p[i];
      hold = Math.max(h0, r0 - p[i]);
      rest = Math.max(r0, s0);
      let ask: Ask = {};
      if (asked < 3 && i > 1) { asked++; const o = [`${hold}`, `${Math.max(h0, (s0 === -Infinity ? r0 : Math.max(r0, s0)) - p[i]) === hold ? h0 - 1 : Math.max(h0, Math.max(r0, s0) - p[i])}`]; if (o[0] !== o[1]) { const opts = asked % 2 ? o : [...o].reverse(); ask = { ask: { q: `Day ${i}, price ${p[i]}. hold is ${h0}, rest is ${r0}, sold is ${show(s0)}. Buying is only allowed from rest. What is hold now?`, options: opts, answer: opts.indexOf(o[0]) } }; } }
      t.step({ ...ask, title: `Day ${i}: ${hold} / ${sold} / ${rest}`, line: 7, array: p, pointers: { i }, tones: { [i]: "active" }, vars: { hold, sold, rest },
        message: `Sell today: ${h0} + ${p[i]} = ${sold}. Buy today (only from rest): ${r0} - ${p[i]} = ${r0 - p[i]}, so hold = max(${h0}, ${r0 - p[i]}) = ${hold}. Rest: yesterday's rest or yesterday's sale, ${rest}.` });
    }
    const ans = Math.max(sold, rest);
    t.step({ title: `Answer ${ans}`, line: 8, array: p, vars: { answer: ans }, done: "found",
      message: `End without a share: max(sold ${show(sold)}, rest ${rest}) = ${ans}. One pass: O(n) time, O(1) space.` });
  },
};

export const approaches = { pairs, states };

export const growth = measureGrowth(
  [{ approach: pairs, slot: 1 }, { approach: states, slot: 3 }],
  (n) => ({ prices: Array.from({ length: n }, (_, i) => (i * 7) % 11) }),
  [8, 16, 32, 64, 128],
);
