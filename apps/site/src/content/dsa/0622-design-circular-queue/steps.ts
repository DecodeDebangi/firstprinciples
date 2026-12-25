import { measureGrowth, type Approach, type InputField, type ListRow, type Prepared, type Tone } from "@firstprinciples/ui";

export type Input = { k: number; ops: string };
export const example: Input = { k: 3, ops: "isempty, enqueue 4, enqueue 8, enqueue 2, isfull, enqueue 6, dequeue, enqueue 6, front, rear, dequeue, isfull" };
export const fields: InputField[] = [
  { key: "k", label: "capacity k", kind: "number" },
  { key: "ops", label: "operations", kind: "raw", hint: "enqueue x, dequeue, front, rear, isempty, isfull" },
];

type Op = { kind: "enqueue"; x: number } | { kind: "dequeue" | "front" | "rear" | "isempty" | "isfull" };
const NAMES = ["dequeue", "front", "rear", "isempty", "isfull"] as const;
function parse(s: string): Op[] | string {
  const out: Op[] = [];
  for (const part of s.split(",").map((x) => x.trim().toLowerCase()).filter(Boolean)) {
    const w = part.split(/\s+/);
    if (w[0] === "enqueue" && w.length === 2 && Number.isInteger(Number(w[1]))) out.push({ kind: "enqueue", x: Number(w[1]) });
    else if (w.length === 1 && (NAMES as readonly string[]).includes(w[0])) out.push({ kind: w[0] as (typeof NAMES)[number] });
    else return `"${part}" isn't an operation. Use enqueue x, dequeue, front, rear, isempty or isfull.`;
  }
  return out;
}

export function prepare(raw: Input): Prepared<Input> {
  if (!Number.isInteger(raw.k) || raw.k < 1 || raw.k > 6) return { error: "Pick a capacity from 1 to 6." };
  const ops = parse(raw.ops);
  if (typeof ops === "string") return { error: ops };
  if (!ops.length) return { error: "Give at least one operation." };
  if (ops.length > 12) return { error: "Keep it to at most 12 operations." };
  return { input: raw };
}

type Ask = { ask?: { q: string; options: string[]; answer: number } };
const opText = (op: Op) => (op.kind === "enqueue" ? `enqueue ${op.x}` : op.kind);
type R = number | boolean;

const shifting: Approach<Input> = {
  id: "shift",
  name: "Array that shifts on dequeue",
  code: `class MyCircularQueue
    items ← [], cap ← k
    function enQueue(x)
        if length(items) = cap then return false
        items.push(x), return true
    function deQueue()
        if items is empty then return false
        remove items[0], shifting the rest left
        return true
    function Front()
        if items is empty then return -1
        return items[0]
    function Rear()
        if items is empty then return -1
        return items[last]
    function isEmpty()
        return items is empty
    function isFull()
        return length(items) = cap
`,
  run({ k, ops: text }, t) {
    const ops = parse(text) as Op[], items: number[] = [], out: R[] = [];
    t.step({ title: "Start", line: 2, array: [], vars: { k }, message: `Keep the queue in a plain array, front at index 0. Removing from the front shifts everything left.` });
    for (const op of ops) {
      t.op();
      let r: R, msg: string, line: number, tones: Record<number, Tone> = {};
      if (op.kind === "enqueue") { r = items.length < k; if (r) { items.push(op.x); tones = { [items.length - 1]: "found" }; } msg = r ? `Room left: add ${op.x} at the back.` : `Full (${k} items): return false.`; line = r ? 5 : 4; }
      else if (op.kind === "dequeue") { r = items.length > 0; if (r) { t.op(items.length - 1); const x = items.shift(); msg = `Remove ${x} from the front and shift ${items.length} item${items.length === 1 ? "" : "s"} left.`; } else msg = "Empty: return false."; line = r ? 9 : 7; }
      else if (op.kind === "front") { r = items.length ? items[0] : -1; tones = { 0: "found" }; msg = items.length ? `Front is ${r}.` : "Empty: return -1."; line = items.length ? 12 : 11; }
      else if (op.kind === "rear") { r = items.length ? items[items.length - 1] : -1; tones = { [items.length - 1]: "found" }; msg = items.length ? `Rear is ${r}.` : "Empty: return -1."; line = items.length ? 15 : 14; }
      else if (op.kind === "isempty") { r = items.length === 0; msg = `${items.length} item${items.length === 1 ? "" : "s"}, so isEmpty is ${r}.`; line = 17; }
      else { r = items.length === k; msg = `${items.length} of ${k} slots used, so isFull is ${r}.`; line = 19; }
      out.push(r);
      t.step({ title: opText(op), line, array: items.map(String), tones, vars: { size: items.length, returned: String(r) }, message: msg });
    }
    t.step({ title: "Answer", line: 1, array: items.map(String), vars: { answer: JSON.stringify(out) }, done: "found", message: `[${out.join(", ")}]. Each dequeue shifts up to k items: O(k).` });
  },
};

