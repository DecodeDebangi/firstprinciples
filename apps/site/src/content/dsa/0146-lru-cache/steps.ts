import { measureGrowth, type Approach, type InputField, type ListRow, type Prepared, type Tone } from "@firstprinciples/ui";

export type Input = { capacity: number; ops: string };
export const example: Input = { capacity: 2, ops: "put 4 40, put 7 70, get 4, put 9 90, get 7, put 4 45, get 4, get 9" };
export const fields: InputField[] = [
  { key: "capacity", label: "capacity", kind: "number" },
  { key: "ops", label: "operations", kind: "raw", hint: "put key value, get key" },
];

type Op = { kind: "get"; key: number } | { kind: "put"; key: number; val: number };
function parse(s: string): Op[] | string {
  const out: Op[] = [];
  for (const part of s.split(",").map((x) => x.trim()).filter(Boolean)) {
    const w = part.split(/\s+/);
    const nums = w.slice(1).map(Number);
    if (nums.some((x) => !Number.isInteger(x))) return `"${part}": keys and values must be whole numbers.`;
    if (w[0] === "get" && nums.length === 1) out.push({ kind: "get", key: nums[0] });
    else if (w[0] === "put" && nums.length === 2) out.push({ kind: "put", key: nums[0], val: nums[1] });
    else return `"${part}" isn't an operation. Use "put key value" or "get key".`;
  }
  return out;
}

export function prepare(raw: Input): Prepared<Input> {
  if (!Number.isInteger(raw.capacity) || raw.capacity < 1 || raw.capacity > 4) return { error: "Pick a capacity from 1 to 4, so the list fits." };
  const ops = parse(raw.ops);
  if (typeof ops === "string") return { error: ops };
  if (!ops.length) return { error: "Give at least one operation." };
  if (ops.length > 10) return { error: "Keep it to at most 10 operations." };
  return { input: raw };
}

type Ask = { ask?: { q: string; options: string[]; answer: number } };
type E = { key: number; val: number };
const HEAD = { id: "head", val: "head", kind: "dummy" as const };
const TAIL = { id: "tail", val: "tail", kind: "dummy" as const };
const opText = (op: Op) => (op.kind === "get" ? `get(${op.key})` : `put(${op.key}, ${op.val})`);
function getAsk(op: Op, order: E[], asked: number): Ask {
  if (op.kind !== "get") return {};
  const hit = order.find((e) => e.key === op.key);
  const opts = [hit ? String(hit.val) : "-1", hit ? "-1" : "the value it had"];
  const o2 = asked % 2 ? opts : [...opts].reverse();
  return { ask: { q: `${opText(op)}: what comes back?`, options: o2, answer: o2.indexOf(opts[0]) } };
}

const scan: Approach<Input> = {
  id: "list",
  name: "Items in use order, searched one by one",
  code: `class LRUCache
    constructor(capacity)
        this.cap ← capacity
        this.items ← []  // most recent first
    function get(key)
        i ← index of key in this.items  // O(n)
        if i = none
            return -1
        move this.items[i] to the front
        return this.items[0].val
    function put(key, val)
        i ← index of key in this.items
        if i ≠ none
            remove this.items[i]
        insert [key, val] at the front
        if length(this.items) > this.cap
            remove the last item
`,
  run({ capacity, ops: text }, t) {
    const ops = parse(text) as Op[], out: number[] = [];
    let order: E[] = [];
    const cells = () => order.map((e) => `${e.key}:${e.val}`);
    t.step({ title: "Start", line: 4, array: [], vars: { capacity }, message: `Keep the items in a plain list, most recently used first. It holds at most ${capacity}; the last item is the one used longest ago.` });
    for (const op of ops) {
      const idx = order.findIndex((e) => e.key === op.key);
      t.op(idx < 0 ? order.length : idx + 1);
      if (op.kind === "get") {
        if (idx < 0) { out.push(-1); t.step({ title: opText(op), line: 8, array: cells(), tones: Object.fromEntries(order.map((_, i) => [i, "discard" as Tone])), vars: { returned: -1 }, message: `Search all ${order.length} item${order.length === 1 ? "" : "s"}: key ${op.key} isn't there. Return -1.` }); continue; }
        const e = order[idx];
        order = [e, ...order.filter((_, j) => j !== idx)];
        out.push(e.val);
        t.op(idx);
        t.step({ title: opText(op), line: 10, array: cells(), tones: { 0: "found" }, vars: { returned: e.val }, message: `Found key ${op.key} after checking ${idx + 1} item${idx ? "s" : ""}. Move it to the front (shifting ${idx} item${idx === 1 ? "" : "s"}) and return ${e.val}.` });
        continue;
      }
      if (idx >= 0) order.splice(idx, 1);
      order.unshift({ key: op.key, val: op.val });
      t.op(order.length);
      let gone: E | undefined;
      if (order.length > capacity) gone = order.pop();
      t.step({ title: opText(op), line: gone ? 17 : 15, array: cells(), tones: { 0: "found" }, vars: { size: order.length }, message: `${idx >= 0 ? `Key ${op.key} was cached: remove the old entry. ` : ""}Insert ${op.key}:${op.val} at the front, shifting the rest.${gone ? ` Too many items: drop the last one, ${gone.key}:${gone.val}.` : ""}` });
    }
    t.step({ title: "Answer", line: 1, array: cells(), vars: { answer: JSON.stringify(out) }, done: "found", message: `get results: [${out.join(", ")}]. Every call searches and shifts the list: O(capacity) each.` });
  },
};

