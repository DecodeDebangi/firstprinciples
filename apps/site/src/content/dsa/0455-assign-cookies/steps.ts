import { measureGrowth, type Approach, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";

/** g: how big a cookie each kid needs; s: cookie sizes. */
export type Input = { g: number[]; s: number[] };

export const example: Input = { g: [4, 1, 3, 2], s: [3, 1, 2, 1] };

export const fields: InputField[] = [
  { key: "g", label: "kids' needs g", kind: "numbers" },
  { key: "s", label: "cookie sizes s", kind: "numbers" },
];

export function prepare(raw: Input): Prepared<Input> {
  if (!raw.g.length) return { error: "Give at least one kid." };
  if (raw.g.length > 8 || raw.s.length > 8) return { error: "Use at most 8 kids and 8 cookies so the animation fits." };
  if ([...raw.g, ...raw.s].some((x) => !Number.isInteger(x) || x < 1 || x > 99)) return { error: "Needs and sizes are whole numbers from 1 to 99." };
  return { input: raw };
}

type Ask = { ask?: { q: string; options: string[]; answer: number } };
const sortCost = (n: number) => Math.ceil(n * Math.log2(n + 1));

const scan: Approach<Input> = {
  id: "scan",
  name: "Smallest fitting cookie for each kid",
  code: `function findContentChildren(g, s)
    sort g
    used ← array of length(s), all false
    count ← 0
    for each kid in g
        pick ← none
        for j ← 0 to length(s) - 1
            if not used[j] and s[j] ≥ kid
                if pick = none or s[j] < s[pick]
                    pick ← j
        if pick ≠ none
            used[pick] ← true, count ← count + 1
    return count
`,
  run({ g: g0, s }, t) {
    const g = [...g0].sort((a, b) => a - b);
    t.op(sortCost(g.length));
    const used: boolean[] = s.map(() => false);
    const fed: Record<number, Tone> = {};
    let count = 0, asked = 0;
    const cookies = (extra: Record<string, Tone> = {}) => ({ title: "cookies s", rows: [s], tones: { ...Object.fromEntries(s.map((_, j) => [`0,${j}`, (used[j] ? "settled" : "visited") as Tone]).filter(([, tn]) => tn === "settled")), ...extra } });
    t.step({ title: "Sort the kids", line: 2, array: g, grid: cookies(), vars: { count },
      message: `Kids sorted by need: ${g.join(", ")}. A kid is happy with a cookie at least as big as their need. Each kid, smallest need first, takes the smallest cookie that still fits, so bigger cookies stay for bigger needs.` });
    g.forEach((kid, i) => {
      let pick = -1;
      for (let j = 0; j < s.length; j++) { t.op(); if (!used[j] && s[j] >= kid && (pick < 0 || s[j] < s[pick])) pick = j; }
      let ask: Ask = {};
      if (asked < 2 && i > 0) { asked++; const fits = pick >= 0; const opts = asked % 2 ? ["A cookie fits", "No cookie fits"] : ["No cookie fits", "A cookie fits"]; ask = { ask: { q: `Kid ${i} needs ${kid}. Free cookies: ${s.filter((_, j) => !used[j]).join(", ") || "none"}. Does one fit?`, options: opts, answer: opts.indexOf(fits ? "A cookie fits" : "No cookie fits") } }; }
      if (pick >= 0) { used[pick] = true; count++; fed[i] = "settled"; }
      t.step({ ...ask, title: pick >= 0 ? `Kid ${i}: cookie ${s[pick]}` : `Kid ${i}: none fits`, line: pick >= 0 ? 12 : 11, array: g, pointers: { i }, tones: { ...fed, [i]: pick >= 0 ? "found" : "miss" }, grid: cookies(pick >= 0 ? { [`0,${pick}`]: "found" } : {}), vars: { kid, count },
        message: pick >= 0 ? `Kid ${i} needs ${kid}. Scanning all ${s.length} cookies, the smallest free one that's big enough is ${s[pick]}: give it. ${count} fed.` : `Kid ${i} needs ${kid}, and no free cookie is that big. This kid goes without.` });
    });
    t.step({ title: "Answer", line: 13, array: g, tones: fed, grid: cookies(), vars: { answer: count }, done: "found",
      message: `${count} kid${count === 1 ? "" : "s"} fed. Each kid scanned every cookie: O(n · m).` });
  },
};

const twoPointers: Approach<Input> = {
  id: "twoPointers",
  name: "Sort both, two pointers",
  code: `function findContentChildren(g, s)
    sort g, sort s
    i ← 0, j ← 0  // kid, cookie
    while i < length(g) and j < length(s)
        if s[j] ≥ g[i]
            i ← i + 1  // kid i is fed
        j ← j + 1  // cookie j is used or too small
    return i
`,
  run({ g: g0, s: s0 }, t) {
    const g = [...g0].sort((a, b) => a - b), s = [...s0].sort((a, b) => a - b);
    t.op(sortCost(g.length) + sortCost(s.length));
    const kidT: Record<number, Tone> = {}, ckT: Record<string, Tone> = {};
    const cookies = (extra: Record<string, Tone> = {}) => ({ title: "cookies s, sorted", rows: [s], tones: { ...ckT, ...extra } });
    let i = 0, j = 0, asked = 0;
    t.step({ title: "Sort both", line: 2, array: g, grid: cookies(), vars: { i, j },
      message: `Kids by need: ${g.join(", ")}. Cookies by size: ${s.join(", ")}. Walk both from the small end: the smallest cookie either fits the neediest-but-smallest kid or is too small for everyone left.` });
    while (i < g.length && j < s.length) {
      t.op();
      const fits = s[j] >= g[i];
      let ask: Ask = {};
      if (asked < 4) { asked++; const opts = asked % 2 ? ["Yes: feed the kid", "No: skip the cookie"] : ["No: skip the cookie", "Yes: feed the kid"]; ask = { ask: { q: `Cookie ${s[j]}, kid needing ${g[i]}. Does it fit?`, options: opts, answer: opts.indexOf(fits ? "Yes: feed the kid" : "No: skip the cookie") } }; }
      const [i0, j0] = [i, j];
      if (fits) { kidT[i] = "settled"; ckT[`0,${j}`] = "settled"; i++; } else ckT[`0,${j}`] = "discard";
      j++;
      t.step({ ...ask, title: fits ? `${s[j0]} feeds ${g[i0]}` : `${s[j0]} too small`, key: true, line: fits ? 6 : 7, array: g, pointers: { i: i0 }, tones: { ...kidT, [i0]: fits ? "found" : "compare" }, grid: cookies({ [`0,${j0}`]: fits ? "found" : "miss" }), badge: { at: i0, text: `${s[j0]} ${fits ? "≥" : "<"} ${g[i0]}` }, vars: { i, j },
        message: fits ? `${s[j0]} ≥ ${g[i0]}: the smallest cookie left fits the smallest need left. Give it; move to the next kid and the next cookie.` : `${s[j0]} < ${g[i0]}: this cookie is too small for this kid, and every kid after needs at least as much. Nobody can use it: move to the next cookie.` });
    }
    t.step({ title: "Answer", line: 8, array: g, tones: kidT, grid: cookies(), vars: { answer: i }, done: "found",
      message: `${i < g.length ? "Out of cookies" : "Every kid is fed"}: ${i} kid${i === 1 ? "" : "s"} fed. Sorting costs O(n log n + m log m); the walk is one pass.` });
  },
};

export const approaches = { scan, twoPointers };

export const growth = measureGrowth(
  [{ approach: scan, slot: 1 }, { approach: twoPointers, slot: 2 }],
  (n) => ({ g: Array.from({ length: n }, (_, i) => 2 * i + 1), s: Array.from({ length: n }, (_, i) => 2 * (n - i)) }),
  [8, 16, 32, 64, 128],
);
