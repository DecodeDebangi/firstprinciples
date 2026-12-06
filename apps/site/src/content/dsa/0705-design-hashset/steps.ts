import { measureGrowth, type Approach, type InputField, type ListRow, type Prepared, type Tone } from "@firstprinciples/ui";

export type Input = { ops: string };
export const example: Input = { ops: "add 4, add 9, add 14, contains 9, add 4, remove 9, contains 9, contains 14" };
export const fields: InputField[] = [{ key: "ops", label: "operations", kind: "raw", hint: "add key, remove key, contains key" }];

type Op = { kind: "add" | "remove" | "contains"; key: number };
function parse(s: string): Op[] | string {
  const out: Op[] = [];
  for (const part of s.split(",").map((x) => x.trim()).filter(Boolean)) {
    const w = part.split(/\s+/), k = Number(w[1]);
    if (w.length !== 2 || !Number.isInteger(k) || k < 0) return `"${part}": use "add key", "remove key" or "contains key" with a whole number key.`;
    if (w[0] !== "add" && w[0] !== "remove" && w[0] !== "contains") return `"${part}" isn't an operation. Use add, remove or contains.`;
    out.push({ kind: w[0], key: k });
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
const B = 5;
const opText = (op: Op) => `${op.kind}(${op.key})`;

const flat: Approach<Input> = {
  id: "list",
  name: "One list of keys",
  code: `class MyHashSet
    keys ← []
    function add(key)
        if key not in keys  // O(n) search
            keys.push(key)
    function remove(key)
        delete key from keys if found
    function contains(key)
        return key in keys
`,
  run({ ops: text }, t) {
    const ops = parse(text) as Op[], keys: number[] = [], out: boolean[] = [];
    t.step({ title: "Start", line: 2, array: [], vars: {}, message: "Keep every key in one list. Each operation searches the whole list." });
    for (const op of ops) {
      const i = keys.indexOf(op.key);
      t.op(i < 0 ? keys.length : i + 1);
      const tones: Record<number, Tone> = {};
      for (let j = 0; j < (i < 0 ? keys.length : i); j++) tones[j] = "discard";
      let msg = "";
      if (op.kind === "add") { if (i < 0) { keys.push(op.key); tones[keys.length - 1] = "found"; msg = `${op.key} isn't there: append it.`; } else { tones[i] = "found"; msg = `${op.key} is already there: nothing to do.`; } }
      else if (op.kind === "remove") { if (i >= 0) { keys.splice(i, 1); msg = `Found ${op.key}: delete it.`; } else msg = `${op.key} isn't there.`; }
      else { out.push(i >= 0); if (i >= 0) tones[i] = "found"; msg = i >= 0 ? `Found ${op.key}: true.` : `${op.key} isn't there: false.`; }
      t.step({ title: opText(op), line: op.kind === "add" ? 5 : op.kind === "remove" ? 7 : 9, array: keys.map(String), tones, vars: { checked: i < 0 ? keys.length : i + 1 }, message: msg });
    }
    t.step({ title: "Answer", line: 1, array: keys.map(String), vars: { answer: JSON.stringify(out) }, done: "found", message: `contains results: [${out.join(", ")}]. Each call can search all n keys: O(n).` });
  },
};

const buckets: Approach<Input> = {
  id: "buckets",
  name: "Buckets with chaining",
  code: `class MyHashSet
    buckets ← B empty lists
    function add(key)
        b ← buckets[key mod B]
        if key not in b
            b.push(key)
    function remove(key)
        delete key from buckets[key mod B]
    function contains(key)
        return key in buckets[key mod B]
`,
  run({ ops: text }, t) {
    const ops = parse(text) as Op[], bk: number[][] = Array.from({ length: B }, () => []), out: boolean[] = [];
    let asked = 0;
    const draw = (hl?: number, tn: Tone = "found"): ListRow[] => bk.map((b, i) => ({ label: `bucket ${i}`, nodes: b.map((k) => ({ id: `k${k}`, val: k })), arrows: b.slice(1).map(() => "right" as const), tones: hl !== undefined && hl % B === i && b.includes(hl) ? { [`k${hl}`]: tn } : {}, compact: true }));
    t.step({ title: "Start", line: 2, array: [], lists: draw(), vars: { B }, message: `${B} buckets; a key lives in bucket key mod ${B}, so each operation searches one short list.` });
    for (const op of ops) {
      const s = op.key % B, b = bk[s], i = b.indexOf(op.key);
      t.op(1 + (i < 0 ? b.length : i + 1));
      let ask: Ask = {};
      if (op.kind === "contains" && asked < 3) { asked++; const opts = ["true", "false"], o2 = asked % 2 ? opts : [...opts].reverse(); ask = { ask: { q: `${opText(op)}: bucket ${s} holds [${b.join(", ")}]. Answer?`, options: o2, answer: o2.indexOf(i >= 0 ? "true" : "false") } }; }
      let msg = "", tn: Tone = "found";
      if (op.kind === "add") { if (i < 0) { b.push(op.key); msg = `${op.key} mod ${B} = ${s}. Add ${op.key} to bucket ${s}.`; } else msg = `${op.key} is already in bucket ${s}.`; }
      else if (op.kind === "remove") { if (i >= 0) { tn = "discard"; msg = `Delete ${op.key} from bucket ${s}.`; } else msg = `Bucket ${s} has no ${op.key}.`; }
      else { out.push(i >= 0); msg = i >= 0 ? `Bucket ${s} has ${op.key}: true.` : `Bucket ${s} has no ${op.key}: false.`; }
      t.step({ ...ask, title: opText(op), line: op.kind === "add" ? 6 : op.kind === "remove" ? 8 : 10, array: [], lists: draw(op.key, tn), vars: { bucket: s }, message: msg });
      if (op.kind === "remove" && i >= 0) b.splice(i, 1);
    }
    t.step({ title: "Answer", line: 1, array: [], lists: draw(), vars: { answer: JSON.stringify(out) }, done: "found", message: `contains results: [${out.join(", ")}]. One short bucket per call: O(1) on average when B grows with n.` });
  },
};

export const approaches = { list: flat, buckets };

export const growth = measureGrowth(
  [{ approach: flat, slot: 1 }, { approach: buckets, slot: 2 }],
  (n) => ({ ops: Array.from({ length: n }, (_, i) => `add ${i}`).join(", ") }),
  [8, 16, 32, 64],
);
