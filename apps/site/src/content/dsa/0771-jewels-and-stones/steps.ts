import { measureGrowth, type Approach, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";

export type Input = { jewels: string; stones: string };

export const example: Input = { jewels: "xZ", stones: "xZZyyxq" };

export const fields: InputField[] = [
  { key: "jewels", label: "jewels (letters)", kind: "text" },
  { key: "stones", label: "stones (letters)", kind: "text" },
];

export function prepare(raw: Input): Prepared<Input> {
  if (!/^[A-Za-z]*$/.test(raw.jewels) || !/^[A-Za-z]+$/.test(raw.stones)) return { error: "Use letters only, and at least one stone." };
  if (raw.stones.length > 14) return { error: "Use at most 14 stones so the steps stay short." };
  return { input: raw };
}

const scan: Approach<Input> = {
  id: "scan",
  name: "Scan the jewels for each stone",
  code: `function numJewelsInStones(jewels, stones)
    count ← 0
    for each s in stones
        for each j in jewels
            if s = j
                count += 1
                stop this inner loop
    return count
`,
  run({ jewels, stones }, t) {
    const st = stones.split("");
    let count = 0;
    t.step({ title: "Start", line: 2, array: st, labels: st.map(() => "stone"), vars: { jewels, count }, message: `For each stone, look through the jewel types "${jewels}" to see if it's one of them. Letters are case-sensitive: "a" and "A" are different.` });
    const tones: Record<number, Tone> = {};
    st.forEach((s, i) => {
      const at = jewels.indexOf(s);
      t.op(at >= 0 ? at + 1 : jewels.length || 1);
      if (at >= 0) count++;
      tones[i] = at >= 0 ? "settled" : "discard";
      t.step({ title: `Stone ${s}`, line: at >= 0 ? 6 : 4, array: st, labels: st.map(() => "stone"), pointers: { i }, tones: { ...tones, [i]: at >= 0 ? "found" : "miss" }, vars: { stone: s, count },
        message: at >= 0 ? `"${s}" matches jewel type ${at + 1} of ${jewels.length}. count = ${count}.` : `"${s}" isn't any of the ${jewels.length} jewel types: ${jewels.length} comparison${jewels.length === 1 ? "" : "s"} wasted.` });
    });
    t.step({ title: "Answer", line: 8, array: st, labels: st.map(() => "stone"), tones, vars: { answer: count }, done: "found", message: `${count} of the stones are jewels. Each stone can cost a full pass over the jewels: O(j · s).` });
  },
};

const withSet: Approach<Input> = {
  id: "set",
  name: "Put the jewels in a set",
  code: `function numJewelsInStones(jewels, stones)
    kinds ← empty set
    for each j in jewels
        kinds.add(j)
    count ← 0
    for each s in stones
        if s in kinds
            count += 1
    return count
`,
  run({ jewels, stones }, t) {
    const st = stones.split("");
    const kinds = new Set<string>();
    for (const j of jewels) { t.op(); kinds.add(j); }
    const map = (hl?: string) => ({ map: { title: "jewel kinds", entries: [...kinds].map((k) => [k, "✓"] as [string, string]), highlight: hl } });
    let count = 0;
    t.step({ title: "Set", line: 4, array: st, labels: st.map(() => "stone"), ...map(), vars: { count }, message: `Put the ${kinds.size} jewel type${kinds.size === 1 ? "" : "s"} in a set. Now "is this stone a jewel?" is one O(1) lookup.` });
    const tones: Record<number, Tone> = {};
    st.forEach((s, i) => {
      t.op();
      const hit = kinds.has(s);
      if (hit) count++;
      tones[i] = hit ? "settled" : "discard";
      t.step({ ask: i < 4 ? { q: `Stone "${s}". Is it a jewel?`, options: ["Yes, count it", "No"], answer: hit ? 0 : 1 } : undefined,
        title: `Stone ${s}`, line: hit ? 8 : 7, array: st, labels: st.map(() => "stone"), pointers: { i }, tones: { ...tones, [i]: hit ? "found" : "miss" }, ...map(hit ? s : undefined), vars: { stone: s, count },
        message: hit ? `"${s}" is in the set. count = ${count}.` : `"${s}" isn't in the set.` });
    });
    t.step({ title: "Answer", line: 9, array: st, labels: st.map(() => "stone"), tones, ...map(), vars: { answer: count }, done: "found", message: `${count} jewels, with one lookup per stone: O(j + s).` });
  },
};

export const approaches = { scan, set: withSet };

const letters = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ";
export const growth = measureGrowth(
  [{ approach: scan, slot: 1 }, { approach: withSet, slot: 2 }],
  (n) => ({ jewels: letters.slice(0, Math.min(n, 52)), stones: "Z".repeat(n) }),
  [8, 16, 24, 32, 40, 52],
);
