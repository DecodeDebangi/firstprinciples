import { measureGrowth, type Approach, type InputField, type ListRow, type Prepared, type Tone } from "@firstprinciples/ui";

export type Input = { capacity: number; ops: string };
export const example: Input = { capacity: 2, ops: "put 1 10, put 2 20, get 1, put 3 30, get 2, get 3, put 4 40, get 1, get 3, get 4" };
export const fields: InputField[] = [
  { key: "capacity", label: "capacity", kind: "number" },
  { key: "ops", label: "operations", kind: "raw", hint: "put key value, get key" },
];

type Op = { kind: "get"; key: number } | { kind: "put"; key: number; val: number };
function parse(s: string): Op[] | string {
  const out: Op[] = [];
  for (const part of s.split(",").map((x) => x.trim()).filter(Boolean)) {
    const w = part.split(/\s+/), nums = w.slice(1).map(Number);
    if (nums.some((x) => !Number.isInteger(x))) return `"${part}": keys and values must be whole numbers.`;
    if (w[0] === "get" && nums.length === 1) out.push({ kind: "get", key: nums[0] });
    else if (w[0] === "put" && nums.length === 2) out.push({ kind: "put", key: nums[0], val: nums[1] });
    else return `"${part}" isn't an operation. Use "put key value" or "get key".`;
  }
  return out;
}

export function prepare(raw: Input): Prepared<Input> {
  if (!Number.isInteger(raw.capacity) || raw.capacity < 1 || raw.capacity > 4) return { error: "Pick a capacity from 1 to 4." };
  const ops = parse(raw.ops);
  if (typeof ops === "string") return { error: ops };
  if (!ops.length) return { error: "Give at least one operation." };
  if (ops.length > 12) return { error: "Keep it to at most 12 operations." };
  return { input: raw };
}

type Ask = { ask?: { q: string; options: string[]; answer: number } };
type It = { key: number; val: number; freq: number; last: number };
const opText = (op: Op) => (op.kind === "get" ? `get(${op.key})` : `put(${op.key}, ${op.val})`);
/** The key to evict: smallest freq, ties broken by the oldest last use. */
const victim = (items: It[]) => items.reduce((a, b) => (b.freq < a.freq || (b.freq === a.freq && b.last < a.last) ? b : a));

