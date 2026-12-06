import { measureGrowth, type Approach, type InputField, type ListRow, type Prepared, type Tone } from "@firstprinciples/ui";

export type Input = { home: string; ops: string };
export const example: Input = { home: "home", ops: "visit news, visit blog, visit shop, back 1, back 1, forward 1, visit mail, forward 2, back 3" };
export const fields: InputField[] = [
  { key: "home", label: "homepage", kind: "text", max: 8 },
  { key: "ops", label: "operations", kind: "raw", hint: "visit page, back steps, forward steps" },
];

type Op = { kind: "visit"; page: string } | { kind: "back" | "forward"; steps: number };
function parse(s: string): Op[] | string {
  const out: Op[] = [];
  for (const part of s.split(",").map((x) => x.trim()).filter(Boolean)) {
    const w = part.split(/\s+/);
    if (w.length !== 2) return `"${part}": use "visit page", "back steps" or "forward steps".`;
    if (w[0] === "visit") { if (w[1].length > 8) return `"${w[1]}": keep page names to 8 letters.`; out.push({ kind: "visit", page: w[1] }); }
    else if ((w[0] === "back" || w[0] === "forward") && Number.isInteger(Number(w[1])) && Number(w[1]) >= 1) out.push({ kind: w[0], steps: Number(w[1]) });
    else return `"${part}" isn't an operation. Steps must be whole numbers, 1 or more.`;
  }
  return out;
}

export function prepare(raw: Input): Prepared<Input> {
  if (!raw.home) return { error: "Give a homepage name." };
  const ops = parse(raw.ops);
  if (typeof ops === "string") return { error: ops };
  if (!ops.length) return { error: "Give at least one operation." };
  if (ops.length > 10) return { error: "Keep it to at most 10 operations." };
  if (ops.filter((o) => o.kind === "visit").length > 7) return { error: "At most 7 visits, so the history fits." };
  return { input: raw };
}

type Ask = { ask?: { q: string; options: string[]; answer: number } };
const opText = (op: Op) => (op.kind === "visit" ? `visit ${op.page}` : `${op.kind} ${op.steps}`);
function moveAsk(op: Op, pages: string[], from: number, to: number, asked: number): Ask {
  if (op.kind === "visit") return {};
  const wrong = op.kind === "back" ? Math.min(pages.length - 1, from + 1) : Math.max(0, from - 1);
  const opts = [pages[to], pages[wrong === to ? from : wrong]].filter((x, i, a) => a.indexOf(x) === i);
  if (opts.length < 2) return {};
  const o2 = asked % 2 ? opts : [...opts].reverse();
  return { ask: { q: `On ${pages[from]}. ${opText(op)}: where do you end up?`, options: o2, answer: o2.indexOf(pages[to]) } };
}

const linked: Approach<Input> = {
  id: "list",
  name: "Doubly linked list of pages",
  code: `class BrowserHistory
    constructor(homepage)
        cur ← new node(homepage)
    function visit(url)
        node ← new node(url)
        cur.next ← node  // drops forward pages
        node.prev ← cur
        cur ← node
    function back(steps)
        while steps > 0 and cur.prev ≠ none
            cur ← cur.prev, steps -= 1
        return cur.url
    function forward(steps)
        while steps > 0 and cur.next ≠ none
            cur ← cur.next, steps -= 1
        return cur.url
`,
  run({ home, ops: text }, t) {
    const ops = parse(text) as Op[], out: string[] = [];
    let pages = [home], ids = ["p0"], cur = 0, nid = 1, asked = 0;
    const draw = (tones: Record<string, Tone> = {}, gone: string[] = []): ListRow[] => [
      { nodes: pages.map((p, i) => ({ id: ids[i], val: p })), arrows: pages.slice(1).map(() => "double" as const), pointers: { cur: ids[cur] }, tones },
      ...(gone.length ? [{ label: "dropped", nodes: gone.map((g, i) => ({ id: `g${i}`, val: g })), arrows: gone.slice(1).map(() => null), tones: Object.fromEntries(gone.map((_, i) => [`g${i}`, "discard" as Tone])), compact: true }] : []),
    ];
    t.step({ title: "Start", line: 3, array: [], lists: draw({ [ids[0]]: "active" }), vars: { cur: home }, message: `History starts with ${home}. Each page links to the one before and after it, and cur marks where you are.` });
    for (const op of ops) {
      if (op.kind === "visit") {
        t.op();
        const gone = pages.slice(cur + 1);
        pages = [...pages.slice(0, cur + 1), op.page]; ids = [...ids.slice(0, cur + 1), `p${nid++}`]; cur++;
        t.step({ title: opText(op), line: 8, array: [], lists: draw({ [ids[cur]]: "found" }, gone), vars: { cur: op.page }, message: `Link ${op.page} after the current page and move cur to it.${gone.length ? ` The forward pages (${gone.join(", ")}) are no longer reachable.` : ""}` });
        continue;
      }
      const from = cur, dir = op.kind === "back" ? -1 : 1;
      let s = op.steps;
      while (s > 0 && cur + dir >= 0 && cur + dir < pages.length) { t.op(); cur += dir; s--; }
      const ask = asked < 3 ? (asked++, moveAsk(op, pages, from, cur, asked)) : {};
      out.push(pages[cur]);
      t.step({ ...ask, title: opText(op), line: op.kind === "back" ? 12 : 16, array: [], lists: draw({ [ids[cur]]: "found" }), vars: { cur: pages[cur] }, message: `Follow ${op.kind === "back" ? "prev" : "next"} ${op.steps - s} time${op.steps - s === 1 ? "" : "s"}${s ? `, then the ${op.kind === "back" ? "start" : "end"} stops it` : ""}: ${pages[cur]}.` });
    }
    t.step({ title: "Answer", line: 1, array: [], lists: draw(), vars: { answer: JSON.stringify(out) }, done: "found", message: `back/forward results: [${out.join(", ")}]. Visits are O(1); back and forward walk one node per step: O(steps).` });
  },
};

