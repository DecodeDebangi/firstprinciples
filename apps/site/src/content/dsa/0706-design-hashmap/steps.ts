import { measureGrowth, type Approach, type InputField, type ListRow, type Prepared, type Tone } from "@firstprinciples/ui";

export type Input = { ops: string };
export const example: Input = { ops: "put 3 30, put 8 80, put 12 5, get 8, put 3 33, remove 8, get 8, get 3" };
export const fields: InputField[] = [{ key: "ops", label: "operations", kind: "raw", hint: "put key value, get key, remove key" }];

type Op = { kind: "get" | "remove"; key: number } | { kind: "put"; key: number; val: number };
function parse(s: string): Op[] | string {
  const out: Op[] = [];
  for (const part of s.split(",").map((x) => x.trim()).filter(Boolean)) {
    const w = part.split(/\s+/), nums = w.slice(1).map(Number);
    if (nums.some((x) => !Number.isInteger(x) || x < 0)) return `"${part}": keys and values must be whole numbers, 0 or more.`;
    if ((w[0] === "get" || w[0] === "remove") && nums.length === 1) out.push({ kind: w[0], key: nums[0] });
    else if (w[0] === "put" && nums.length === 2) out.push({ kind: "put", key: nums[0], val: nums[1] });
    else return `"${part}" isn't an operation. Use "put key value", "get key" or "remove key".`;
  }
  return out;
}

export function prepare(raw: Input): Prepared<Input> {
  const ops = parse(raw.ops);
  if (typeof ops === "string") return { error: ops };
  if (!ops.length) return { error: "Give at least one operation." };
  if (ops.length > 10) return { error: "Keep it to at most 10 operations." };
  return { input: raw };
}

type Ask = { ask?: { q: string; options: string[]; answer: number } };
type E = { key: number; val: number };
const B = 5;
const opText = (op: Op) => (op.kind === "put" ? `put(${op.key}, ${op.val})` : `${op.kind}(${op.key})`);

const pairs: Approach<Input> = {
  id: "pairs",
  name: "One list of pairs",
  code: `class MyHashMap
    pairs ← []
    function put(key, value)
        if key is in pairs  // O(n) search
            set its value
        else
            pairs.push([key, value])
    function get(key)
        return its value if found, else -1
    function remove(key)
        delete its pair if found
`,
  run({ ops: text }, t) {
    const ops = parse(text) as Op[], list: E[] = [], out: number[] = [];
    const cells = () => list.map((e) => `${e.key}:${e.val}`);
    t.step({ title: "Start", line: 2, array: [], vars: {}, message: "Store every key with its value in one list. Every operation searches the list for the key." });
    for (const op of ops) {
      const i = list.findIndex((e) => e.key === op.key);
      t.op(i < 0 ? list.length : i + 1);
      const tones: Record<number, Tone> = {};
      for (let j = 0; j < (i < 0 ? list.length : i); j++) tones[j] = "discard";
      let msg = "";
      if (op.kind === "put") { if (i >= 0) { list[i].val = op.val; tones[i] = "found"; msg = `Found key ${op.key}: set its value to ${op.val}.`; } else { list.push({ key: op.key, val: op.val }); tones[list.length - 1] = "found"; msg = `Key ${op.key} isn't there: append ${op.key}:${op.val}.`; } }
      else if (op.kind === "get") { out.push(i >= 0 ? list[i].val : -1); if (i >= 0) tones[i] = "found"; msg = i >= 0 ? `Found key ${op.key}: return ${list[i].val}.` : `Key ${op.key} isn't there: return -1.`; }
      else { if (i >= 0) { list.splice(i, 1); msg = `Found key ${op.key}: delete its pair.`; } else msg = `Key ${op.key} isn't there: nothing to remove.`; }
      t.step({ title: opText(op), line: op.kind === "put" ? (i >= 0 ? 5 : 7) : op.kind === "get" ? 9 : 11, array: cells(), tones, vars: { checked: i < 0 ? list.length : i + 1 }, message: `${msg} Checked ${i < 0 ? "every" : i + 1} pair${i === 0 ? "" : "s"}.` });
    }
    t.step({ title: "Answer", line: 1, array: cells(), vars: { answer: JSON.stringify(out) }, done: "found", message: `get results: [${out.join(", ")}]. Each call can search all n pairs: O(n).` });
  },
};