function simulate(capacity: number, ops: Op[], t: Parameters<Approach<Input>["run"]>[1], fast: boolean) {
  const items = new Map<number, It>(), out: number[] = [];
  let clock = 0, asked = 0;
  const panel = (hl?: number) => ({ title: "key → value, uses", entries: [...items.values()].sort((a, b) => a.key - b.key).map((e) => [String(e.key), `${e.val}, used ${e.freq}×`] as [string, string]), highlight: hl === undefined ? undefined : String(hl) });
  const lists = (tones: Record<number, Tone> = {}, gone?: It): ListRow[] => {
    const fs = [...new Set([...items.values()].map((e) => e.freq))].sort((a, b) => a - b);
    const rows: ListRow[] = fs.map((f) => { const xs = [...items.values()].filter((e) => e.freq === f).sort((a, b) => b.last - a.last); return { label: `used ${f}×`, nodes: xs.map((e) => ({ id: `k${e.key}`, val: e.key })), arrows: xs.slice(1).map(() => "double" as const), tones: Object.fromEntries(xs.filter((e) => tones[e.key]).map((e) => [`k${e.key}`, tones[e.key]])), compact: true }; });
    if (gone) rows.push({ label: "evicted", nodes: [{ id: `g${gone.key}`, val: gone.key }], arrows: [], tones: { [`g${gone.key}`]: "discard" }, compact: true });
    return rows;
  };
  const cells = () => [...items.values()].sort((a, b) => a.key - b.key).map((e) => `${e.key}·${e.freq}×`);
  const view = (tones: Record<number, Tone> = {}, gone?: It) => (fast ? { array: [] as string[], lists: lists(tones, gone) } : { array: cells(), tones: Object.fromEntries([...items.values()].sort((a, b) => a.key - b.key).map((e, i) => [i, tones[e.key]]).filter(([, tn]) => tn)) as Record<number, Tone> });
  t.step({ title: "Start", line: 2, ...view(), map: panel(), vars: { capacity }, message: fast ? `Group keys by how often they've been used, one list per count, most recent first. minFreq names the smallest count, so the key to evict is the last one in that list.` : `Store each key with its value, its use count and when it was last used. When full, scan for the least used key, breaking ties by the oldest use.` });
  for (const op of ops) {
    t.op();
    const it = items.get(op.key);
    if (op.kind === "get") {
      let ask: Ask = {};
      if (asked < 2) { asked++; const opts = [it ? String(it.val) : "-1", it ? "-1" : "the value it had"], o2 = asked % 2 ? opts : [...opts].reverse(); ask = { ask: { q: `${opText(op)}: what comes back?`, options: o2, answer: o2.indexOf(opts[0]) } }; }
      if (!it) { out.push(-1); t.step({ ...ask, title: opText(op), line: fast ? 13 : 8, ...view(), map: panel(), vars: { returned: -1 }, message: `Key ${op.key} isn't cached: -1.` }); continue; }
      it.freq++; it.last = ++clock; out.push(it.val);
      if (fast) t.op(2);
      t.step({ ...ask, title: opText(op), line: fast ? 14 : 9, ...view({ [op.key]: "found" }), map: panel(op.key), vars: { returned: it.val }, message: `Return ${it.val}. Key ${op.key} now has ${it.freq} uses${fast ? `: move it from the "used ${it.freq - 1}×" list to the front of "used ${it.freq}×"` : ""}.` });
      continue;
    }
    if (it) { it.val = op.val; it.freq++; it.last = ++clock; t.step({ title: opText(op), line: fast ? 17 : 12, ...view({ [op.key]: "found" }), map: panel(op.key), vars: {}, message: `Key ${op.key} is cached: set ${op.val} and count a use (${it.freq}).` }); continue; }
    let gone: It | undefined;
    if (items.size === capacity) {
      const all = [...items.values()];
      gone = victim(all);
      t.op(fast ? 1 : all.length);
      const ties = all.filter((e) => e.freq === gone!.freq);
      let ask: Ask = {};
      if (asked < 4 && all.length > 1) { asked++; const other = all.find((e) => e !== gone)!; const opts = [String(gone.key), String(other.key)], o2 = asked % 2 ? opts : [...opts].reverse(); ask = { ask: { q: `Cache full, ${op.key} is new. Uses: ${all.map((e) => `${e.key} → ${e.freq}`).join(", ")}. Which key goes?`, options: o2.map((x) => `key ${x}`), answer: o2.indexOf(String(gone.key)) } }; }
      items.delete(gone.key);
      t.step({ ...ask, title: `Evict ${gone.key}`, line: fast ? 21 : 16, ...view({}, gone), map: panel(), vars: { minFreq: gone.freq }, message: `${ties.length > 1 ? `Keys ${ties.map((e) => e.key).join(" and ")} share the fewest uses (${gone.freq}); ${gone.key} was used longer ago` : `Key ${gone.key} has the fewest uses (${gone.freq})`}. Evict it${fast ? `: it's the back of the "used ${gone.freq}×" list` : " (found by scanning every key)"}.` });
    }
    items.set(op.key, { key: op.key, val: op.val, freq: 1, last: ++clock });
    t.step({ title: opText(op), line: fast ? 23 : 18, ...view({ [op.key]: "found" }), map: panel(op.key), vars: { size: items.size }, message: `Add key ${op.key} with 1 use${fast ? `, at the front of "used 1×"; minFreq is now 1` : ""}.` });
  }
  t.step({ title: "Answer", line: 1, ...view(), map: panel(), vars: { answer: JSON.stringify(out) }, done: "found", message: `get results: [${out.join(", ")}]. ${fast ? "Every call is O(1): map lookups and a few list pointer changes." : "Each eviction scans all keys: O(capacity)."}` });
}

const scan: Approach<Input> = {
  id: "scan",
  name: "Scan for the least used key",
  code: `class LFUCache
    items ← map key → (val, freq, lastUsed)
    clock ← 0  // counts uses
    function use(key)
        items[key].freq += 1
        clock += 1, items[key].lastUsed ← clock
    function get(key)
        if key not in items then return -1
        use(key), return items[key].val
    function put(key, val)
        if key in items
            items[key].val ← val, use(key)
            return
        if size of items = cap
            scan for the smallest freq,
                ties: the smallest lastUsed
            delete that item  // O(capacity)
        clock += 1
        items[key] ← (val, 1, clock)
`,
  run({ capacity, ops }, t) { simulate(capacity, parse(ops) as Op[], t, false); },
};

const buckets: Approach<Input> = {
  id: "lists",
  name: "A list per use count, plus minFreq",
  code: `class LFUCache
    cap ← capacity, minFreq ← 0
    nodes ← map key → node(key, val, freq)
    lists ← map freq → doubly linked list
    function touch(node)  // one more use
        remove node from lists[node.freq]
        if node.freq = minFreq and list now empty
            minFreq += 1
        node.freq += 1
        add node to the front of lists[node.freq]
    function get(key)
        if key not in nodes
            return -1
        touch(nodes[key]), return nodes[key].val
    function put(key, val)
        if key in nodes
            nodes[key].val ← val, touch(nodes[key])
            return
        if size of nodes = cap
            old ← back of lists[minFreq]  // LRU
            remove old from its list and nodes
        nodes[key] ← node(key, val, 1)
        add it to lists[1], minFreq ← 1
`,
  run({ capacity, ops }, t) { simulate(capacity, parse(ops) as Op[], t, true); },
};

export const approaches = { scan, lists: buckets };

export const growth = measureGrowth(
  [{ approach: scan, slot: 1 }, { approach: buckets, slot: 2 }],
  (n) => ({ capacity: 4, ops: Array.from({ length: n }, (_, i) => `put ${i} ${i}`).join(", ") }),
  [8, 16, 32, 64],
);
