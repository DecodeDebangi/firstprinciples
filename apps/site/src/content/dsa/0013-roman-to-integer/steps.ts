import { measureGrowth, type Approach, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";

export type Input = { s: string };

export const example: Input = { s: "CDXLIX" };

export const fields: InputField[] = [{ key: "s", label: "s (Roman numeral)", kind: "text" }];

const VAL: Record<string, number> = { I: 1, V: 5, X: 10, L: 50, C: 100, D: 500, M: 1000 };

export function prepare(raw: Input): Prepared<Input> {
  const s = raw.s.toUpperCase();
  if (!/^[IVXLCDM]+$/.test(s)) return { error: "Use only the letters I, V, X, L, C, D and M." };
  if (s.length > 15) return { error: "Use at most 15 letters." };
  return { input: { s } };
}

const PAIRS: [string, number][] = [["CM", 900], ["CD", 400], ["XC", 90], ["XL", 40], ["IX", 9], ["IV", 4]];

const pairsFirst: Approach<Input> = {
  id: "pairs",
  name: "Look for the six pairs first",
  code: `function romanToInt(s)
    total ← 0
    i ← 0
    while i < length(s)
        two ← s[i..i + 1]
        if two is one of CM CD XC XL IX IV
            total += value of two
            i += 2
        else
            total += value of s[i]
            i += 1
    return total
`,
  run({ s }, t) {
    const ch = s.split("");
    let total = 0, i = 0;
    const done: Record<number, Tone> = {};
    t.step({ title: "Start", line: 3, array: ch, labels: ch.map((c) => String(VAL[c])), vars: { total }, message: "Six pairs mean a subtraction: CM 900, CD 400, XC 90, XL 40, IX 9, IV 4. At each position, check whether the next two letters form one of them (up to six comparisons); if not, take one letter." });
    while (i < ch.length) {
      const two = s.slice(i, i + 2);
      const k = PAIRS.findIndex(([p]) => p === two);
      t.op(k >= 0 ? k + 1 : PAIRS.length);
      if (k >= 0) {
        total += PAIRS[k][1];
        done[i] = done[i + 1] = "settled";
        t.step({ title: `Pair ${two}`, line: 8, array: ch, labels: ch.map((c) => String(VAL[c])), pointers: { i }, tones: { ...done, [i]: "found", [i + 1]: "found" }, vars: { total },
          message: `"${two}" is one of the six pairs, worth ${PAIRS[k][1]}. total = ${total}.` });
        i += 2;
      } else {
        total += VAL[ch[i]];
        done[i] = "settled";
        t.step({ title: `Take ${ch[i]}`, line: 11, array: ch, labels: ch.map((c) => String(VAL[c])), pointers: { i }, tones: { ...done, [i]: "found" }, vars: { total },
          message: `"${two}" isn't a pair (checked all six), so take ${ch[i]} alone: +${VAL[ch[i]]}. total = ${total}.` });
        i += 1;
      }
    }
    t.step({ title: "Answer", line: 12, array: ch, labels: ch.map((c) => String(VAL[c])), tones: done, vars: { answer: total }, done: "found", message: `${s} = ${total}. Correct, but it needs the list of six pairs and compares against it at every position.` });
  },
};

const lookAhead: Approach<Input> = {
  id: "ahead",
  name: "Subtract when the next letter is bigger",
  code: `function romanToInt(s)
    total ← 0
    for i ← 0 to length(s) - 1
        v ← value of s[i]
        next ← value of s[i + 1], or 0 past the end
        if v < next
            total -= v  // like the I in IV
        else
            total += v
    return total
`,
  run({ s }, t) {
    const ch = s.split("");
    let total = 0, asked = 0;
    const done: Record<number, Tone> = {};
    t.step({ title: "Start", line: 2, array: ch, labels: ch.map((c) => String(VAL[c])), vars: { total }, message: "One rule covers every pair: a letter worth less than the letter after it is subtracted, and every other letter is added. IV = −1 + 5." });
    ch.forEach((c, i) => {
      t.op();
      const v = VAL[c], next = i + 1 < ch.length ? VAL[ch[i + 1]] : 0;
      const sub = v < next;
      const ask = asked < 4 && i + 1 < ch.length ? (asked++, { ask: { q: `${c} (${v}) is followed by ${ch[i + 1]} (${next}). Add or subtract ${v}?`, options: [`Add ${v}`, `Subtract ${v}`], answer: sub ? 1 : 0 } }) : {};
      total += sub ? -v : v;
      done[i] = sub ? "side-b" : "settled";
      t.step({ ...ask, title: `${sub ? "−" : "+"}${v}`, line: sub ? 7 : 9, array: ch, labels: ch.map((x) => String(VAL[x])), pointers: { i }, tones: { ...done, [i]: sub ? "miss" : "found" }, badge: { at: i, text: sub ? `${v} < ${next}` : next ? `${v} ≥ ${next}` : "last" }, vars: { total },
        message: sub ? `${c} = ${v} is less than the next letter's ${next}: subtract. total = ${total}.` : `${c} = ${v}${next ? ` is at least the next letter's ${next}` : " is the last letter"}: add. total = ${total}.` });
    });
    t.step({ title: "Answer", line: 10, array: ch, labels: ch.map((c) => String(VAL[c])), tones: done, vars: { answer: total }, done: "found", message: `${s} = ${total}, with one comparison per letter and no pair list.` });
  },
};

export const approaches = { pairs: pairsFirst, ahead: lookAhead };

export const growth = measureGrowth(
  [{ approach: pairsFirst, slot: 1 }, { approach: lookAhead, slot: 2 }],
  (n) => ({ s: "M".repeat(n) }),
  [3, 6, 9, 12, 15],
);