const arr: Approach<Input> = {
  id: "array",
  name: "Array with cur and last",
  code: `class BrowserHistory
    constructor(homepage)
        pages ← [homepage], cur ← 0, last ← 0
    function visit(url)
        cur += 1
        pages[cur] ← url  // overwrite or append
        last ← cur        // forward pages are gone
    function back(steps)
        cur ← max(0, cur - steps)
        return pages[cur]
    function forward(steps)
        cur ← min(last, cur + steps)
        return pages[cur]
`,
  run({ home, ops: text }, t) {
    const ops = parse(text) as Op[], out: string[] = [], pages = [home];
    let cur = 0, last = 0, asked = 0;
    const tones = (hl: Tone): Record<number, Tone> => { const o: Record<number, Tone> = {}; pages.forEach((_, i) => { if (i > last) o[i] = "discard"; }); o[cur] = hl; return o; };
    t.step({ title: "Start", line: 3, array: [...pages], pointers: { cur, last }, vars: { cur, last }, message: "Keep pages in an array. cur is where you are and last is the furthest page you can go forward to. Cells after last are leftovers, ignored and overwritten later." });
    for (const op of ops) {
      t.op();
      if (op.kind === "visit") {
        cur++; pages[cur] = op.page; last = cur;
        t.step({ title: opText(op), line: 7, array: [...pages], tones: tones("found"), pointers: { cur, last }, vars: { cur, last }, message: `Write ${op.page} at index ${cur} and set last = ${cur}. Anything after it is now out of reach.` });
        continue;
      }
      const from = cur;
      cur = op.kind === "back" ? Math.max(0, cur - op.steps) : Math.min(last, cur + op.steps);
      const ask = asked < 3 ? (asked++, moveAsk(op, pages.slice(0, last + 1), from, cur, asked)) : {};
      out.push(pages[cur]);
      t.step({ ...ask, title: opText(op), line: op.kind === "back" ? 10 : 13, array: [...pages], tones: tones("found"), pointers: { cur, last }, vars: { cur, last }, message: op.kind === "back" ? `cur = max(0, ${from} - ${op.steps}) = ${cur}: ${pages[cur]}.` : `cur = min(${last}, ${from} + ${op.steps}) = ${cur}: ${pages[cur]}.` });
    }
    t.step({ title: "Answer", line: 1, array: [...pages], tones: tones("settled"), vars: { answer: JSON.stringify(out) }, done: "found", message: `back/forward results: [${out.join(", ")}]. Every call is O(1): just index arithmetic.` });
  },
};

export const approaches = { list: linked, array: arr };

export const growth = measureGrowth(
  [{ approach: linked, slot: 1 }, { approach: arr, slot: 2 }],
  (n) => ({ home: "h", ops: [...Array.from({ length: n }, (_, i) => `visit p${i}`), `back ${n}`, `forward ${n}`].join(", ") }),
  [8, 16, 32, 64],
);
