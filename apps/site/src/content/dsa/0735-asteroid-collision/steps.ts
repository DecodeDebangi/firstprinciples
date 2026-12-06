import { measureGrowth, type Approach, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";

export type Input = { asteroids: number[] };

export const example: Input = { asteroids: [6, -2, 3, 4, -5, 2] };

export const fields: InputField[] = [{ key: "asteroids", label: "asteroids (+ right, − left)", kind: "numbers" }];

export function prepare(raw: Input): Prepared<Input> {
  const v = raw.asteroids;
  if (!v.length) return { error: "Give at least one asteroid." };
  if (v.length > 10) return { error: "Use at most 10 asteroids so the animation fits." };
  if (v.includes(0)) return { error: "Sizes can't be 0: the sign gives the direction." };
  return { input: raw };
}

const dirLabels = (a: number[]) => a.map((x) => (x > 0 ? "→" : "←"));
type Ask = { ask?: { q: string; options: string[]; answer: number } };

const simulate: Approach<Input> = {
  id: "repeat",
  name: "Crash the first meeting pair, repeat",
  code: `function asteroidCollision(a)
    while some a[i] > 0 and a[i + 1] < 0
        i ← the first such position
        if |a[i]| < |a[i + 1]|
            remove a[i]
        else if |a[i]| > |a[i + 1]|
            remove a[i + 1]
        else
            remove both
    return a
`,
  run({ asteroids }, t) {
    let a = [...asteroids];
    t.step({ title: "Start", line: 2, array: [...a], labels: dirLabels(a), vars: {}, message: "Positive asteroids fly right, negative ones left. Only a right-flyer directly followed by a left-flyer can meet. Find the first such pair, crash it, and search again." });
    for (;;) {
      let i = -1;
      for (let k = 0; k + 1 < a.length; k++) { t.op(); if (a[k] > 0 && a[k + 1] < 0) { i = k; break; } }
      if (i < 0) break;
      const x = a[i], y = a[i + 1];
      const res = Math.abs(x) < Math.abs(y) ? 0 : Math.abs(x) > Math.abs(y) ? 1 : 2;
      t.step({ title: `Crash ${x}, ${y}`, line: res === 0 ? 5 : res === 1 ? 7 : 9, array: [...a], labels: dirLabels(a), tones: { [i]: res === 1 ? "found" : "miss", [i + 1]: res === 0 ? "found" : "miss" }, vars: { left: x, right: y },
        message: `${x} flies right into ${y}. ${res === 0 ? `${Math.abs(y)} is bigger: ${x} explodes.` : res === 1 ? `${x} is bigger: ${y} explodes.` : "Same size: both explode."}` });
      a = res === 0 ? [...a.slice(0, i), ...a.slice(i + 1)] : res === 1 ? [...a.slice(0, i + 1), ...a.slice(i + 2)] : [...a.slice(0, i), ...a.slice(i + 2)];
    }
    t.step({ title: "Answer", line: 10, array: [...a], labels: dirLabels(a), tones: Object.fromEntries(a.map((_, k) => [k, "settled" as Tone])), vars: { answer: JSON.stringify(a) }, done: "found",
      message: `No pair can meet any more: [${a.join(", ")}]. Every crash rescans from the start: O(n²).` });
  },
};

const withStack: Approach<Input> = {
  id: "stack",
  name: "Stack of survivors",
  code: `function asteroidCollision(a)
    st ← empty stack
    for each x in a
        alive ← true
        while alive and x < 0 and st.top > 0
            if st.top < -x
                pop  // the top explodes
            else
                if st.top = -x
                    pop  // both explode
                alive ← false
        if alive
            push x
    return st
`,
  run({ asteroids: a }, t) {
    const st: number[] = [];
    let asked = 0;
    const show = () => st.map(String);
    t.step({ title: "Start", line: 2, array: a, labels: dirLabels(a), stack: [], stackTitle: "Survivors", vars: {}, message: "Go left to right, keeping the survivors on a stack. A left-flyer can only hit right-flyers on top of the stack; once the top flies left (or the stack is empty), it's safe." });
    a.forEach((x, i) => {
      let alive = true;
      if (!(x < 0 && st.length && st[st.length - 1] > 0)) {
        t.op();
        st.push(x);
        t.step({ title: `Push ${x}`, line: 13, array: a, labels: dirLabels(a), pointers: { i }, tones: { [i]: "active" }, stack: show(), stackTitle: "Survivors", vars: { x },
          message: x > 0 ? `${x} flies right: nothing behind it can catch it yet. Push.` : `${x} flies left, but nothing on the stack flies right at it. Push.` });
        return;
      }
      while (alive && x < 0 && st.length && st[st.length - 1] > 0) {
        t.op();
        const top = st[st.length - 1];
        const res = top < -x ? 0 : top === -x ? 2 : 1;
        let ask: Ask = {};
        if (asked < 3) { asked++; ask = { ask: { q: `${x} meets ${top} on the top of the stack. What happens?`, options: [`${top} explodes`, `${x} explodes`, "Both explode"], answer: res } }; }
        if (res === 0) st.pop();
        else { if (res === 2) st.pop(); alive = false; }
        t.step({ ...ask, title: `Crash ${top}, ${x}`, line: res === 0 ? 7 : res === 2 ? 10 : 11, array: a, labels: dirLabels(a), pointers: { i }, tones: { [i]: res === 0 ? "active" : "miss" }, stack: show(), stackTitle: "Survivors", vars: { x, alive },
          message: res === 0 ? `${top} < ${-x}: ${top} explodes. ${x} keeps flying and checks the new top.` : res === 2 ? `Both are size ${top}: both explode.` : `${top} > ${-x}: ${x} explodes.` });
      }
      if (alive) {
        st.push(x);
        t.step({ title: `Push ${x}`, line: 13, array: a, labels: dirLabels(a), pointers: { i }, tones: { [i]: "found" }, stack: show(), stackTitle: "Survivors", vars: { x }, message: `${x} destroyed everything flying at it: push it.` });
      }
    });
    t.step({ title: "Answer", line: 14, array: a, labels: dirLabels(a), stack: show(), stackTitle: "Survivors", vars: { answer: JSON.stringify(st) }, done: "found", message: `[${st.join(", ")}]. Each asteroid is pushed and popped at most once: O(n).` });
  },
};

export const approaches = { repeat: simulate, stack: withStack };

export const growth = measureGrowth(
  [{ approach: simulate, slot: 1 }, { approach: withStack, slot: 2 }],
  (n) => ({ asteroids: [...Array.from({ length: n }, (_, i) => i + 1), -(n + 1)] }),
  [8, 16, 32, 64, 128],
);
