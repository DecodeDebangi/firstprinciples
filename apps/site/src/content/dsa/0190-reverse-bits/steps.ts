import type { Approach, InputField, Prepared, Tone } from "@firstprinciples/ui";

export type Input = { n: number };

/** 0x0F00A035: a few runs of 1s, easy to follow when mirrored. */
export const example: Input = { n: 251699253 };

export const fields: InputField[] = [{ key: "n", label: "n (0 to 4294967295)", kind: "number" }];

export function prepare(raw: Input): Prepared<Input> {
  if (!Number.isInteger(raw.n) || raw.n < 0 || raw.n > 4294967295) return { error: "n is a 32-bit unsigned number: 0 to 4294967295." };
  return { input: raw };
}

type Ask = { ask?: { q: string; options: string[]; answer: number } };
const bits32 = (x: number) => Array.from({ length: 32 }, (_, c) => (x >>> (31 - c)) & 1);
/** Position c (0 = the 2^31 place) is drawn at row offset + floor(c / 8), column c mod 8: one byte per row. */
const at = (row0: number, c: number) => `${row0 + (c >> 3)},${c & 7}`;
const two = (cells: (number | string)[]) => [0, 8, 16, 24].map((k) => cells.slice(k, k + 8));
const blank = Array(8).fill("");
const OUT = 5;

const oneByOne: Approach<Input> = {
  id: "oneByOne",
  name: "Move the bits one at a time",
  code: `function reverseBits(n)
    out ← 0
    repeat 32 times
        out ← (out << 1) | (n & 1)  // n's last bit
        n ← n >> 1
    return out
`,
  run({ n: n0 }, t) {
    const N = bits32(n0);
    const out: (number | string)[] = Array(32).fill("");
    let n = n0 >>> 0, r = 0, asked = 0;
    const board = (tones: Record<string, Tone>) => ({ rows: [...two(N), blank, ...two(out)], tones });
    t.step({ title: "Start", line: 2, array: [], board: board({}), vars: { n: n0, out: 0 },
      message: `n's 32 bits are on top, one byte per row (the 2³¹ place first); out's are below. Each round takes n's last bit and pushes it onto the end of out, so the last bit of n ends up first. Here each step does four rounds.` });
    for (let k = 0; k < 32; k += 4) {
      const tones: Record<string, Tone> = {};
      const took: number[] = [];
      for (let q = k; q < k + 4; q++) {
        t.op();
        const b = n & 1;
        r = ((r << 1) | b) >>> 0; n >>>= 1;
        out[q] = b; took.push(b);
        tones[at(0, 31 - q)] = "discard"; tones[at(OUT, q)] = "found";
      }
      for (let q = 0; q < k; q++) { tones[at(0, 31 - q)] = "discard"; tones[at(OUT, q)] = tones[at(OUT, q)] ?? "settled"; }
      let ask: Ask = {};
      if (asked < 2 && k > 0 && k < 28) { asked++; const right = took.join(""), wrong = [...took].reverse().join(""); if (right !== wrong) { const opts = asked % 2 ? [right, wrong] : [wrong, right]; ask = { ask: { q: `n's next four bits, from the right end, are ${[...took].reverse().join("")} as written. In what order do they land in out?`, options: opts, answer: opts.indexOf(right) } }; } }
      t.step({ ...ask, title: `Rounds ${k + 1} to ${k + 4}`, line: 4, array: [], board: board(tones), vars: { rounds: k + 4, out: r },
        message: `Take n's last four bits one at a time: ${took.join(", ")}. Each goes onto the end of out, so they appear in out in the order they were taken: the mirror image of how they sat in n.` });
    }
    t.step({ title: `Answer ${r}`, line: 6, array: [], board: board(Object.fromEntries(out.map((_, c) => [at(OUT, c), "settled" as Tone]))), vars: { answer: r }, done: "found",
      message: `After 32 rounds, out is n mirrored: ${r}. One round per bit: O(b) for b bits, here 32.` });
  },
};

const MASKS: [number, number, string][] = [[16, 0x0000ffff, "0x0000ffff"], [8, 0x00ff00ff, "0x00ff00ff"], [4, 0x0f0f0f0f, "0x0f0f0f0f"], [2, 0x33333333, "0x33333333"], [1, 0x55555555, "0x55555555"]];

const halves: Approach<Input> = {
  id: "halves",
  name: "Swap halves, then quarters, …",
  code: `function swapBlocks(n, k, mask)
    // mask: 1s in the low k bits of each 2k
    return ((n >> k) & mask) | ((n & mask) << k)
function reverseBits(n)  // 32 bits
    n ← swapBlocks(n, 16, 0x0000ffff)
    n ← swapBlocks(n, 8, 0x00ff00ff)
    n ← swapBlocks(n, 4, 0x0f0f0f0f)
    n ← swapBlocks(n, 2, 0x33333333)
    n ← swapBlocks(n, 1, 0x55555555)
    return n
`,
  run({ n: n0 }, t) {
    let n = n0 >>> 0;
    const blocks = (k: number, row0: number) => Object.fromEntries(Array.from({ length: 32 }, (_, c) => [at(row0, c), (Math.floor(c / k) % 2 ? "side-b" : "side-a") as Tone]));
    t.step({ title: "Start", line: 4, array: [], board: { rows: [...two(bits32(n)), blank, ...two(Array(32).fill(""))], tones: {} }, vars: { n },
      message: "Reversing 32 bits = swapping the two 16-bit halves, then swapping the two halves inside each half, and so on down to single bits. Each swap of every block at once is a couple of shifts and masks." });
    MASKS.forEach(([k, mask, hex], s) => {
      t.op();
      const before = n;
      n = (((n >>> k) & mask) | ((n & mask) << k)) >>> 0;
      const ask: Ask = s === 2 ? { ask: { q: `Blocks of ${k} bits are about to swap with their neighbours. How many blocks of ${k} bits are there?`, options: [`${32 / k}`, `${16 / k}`], answer: 0 } } : {};
      t.step({ ...ask, title: `Swap ${k}-bit blocks`, key: true, line: 5 + s, array: [], board: { rows: [...two(bits32(before)), blank, ...two(bits32(n))], tones: { ...blocks(k, 0), ...Object.fromEntries(Array.from({ length: 32 }, (_, c) => [at(OUT, c), (Math.floor(c / k) % 2 ? "side-a" : "side-b") as Tone])) } },
        vars: { k, mask: hex, n },
        message: `Top: before, bottom: after. Mask ${hex} picks the ${k === 16 ? "right half" : `right ${k}-bit block of each pair`}. (n >> ${k}) & mask moves every left block right; (n & mask) << ${k} moves every right block left. Each pair of ${k}-bit blocks swapped in one go.` });
    });
    t.step({ title: `Answer ${n}`, line: 10, array: [], board: { rows: [...two(bits32(n0)), blank, ...two(bits32(n))], tones: Object.fromEntries(Array.from({ length: 32 }, (_, c) => [at(OUT, c), "settled" as Tone])) }, vars: { answer: n }, done: "found",
      message: `Top: the original n. Bottom: its mirror image, ${n}. Five swaps instead of 32 rounds: O(log b) for b bits.` });
  },
};

export const approaches = { oneByOne, halves };