const lru: Approach<Input> = {
  id: "lru",
  name: "Map plus doubly linked list",
  code: `class LRUCache
    constructor(capacity)
        this.cap ← capacity
        this.map ← empty map  // key → node
        this.head ← new Node()  // sentinels
        this.tail ← new Node()
        this.head.next ← this.tail
        this.tail.prev ← this.head
    function get(key)
        if key not in this.map then return -1
        node ← this.map[key]
        this.moveToFront(node)
        return node.val
    function put(key, val)
        if key in this.map
            this.map[key].val ← val
            this.moveToFront(this.map[key])
            return
        node ← new Node(key, val)
        this.map[key] ← node
        this.addFront(node)
        if size of this.map > this.cap
            old ← this.tail.prev  // least recent
            this.unlink(old)
            remove old.key from this.map
    function unlink(node)
        node.prev.next ← node.next
        node.next.prev ← node.prev
    function addFront(node)
        node.prev ← this.head
        node.next ← this.head.next
        this.head.next.prev ← node
        this.head.next ← node
    function moveToFront(node)
        this.unlink(node)
        this.addFront(node)
`,
  run({ capacity, ops: text }, t) {
    const ops = parse(text) as Op[], out: number[] = [];
    let order: E[] = [], asked = 0;
    const evicted: E[] = [];
    const nid = (k: number) => `k${k}`;
    const draw = (tones: Record<number, Tone> = {}): ListRow[] => {
      const nodes = [HEAD, ...order.map((e) => ({ id: nid(e.key), val: `${e.key}:${e.val}` })), TAIL];
      const rows: ListRow[] = [{ nodes, arrows: nodes.slice(1).map(() => "double" as const), tones: Object.fromEntries(Object.entries(tones).map(([k, tn]) => [nid(Number(k)), tn])) }];
      if (evicted.length) { const e = evicted[evicted.length - 1]; rows.push({ label: "evicted", nodes: [{ id: `${nid(e.key)}-gone`, val: `${e.key}:${e.val}` }], arrows: [], tones: { [`${nid(e.key)}-gone`]: "discard" } }); }
      return rows;
    };
    const map = (hl?: number) => ({ title: "map: key → node", entries: [...order].sort((a, b) => a.key - b.key).map((e) => [String(e.key), `node ${e.key}:${e.val}`] as [string, string]), highlight: hl === undefined ? undefined : String(hl) });
    t.step({ title: "Start", line: 8, array: [], lists: draw(), map: map(), vars: { capacity }, message: `The map finds any key's node in O(1). The doubly linked list keeps nodes in order of use, most recent next to head; the one before tail is the next to go.` });
    for (const op of ops) {
      t.op();
      const idx = order.findIndex((e) => e.key === op.key);
      if (op.kind === "get") {
        const ask = asked < 3 ? (asked++, getAsk(op, order, asked)) : {};
        if (idx < 0) { out.push(-1); t.step({ ...ask, title: opText(op), line: 10, array: [], lists: draw(), map: map(), vars: { returned: -1 }, message: `Key ${op.key} isn't in the map${evicted.some((e) => e.key === op.key) ? " (it was evicted)" : ""}: return -1.` }); continue; }
        const e = order[idx];
        order = [e, ...order.filter((_, j) => j !== idx)];
        out.push(e.val);
        t.step({ ...ask, title: opText(op), line: 12, array: [], lists: draw({ [e.key]: "found" }), map: map(e.key), vars: { returned: e.val }, message: `The map gives key ${op.key}'s node. Unlink it and add it after head (a few pointer changes), then return ${e.val}.` });
        continue;
      }
      if (idx >= 0) {
        order[idx] = { key: op.key, val: op.val };
        const e = order[idx];
        order = [e, ...order.filter((_, j) => j !== idx)];
        t.step({ title: opText(op), line: 17, array: [], lists: draw({ [e.key]: "found" }), map: map(e.key), vars: { size: order.length }, message: `Key ${op.key} is cached: set its value to ${op.val} and move its node to the front.` });
        continue;
      }
      const full = order.length === capacity;
      const lastKey = full ? order[order.length - 1].key : undefined;
      let ask: Ask = {};
      if (full && capacity > 1 && asked < 4) { asked++; const opts = [`${lastKey}, next to tail`, `${order[0].key}, next to head`], o2 = asked % 2 ? opts : [...opts].reverse(); ask = { ask: { q: `The cache is full and ${op.key} is new. Which key gets evicted?`, options: o2, answer: o2.indexOf(opts[0]) } }; }
      order = [{ key: op.key, val: op.val }, ...order];
      t.step({ ...ask, title: opText(op), line: 21, array: [], lists: draw({ [op.key]: "found", ...(full ? { [lastKey!]: "miss" } : {}) }), map: map(op.key), vars: { size: order.length }, message: `New key: make a node, map ${op.key} to it, add it after head.${full ? ` That's ${order.length} items, one too many.` : ""}` });
      if (full) {
        const old = order.pop()!;
        evicted.push(old);
        t.op();
        t.step({ title: `Evict ${old.key}`, line: 25, array: [], lists: draw(), map: map(), vars: { size: order.length }, message: `tail.prev is key ${old.key}, used longest ago. Unlink it and remove it from the map.` });
      }
    }
    t.step({ title: "Answer", line: 1, array: [], lists: draw(Object.fromEntries(order.map((e) => [e.key, "settled" as Tone]))), map: map(), vars: { answer: JSON.stringify(out) }, done: "found", message: `get results: [${out.join(", ")}]. Every call is O(1): a map lookup plus a few pointer changes.` });
  },
};

export const approaches = { list: scan, lru };

export const growth = measureGrowth(
  [{ approach: scan, slot: 1 }, { approach: lru, slot: 2 }],
  (n) => ({ capacity: n, ops: Array.from({ length: n }, (_, i) => `put ${i} ${i}`).concat(Array.from({ length: n }, (_, i) => `get ${i}`)).join(", ") }),
  [8, 16, 32, 64],
);
