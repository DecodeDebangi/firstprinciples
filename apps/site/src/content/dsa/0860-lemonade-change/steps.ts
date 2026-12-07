import { measureGrowth, type Approach, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";

export type Input = { bills: number[] };

export const example: Input = { bills: [5, 5, 10, 5, 5, 20, 10] };

export const fields: InputField[] = [{ key: "bills", label: "bills (5, 10 or 20)", kind: "numbers" }];

export function prepare(raw: Input): Prepared<Input> {
  if (!raw.bills.length) return { error: "Give at least one customer's bill." };
  if (raw.bills.length > 10) return { error: "Use at most 10 customers so the animation fits." };
  if (raw.bills.some((b) => b !== 5 && b !== 10 && b !== 20)) return { error: "Bills are 5, 10 or 20." };
  return { input: raw };
}

const till = (f: number, t: number) => ({ title: "Till", entries: [["$5 notes", String(f)], ["$10 notes", String(t)]] as [string, string][] });

const tryAll: Approach<Input> = {
  id: "tryAll",
  name: "Try both ways to change a 20",
  code: `function lemonadeChange(bills)
    function serve(i, f, t)  // f fives, t tens
        if i = length(bills)
            return true
        b ← bills[i]
        if b = 5
            return serve(i + 1, f + 1, t)
        if b = 10
            if f = 0
                return false
            return serve(i + 1, f - 1, t + 1)
        // b = 20: three 5s first, then 10 + 5
        if f ≥ 3 and serve(i + 1, f - 3, t)
            return true
        if f ≥ 1 and t ≥ 1
            return serve(i + 1, f - 1, t - 1)
        return false
    return serve(0, 0, 0)
`,
  run({ bills }, t) {
    const stack: string[] = [];
    const tones: Record<number, Tone> = {};
    let asked = 0;
    const serve = (i: number, f: number, tn: number, how: string): boolean => {
      t.op();
      stack.push(`serve(${i}, ${f}, ${tn})`);
      if (i === bills.length) {
        t.step({ title: "Everyone served", line: 4, array: bills, tones: { ...tones }, map: till(f, tn), stack: [...stack], stackTitle: "Calls", vars: { f, t: tn },
          message: `Every customer got their change${how}. Return true all the way up.` });
        stack.pop();
        return true;
      }
      const b = bills[i];
      if (b === 5) {
        tones[i] = "settled";
        t.step({ title: `Take $5`, line: 7, array: bills, pointers: { i }, tones: { ...tones, [i]: "found" }, map: till(f + 1, tn), stack: [...stack], stackTitle: "Calls", vars: { f: f + 1, t: tn },
          message: `Customer ${i} pays $5: no change needed. One more $5 note.` });
        const r = serve(i + 1, f + 1, tn, how); stack.pop(); return r;
      }
      if (b === 10) {
        if (f === 0) {
          tones[i] = "miss";
          t.step({ title: "No $5 for a $10", line: 10, array: bills, pointers: { i }, tones: { ...tones }, map: till(f, tn), stack: [...stack], stackTitle: "Calls", vars: { f, t: tn },
            message: `Customer ${i} pays $10 and needs $5 back, but there's no $5 note. This branch fails: return false.` });
          delete tones[i];
          stack.pop(); return false;
        }
        tones[i] = "settled";
        t.step({ title: "$10: give $5", line: 11, array: bills, pointers: { i }, tones: { ...tones, [i]: "found" }, map: till(f - 1, tn + 1), stack: [...stack], stackTitle: "Calls", vars: { f: f - 1, t: tn + 1 },
          message: `Customer ${i} pays $10: give back a $5. ${f - 1} fives, ${tn + 1} ten${tn + 1 === 1 ? "" : "s"}.` });
        const r = serve(i + 1, f - 1, tn + 1, how); delete tones[i]; stack.pop(); return r;
      }
      if (f >= 3) {
        tones[i] = "compare";
        t.step({ title: "$20: try three $5s", key: true, line: 13, array: bills, pointers: { i }, tones: { ...tones }, map: till(f - 3, tn), stack: [...stack], stackTitle: "Calls", vars: { f: f - 3, t: tn },
          message: `Customer ${i} pays $20 and needs $15. First try three $5 notes, and see if everyone after can still be served.` });
        if (serve(i + 1, f - 3, tn, how)) { stack.pop(); return true; }
      }
      if (f >= 1 && tn >= 1) {
        let ask = {};
        if (asked < 1) { asked++; ask = { ask: { q: `Three $5s for customer ${i}'s $20 led to a dead end. The till had ${f} fives and ${tn} ten${tn === 1 ? "" : "s"}. What now?`, options: ["Try $10 + $5 instead", "Give up: return false"], answer: 0 } }; }
        tones[i] = "settled";
        t.step({ ...ask, title: "$20: try $10 + $5", key: true, line: 16, array: bills, pointers: { i }, tones: { ...tones, [i]: "found" }, map: till(f - 1, tn - 1), stack: [...stack], stackTitle: "Calls", vars: { f: f - 1, t: tn - 1 },
          message: `${f >= 3 ? "That failed, so back" : "Not enough $5s for three"}: give customer ${i} a $10 and a $5 instead.` });
        const r = serve(i + 1, f - 1, tn - 1, how); delete tones[i]; stack.pop(); return r;
      }
      tones[i] = "miss";
      t.step({ title: "$20: no change", line: 17, array: bills, pointers: { i }, tones: { ...tones }, map: till(f, tn), stack: [...stack], stackTitle: "Calls", vars: { f, t: tn },
        message: `Customer ${i} pays $20, but the till (${f} fives, ${tn} ten${tn === 1 ? "" : "s"}) can't make $15. Return false.` });
      delete tones[i];
      stack.pop(); return false;
    };
    t.step({ title: "Start", line: 18, array: bills, map: till(0, 0), stack: [], stackTitle: "Calls", vars: {},
      message: "Lemonade costs $5, and the till starts empty. Each $10 needs $5 back; each $20 needs $15, as three $5s or a $10 and a $5. Try every choice." });
    const ok = serve(0, 0, 0, "");
    t.step({ title: ok ? "true" : "false", line: 18, array: bills, map: till(0, 0), stack: [], stackTitle: "Calls", vars: { answer: ok }, done: ok ? "found" : "notfound",
      message: ok ? "Some way of giving change works: return true. But each $20 can split the search in two: up to 2^n branches." : "No way of giving change works: return false. Each $20 split the search in two." });
  },
};

const greedy: Approach<Input> = {
  id: "greedy",
  name: "Count notes, spend tens first",
  code: `function lemonadeChange(bills)
    fives ← 0, tens ← 0
    for each b in bills
        if b = 5
            fives += 1
        else if b = 10
            if fives = 0
                return false
            fives -= 1, tens += 1
        else if tens ≥ 1 and fives ≥ 1
            tens -= 1, fives -= 1  // keep the 5s
        else if fives ≥ 3
            fives -= 3
        else
            return false
    return true
`,
  run({ bills }, t) {
    let f = 0, tn = 0, asked = 0;
    const tones: Record<number, Tone> = {};
    t.step({ title: "Start", line: 2, array: bills, map: till(0, 0), vars: { fives: 0, tens: 0 },
      message: "Count the $5 and $10 notes. For a $20, give a $10 and a $5 when you can: a $5 can change a $10 or a $20, but a $10 is only useful for a $20, so keep the fives." });
    for (let i = 0; i < bills.length; i++) {
      t.op();
      const b = bills[i];
      if (b === 5) {
        f++; tones[i] = "settled";
        t.step({ title: "Take $5", line: 5, array: bills, pointers: { i }, tones: { ...tones, [i]: "found" }, map: till(f, tn), vars: { fives: f, tens: tn }, message: `Customer ${i} pays $5: keep it. ${f} five${f === 1 ? "" : "s"}.` });
      } else if (b === 10) {
        if (!f) {
          tones[i] = "miss";
          t.step({ title: "No $5 for a $10", line: 8, array: bills, pointers: { i }, tones, map: till(f, tn), vars: { answer: false }, done: "notfound", message: `Customer ${i} pays $10, but there's no $5 to give back. Return false.` });
          return;
        }
        f--; tn++; tones[i] = "settled";
        t.step({ title: "$10: give $5", line: 9, array: bills, pointers: { i }, tones: { ...tones, [i]: "found" }, map: till(f, tn), vars: { fives: f, tens: tn }, message: `Customer ${i} pays $10: give back a $5. ${f} fives, ${tn} ten${tn === 1 ? "" : "s"}.` });
      } else {
        const choice = tn && f ? 0 : f >= 3 ? 1 : 2;
        const say = ["$10 + $5", "Three $5s", "Can't make $15"];
        let ask = {};
        if (asked < 2) { asked++; const opts = asked % 2 ? say : [...say].reverse(); ask = { ask: { q: `Customer ${i} pays $20. The till has ${f} five${f === 1 ? "" : "s"} and ${tn} ten${tn === 1 ? "" : "s"}. What change?`, options: opts, answer: opts.indexOf(say[choice]) } }; }
        if (choice === 2) {
          tones[i] = "miss";
          t.step({ ...ask, title: "$20: no change", line: 15, array: bills, pointers: { i }, tones, map: till(f, tn), vars: { answer: false }, done: "notfound", message: `Customer ${i} pays $20, but ${f} five${f === 1 ? "" : "s"} and ${tn} ten${tn === 1 ? "" : "s"} can't make $15. Return false.` });
          return;
        }
        if (choice === 0) { tn--; f--; } else f -= 3;
        tones[i] = "settled";
        t.step({ ...ask, title: choice ? "$20: three $5s" : "$20: $10 + $5", key: true, line: choice ? 13 : 11, array: bills, pointers: { i }, tones: { ...tones, [i]: "found" }, map: till(f, tn), vars: { fives: f, tens: tn },
          message: choice ? `Customer ${i} pays $20 and there's no $10: give three $5s.` : `Customer ${i} pays $20: give a $10 and a $5, keeping the more useful $5s. ${f} five${f === 1 ? "" : "s"}, ${tn} ten${tn === 1 ? "" : "s"} left.` });
      }
    }
    t.step({ title: "true", line: 16, array: bills, tones, map: till(f, tn), vars: { answer: true }, done: "found", message: "Everyone got their change: return true. One pass, two counters: O(n) time, O(1) space." });
  },
};

export const approaches = { tryAll, greedy };

/** k rounds of four 5s, a 10 and a 20 (each 20 can be changed either way), then more 10s than any choice leaves 5s for. */
export const growth = measureGrowth(
  [{ approach: tryAll, slot: 1 }, { approach: greedy, slot: 2 }],
  (n) => {
    const k = Math.floor(n / 8);
    return { bills: [...Array.from({ length: k }, () => [5, 5, 5, 5, 10, 20]).flat(), ...Array(2 * k + 1).fill(10)] };
  },
  [8, 16, 24, 32, 40, 48],
);
