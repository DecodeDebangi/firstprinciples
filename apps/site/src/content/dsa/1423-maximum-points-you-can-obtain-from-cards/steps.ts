import { measureGrowth, type Approach, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";

export type Input = { cards: number[]; k: number };
export const example: Input = { cards: [2, 9, 1, 1, 4, 3, 8], k: 3 };
export const fields: InputField[] = [
  { key: "cards", label: "card points", kind: "numbers" },
  { key: "k", label: "cards to take k", kind: "number" },
];

export function prepare(raw: Input): Prepared<Input> {
  if (!raw.cards.length) return { error: "Give at least one card." };
  if (!Number.isInteger(raw.k) || raw.k < 1 || raw.k > raw.cards.length) return { error: `k must be between 1 and ${raw.cards.length}.` };
  return { input: raw };
}

type Ask = { ask?: { q: string; options: string[]; answer: number } };
/** Tones for taking the first l cards and the last r cards. */
function taken(n: number, l: number, r: number, tone: Tone): Record<number, Tone> {
  const out: Record<number, Tone> = {};
  for (let i = 0; i < n; i++) out[i] = i < l || i >= n - r ? tone : "discard";
  return out;
}

const brute: Approach<Input> = {
  id: "brute",
  name: "Add up every split",
  code: `function maxScore(cards, k)
    best ← 0
    for l ← 0 to k  // l left, k - l right
        total ← 0
        for i ← 0 to l - 1
            total += cards[i]
        for i ← n - (k - l) to n - 1
            total += cards[i]
        best ← max(best, total)
    return best
`,
  run({ cards, k }, t) {
    const n = cards.length;
    let best = 0, bl = 0;
    t.step({ title: "Start", line: 2, array: [...cards], vars: { k, best }, message: `Every pick is some l cards from the left and ${k} - l from the right. Try each of the ${k + 1} splits and add the cards up.` });
    for (let l = 0; l <= k; l++) {
      let total = 0;
      for (let i = 0; i < l; i++) { t.op(); total += cards[i]; }
      for (let i = n - (k - l); i < n; i++) { t.op(); total += cards[i]; }
      if (total > best) { best = total; bl = l; }
      t.step({ title: `${l} left, ${k - l} right`, line: 9, array: [...cards], tones: taken(n, l, k - l, "compare"), vars: { l, total, best },
        message: `${l} from the left and ${k - l} from the right add to ${total}${total === best ? ": the best so far" : ""}.` });
    }
    t.step({ title: "Answer", line: 10, array: [...cards], tones: taken(n, bl, k - bl, "found"), vars: { answer: best }, done: "found", message: `${best}. Each split re-adds k cards: O(k²).` });
  },
};

const swap: Approach<Input> = {
  id: "swap",
  name: "Swap one card at a time",
  code: `function maxScore(cards, k)
    total ← cards[0] + … + cards[k - 1]
    best ← total
    for l ← k - 1 down to 0
        total -= cards[l]  // give back
        total += cards[n - (k - l)]  // take
        best ← max(best, total)
    return best
`,
  run({ cards, k }, t) {
    const n = cards.length;
    let total = 0, asked = 0;
    for (let i = 0; i < k; i++) { t.op(); total += cards[i]; }
    let best = total, bl = k;
    t.step({ title: `${k} left`, line: 3, array: [...cards], tones: taken(n, k, 0, "compare"), vars: { total, best }, message: `Start with all ${k} cards from the left: ${total}. Each next split gives back the last left card and takes one more from the right.` });
    for (let l = k - 1; l >= 0; l--) {
      t.op();
      const back = cards[l], take = cards[n - (k - l)], prev = total;
      total += take - back;
      let ask: Ask = {};
      if (asked < 3) { asked++; ask = { ask: { q: `Total ${prev}. Give back ${back}, take ${take}. Better than ${best}?`, options: ["Yes", "No"], answer: total > best ? 0 : 1 } }; }
      if (total > best) { best = total; bl = l; }
      t.step({ ...ask, title: `${l} left, ${k - l} right`, line: 7, array: [...cards], tones: { ...taken(n, l, k - l, "compare"), [l]: "miss", [n - (k - l)]: "active" }, vars: { total, best }, move: { from: l, to: n - (k - l) },
        message: `${prev} - ${back} + ${take} = ${total}${bl === l ? ": a new best" : `; best stays ${best}`}.` });
    }
    t.step({ title: "Answer", line: 8, array: [...cards], tones: taken(n, bl, k - bl, "found"), vars: { answer: best }, done: "found", message: `${best}: ${bl} from the left, ${k - bl} from the right. One swap per split: O(k).` });
  },
};

export const approaches = { brute, swap };

export const growth = measureGrowth(
  [{ approach: brute, slot: 1 }, { approach: swap, slot: 2 }],
  (n) => ({ cards: Array.from({ length: n }, (_, i) => (i * 7) % 10), k: n }),
  [8, 16, 32, 64],
);