const ring: Approach<Input> = {
  id: "ring",
  name: "Ring buffer: head and count",
  code: `class MyCircularQueue
    buf ← array of k, head ← 0, count ← 0
    function enQueue(x)
        if count = k then return false
        buf[(head + count) mod k] ← x
        count += 1, return true
    function deQueue()
        if count = 0 then return false
        head ← (head + 1) mod k, count -= 1
        return true
    function Front()
        if count = 0 then return -1
        return buf[head]
    function Rear()
        if count = 0 then return -1
        return buf[(head + count - 1) mod k]
    function isEmpty()
        return count = 0
    function isFull()
        return count = k
`,
  run({ k, ops: text }, t) {
    const ops = parse(text) as Op[], buf: (number | null)[] = Array(k).fill(null), out: R[] = [];
    let head = 0, count = 0, asked = 0;
    const cells = () => buf.map((x, i) => (x === null ? "" : String(x)) + "");
    const live = () => { const o: Record<number, Tone> = {}; for (let i = 0; i < k; i++) { const inQ = (i - head + k) % k < count; if (!inQ && buf[i] !== null) o[i] = "discard"; } return o; };
    t.step({ title: "Start", line: 2, array: cells(), pointers: { head }, vars: { head, count }, message: `A fixed array of ${k} slots used as a ring. head is the front; the queue is the ${count} slots from head onwards, wrapping past the end. Nothing ever shifts.` });
    for (const op of ops) {
      t.op();
      let r: R, msg: string, line: number, tones = live();
      if (op.kind === "enqueue") {
        const slot = (head + count) % k;
        let ask: Ask = {};
        if (count < k && count > 0 && k > 1 && asked < 3) {
          asked++;
          const wrong = head + count < k ? (slot + 1) % k : head + count;
          const opts = [String(slot), String(wrong)], o2 = asked % 2 ? opts : [...opts].reverse();
          ask = { ask: { q: `head ${head}, count ${count}, k ${k}. Which slot does ${op.x} go in?`, options: o2.map((x) => `slot ${x}`), answer: o2.indexOf(String(slot)) } };
        }
        r = count < k;
        if (r) { buf[slot] = op.x; count++; tones = { ...live(), [slot]: "found" }; }
        msg = r ? `Write ${op.x} at (${head} + ${count - 1}) mod ${k} = ${slot}.${head + count - 1 >= k ? " It wrapped around to the start." : ""}` : `count is ${k}: full, return false.`;
        line = r ? 6 : 4;
        out.push(r);
        t.step({ ...ask, title: opText(op), line, array: cells(), tones, pointers: { head }, vars: { head, count, returned: String(r) }, message: msg });
        continue;
      }
      if (op.kind === "dequeue") { r = count > 0; if (r) { const old = head; head = (head + 1) % k; count--; tones = { ...live(), [old]: "discard" }; msg = `Move head from ${old} to ${head}. The old value stays in slot ${old} but is no longer part of the queue.`; } else msg = "count is 0: return false."; line = r ? 10 : 8; }
      else if (op.kind === "front") { r = count ? (buf[head] as number) : -1; if (count) tones[head] = "found"; msg = count ? `Front is slot ${head}: ${r}.` : "count is 0: return -1."; line = count ? 13 : 12; }
      else if (op.kind === "rear") { const s = (head + count - 1 + k) % k; r = count ? (buf[s] as number) : -1; if (count) tones[s] = "found"; msg = count ? `Rear is slot (${head} + ${count} - 1) mod ${k} = ${s}: ${r}.` : "count is 0: return -1."; line = count ? 16 : 15; }
      else if (op.kind === "isempty") { r = count === 0; msg = `count is ${count}, so isEmpty is ${r}. No need to look at the slots.`; line = 18; }
      else { r = count === k; msg = `count is ${count} of ${k}, so isFull is ${r}.`; line = 20; }
      out.push(r);
      t.step({ title: opText(op), line, array: cells(), tones, pointers: { head }, vars: { head, count, returned: String(r) }, message: msg });
    }
    t.step({ title: "Answer", line: 1, array: cells(), tones: live(), pointers: { head }, vars: { answer: JSON.stringify(out) }, done: "found", message: `[${out.join(", ")}]. Every operation is a little index arithmetic: O(1).` });
  },
};

