import { CallTree, measureGrowth, type Approach, type GraphData, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";

export type Input = { n: number };
export const example: Input = { n: 3 };
export const fields: InputField[] = [{ key: "n", label: "n (1 to 3)", kind: "number" }];

export function prepare(raw: Input): Prepared<Input> {
  if (!Number.isInteger(raw.n) || raw.n < 1 || raw.n > 3) return { error: "Use n from 1 to 3: n = 4 already makes building every word 69 calls." };
  return { input: raw };
}

const V = ["a", "e", "i", "o", "u"] as const;
type Vowel = (typeof V)[number];
/** Which vowels may come straight after each vowel. */
export const follows: Record<Vowel, Vowel[]> = { a: ["e"], e: ["a", "i"], i: ["a", "e", "o", "u"], o: ["i", "u"], u: ["a"] };
/** Which vowels may come straight before each vowel (the same rules, read backwards). */
const before = Object.fromEntries(V.map((y) => [y, V.filter((x) => follows[x].includes(y))])) as Record<Vowel, Vowel[]>;

type Ask = { ask?: { q: string; options: string[]; answer: number } };
const pick = (right: number, wrong: number, k: number) => {
  if (wrong === right) wrong = right + 1;
  const o = k % 2 ? [`${right}`, `${wrong}`] : [`${wrong}`, `${right}`];
  return { options: o, answer: o.indexOf(`${right}`) };
};

/** The rules as a table: each vowel and what may follow it. */
const rules = (hl: Vowel | null = null) => ({
  title: "may come next", dense: true, rows: V.map((x) => [x, follows[x].join(" ")]),
  tones: hl ? { [`${V.indexOf(hl)},0`]: "active" as Tone, [`${V.indexOf(hl)},1`]: "active" as Tone } : {},
});

/** The rules as a graph: an arrow x → y when y may follow x; notes are counts. */
function ruleGraph(notes: Partial<Record<Vowel, number>>, target: Vowel | null, settled: Vowel[]): GraphData {
  const edges = V.flatMap((x) => follows[x].map((y) => ({ a: x, b: y })));
  const edgeTones: Record<string, Tone> = {}, tones: Record<string, Tone> = {};
  if (target) for (const x of before[target]) { edgeTones[`${x}>${target}`] = "found"; tones[x] = "compare"; }
  for (const x of settled) if (!tones[x]) tones[x] = "settled";
  if (target) tones[target] = "active";
  return { nodes: V.map((x) => ({ id: x, label: x })), edges, directed: true, tones, edgeTones,
    notes: Object.fromEntries(Object.entries(notes).map(([k, x]) => [k, String(x)])) };
}

const build: Approach<Input> = {
  id: "build",
  name: "Build every word",
  code: `function countVowelPermutation(n)
    total ← 0
    for each v in a, e, i, o, u
        build(v)
    return total
function build(word)
    if length(word) = n
        total ← total + 1
        return
    for each v that may follow last(word)
        build(word + v)
`,
  run({ n }, t) {
    const tree = new CallTree(), label = new Map<string, string>();
    let total = 0, calls = 0;
    const root = tree.add(null, "start");
    label.set(root, "countVowelPermutation");
    tree.log({ id: root, kind: "call", line: 3, title: "Start", grid: rules(), vars: { n, total },
      message: `Start a word with each of the five vowels and keep adding letters the rules allow until it has ${n} letter${n > 1 ? "s" : ""}.` });
    const go = (parent: string, word: string) => {
      calls++;
      t.op();
      const id = tree.add(parent, word);
      label.set(id, `build("${word}")`);
      const last = word.at(-1) as Vowel;
      if (word.length === n) {
        total++;
        tree.log({ id, kind: "solution", line: 8, title: `"${word}" ✓`, note: `#${total}`, grid: rules(last), vars: { word, total },
          message: `"${word}" has ${n} letter${n > 1 ? "s" : ""}: a valid word. That's ${total} so far.` });
        return;
      }
      tree.log({ id, kind: "call", line: 10, title: `"${word}"`, grid: rules(last), vars: { word, total },
        message: `"${word}" ends in '${last}', and only ${follows[last].map((x) => `'${x}'`).join(", ")} may follow it. Try ${follows[last].length > 1 ? "each" : "it"}.` });
      for (const v of follows[last]) go(id, word + v);
    };
    for (const v of V) go(root, v);
    tree.replay(t, {
      intro: { line: 2, title: "The rules", grid: rules(), vars: { n },
        message: `Count the words of ${n} vowel${n > 1 ? "s" : ""} where every letter is allowed after the one before it (the table on the right). Each node is a word being built; each green leaf is one finished word.` },
      finish: (gr) => ({ line: 5, title: `Answer ${total}`, grid: gr, vars: { answer: total, calls }, done: "found",
        message: `${total} words, found one at a time in ${calls} calls. The count roughly doubles with every extra letter, so for n = 20,000 this is hopeless.` }),
      stackLabel: (id) => label.get(id)!,
    });
  },
};

const states: Approach<Input> = {
  id: "states",
  name: "Count words by last letter",
  code: `function countVowelPermutation(n)
    a, e, i, o, u ← 1, 1, 1, 1, 1  // one letter
    repeat n - 1 times  // add one letter
        na ← e + i + u  // what may come before a
        ne ← a + i
        ni ← e + o
        no ← i
        nu ← i + o
        a, e, i, o, u ← na, ne, ni, no, nu
    return a + e + i + o + u
`,
  run({ n }, t) {
    let cur: Record<Vowel, number> = { a: 1, e: 1, i: 1, o: 1, u: 1 };
    const lens: (number | string)[][] = [V.map((x) => cur[x])];
    const table = (hl: Record<string, Tone> = {}) => ({ title: "words of each length, by last letter", dense: true, rows: lens.map((r) => [...r]),
      rowLabels: lens.map((_, k) => `len ${k + 1}`), colLabels: [...V], tones: hl });
    let asked = 0;
    t.step({ title: "Length 1", line: 2, array: [], graphs: [ruleGraph(cur, null, [...V])], grid: table(), vars: { length: 1 },
      message: `Don't build the words; count them by their LAST letter. That's all the rules care about: what may come next depends only on the last letter. Length 1: one word ending in each vowel. An arrow x → y means y may follow x.` });
    for (let len = 2; len <= n; len++) {
      const next: Partial<Record<Vowel, number>> = {};
      const row = lens.length;
      lens.push(V.map(() => ""));
      for (const y of V) {
        t.op();
        const from = before[y], v = from.reduce((s, x) => s + cur[x], 0);
        next[y] = v;
        let ask: Ask = {};
        if (asked < 2 && from.length > 1 && len === 2 + asked) { asked++; ask = { ask: { q: `Words of length ${len - 1}: ${V.map((x) => `${cur[x]} end in ${x}`).join(", ")}. '${y}' may follow ${from.join(", ")}. How many length-${len} words end in '${y}'?`, ...pick(v, from.length === 1 ? v + 1 : cur[from[0]], asked) } }; }
        lens[row][V.indexOf(y)] = v;
        t.step({ ...ask, title: `len ${len}: '${y}' = ${v}`, line: 4 + V.indexOf(y), array: [], graphs: [ruleGraph(cur, y, [])], grid: table({ [`${row},${V.indexOf(y)}`]: "found", ...Object.fromEntries(from.map((x) => [`${row - 1},${V.indexOf(x)}`, "compare" as Tone])) }),
          vars: { length: len, [y]: v },
          message: `A word of length ${len} ending in '${y}' is a shorter word ending in ${from.map((x) => `'${x}'`).join(" or ")} (the arrows into '${y}') plus '${y}': ${from.map((x) => cur[x]).join(" + ")} = ${v}.` });
      }
      cur = next as Record<Vowel, number>;
    }
    const ans = V.reduce((s, x) => s + cur[x], 0);
    t.step({ title: `Answer ${ans}`, line: 10, array: [], graphs: [ruleGraph(cur, null, [...V])], grid: table(), vars: { answer: ans }, done: "found",
      message: `Add up the last row: ${V.map((x) => cur[x]).join(" + ")} = ${ans} words of length ${n}. Five numbers per letter: O(n) time, O(1) space.` });
  },
};

export const approaches = { build, states };

export const growth = measureGrowth(
  [{ approach: build, slot: 1 }, { approach: states, slot: 3 }],
  (n) => ({ n }),
  [1, 2, 3, 4, 5, 6, 7, 8],
);
