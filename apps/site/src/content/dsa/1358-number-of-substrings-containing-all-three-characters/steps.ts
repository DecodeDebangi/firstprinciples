import { measureGrowth, type Approach, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";

export type Input = { s: string };
export const example: Input = { s: "aabcbca" };
export const fields: InputField[] = [{ key: "s", label: "s (letters a, b, c)", kind: "text" }];

export function prepare(raw: Input): Prepared<Input> {
  const s = raw.s.toLowerCase();
  if (!/^[abc]+$/.test(s)) return { error: "Use only the letters a, b and c." };
  return { input: { s } };
}

type Ask = { ask?: { q: string; options: string[]; answer: number } };
const span = (a: number, b: number, tone: Tone): Record<number, Tone> => Object.fromEntries(Array.from({ length: Math.max(0, b - a + 1) }, (_, k) => [a + k, tone]));

const brute: Approach<Input> = {
  id: "brute",
  name: "Grow from every start",
  code: `function numberOfSubstrings(s)
    count ← 0
    for i ← 0 to n - 1
        seen ← empty set
        for j ← i to n - 1
            seen.add(s[j])
            if size of seen = 3
                count += 1
    return count
`,
  run({ s }, t) {
    const a = [...s], n = a.length;
    let count = 0;
    t.step({ title: "Start", line: 2, array: a, vars: { count }, message: "Count substrings that contain at least one a, one b and one c. Grow a substring from every start and count each end where all three are present." });
    for (let i = 0; i < n; i++) {
      const seen = new Set<string>();
      let first = -1, here = 0;
      for (let j = i; j < n; j++) { t.op(); seen.add(a[j]); if (seen.size === 3) { here++; if (first < 0) first = j; } }
      count += here;
      t.step({ title: `From ${i}`, line: 8, array: a, pointers: { i }, range: [i, n - 1], tones: first >= 0 ? { ...span(i, first - 1, "compare"), ...span(first, n - 1, "found") } : span(i, n - 1, "miss"), vars: { i, here, count },
        message: first >= 0 ? `From ${i}, all three appear by position ${first}, so every end from ${first} to ${n - 1} works: ${here}. count = ${count}.` : `From ${i}, the rest never has all three letters. count stays ${count}.` });
    }
    t.step({ title: "Answer", line: 9, array: a, vars: { answer: count }, done: "found", message: `${count} substrings. Every start re-scans the rest: O(n²).` });
  },
};

const sliding: Approach<Input> = {
  id: "window",
  name: "Shrink while all three are in",
  code: `function numberOfSubstrings(s)
    count ← map a, b, c → 0
    left ← 0, total ← 0
    for right ← 0 to n - 1
        count[s[right]] += 1
        while count[a], count[b], count[c] all > 0
            count[s[left]] -= 1
            left += 1
        total += left  // starts 0..left-1 work
    return total
`,
  run({ s }, t) {
    const a = [...s], n = a.length, cnt: Record<string, number> = { a: 0, b: 0, c: 0 };
    let left = 0, total = 0, asked = 0;
    const map = (hl?: string) => ({ title: "count in window", entries: (["a", "b", "c"] as const).map((c) => [c, String(cnt[c])] as [string, string]), highlight: hl });
    const all = () => cnt.a > 0 && cnt.b > 0 && cnt.c > 0;
    t.step({ title: "Start", line: 3, array: a, map: map(), vars: { left, total }, message: "For each end, find the latest start that still keeps all three letters. Every start up to it works too, so add that many at once." });
    for (let right = 0; right < n; right++) {
      t.op();
      cnt[a[right]]++;
      const from = left;
      while (all()) { t.op(); cnt[a[left]]--; left++; }
      let ask: Ask = {};
      if (asked < 3 && right >= 2) {
        asked++;
        const opts = [left, left + 1, left > 0 ? left - 1 : left + 2].map(String), order = asked % 2 ? opts : [...opts].reverse();
        ask = { ask: { q: `Window ends at ${right} ("${a[right]}"). How many starts give a substring with all three?`, options: order, answer: order.indexOf(String(left)) } };
      }
      total += left;
      t.step({ ...ask, title: `End ${right}`, line: 9, array: a, pointers: { left, right }, range: [left, right], tones: { ...span(0, left - 1, left > 0 ? "found" : "compare"), ...span(from, left - 1, "found"), [right]: "active" }, map: map(a[right]), vars: { left, right, total },
        message: left > from ? `With "${a[right]}" all three are in, so drop from the left until one is missing: left = ${left}. Starts 0 to ${left - 1} all work: +${left}, total ${total}.` : left > 0 ? `Starts 0 to ${left - 1} still work with this end: +${left}, total ${total}.` : `Not all three letters yet: +0.` });
    }
    t.step({ title: "Answer", line: 10, array: a, map: map(), vars: { answer: total }, done: "found", message: `${total} substrings. left and right each move at most n times: O(n).` });
  },
};

export const approaches = { brute, window: sliding };

export const growth = measureGrowth(
  [{ approach: brute, slot: 1 }, { approach: sliding, slot: 2 }],
  (n) => ({ s: Array.from({ length: n }, (_, i) => "abc"[i % 3]).join("") }),
  [8, 16, 32, 64],
);
