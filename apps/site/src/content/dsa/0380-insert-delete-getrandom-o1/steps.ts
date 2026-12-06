import { measureGrowth, type Approach, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";

/** Operations, comma-separated: "insert 4, remove 4, getRandom". */
export type Input = { ops: string };

export const example: Input = { ops: "insert 4, insert 7, insert 4, insert 9, remove 7, getRandom, insert 2, remove 4, getRandom" };

export const fields: InputField[] = [{ key: "ops", label: "operations (insert x, remove x, getRandom)", kind: "raw" }];

type Op = { kind: "insert" | "remove"; x: number } | { kind: "getRandom" };

export function parseOps(s: string): Op[] | string {
  const out: Op[] = [];
  for (const part of s.split(",").map((p) => p.trim()).filter(Boolean)) {
    const m = part.match(/^(insert|remove)\s+(-?\d+)$/i);
    if (m) out.push({ kind: m[1].toLowerCase() as "insert" | "remove", x: Number(m[2]) });
    else if (/^getrandom$/i.test(part)) out.push({ kind: "getRandom" });
    else return `"${part}" isn't an operation. Use insert x, remove x or getRandom.`;
  }
  return out;
}

export function prepare(raw: Input): Prepared<Input> {
  const ops = parseOps(raw.ops);
  if (typeof ops === "string") return { error: ops };
  if (!ops.length) return { error: "Give at least one operation." };
  if (ops.length > 14) return { error: "Use at most 14 operations so the steps stay short." };
  let size = 0;
  const s = new Set<number>();
  for (const o of ops) {
    if (o.kind === "insert") s.add(o.x);
    else if (o.kind === "remove") s.delete(o.x);
    else if (!s.size) return { error: "getRandom needs at least one number in the set at that point." };
    size = Math.max(size, s.size);
  }
  if (size > 10) return { error: "Keep at most 10 numbers in the set at once." };
  return { input: raw };
}

/** A fixed sequence of "random" picks, so a replay shows the same steps. */
function picker() {
  let seed = 7;
  return (k: number) => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed % k; };
}
/** What every version must agree on: the true/false results, then what's left, in order. */
const summary = (results: boolean[], left: number[]) => `${results.join(",")} | ${[...left].sort((a, b) => a - b).join(",")}`;

const plainList: Approach<Input> = {
  id: "list",
  name: "A plain list",
  code: `items ← empty list

function insert(x)
    if x in items  // scans the list
        return false
    items.push(x)
    return true

function remove(x)
    i ← index of x in items  // scans
    if i is none
        return false
    delete items[i]  // shifts the rest left
    return true

function getRandom()
    return items[random index]
`,
  run({ ops }, t) {
    const list = parseOps(ops) as Op[];
    const items: number[] = [], results: boolean[] = [];
    const rnd = picker();
    t.step({ title: "Start", line: 1, array: [], vars: {}, message: "Keep the numbers in a list. Picking a random one is easy (a random index), but finding a number means scanning the list." });
    for (const o of list) {
      if (o.kind === "getRandom") {
        t.op();
        const i = rnd(items.length);
        t.step({ title: "getRandom", line: 17, array: [...items], tones: { [i]: "found" }, pointers: { i }, vars: { got: items[i] }, message: `getRandom(): a random index, ${i}, holds ${items[i]}. O(1).` });
        continue;
      }
      const at = items.indexOf(o.x);
      t.op(at >= 0 ? at + 1 : items.length || 1);
      const scanned: Record<number, Tone> = Object.fromEntries(items.map((_, k) => [k, "compare" as Tone]).slice(0, at >= 0 ? at : items.length));
      if (o.kind === "insert") {
        if (at >= 0) { results.push(false); t.step({ title: `insert ${o.x}`, line: 5, array: [...items], tones: { ...scanned, [at]: "miss" }, vars: { result: false }, message: `insert(${o.x}): scanning finds ${o.x} already there. false.` }); continue; }
        items.push(o.x); results.push(true);
        t.step({ title: `insert ${o.x}`, line: 7, array: [...items], tones: { ...scanned, [items.length - 1]: "found" }, vars: { result: true }, message: `insert(${o.x}): scanned all ${items.length - 1} number${items.length === 2 ? "" : "s"} to be sure it's new, then appended it. true.` });
      } else {
        if (at < 0) { results.push(false); t.step({ title: `remove ${o.x}`, line: 12, array: [...items], tones: scanned, vars: { result: false }, message: `remove(${o.x}): scanned everything, not there. false.` }); continue; }
        const moved = items.length - 1 - at;
        items.splice(at, 1); results.push(true);
        t.op(moved);
        t.step({ title: `remove ${o.x}`, line: 13, array: [...items], tones: Object.fromEntries(items.map((_, k) => [k, (k >= at ? "compare" : "settled") as Tone])), vars: { result: true }, message: `remove(${o.x}): found it at index ${at} after a scan, deleted it, and shifted the ${moved} number${moved === 1 ? "" : "s"} after it left. true, but O(n).` });
      }
    }
    t.step({ title: "Done", line: 17, array: [...items], vars: { answer: summary(results, items) }, done: "found", message: "getRandom is O(1), but insert and remove each scan the list: O(n)." });
  },
};