const buckets: Approach<Input> = {
  id: "buckets",
  name: "Buckets with chaining",
  code: `class MyHashMap
    buckets ← B empty lists
    function slot(key)
        return buckets[key mod B]
    function put(key, value)
        if key is in slot(key)
            set its value
        else
            slot(key).push([key, value])
    function get(key)
        search slot(key): value if found, else -1
    function remove(key)
        delete key's pair from slot(key)
`,
  run({ ops: text }, t) {
    const ops = parse(text) as Op[], bk: E[][] = Array.from({ length: B }, () => []), out: number[] = [];
    let asked = 0;
    const draw = (hl?: number, tn: Tone = "found"): ListRow[] => bk.map((b, i) => ({ label: `bucket ${i}`, nodes: b.map((e) => ({ id: `e${e.key}`, val: `${e.key}:${e.val}` })), arrows: b.slice(1).map(() => "right" as const), tones: hl !== undefined && hl % B === i ? Object.fromEntries(b.filter((e) => e.key === hl).map((e) => [`e${e.key}`, tn])) : {}, compact: true }));
    t.step({ title: "Start", line: 2, array: [], lists: draw(), vars: { B }, message: `Split the keys over ${B} buckets by key mod ${B}. An operation only searches its key's bucket, which stays short when keys spread out.` });
    for (const op of ops) {
      const s = op.key % B, b = bk[s];
      let ask: Ask = {};
      if (asked < 3) { asked++; const opts = [String(s), String((s + 1) % B)], o2 = asked % 2 ? opts : [...opts].reverse(); ask = { ask: { q: `${opText(op)}: which bucket?`, options: o2.map((x) => `bucket ${x}`), answer: o2.indexOf(String(s)) } }; }
      const i = b.findIndex((e) => e.key === op.key);
      t.op(1 + (i < 0 ? b.length : i + 1));
      let msg = "", tn: Tone = "found";
      if (op.kind === "put") { if (i >= 0) { b[i].val = op.val; msg = `Key ${op.key} is in bucket ${s}: set its value to ${op.val}.`; } else { b.push({ key: op.key, val: op.val }); msg = `${op.key} mod ${B} = ${s}. Not there yet: add ${op.key}:${op.val} to bucket ${s}.`; } }
      else if (op.kind === "get") { out.push(i >= 0 ? b[i].val : -1); msg = i >= 0 ? `Bucket ${s} has key ${op.key}: return ${b[i].val}.` : `Bucket ${s} has no key ${op.key}: return -1.`; }
      else { if (i >= 0) { const gone = b.splice(i, 1); tn = "discard"; msg = `Delete ${gone[0].key}:${gone[0].val} from bucket ${s}.`; } else msg = `Bucket ${s} has no key ${op.key}: nothing to remove.`; }
      t.step({ ...ask, title: opText(op), line: op.kind === "put" ? (i >= 0 ? 7 : 9) : op.kind === "get" ? 11 : 13, array: [], lists: draw(op.key, tn), vars: { bucket: s }, message: msg });
    }
    t.step({ title: "Answer", line: 1, array: [], lists: draw(), vars: { answer: JSON.stringify(out) }, done: "found", message: `get results: [${out.join(", ")}]. With keys spread evenly, a bucket holds about n / B keys: O(1) on average when B grows with n.` });
  },
};

export const approaches = { pairs, buckets };

export const growth = measureGrowth(
  [{ approach: pairs, slot: 1 }, { approach: buckets, slot: 2 }],
  (n) => ({ ops: Array.from({ length: n }, (_, i) => `put ${i} ${i}`).join(", ") }),
  [8, 16, 32, 64],
);
