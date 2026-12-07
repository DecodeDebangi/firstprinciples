import { measureGrowth, type Approach, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";

export type Input = { prices: number[]; fee: number };

export const example: Input = { prices: [2, 6, 5, 4, 9, 3, 8], fee: 2 };

export const fields: InputField[] = [
  { key: "prices", label: "price each day", kind: "numbers" },
  { key: "fee", label: "fee per trade", kind: "number" },
];

export function prepare(raw: Input): Prepared<Input> {
  if (!raw.prices.length || raw.prices.length > 9) return { error: "Use 1 to 9 days so the animation fits." };
  if (raw.prices.some((x) => !Number.isInteger(x) || x < 1 || x > 99)) return { error: "Prices are whole numbers from 1 to 99." };
  if (!Number.isInteger(raw.fee) || raw.fee < 0 || raw.fee > 50) return { error: "The fee is a whole number from 0 to 50." };
  return { input: raw };
}

type Ask = { ask?: { q: string; options: string[]; answer: number } };

const pairs: Approach<Input> = {
  id: "pairs",
  name: "Best profit by each day",
  code: `function maxProfit(p, fee)  // p: the prices
    n ← length(p)
    f ← array of n, all 0  // best by day j
    for j ← 1 to n - 1
        f[j] ← f[j - 1]  // don't sell on day j
        for i ← 0 to j - 1  // buy on i, sell on j
            gain ← p[j] - p[i] - fee
            f[j] ← max(f[j], f[i] + gain)
    return f[n - 1]
`,
  run({ prices: p, fee }, t) {
    const n = p.length, f = Array(n).fill(0);
    const panel = (j: number, tones: Record<string, Tone> = {}) => ({ title: "f[j]: best profit by day j, holding nothing", rows: [f.map((v, k) => (k <= j ? v : ""))], colLabels: f.map((_, k) => k), tones });
    t.step({ title: "f[0] = 0", line: 3, array: p, grid: panel(0, { "0,0": "found" }), vars: { fee },
      message: `Every completed trade costs a fee of ${fee}. f[j] is the best profit by day j with nothing held: either no sale on day j, or a trade bought on some day i and sold on j, earning p[j] - p[i] - ${fee}.` });
    for (let j = 1; j < n; j++) {
      let bi = -1;
      f[j] = f[j - 1];
      for (let i = 0; i < j; i++) { t.op(); const v = f[i] + p[j] - p[i] - fee; if (v > f[j]) { f[j] = v; bi = i; } }
      t.step({ title: `f[${j}] = ${f[j]}`, line: 8, array: p, pointers: { j }, tones: { [j]: "active", ...(bi >= 0 ? { [bi]: "compare" } : {}) }, grid: panel(j, { [`0,${j}`]: "found", ...(bi >= 0 ? { [`0,${bi}`]: "compare" } : {}) }), vars: { j, "f[j]": f[j] },
        message: bi >= 0 ? `Best for day ${j}: buy on day ${bi} at ${p[bi]}, sell at ${p[j]}: f[${bi}] + ${p[j]} - ${p[bi]} - ${fee} = ${f[j]}.` : `No trade ending on day ${j} beats ${f[j]} after the fee: keep f[${j - 1}].` });
    }
    t.step({ title: `Answer ${f[n - 1]}`, line: 9, array: p, grid: panel(n - 1, { [`0,${n - 1}`]: "found" }), vars: { answer: f[n - 1] }, done: "found",
      message: `The best profit is ${f[n - 1]}. Each sell day tried every buy day: O(n²).` });
  },
};

const states: Approach<Input> = {
  id: "states",
  name: "Holding or not",
  code: `function maxProfit(p, fee)  // p: the prices
    cash ← 0  // best with no share
    hold ← -p[0]  // best while holding one
    for i ← 1 to length(p) - 1
        sell ← hold + p[i] - fee
        buy ← cash - p[i]
        cash ← max(cash, sell)
        hold ← max(hold, buy)
    return cash
`,
  run({ prices: p, fee }, t) {
    let cash = 0, hold = -p[0], asked = 0;
    t.step({ title: "Day 0", line: 3, array: p, pointers: { i: 0 }, tones: { 0: "active" }, vars: { cash, hold },
      message: `At the end of each day you either hold no share (cash, the best profit so far) or hold one (hold, the best profit counting the price paid). On day 0, holding means buying at ${p[0]}: hold = ${hold}.` });
    for (let i = 1; i < p.length; i++) {
      t.op();
      const sell = hold + p[i] - fee, buy = cash - p[i];
      const [c0, h0] = [cash, hold];
      cash = Math.max(cash, sell); hold = Math.max(hold, buy);
      const sold = cash > c0, bought = hold > h0;
      let ask: Ask = {};
      if (asked < 3) { asked++; const right = sold ? "Sell" : "Keep cash as it is", wrong = sold ? "Keep cash as it is" : "Sell"; const opts = asked % 2 ? [right, wrong] : [wrong, right]; ask = { ask: { q: `Day ${i}, price ${p[i]}. cash is ${c0}; hold is ${h0}. Selling gives ${h0} + ${p[i]} - ${fee} = ${sell}. Should cash sell?`, options: opts, answer: opts.indexOf(right) } }; }
      t.step({ ...ask, title: `Day ${i}: cash ${cash}, hold ${hold}`, key: sold, line: 8, array: p, pointers: { i }, tones: { [i]: sold ? "found" : bought ? "compare" : "active" }, vars: { cash, hold },
        message: `Sell today: ${h0} + ${p[i]} - ${fee} = ${sell}${sold ? ` beats ${c0}, so cash = ${cash}` : `, not better than ${c0}`}. Buy today: ${c0} - ${p[i]} = ${buy}${bought ? ` beats ${h0}, so hold = ${hold}` : `, not better than ${h0}`}.` });
    }
    t.step({ title: `Answer ${cash}`, line: 9, array: p, vars: { answer: cash }, done: "found",
      message: `Ending with no share, the best profit is ${cash}. One pass: O(n) time, O(1) space.` });
  },
};

export const approaches = { pairs, states };

export const growth = measureGrowth(
  [{ approach: pairs, slot: 1 }, { approach: states, slot: 3 }],
  (n) => ({ prices: Array.from({ length: n }, (_, i) => 1 + ((i * 7) % 11)), fee: 2 }),
  [8, 16, 32, 64, 128],
);