const setOnly: Approach<Input> = {
  id: "set",
  name: "A hash set",
  code: `items ← empty set

function insert(x)
    if x in items
        return false
    items.add(x)
    return true

function remove(x)
    if x not in items
        return false
    items.delete(x)
    return true

function getRandom()
    k ← random number from 0 to size - 1
    walk the set and return its k-th number
`,
  run({ ops }, t) {
    const list = parseOps(ops) as Op[];
    const items = new Set<number>(), results: boolean[] = [];
    const rnd = picker();
    const map = (hl?: number) => ({ map: { title: "set", entries: [...items].map((v) => [String(v), "✓"] as [string, string]), highlight: hl === undefined ? undefined : String(hl) } });
    t.step({ title: "Start", line: 1, array: [], ...map(), vars: {}, message: "A hash set answers \"is x in it?\" in O(1), so insert and remove are fast. But a set has no positions, so picking its k-th number means walking it." });
    for (const o of list) {
      if (o.kind === "getRandom") {
        const arr = [...items];
        const k = rnd(arr.length);
        t.op(k + 1);
        t.step({ title: "getRandom", line: 17, array: arr, tones: { ...Object.fromEntries(arr.slice(0, k).map((_, j) => [j, "compare" as Tone])), [k]: "found" }, ...map(arr[k]), vars: { k, got: arr[k] },
          message: `getRandom(): k = ${k}. A set can't jump to its k-th number, so walk it: ${k + 1} step${k ? "s" : ""} to reach ${arr[k]}. O(n).` });
        continue;
      }
      t.op();
      const has = items.has(o.x);
      if (o.kind === "insert") {
        if (!has) items.add(o.x);
        results.push(!has);
        t.step({ title: `insert ${o.x}`, line: has ? 5 : 7, array: [...items], ...map(o.x), vars: { result: !has }, message: has ? `insert(${o.x}): already in the set. false.` : `insert(${o.x}): one hash lookup says it's new; add it. true, in O(1).` });
      } else {
        if (has) items.delete(o.x);
        results.push(has);
        t.step({ title: `remove ${o.x}`, line: has ? 13 : 11, array: [...items], ...map(), vars: { result: has }, message: has ? `remove(${o.x}): delete it from the set. true, in O(1).` : `remove(${o.x}): not in the set. false.` });
      }
    }
    t.step({ title: "Done", line: 17, array: [...items], ...map(), vars: { answer: summary(results, [...items]) }, done: "found", message: "insert and remove are O(1), but getRandom walks the set: O(n)." });
  },
};

