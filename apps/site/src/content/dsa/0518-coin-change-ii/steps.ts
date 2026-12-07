import { CallTree, measureGrowth, type Approach, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";

export type Input = { coins: number[]; amount: number };
export const example: Input = { coins: [2, 3, 4], amount: 6 };
export const fields: InputField[] = [
  { key: "coins", label: "coins (distinct)", kind: "numbers" },
  { key: "amount", label: "amount", kind: "number" },
];

/** Calls the plain recursion makes. */
function callsFor(coins: number[], amount: number) {
  let calls = 0;
  const go = (i: number, left: number): void => { calls++; if (left === 0 || i === coins.length) return; go(i + 1, left); if (coins[i] <= left) go(i, left - coins[i]); };
  go(0, amount);
  return calls;
}

export function prepare(raw: Input): Prepared<Input> {
  const c = raw.coins;
  if (!c.length || c.length > 4) return { error: "Use 1 to 4 coin values." };
  if (c.some((x) => !Number.isInteger(x) || x < 1 || x > 20)) return { error: "Coin values are whole numbers from 1 to 20." };
  if (new Set(c).size !== c.length) return { error: "Coin values must be distinct." };
  if (!Number.isInteger(raw.amount) || raw.amount < 0 || raw.amount > 12) return { error: "Use an amount from 0 to 12 so the table fits." };
  const calls = callsFor(c, raw.amount);
  if (calls > 30) return { error: `The plain recursion would make ${calls} calls, too many to draw. Try a smaller amount or bigger coins.` };
  return { input: { coins: [...c].sort((a, b) => a - b), amount: raw.amount } };
}

type Ask = { ask?: { q: string; options: string[]; answer: number } };
const coinsPanel = (coins: number[], i: number) => ({ title: "coins", rows: [coins], colLabels: coins.map((_, k) => k), tones: i < coins.length ? { [`0,${i}`]: "active" as Tone } : {} });

const recursion: Approach<Input> = {
  id: "recursion",
  name: "Skip or use",
  code: `function change(amount, coins)
    return ways(0, amount)
function ways(i, left)  // using coins[i..] only
    if left = 0
        return 1
    if i = n
        return 0
    total ← ways(i + 1, left)  // skip coin i
    if coins[i] ≤ left
        total += ways(i, left - coins[i])
    return total
`,
  run({ coins, amount }, t) {
    const n = coins.length, tree = new CallTree(), label = new Map<string, string>(), seen = new Set<string>();
    let calls = 0, asked = 0;
    const go = (parent: string | null, i: number, left: number, how: string): number => {
      calls++;
      const id = tree.add(parent, left);
      label.set(id, `ways(${i}, ${left})`);
      const again = seen.has(`${i},${left}`);
      seen.add(`${i},${left}`);
      if (left === 0) {
        tree.log({ id, kind: "solution", line: 5, title: "Paid: 1 way", note: "1", grid: coinsPanel(coins, i), vars: { i, left, returns: 1 }, message: `${how}Nothing left to pay: the coins chosen on the way here make one way.` });
        return 1;
      }
      if (i === n) {
        tree.log({ id, kind: again ? "prune" : "call", line: 7, title: "No coins left", note: "0", grid: coinsPanel(coins, i), vars: { i, left, returns: 0 }, message: `${how}${left} still to pay and no coin values left to use: 0 ways.` });
        return 0;
      }
      tree.log({ id, kind: again ? "prune" : "call", line: 8, title: `ways(${i}, ${left})`, grid: coinsPanel(coins, i), vars: { i, left },
        message: `${how}${again ? `ways(${i}, ${left}) again: worked out from scratch a second time. ` : ""}${left} to pay with coins ${coins.slice(i).join(", ")}. First count the ways that never use ${coins[i]} again.` });
      const skip = go(id, i + 1, left, `Skipped ${coins[i]} for good. `);
      let use = 0;
      if (coins[i] <= left) {
        tree.log({ id, kind: "call", line: 10, title: `Use a ${coins[i]}`, grid: coinsPanel(coins, i), vars: { i, left, skip }, message: `${skip} way${skip === 1 ? "" : "s"} without ${coins[i]}. Now use one ${coins[i]}, and stay on it: it may be used again.` });
        use = go(id, i, left - coins[i], `Used a ${coins[i]}: ${left} - ${coins[i]} = ${left - coins[i]} left. `);
      }
      const v = skip + use;
      let ask: Ask = {};
      if (asked < 2 && skip && use) { asked++; const right = `${v}`, wrong = `${Math.max(skip, use)}`; const o = asked % 2 ? [right, wrong] : [wrong, right]; ask = { ask: { q: `${skip} way${skip === 1 ? "" : "s"} skip ${coins[i]} and ${use} use it. ways(${i}, ${left})?`, options: o, answer: o.indexOf(right) } }; }
      tree.log({ id, kind: "call", line: 11, title: `ways(${i}, ${left}) = ${v}`, note: String(v), ...ask, grid: coinsPanel(coins, i), vars: { i, left, skip, use, returns: v },
        message: coins[i] <= left ? `${skip} without ${coins[i]} + ${use} with it = ${v}.` : `${coins[i]} is more than ${left}, so it can't be used: ${v}.` });
      return v;
    };
    const ans = go(null, 0, amount, "");
    tree.replay(t, {
      intro: { line: 2, title: "Start", grid: coinsPanel(coins, 0), vars: { amount }, message: `Count the ways to pay ${amount}, where the order of the coins doesn't matter. Go through the coin values in order: for each, either finish with it, or use one more and stay on it. Each node shows the amount still to pay.` },
      finish: (gr) => ({ line: 2, title: `Answer ${ans}`, grid: gr, vars: { answer: ans, calls }, done: "found", message: `${ans} way${ans === 1 ? "" : "s"} to pay ${amount}, after ${calls} calls. The same (coin, amount left) comes up on different branches, and the calls grow exponentially with the amount.` }),
      stackLabel: (id) => label.get(id)!,
    });
  },
};

const oneRow: Approach<Input> = {
  id: "oneRow",
  name: "One row of counts",
  code: `function change(amount, coins)
    ways ← array of amount + 1, all 0
    ways[0] ← 1  // pay 0 with no coins
    for each c in coins
        for a ← c to amount
            ways[a] += ways[a - c]
    return ways[amount]
`,
  run({ coins, amount }, t) {
    const ways = Array(amount + 1).fill(0); ways[0] = 1;
    const labels = ways.map((_, a) => `${a}`);
    let asked = 0;
    t.step({ title: "Pay 0", line: 3, array: [...ways], labels, tones: { 0: "settled" }, grid: coinsPanel(coins, coins.length), vars: { amount },
      message: `ways[a] counts the ways to pay a with the coin values seen so far. With none, only 0 can be paid, one way: no coins.` });
    coins.forEach((c, i) => {
      t.step({ title: `Coin ${c}`, line: 4, array: [...ways], labels, tones: {}, grid: coinsPanel(coins, i), vars: { c },
        message: `Bring in coin ${c}. A way to pay a either uses no ${c} (already counted in ways[a]) or ends with one more ${c} after paying a - ${c}. Going up from ${c}, ways[a - ${c}] already counts ${c}s, so ${c} can be used again.` });
      for (let a = c; a <= amount; a++) {
        t.op();
        const old = ways[a], add = ways[a - c];
        ways[a] += add;
        if (!add) continue;
        let ask: Ask = {};
        if (asked < 2 && old) { asked++; const right = `${ways[a]}`, wrong = `${old}`; const o = asked % 2 ? [right, wrong] : [wrong, right]; ask = { ask: { q: `ways[${a}] is ${old} and ways[${a - c}] is ${add}. With coin ${c}, ways[${a}] becomes?`, options: o, answer: o.indexOf(right) } }; }
        t.step({ ...ask, title: `ways[${a}] = ${ways[a]}`, key: a === amount, line: 6, array: [...ways], labels, pointers: { a }, tones: { [a]: "found", [a - c]: "compare" }, grid: coinsPanel(coins, i), vars: { c, a },
          message: `${old} way${old === 1 ? "" : "s"} without another ${c}, plus ${add} that pay ${a - c} and add a ${c}: ${ways[a]}.` });
      }
    });
    t.step({ title: `Answer ${ways[amount]}`, line: 7, array: [...ways], labels, tones: { [amount]: "found" }, grid: coinsPanel(coins, coins.length), vars: { answer: ways[amount] }, done: "found",
      message: `${ways[amount]} way${ways[amount] === 1 ? "" : "s"} to pay ${amount}. Each coin value walks the row once: O(n · amount) time and O(amount) space.` });
  },
};

export const approaches = { recursion, oneRow };

export const growth = measureGrowth(
  [{ approach: recursion, slot: 1 }, { approach: oneRow, slot: 3 }],
  (n) => ({ coins: [1, 2, 3], amount: n }),
  [2, 4, 6, 8, 10, 12],
);
