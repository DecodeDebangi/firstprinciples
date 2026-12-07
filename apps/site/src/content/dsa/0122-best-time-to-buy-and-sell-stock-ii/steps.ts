import { measureGrowth, type Approach, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";

export type Input = { prices: number[] };

export const example: Input = { prices: [3, 5, 2, 4, 6, 1, 3] };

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
    f ← array of n, all 0  // best profit by day j
    for j ← 1 to n - 1
        f[j] ← f[j - 1]  // don't sell on day j
        for i ← 0 to j - 1  // buy on i, sell on j
            f[j] ← max(f[j], f[i] + p[j] - p[i])
    return f[n - 1]
`,
  run({ prices: p }, t) {
    const n = p.length, f = Array(n).fill(0);
    const panel = (j: number, tones: Record<string, Tone> = {}) => ({ title: "f[j]: best profit by day j, holding nothing", rows: [f.map((v, k) => (k <= j ? v : ""))], colLabels: f.map((_, k) => k), tones });
    t.step({ title: "f[0] = 0", line: 3, array: p, grid: panel(0, { "0,0": "found" }), vars: {},
      message: "You may buy and sell as often as you like, holding one share at a time. f[j] is the best profit by the end of day j with nothing held. Day j either has no sale (f[j - 1]) or ends a trade bought on some day i (f[i] + p[j] - p[i])." });
    for (let j = 1; j < n; j++) {
      let bi = -1;
      f[j] = f[j - 1];
      for (let i = 0; i < j; i++) { t.op(); const v = f[i] + p[j] - p[i]; if (v > f[j]) { f[j] = v; bi = i; } }
      t.step({ title: `f[${j}] = ${f[j]}`, line: 7, array: p, pointers: { j }, tones: { [j]: "active", ...(bi >= 0 ? { [bi]: "compare" } : {}) }, grid: panel(j, { [`0,${j}`]: "found", ...(bi >= 0 ? { [`0,${bi}`]: "compare" } : {}) }), vars: { j, "f[j]": f[j] },
        message: bi >= 0 ? `Best for day ${j}: buy on day ${bi} at ${p[bi]} after earning f[${bi}] = ${f[bi]}, sell at ${p[j]}: ${f[bi]} + ${p[j] - p[bi]} = ${f[j]}. It tried all ${j} buy days.` : `No trade ending on day ${j} beats ${f[j]}, so keep f[${j - 1}]. It tried all ${j} buy days.` });
    }
    t.step({ title: `Answer ${f[n - 1]}`, line: 8, array: p, grid: panel(n - 1, { [`0,${n - 1}`]: "found" }), vars: { answer: f[n - 1] }, done: "found",
      message: `The best profit is ${f[n - 1]}. Every sell day tried every buy day: O(n²).` });
  },
};

const rises: Approach<Input> = {
  id: "rises",
  name: "Add up every rise",
  code: `function maxProfit(p)  // p: the prices
    profit ← 0
    for i ← 1 to length(p) - 1
        if p[i] > p[i - 1]
            profit += p[i] - p[i - 1]  // a rise
    return profit
`,
  run({ prices: p }, t) {
    let profit = 0, asked = 0;
    const tones: Record<number, Tone> = {};
    t.step({ title: "Start", line: 2, array: p, vars: { profit },
      message: "Any trade from day i to day j earns p[j] - p[i], which is the sum of the day-to-day changes in between. So the best you can do is collect every rise and skip every fall: hold overnight exactly when the price goes up." });
    for (let i = 1; i < p.length; i++) {
      t.op();
      const up = p[i] > p[i - 1];
      let ask: Ask = {};
      if (asked < 3 && i > 1) { asked++; const right = up ? `Yes: +${p[i] - p[i - 1]}` : "No: skip it", wrong = up ? "No: skip it" : `Yes: +${p[i] - p[i - 1]}`; const opts = asked % 2 ? [right, wrong] : [wrong, right]; ask = { ask: { q: `From ${p[i - 1]} to ${p[i]}. Collect this change?`, options: opts, answer: opts.indexOf(right) } }; }
      if (up) { profit += p[i] - p[i - 1]; tones[i - 1] = "settled"; tones[i] = "settled"; }
      t.step({ ...ask, title: up ? `+${p[i] - p[i - 1]}` : `${p[i - 1]} → ${p[i]}: skip`, line: up ? 5 : 4, array: p, range: [i - 1, i], tones: { ...tones, [i - 1]: up ? "found" : "miss", [i]: up ? "found" : "miss" }, badge: { at: i, text: up ? `+${p[i] - p[i - 1]}` : `${p[i] - p[i - 1]}` }, vars: { profit },
        message: up ? `${p[i - 1]} → ${p[i]} rises by ${p[i] - p[i - 1]}: hold the share overnight. Profit ${profit}.` : `${p[i - 1]} → ${p[i]} doesn't rise: hold nothing overnight.` });
    }
    t.step({ title: `Answer ${profit}`, line: 6, array: p, tones, vars: { answer: profit }, done: "found",
      message: `The best profit is ${profit}. One pass: O(n) time, O(1) space.` });
  },
};

export const approaches = { pairs, rises };

export const growth = measureGrowth(
  [{ approach: pairs, slot: 1 }, { approach: rises, slot: 3 }],
  (n) => ({ prices: Array.from({ length: n }, (_, i) => (i * 7) % 11) }),
  [8, 16, 32, 64, 128],
);