const listAndMap: Approach<Input> = {
  id: "both",
  name: "List + index map, swap with last",
  code: `items ← empty list
where ← empty map  // value → its index

function insert(x)
    if x in where
        return false
    where[x] ← length(items)
    items.push(x)
    return true

function remove(x)
    if x not in where
        return false
    i ← where[x]
    last ← items.last()
    items[i] ← last  // move last into the gap
    where[last] ← i
    items.pop()
    delete where[x]
    return true

function getRandom()
    return items[random index]
`,
  run({ ops }, t) {
    const list = parseOps(ops) as Op[];
    const items: number[] = [], where = new Map<number, number>(), results: boolean[] = [];
    const rnd = picker();
    let asked = 0;
    const map = (hl?: number) => ({ map: { title: "where (value → index)", entries: [...where].map(([v, i]) => [String(v), String(i)] as [string, string]), highlight: hl === undefined ? undefined : String(hl) } });
    t.step({ title: "Start", line: 2, array: [], ...map(), vars: {}, message: "Use both: a list, so a random index works, and a map from each value to its index, so finding a value is O(1). The trick is removing without a gap: move the last number into the hole." });
    for (const o of list) {
      if (o.kind === "getRandom") {
        t.op();
        const i = rnd(items.length);
        t.step({ title: "getRandom", line: 23, array: [...items], tones: { [i]: "found" }, pointers: { i }, ...map(items[i]), vars: { got: items[i] }, message: `getRandom(): random index ${i} holds ${items[i]}. O(1).` });
        continue;
      }
      t.op();
      const has = where.has(o.x);
      if (o.kind === "insert") {
        if (has) { results.push(false); t.step({ title: `insert ${o.x}`, line: 6, array: [...items], tones: { [where.get(o.x)!]: "miss" }, ...map(o.x), vars: { result: false }, message: `insert(${o.x}): the map already has it. false.` }); continue; }
        where.set(o.x, items.length); items.push(o.x); results.push(true);
        t.step({ title: `insert ${o.x}`, line: 9, array: [...items], tones: { [items.length - 1]: "found" }, ...map(o.x), vars: { result: true }, message: `insert(${o.x}): append it at index ${items.length - 1} and record that in the map. true, O(1).` });
      } else {
        if (!has) { results.push(false); t.step({ title: `remove ${o.x}`, line: 13, array: [...items], ...map(), vars: { result: false }, message: `remove(${o.x}): not in the map. false.` }); continue; }
        const i = where.get(o.x)!, last = items[items.length - 1];
        const ask = asked++ < 2 ? { ask: { q: `remove(${o.x}): it sits at index ${i}, and the last number is ${last}. How do we delete it in O(1)?`, options: [`Put ${last} at index ${i}, then drop the last slot`, `Shift everything after index ${i} left`, "Leave a gap at its index"], answer: 0 } } : {};
        items[i] = last; where.set(last, i); items.pop(); where.delete(o.x); results.push(true);
        t.step({ ...ask, title: `remove ${o.x}`, line: 18, array: [...items], tones: i < items.length ? { [i]: "found" } : {}, ...(i < items.length ? { move: { from: items.length, to: i } } : {}), ...map(last), vars: { result: true },
          message: i < items.length ? `remove(${o.x}): the map says index ${i}. Move the last number, ${last}, into that slot, update its index to ${i}, and pop the end. Nothing shifts: O(1).` : `remove(${o.x}): it's the last number, so just pop it. O(1).` });
      }
    }
    t.step({ title: "Done", line: 23, array: [...items], ...map(), vars: { answer: summary(results, items) }, done: "found", message: "All three operations are O(1) on average: the list gives positions, the map gives lookups." });
  },
};

export const approaches = { list: plainList, set: setOnly, both: listAndMap };

/** n inserts, then n getRandoms and n removes. */
const worst = (n: number): Input => ({ ops: [...Array.from({ length: n }, (_, i) => `insert ${i}`), ...Array.from({ length: n }, () => "getRandom"), ...Array.from({ length: n }, (_, i) => `remove ${i}`)].join(", ") });
export const growth = measureGrowth(
  [{ approach: plainList, slot: 1 }, { approach: setOnly, slot: 2 }, { approach: listAndMap, slot: 3 }],
  worst,
  [8, 16, 32, 64, 128],
);
