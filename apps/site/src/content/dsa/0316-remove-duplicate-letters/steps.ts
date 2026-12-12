import { measureGrowth, type Approach, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";

export type Input = { s: string };
export const example: Input = { s: "bdcaddbc" };
export const fields: InputField[] = [{ key: "s", label: "s (lowercase letters)", kind: "raw" }];
export function prepare(raw: Input): Prepared<Input> {
  const s = String(raw.s).trim();
  if (!/^[a-z]{1,10}$/.test(s)) return { error: "Use 1 to 10 lowercase letters." };
  return { input: { s } };
}

const pick: Approach<Input> = {
  id: "pick",
  name: "Pick the smallest safe letter, one at a time",
  code: `function removeDuplicateLetters(s)
    result ← ""
    while s not empty
        for each letter c in s, smallest first
            i ← first position of c in s
            if s[i..end] holds every letter of s
                break  // c is safe to take now
        result ← result + c
        s ← s[i + 1..end] with every c removed
    return result
`,
  run({ s: s0 }, t) {
    let s = s0, res = "";
    const list = (xs: string[], w = "and") => (xs.length > 1 ? `${xs.slice(0, -1).join(", ")} ${w} ${xs.at(-1)}` : xs[0]);
    t.step({ line: 2, array: s0.split(""), vars: { result: "—" },
      message: `Keep exactly one copy of each letter, in order, so the result reads as early in the alphabet as possible. Build it one letter at a time: try the letters smallest first, and take the first one whose first copy still has every other needed letter after it.` });
    while (s.length) {
      const letters = [...new Set(s)].sort(), n = s.length, arr = s.split("");
      for (const [tries, x] of letters.entries()) {
        const at = s.indexOf(x), after = s.slice(at), rest = new Set(after);
        t.op(n - at);
        const missing = letters.filter((y) => !rest.has(y));
        if (missing.length) {
          const tones: Record<number, Tone> = { [at]: "active" };
          arr.forEach((y, k) => { if (missing.includes(y)) tones[k] = "miss"; });
          t.step({ line: 6, title: `Try ${x}`, array: arr, pointers: { i: at }, range: [at, n - 1], tones, vars: { trying: x, result: res || "—" },
            message: `Try ${x}: its first copy is at ${at}, and after it comes "${after}". There's no ${list(missing, "or")} in that part: every ${list(missing)} is before position ${at}. Taking ${x} now would lose ${missing.length === 1 ? "it" : "them"}, so ${x} isn't safe yet.` });
          continue;
        }
        res += x;
        t.step({ line: 8, title: `Take ${x}`, array: arr, pointers: { i: at }, range: [at, n - 1], tones: { ...Object.fromEntries(Array.from({ length: at }, (_, k) => [k, "discard" as Tone])), [at]: "found" }, vars: { trying: x, result: res },
          message: `Try ${x}: its first copy is at ${at}, and "${after}" still holds every letter needed (${list(letters)}). ${tries ? `Every smaller letter failed, so ${x} is the smallest safe letter` : `${x} is the smallest letter left, and it's safe`}: take it. The result is now "${res}".` });
        const next = s.slice(at + 1).split(x).join("");
        if (next.length) t.step({ line: 9, title: "Cut the string", array: next.split(""), vars: { result: res },
          message: `Drop ${list([...(at ? [`"${s.slice(0, at)}" before the ${x}`] : []), `the ${x} itself`, ...(s.slice(at + 1).includes(x) ? [`every later ${x}`] : [])])}. That leaves "${next}", still needing ${list([...new Set(next)].sort())}.` });
        s = next;
        break;
      }
    }
    t.step({ line: 10, array: s0.split(""), vars: { result: res }, done: "found",
      message: `The result is "${res}". Each pick tries up to k letters (k different letters), checking the rest of the string each time, and there are k picks: O(k² · n).` });
  },
};

const stack: Approach<Input> = {
  id: "stack",
  name: "Monotonic stack, popping only letters that come again",
  code: `function removeDuplicateLetters(s)
    last ← empty map  // c → its last position
    for each index i, letter c in s
        last[c] ← i
    stack ← empty stack
    inStack ← empty set
    for each index i, letter c in s
        if c in inStack
            continue
        while stack not empty and stack.top() > c
                and last[stack.top()] > i
            inStack.remove(stack.pop())
        stack.push(c)
        inStack.add(c)
    return stack's letters, bottom to top
`,
  run({ s }, t) {
    const ch = s.split(""), last: Record<string, number> = {};
    const map = (highlight?: string) => ({ title: "last: letter → last position", entries: Object.entries(last).sort().map(([c, i]) => [c, String(i)] as [string, string]), highlight });
    t.step({ line: 2, array: ch, map: map(), vars: {},
      message: `A smaller letter may only pop a bigger one if the bigger letter comes again later. To answer "does it come again?" instantly, first record where each letter appears for the last time. One pass fills a map: a later copy overwrites an earlier one.` });
    ch.forEach((c, i) => {
      t.op();
      const was = last[c];
      last[c] = i;
      t.step({ line: 4, array: ch, pointers: { i }, tones: { [i]: "active" }, map: map(c), vars: { i, c },
        message: was === undefined ? `${c} at ${i}: first time we see ${c}, so last[${c}] ← ${i} for now.` : `${c} at ${i}: ${c} appears again, so overwrite last[${c}]: ${was} → ${i}.` });
    });
    const st: { c: string; i: number }[] = [], dropped = new Set<number>();
    const tones = (): Record<number, Tone> => ({ ...Object.fromEntries([...dropped].map((i) => [i, "discard" as Tone])), ...Object.fromEntries(st.map(({ i }) => [i, "settled" as Tone])) });
    const frames = () => [...st].reverse().map(({ c, i }) => `${c} (last at ${last[c]})`);
    const word = () => st.map(({ c }) => c).join("");
    const inSet = () => `{${[...st.map(({ c }) => c)].sort().join(", ")}}`;
    let asked = 0;
    t.step({ line: 5, array: ch, stack: [], stackTitle: "kept letters (top first)", map: map(), vars: { inStack: "{}" },
      message: `The map is done: ${Object.entries(last).sort().map(([c, i]) => `${c}'s last copy is at ${i}`).join(", ")}. Now read left to right, keeping letters on a stack. When a smaller letter arrives at position i, a bigger letter on top may be popped only if last[top] > i: it comes again later, so we can take it then. The set inStack mirrors the stack's letters, so "is c already kept?" is one lookup too.` });
    ch.forEach((c, i) => {
      t.op();
      if (st.some((x) => x.c === c)) {
        dropped.add(i);
        const above = st[st.findIndex((x) => x.c === c) + 1];
        t.step({ line: 9, array: ch, pointers: { i }, tones: { ...tones(), [i]: "miss" }, stack: frames(), stackTitle: "kept letters (top first)", map: map(), vars: { i, c, kept: word(), inStack: inSet() },
          message: `${c} is in inStack ${inSet()}: it's already kept. Pushing it again would keep two copies of ${c} (the stack would read ${[...word(), c].join(" ")}), and each letter may appear only once. ${above ? `Moving ${c} here wouldn't help either: ${above.c}, right after the kept ${c}, is bigger (a smaller letter would have popped ${c}, since this later ${c} exists), so the kept ${c} is in the better place. ` : `The kept ${c} is on top, so nothing would change anyway. `}Skip this copy.` });
        return;
      }
      const top0 = st.length ? st[st.length - 1] : null;
      const popped: string[] = [];
      while (st.length && st[st.length - 1].c > c && last[st[st.length - 1].c] > i) { t.op(); const p = st.pop()!; dropped.add(p.i); popped.push(p.c); }
      if (st.length) t.op();
      const top1 = st.length ? st[st.length - 1] : null;
      const blocked = top1 && top1.c > c ? top1 : null;
      const q = asked < 2 && top0 && top0.c > c ? (asked++, { ask: { q: `${c} arrives at position ${i}; ${top0.c} is on top, and last[${top0.c}] = ${last[top0.c]}. Can ${c} pop it?`, options: [`Yes: ${top0.c} comes again later`, `No: this is ${top0.c}'s last chance`], answer: last[top0.c] > i ? 0 : 1 } }) : {};
      st.push({ c, i });
      const pops = popped.map((x) => `${c} < ${x} and last[${x}] = ${last[x]} > ${i}, so ${x} comes again later: pop it and remove it from inStack. `).join("");
      t.step({ ...q, line: popped.length ? 12 : 13, array: ch, pointers: { i }, tones: { ...tones(), [i]: "active" }, stack: frames(), stackTitle: "kept letters (top first)", map: map(blocked?.c ?? popped.at(-1) ?? top1?.c), vars: { i, c, kept: word(), inStack: inSet() },
        message: `${c} is not in inStack, so it's a candidate. ${pops}${blocked ? `${blocked.c} is bigger, but last[${blocked.c}] = ${last[blocked.c]}, before ${i}: no ${blocked.c} comes later, so it must stay. ` : top1 ? `${popped.length ? "Now " : ""}${top1.c} on top is smaller, so it stays. ` : !popped.length ? "Nothing is kept yet. " : ""}Push ${c} and add it to inStack: ${inSet()}.` });
    });
    t.step({ line: 15, array: ch, tones: tones(), stack: frames(), stackTitle: "kept letters (top first)", map: map(), vars: { result: word(), inStack: inSet() }, done: "found",
      message: `Read the stack bottom to top: "${word()}". Each letter is pushed and popped at most once: O(n), with O(k) space for k different letters.` });
  },
};

export const approaches = { pick, stack };

/** Distinct letters repeated twice, falling: every pick must try many letters. */
export const growth = measureGrowth(
  [{ approach: pick, slot: 1 }, { approach: stack, slot: 3 }],
  (n) => { const k = Math.min(26, n / 2), part = Array.from({ length: k }, (_, i) => String.fromCharCode(97 + k - 1 - i)).join(""); return { s: (part + part).slice(0, n) }; },
  [8, 16, 24, 32, 40, 52],
);