type LN = { id: string; val: number | string; kind?: "null" | "dummy" };
const NONE: LN = { id: "end", val: "none", kind: "null" };
/** The queue as one row, head first, ending in none. */
function qrow(nodes: LN[], pointers: Record<string, string | null>, tones: Record<string, Tone> = {}, label = "queue"): ListRow {
  const all = [...nodes, NONE];
  return { label, nodes: all, arrows: all.slice(1).map(() => "right" as const), pointers, tones };
}

const linked: Approach<Input> = {
  id: "linked",
  name: "Linked list with head and tail",
  code: `class MyCircularQueue
    head ← none, tail ← none
    count ← 0, cap ← k
    function enQueue(x)
        if count = cap then return false
        node ← new node(x)
        if count = 0 then head ← node
        else tail.next ← node
        tail ← node, count += 1, return true
    function deQueue()
        if count = 0 then return false
        head ← head.next, count -= 1
        if count = 0 then tail ← none
        return true
    function Front()
        if count = 0 then return -1
        return head.val
    function Rear()
        if count = 0 then return -1
        return tail.val
    function isEmpty()
        return count = 0
    function isFull()
        return count = cap
`,
  run({ k, ops: text }, t) {
    const ops = parse(text) as Op[], q: LN[] = [], out: R[] = [];
    let made = 0, asked = 0;
    const ends = (): Record<string, string | null> => (q.length ? { head: q[0].id, tail: q[q.length - 1].id } : {});
    const vars = (extra: Record<string, string | number> = {}) => ({ count: q.length, cap: k, ...extra });
    t.step({ title: "Start", line: 2, array: [], lists: [qrow([], {})], vars: vars(),
      message: `No array: the queue is a chain of nodes. head is the front, tail is the back, and count stops it at ${k} items. Nodes are made on enQueue and dropped on deQueue.` });
    for (const op of ops) {
      t.op();
      if (op.kind === "enqueue") {
        if (q.length === k) {
          out.push(false);
          t.step({ title: opText(op), line: 5, array: [], lists: [qrow(q, ends())], vars: vars({ returned: "false" }), message: `count is ${k}, the capacity: full, so return false. No node is made.` });
          continue;
        }
        const node: LN = { id: `q${made++}`, val: op.x };
        t.step({ title: `${opText(op)}: new node`, line: 6, array: [], lists: [qrow(q, ends()), qrow([node], { node: node.id }, { [node.id]: "active" }, "new node")], vars: vars(),
          message: `count is ${q.length} of ${k}, so there's room. Make a new node holding ${op.x}. It isn't linked to anything yet.` });
        let ask: Ask = {};
        if (q.length && asked < 2) {
          asked++;
          const opts = [`After ${q[q.length - 1].val}, the tail`, `Before ${q[0].val}, the head`], o = asked % 2 ? opts : [...opts].reverse();
          ask = { ask: { q: `The queue is ${q.map((x) => x.val).join(" → ")}. Where does ${op.x} get linked?`, options: o, answer: o.indexOf(opts[0]) } };
        }
        const was = q[q.length - 1];
        q.push(node);
        t.step({ ...ask, title: was ? `Link after ${was.val}` : "First node", line: was ? 8 : 7, array: [], lists: [qrow(q, was ? { head: q[0].id, tail: was.id } : { head: node.id }, { [node.id]: "found" })], vars: vars({ count: q.length - 1 }),
          message: was ? `count isn't 0, so tail.next ← node: ${was.val} now points at ${op.x}. A queue adds at the back, so the new node always goes after the tail.` : `count is 0, so the queue is empty: the new node becomes head.` });
        out.push(true);
        t.step({ title: `tail → ${op.x}`, line: 9, array: [], lists: [qrow(q, ends(), { [node.id]: "found" })], vars: vars({ returned: "true" }),
          message: `tail moves to ${op.x} and count becomes ${q.length}. Return true.${q.length === 1 ? ` With one node, head and tail are the same node.` : ""}` });
        continue;
      }
      if (op.kind === "dequeue") {
        if (!q.length) { out.push(false); t.step({ title: opText(op), line: 11, array: [], lists: [qrow(q, {})], vars: vars({ returned: "false" }), message: "count is 0: nothing to remove, return false." }); continue; }
        const old = q.shift()!;
        out.push(true);
        t.step({ title: `dequeue ${old.val}`, line: q.length ? 12 : 13, array: [], lists: [qrow([old, ...q], { ...ends() }, { [old.id]: "discard" })], vars: vars({ returned: "true" }),
          message: q.length ? `head ← head.next: head moves from ${old.val} to ${q[0].val} and count drops to ${q.length}. Nothing points at ${old.val} any more, so that node is gone. Return true.` : `head moves past ${old.val} and count is now 0, so tail is set to none too. Return true.` });
        continue;
      }
      let r: R, msg: string, line: number, tones: Record<string, Tone> = {};
      if (op.kind === "front") { r = q.length ? (q[0].val as number) : -1; if (q.length) tones[q[0].id] = "found"; msg = q.length ? `Front is head.val: ${r}.` : "count is 0: return -1."; line = q.length ? 17 : 16; }
      else if (op.kind === "rear") { r = q.length ? (q[q.length - 1].val as number) : -1; if (q.length) tones[q[q.length - 1].id] = "found"; msg = q.length ? `Rear is tail.val: ${r}. Keeping tail means there's no walk to the end.` : "count is 0: return -1."; line = q.length ? 20 : 19; }
      else if (op.kind === "isempty") { r = q.length === 0; msg = `count is ${q.length}, so isEmpty is ${r}.`; line = 22; }
      else { r = q.length === k; msg = `count is ${q.length} of ${k}, so isFull is ${r}.`; line = 24; }
      out.push(r);
      t.step({ title: opText(op), line, array: [], lists: [qrow(q, ends(), tones)], vars: vars({ returned: String(r) }), message: msg });
    }
    t.step({ title: "Answer", line: 1, array: [], lists: [qrow(q, ends())], vars: { answer: JSON.stringify(out) }, done: "found",
      message: `[${out.join(", ")}]. Every call moves a pointer or two: O(1), with a new node for each enQueue.` });
  },
};

export const approaches = { shift: shifting, ring, linked };

export const growth = measureGrowth(
  [{ approach: shifting, slot: 1 }, { approach: ring, slot: 2 }, { approach: linked, slot: 3 }],
  (n) => ({ k: n, ops: [...Array.from({ length: n }, (_, i) => `enqueue ${i}`), ...Array.from({ length: n }, () => "dequeue")].join(", ") }),
  [8, 16, 32, 64],
);
