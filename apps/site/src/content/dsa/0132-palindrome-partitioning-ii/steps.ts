import { CallTree, measureGrowth, type Approach, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";

export type Input = { s: string };
export const example: Input = { s: "abaab" };
export const fields: InputField[] = [{ key: "s", label: "s", kind: "text" }];

const isPal = (s: string, i: number, j: number) => { while (i < j) if (s[i++] !== s[j--]) return false; return true; };
function callsFor(s: string) {
  let c = 0;
  const go = (i: number): void => { c++; for (let j = i; j < s.length; j++) if (isPal(s, i, j)) go(j + 1); };
  go(0);
  return c;
}

export function prepare(raw: Input): Prepared<Input> {
  const s = raw.s.trim().toLowerCase();
  if (s.length < 1 || s.length > 7) return { error: "Use 1 to 7 letters." };
  if (!/^[a-z]+$/.test(s)) return { error: "Use the letters a to z only." };
  const c = callsFor(s);
  if (c > 30) return { error: `The plain recursion would make ${c} calls, too many to draw. Try a shorter word.` };
  return { input: { s } };
}

type Ask = { ask?: { q: string; options: string[]; answer: number } };
const pick = (right: string, wrong: string, n: number) => { const o = n % 2 ? [right, wrong] : [wrong, right]; return { options: o, answer: o.indexOf(right) }; };
const lettersPanel = (s: string, i: number, j: number | null) => ({
  title: "s", dense: true, colLabels: s.split("").map((_, k) => k), rows: [s.split("")],
  tones: Object.fromEntries(s.split("").map((_, k) => [`0,${k}`, (k < i ? "discard" : j !== null && k <= j ? "found" : "active") as Tone])),
});

const recursion: Approach<Input> = {
  id: "recursion",
  name: "Try every first piece",
  code: `function minCut(s)
    return parts(0) - 1
function parts(i)  // fewest palindromes for s[i..]
    if i = n
        return 0
    best ← n
    for j ← i to n - 1
        if s[i..j] is a palindrome
            best ← min(best, 1 + parts(j + 1))
    return best
`,
  run({ s }, t) {
    const n = s.length, tree = new CallTree(), label = new Map<string, string>(), seen = new Set<number>();
    let calls = 0, asked = 0;
    const go = (parent: string | null, i: number, piece: string): number => {
      calls++;
      const id = tree.add(parent, piece || "start");
      label.set(id, `parts(${i})`);
      const again = seen.has(i);
      seen.add(i);
      if (i === n) {
        tree.log({ id, kind: "solution", line: 5, title: "Done: 0", note: "0", grid: lettersPanel(s, i, null), vars: { i, returns: 0 }, message: `${piece ? `"${piece}" reaches the end. ` : ""}Nothing left to split: 0 more pieces.` });
        return 0;
      }
      const firsts: number[] = [];
      for (let j = i; j < n; j++) if (isPal(s, i, j)) firsts.push(j);
      tree.log({ id, kind: again ? "prune" : "call", line: 8, title: `parts(${i})`, grid: lettersPanel(s, i, null), vars: { i },
        message: `${piece ? `Took "${piece}". ` : ""}${again ? `parts(${i}) again, worked out from scratch. ` : ""}What's left, "${s.slice(i)}", can start with ${firsts.map((j) => `"${s.slice(i, j + 1)}"`).join(", ")}: the palindromes starting at ${i}. Try each.` });
      let best = n;
      const tries: string[] = [];
      for (const j of firsts) {
        const v = 1 + go(id, j + 1, s.slice(i, j + 1));
        tries.push(`"${s.slice(i, j + 1)}" + ${v - 1} = ${v}`);
        best = Math.min(best, v);
      }
      let ask: Ask = {};
      if (asked < 2 && firsts.length > 1) { asked++; ask = { ask: { q: `From ${i}: ${tries.join("; ")} pieces. parts(${i})?`, ...pick(`${best}`, `${Math.max(...tries.map((x) => Number(x.split("= ")[1])))}`, asked) } }; }
      tree.log({ id, kind: "call", line: 10, title: `parts(${i}) = ${best}`, note: String(best), ...ask, grid: lettersPanel(s, i, null), vars: { i, returns: best }, message: `${tries.join("; ")}. The fewest is ${best} piece${best === 1 ? "" : "s"}.` });
      return best;
    };
    const p = go(null, 0, "");
    tree.replay(t, {
      intro: { line: 2, title: "Start", grid: lettersPanel(s, 0, null), vars: { n }, message: `Split "${s}" into as few palindromes as possible; the cuts are one fewer than the pieces. The first piece must be a palindrome starting at 0, so try each, and split the rest the same way. Each node is the piece just taken.` },
      finish: (gr) => ({ line: 2, title: `Answer ${p - 1}`, grid: gr, vars: { answer: p - 1, calls }, done: "found", message: `${p} piece${p === 1 ? "" : "s"}, so ${p - 1} cut${p - 1 === 1 ? "" : "s"}, after ${calls} calls. The same rest of the string is split again and again (red), which grows exponentially.` }),
      stackLabel: (id) => label.get(id)!,
    });
  },
};

const table: Approach<Input> = {
  id: "table",
  name: "Palindrome table + pieces",
  code: `function minCut(s)
    pal ← n × n grid, all false
    parts ← array of n + 1, parts[n] ← 0
    for i ← n - 1 down to 0
        parts[i] ← n
        for j ← i to n - 1
            inner ← j - i < 2 or pal[i + 1][j - 1]
            if s[i] = s[j] and inner
                pal[i][j] ← true
                c ← 1 + parts[j + 1]
                parts[i] ← min(parts[i], c)
    return parts[0] - 1
`,
  run({ s }, t) {
    const n = s.length, pal = Array.from({ length: n + 1 }, () => Array(n + 1).fill(false));
    const parts: (number | string)[] = [...Array(n).fill(""), 0];
    const panel = (hl: Record<string, Tone>) => ({ title: "parts[i]: fewest pieces for s[i..]", dense: true, rows: [parts.map((v) => v)], colLabels: parts.map((_, k) => k), tones: hl });
    let asked = 0;
    t.step({ title: "Start", line: 3, array: s.split(""), vars: { n }, grid: panel({ [`0,${n}`]: "settled" }),
      message: `parts[i] will be the fewest palindromes that make up s[i..]; parts[${n}] = 0 for the empty end. Work from the right. pal[i][j] remembers whether s[i..j] is a palindrome: its ends match and its inside, pal[i + 1][j - 1], is one (already known, since i + 1 was done first).` });
    for (let i = n - 1; i >= 0; i--) {
      parts[i] = n;
      for (let j = i; j < n; j++) {
        t.op();
        const inner = j - i < 2 || pal[i + 1][j - 1];
        if (!(s[i] === s[j] && inner)) continue;
        pal[i][j] = true;
        const before = parts[i] as number, c = 1 + (parts[j + 1] as number);
        parts[i] = Math.min(before, c);
        let ask: Ask = {};
        if (asked < 2 && before < n && c !== before) { asked++; ask = { ask: { q: `parts[${i}] is ${before} so far. "${s.slice(i, j + 1)}" is a palindrome and parts[${j + 1}] = ${parts[j + 1]}. New parts[${i}]?`, ...pick(`${parts[i]}`, `${Math.max(before, c)}`, asked) } }; }
        t.step({ ...ask, title: `"${s.slice(i, j + 1)}": ${parts[i]}`, key: i === 0, line: 11, array: s.split(""), tones: Object.fromEntries(Array.from({ length: j - i + 1 }, (_, x) => [i + x, "found" as Tone])), pointers: { i, j }, grid: panel({ [`0,${i}`]: "found", [`0,${j + 1}`]: "compare" }), vars: { i, j },
          message: `"${s.slice(i, j + 1)}" is a palindrome (${j - i < 2 ? (j === i ? "one letter" : "two equal letters") : `ends "${s[i]}" match and "${s.slice(i + 1, j)}" is one`}). Take it as the first piece: 1 + parts[${j + 1}] = ${c}. ${c < before ? `Best so far: parts[${i}] = ${c}.` : `Not better than ${before}.`}` });
      }
    }
    const ans = (parts[0] as number) - 1;
    t.step({ title: `Answer ${ans}`, line: 12, array: s.split(""), vars: { answer: ans }, grid: panel({ "0,0": "found" }), done: "found",
      message: `parts[0] = ${parts[0]} pieces, so ${ans} cut${ans === 1 ? "" : "s"}. Every (i, j) is checked once in O(1): O(n²) time, and the palindrome table is O(n²) space.` });
  },
};

export const approaches = { recursion, table };

/** All one letter: every prefix is a palindrome, so the recursion explodes. */
export const growth = measureGrowth(
  [{ approach: recursion, slot: 1 }, { approach: table, slot: 3 }],
  (n) => ({ s: "a".repeat(n) }),
  [2, 4, 6, 8, 10, 12],
);
