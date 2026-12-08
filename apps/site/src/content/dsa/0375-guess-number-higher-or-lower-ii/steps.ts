import { CallTree, measureGrowth, type Approach, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";

export type Input = { n: number };
export const example: Input = { n: 5 };
export const fields: InputField[] = [{ key: "n", label: "n (1 to 5)", kind: "number" }];

export function prepare(raw: Input): Prepared<Input> {
  if (!Number.isInteger(raw.n) || raw.n < 1 || raw.n > 5) return { error: "Use n from 1 to 5: n = 6 already makes the plain recursion 81 calls." };
  return { input: raw };
}

type Ask = { ask?: { q: string; options: string[]; answer: number } };
const pick = (right: number, wrong: number, k: number) => {
  if (wrong === right) wrong = right + 1;
  const o = k % 2 ? [`${right}`, `${wrong}`] : [`${wrong}`, `${right}`];
  return { options: o, answer: o.indexOf(`${right}`) };
};

/** The numbers 1..n, with l..r lit and k (if any) found. */
const row = (n: number, l: number, r: number, k: number | null = null) => ({
  title: "numbers it could be", dense: true, rows: [Array.from({ length: n }, (_, c) => c + 1)],
  tones: Object.fromEntries(Array.from({ length: n }, (_, c) => [`0,${c}`, (c + 1 === k ? "found" : c + 1 >= l && c + 1 <= r ? "active" : "discard") as Tone])),
});

const recursion: Approach<Input> = {
  id: "recursion",
  name: "Try every first guess",
  code: `function getMoneyAmount(n)
    if n = 1
        return 0  // nothing to guess wrong
    return cost(1, n)
function cost(l, r)  // it's in l..r, l < r
    best ← ∞
    for k ← l to r  // guess k first
        lo ← 0, hi ← 0
        if k - 1 > l  // 2+ numbers below k
            lo ← cost(l, k - 1)
        if k + 1 < r  // 2+ numbers above k
            hi ← cost(k + 1, r)
        best ← min(best, k + max(lo, hi))
    return best
`,
  run({ n }, t) {
    if (n === 1) {
      t.step({ title: "Answer 0", line: 3, array: [], hideStage: true, grid: row(1, 1, 1, 1), vars: { answer: 0 }, done: "found", message: "Only the number 1 is possible: guess it, right first time, and pay nothing." });
      return;
    }
    const tree = new CallTree(), label = new Map<string, string>(), seen = new Set<string>();
    let calls = 0, asked = 0;
    const go = (parent: string | null, l: number, r: number): number => {
      calls++;
      const id = tree.add(parent, `${l}-${r}`);
      label.set(id, `cost(${l}, ${r})`);
      const again = seen.has(`${l},${r}`);
      seen.add(`${l},${r}`);
      if (r - l === 1) {
        t.op();
        tree.log({ id, kind: again ? "prune" : "solution", line: 14, title: `${l}-${r}: ${l}`, note: String(l), grid: row(n, l, r, l), vars: { l, r, returns: l },
          message: `${again ? "Again. " : ""}Only ${l} or ${r} left. Guess ${l}: if it's wrong, the answer must be ${r} and you're done, so the worst is ${l}. (Guessing ${r} first would risk ${r}.)` });
        return l;
      }
      tree.log({ id, kind: again ? "prune" : "call", line: 7, title: `cost(${l}, ${r})`, grid: row(n, l, r), vars: { l, r },
        message: `${again ? `cost(${l}, ${r}) again, worked out from scratch. ` : ""}The number is somewhere in ${l} to ${r}. Try each first guess k: if it's wrong you pay k, then you're told higher or lower, and the worst case is the dearer side.` });
      let best = Infinity;
      const tries: string[] = [], vals: number[] = [];
      for (let k = l; k <= r; k++) {
        t.op();
        const lo = k - 1 > l ? go(id, l, k - 1) : 0, hi = k + 1 < r ? go(id, k + 1, r) : 0, worst = k + Math.max(lo, hi);
        tries.push(`guess ${k}: ${k} + max(${lo}, ${hi}) = ${worst}`);
        vals.push(worst);
        best = Math.min(best, worst);
      }
      let ask: Ask = {};
      if (asked < 2) { asked++; ask = { ask: { q: `In ${l} to ${r}, the first guesses ${Array.from({ length: r - l + 1 }, (_, c) => l + c).join(", ")} risk ${vals.join(", ")}. What does cost(${l}, ${r}) return?`, ...pick(best, Math.max(...vals), asked) } }; }
      tree.log({ id, kind: "call", line: 14, title: `cost(${l}, ${r}) = ${best}`, note: String(best), ...ask, grid: row(n, l, r), vars: { l, r, returns: best },
        message: `${tries.join("; ")}. The safest first guess risks ${best}.` });
      return best;
    };
    const ans = go(null, 1, n);
    tree.replay(t, {
      intro: { line: 4, title: "Start", grid: row(n, 1, n), vars: { n },
        message: `Someone picks a number from 1 to ${n}. Each wrong guess costs that many coins. How much money guarantees a win, however unlucky you are? Each node "l-r" asks that for a number known to be in l to r; the number under it is the answer.` },
      finish: (gr) => ({ line: 4, title: `Answer ${ans}`, grid: gr, vars: { answer: ans, calls }, done: "found",
        message: `${ans} coins always suffice, and no plan needs less. That took ${calls} calls; the same ranges were solved more than once (red), and each extra number roughly triples the calls.` }),
      stackLabel: (id) => label.get(id)!,
    });
  },
};

const table: Approach<Input> = {
  id: "table",
  name: "Table by range length",
  code: `function getMoneyAmount(n)
    dp ← (n + 2) × (n + 2) grid, all 0
    for len ← 2 to n
        for l ← 1 to n - len + 1
            r ← l + len - 1
            dp[l][r] ← ∞
            for k ← l to r  // guess k first
                lo ← dp[l][k - 1]  // it's lower
                hi ← dp[k + 1][r]  // it's higher
                worst ← k + max(lo, hi)
                dp[l][r] ← min(dp[l][r], worst)
    return dp[1][n]
`,
  run({ n }, t) {
    const dp: (number | string)[][] = Array.from({ length: n + 2 }, (_, a) => Array.from({ length: n + 2 }, (_, b) => (a === b ? 0 : "")));
    const D = (a: number, b: number) => (a >= b ? 0 : (dp[a][b] as number));
    const done: Record<string, Tone> = Object.fromEntries(Array.from({ length: n }, (_, a) => [`${a + 1},${a + 1}`, "settled" as Tone]));
    const board = (hl: Record<string, Tone>) => ({ dense: true, rows: [["", ...Array.from({ length: n }, (_, c) => `r=${c + 1}`)], ...Array.from({ length: n }, (_, a) => [`l=${a + 1}`, ...dp[a + 1].slice(1, n + 1)])],
      tones: Object.fromEntries(Object.entries({ ...done, ...hl }).filter(([k]) => { const [a, b] = k.split(",").map(Number); return a >= 1 && b >= 1 && a <= n && b <= n; }).map(([k, x]) => [k, x])) });
    let asked = 0;
    t.step({ title: "Start", line: 2, array: [], board: board({}), grid: row(n, 1, n), vars: { n },
      message: `dp[l][r] (row l, column r) is the money that guarantees a win when the number is known to be in l to r. With one number left you just say it: 0. Fill longer ranges from shorter ones.` });
    for (let len = 2; len <= n; len++) for (let l = 1; l + len - 1 <= n; l++) {
      const r = l + len - 1;
      let best = Infinity, bk = l;
      const tries: string[] = [], vals: number[] = [];
      for (let k = l; k <= r; k++) {
        t.op();
        const lo = D(l, k - 1), hi = D(k + 1, r), worst = k + Math.max(lo, hi);
        tries.push(`guess ${k}: ${k} + max(${lo}, ${hi}) = ${worst}`);
        vals.push(worst);
        if (worst < best) { best = worst; bk = k; }
      }
      let ask: Ask = {};
      if (asked < 1 && len === 2) { asked++; ask = { ask: { q: `Only ${l} and ${r} are left. What's dp[${l}][${r}]?`, ...pick(best, r, asked) } }; }
      else if (asked < 2 && len === n && n > 2) { asked++; ask = { ask: { q: `For 1 to ${n}, the first guesses risk ${vals.join(", ")}. dp[1][${n}]?`, ...pick(best, Math.max(...vals), asked) } }; }
      dp[l][r] = best;
      const hl: Record<string, Tone> = { [`${l},${r}`]: "found" };
      if (bk - 1 > l) hl[`${l},${bk - 1}`] = "compare";
      if (bk + 1 < r) hl[`${bk + 1},${r}`] = "compare";
      t.step({ ...ask, title: `${l}-${r}: ${best}`, key: l === 1 && r === n, line: 11, array: [], board: board(hl), grid: row(n, l, r, bk), vars: { len, l, r, k: bk },
        message: `${tries.join("; ")}. Best first guess: ${bk}, risking ${best}.` });
      done[`${l},${r}`] = "settled";
    }
    const ans = D(1, n);
    t.step({ title: `Answer ${ans}`, line: 12, array: [], board: board({ [`1,${n}`]: "found" }), grid: row(n, 1, n), vars: { answer: ans }, done: "found",
      message: `dp[1][${n}] = ${ans}: that much money always wins. About n² / 2 ranges, each trying up to n first guesses: O(n³) time, O(n²) space.` });
  },
};

export const approaches = { recursion, table };

export const growth = measureGrowth(
  [{ approach: recursion, slot: 1 }, { approach: table, slot: 3 }],
  (n) => ({ n: n + 1 }),
  [1, 2, 3, 4, 5, 6, 7],
);
