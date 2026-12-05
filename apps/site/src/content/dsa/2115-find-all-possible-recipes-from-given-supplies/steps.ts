import { measureGrowth, type Approach, type GraphData, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";

/** recipes: "tea: water leaves, chai: tea milk"; supplies: "water leaves milk". */
export type Input = { recipes: string; supplies: string };

export const example: Input = { recipes: "chai: tea milk, tea: water leaves, kheer: rice milk", supplies: "water leaves milk" };

export const fields: InputField[] = [
  { key: "recipes", label: "recipes (name: ingredients, …)", kind: "raw" },
  { key: "supplies", label: "supplies", kind: "raw" },
];

type Parsed = { names: string[]; needs: string[][]; supplies: string[] };

export function parse({ recipes, supplies }: Input): Parsed | string {
  const names: string[] = [];
  const needs: string[][] = [];
  for (const part of recipes.split(",").map((s) => s.trim()).filter(Boolean)) {
    const m = part.match(/^([a-z]+)\s*:\s*([a-z ]+)$/i);
    if (!m) return `Write each recipe as name: ingredients, e.g. "tea: water leaves". "${part}" doesn't fit.`;
    const name = m[1].toLowerCase();
    const items = m[2].toLowerCase().split(/\s+/).filter(Boolean);
    if (names.includes(name)) return `${name} is listed twice.`;
    if (items.includes(name)) return `${name} can't be an ingredient of itself.`;
    if (new Set(items).size !== items.length) return `${name} lists an ingredient twice.`;
    names.push(name);
    needs.push(items);
  }
  const sup = supplies.toLowerCase().split(/[\s,]+/).filter(Boolean);
  if (!names.length) return "Add at least one recipe.";
  if (sup.some((s) => !/^[a-z]+$/.test(s))) return "Supplies are single words made of letters.";
  if (new Set(sup).size !== sup.length) return "A supply is listed twice.";
  if (sup.some((s) => names.includes(s))) return "A recipe can't also be a supply.";
  return { names, needs, supplies: sup };
}

const items = (p: Parsed) => [...new Set([...p.names, ...p.needs.flat(), ...p.supplies])];

export function prepare(raw: Input): Prepared<Input> {
  const p = parse(raw);
  if (typeof p === "string") return { error: p };
  if (p.names.length > 5) return { error: "Use at most 5 recipes." };
  if (items(p).length > 9) return { error: "Use at most 9 different items in all, so the graph fits." };
  return { input: raw };
}

function setup(p: Parsed) {
  const all = items(p);
  const nodes = all.map((x) => ({ id: x, label: x }));
  const edges = p.names.flatMap((r, i) => p.needs[i].map((x) => ({ a: x, b: r })));
  // Columns: plain items first, then each recipe one column right of its furthest ingredient.
  const level = new Map(all.map((x) => [x, 0]));
  for (let k = 0; k < p.names.length; k++) p.names.forEach((r, i) => level.set(r, Math.min(p.names.length, 1 + Math.max(...p.needs[i].map((x) => level.get(x)!)))));
  const cols = Math.max(...level.values()) + 1;
  const pos: Record<string, { x: number; y: number }> = {};
  const place = (c: number, here: string[]) => here.forEach((x, i) => {
    pos[x] = { x: cols === 1 ? 0.5 : 0.1 + (0.8 * c) / (cols - 1), y: here.length === 1 ? 0.5 : 0.1 + (0.8 * i) / (here.length - 1) };
  });
  for (let c = 1; c < cols; c++) place(c, all.filter((x) => level.get(x) === c));
  // Plain items sit beside the recipes that use them, so fewer arrows cross.
  const near = (x: string) => {
    const ys = p.names.flatMap((r, i) => (p.needs[i].includes(x) && pos[r] ? [pos[r].y] : []));
    return ys.length ? ys.reduce((a, b) => a + b, 0) / ys.length : 1;
  };
  place(0, all.filter((x) => level.get(x) === 0).sort((a, b) => near(a) - near(b)));
  const draw = (tones: Record<string, Tone>, notes: Record<string, string>, edgeTones: Record<string, Tone> = {}, at?: string): GraphData[] =>
    [{ nodes, edges, directed: true, pos, tones, notes, edgeTones, pointers: at === undefined ? {} : { now: at } }];
  return { all, draw };
}

const list = (xs: string[]) => `[${xs.join(", ")}]`;

const rounds: Approach<Input> = {
  id: "rounds",
  name: "Pass over the recipes until nothing new",
  code: `function findAllRecipes(recipes, needs, supplies)
    have ← set of supplies
    made ← empty list
    progress ← true
    while progress
        progress ← false
        for each r in recipes
            if r is in have
                continue  // made already
            if every item of needs[r] is in have
                have.add(r); made.push(r)
                progress ← true
    return made
`,
  run(input, t) {
    const p = parse(input) as Parsed;
    const G = setup(p);
    const have = new Set(p.supplies);
    const made: string[] = [];
    const tones = (extra: Record<string, Tone> = {}) => {
      const o: Record<string, Tone> = {};
      for (const x of G.all) o[x] = have.has(x) ? "settled" : p.names.includes(x) ? "side-a" : "discard";
      return { ...o, ...extra };
    };
    const notes = () => Object.fromEntries(G.all.map((x) => [x, have.has(x) ? (made.includes(x) ? "made" : "have") : p.names.includes(x) ? "recipe" : "missing"]));
    t.step({ title: "Start with supplies", line: 4, array: [], graphs: G.draw(tones(), notes()), vars: { made: list(made) },
      message: `An arrow x → r means "x goes into r". Start with the supplies: ${p.supplies.join(", ")}. Then pass over the recipes again and again, making any whose ingredients are all at hand, until a whole pass makes nothing.` });
    let progress = true;
    let pass = 0;
    while (progress) {
      progress = false;
      pass++;
      for (let i = 0; i < p.names.length; i++) {
        const r = p.names[i];
        t.op();
        if (have.has(r)) continue;
        const lacking = p.needs[i].filter((x) => { t.op(); return !have.has(x); });
        const ok = lacking.length === 0;
        if (ok) { have.add(r); made.push(r); progress = true; }
        const et = Object.fromEntries(p.needs[i].map((x) => [`${x}>${r}`, (lacking.includes(x) ? "miss" : "active") as Tone]));
        t.step({ title: `Pass ${pass}: ${r}`, ask: { q: `Pass ${pass}: ${r} needs ${p.needs[i].join(", ")}. Can it be made now?`, options: ok ? ["Yes, all at hand", `No, ${p.needs[i][0]} is missing`] : [`No, ${lacking[0]} is missing`, "Yes, all at hand"], answer: 0 },
          line: ok ? 11 : 10, array: [], graphs: G.draw(tones({ [r]: ok ? "found" : "miss" }), notes(), et, r), vars: { pass, made: list(made) },
          message: ok ? `Pass ${pass}: everything ${r} needs is at hand. Make it; it can now go into other recipes.` : `Pass ${pass}: ${r} still lacks ${lacking.join(", ")}. Skip it for now${pass > 1 ? "; this recheck is the repeated work" : ""}.` });
      }
      if (!progress) {
        t.step({ title: "Done", line: 13, array: [], graphs: G.draw(tones(), notes()), vars: { pass, made: list(made) }, done: "found",
          message: `Pass ${pass} made nothing new, so nothing more ever will. Return ${list(made)}. Up to R passes, each rechecking every ingredient: O(R × (R + I)).` });
      }
    }
  },
};

const kahn: Approach<Input> = {
  id: "kahn",
  name: "Count missing ingredients, unlock from a queue",
  code: `// queue: join at back, leave from front
function findAllRecipes(recipes, needs, supplies)
    usedBy ← map of item → empty list
    missing ← empty map  // recipe → count
    for each r in recipes
        missing[r] ← length(needs[r])
        for each item in needs[r]
            usedBy[item].push(r)
    ready ← queue of supplies
    made ← empty list
    while ready not empty
        item ← ready.popFront()
        for each r in usedBy[item]
            missing[r] -= 1
            if missing[r] = 0
                made.push(r); ready.push(r)
    return made
`,
  run(input, t) {
    const p = parse(input) as Parsed;
    const G = setup(p);
    const usedBy = new Map<string, string[]>();
    const missing = new Map<string, number>();
    p.names.forEach((r, i) => {
      missing.set(r, p.needs[i].length);
      for (const x of p.needs[i]) { t.op(); if (!usedBy.has(x)) usedBy.set(x, []); usedBy.get(x)!.push(r); }
    });
    const ready = [...p.supplies];
    const done = new Set<string>();
    const made: string[] = [];
    const used: Record<string, Tone> = {};
    const tones = (extra: Record<string, Tone> = {}) => {
      const o: Record<string, Tone> = {};
      for (const x of G.all) o[x] = done.has(x) ? "settled" : ready.includes(x) ? "side-b" : p.names.includes(x) ? "side-a" : "discard";
      return { ...o, ...extra };
    };
    const notes = () => Object.fromEntries(G.all.map((x) => [x, missing.has(x) ? (made.includes(x) ? "made" : `needs ${missing.get(x)}`) : p.supplies.includes(x) ? "have" : "missing"]));
    const panel = () => ({ stack: [...ready].reverse(), stackTitle: "Ready, front first" });
    t.step({ title: "Count what's missing", line: 9, array: [], graphs: G.draw(tones(), notes(), used), ...panel(), vars: { made: list(made) },
      message: `An arrow x → r means "x goes into r". Under each recipe: how many ingredients it still waits for. Every supply is ready to use, so they start the queue.` });
    while (ready.length) {
      const x = ready.shift()!;
      t.op();
      done.add(x);
      const users = usedBy.get(x) ?? [];
      const before = Object.fromEntries(users.map((r) => [r, missing.get(r)!]));
      const freed: string[] = [];
      const fresh: Record<string, Tone> = {};
      for (const r of users) {
        t.op();
        missing.set(r, missing.get(r)! - 1);
        fresh[`${x}>${r}`] = "active";
        used[`${x}>${r}`] = "settled";
        if (missing.get(r) === 0) { made.push(r); ready.push(r); freed.push(r); }
      }
      const r0 = users[0];
      const ask = r0 ? { q: `${x} is ready, and ${r0} was waiting for ${before[r0]} ingredient${before[r0] === 1 ? "" : "s"}. Can ${r0} be made now?`, options: before[r0] === 1 ? ["Yes: that was the last one", "Not yet"] : [`Not yet: ${before[r0] - 1} more to come`, "Yes: that was the last one"], answer: 0 } : undefined;
      t.step({ title: `Use ${x}`, ...(ask ? { ask } : {}), line: users.length ? 14 : 12, array: [], graphs: G.draw(tones({ [x]: "found" }), notes(), { ...used, ...fresh }, x), ...panel(), vars: { made: list(made) },
        message: `Use ${x}. ${users.length ? `It goes into ${users.join(", ")}: one fewer to wait for each.` : "No recipe uses it."}${freed.length ? ` ${freed.join(", ")} now has everything: make it and add it to the queue.` : ""}` });
    }
    const never = p.names.filter((r) => !made.includes(r));
    t.step({ title: "Done", line: 17, array: [], graphs: G.draw(tones(Object.fromEntries(never.map((r) => [r, "miss" as Tone]))), notes(), used), ...panel(), vars: { made: list(made) }, done: "found",
      message: `The queue is empty. Return ${list(made)}.${never.length ? ` ${never.join(", ")} never got everything: a missing supply, or recipes waiting on each other.` : ""} Each item and each ingredient link was handled once: O(R + I + S).` });
  },
};

export const approaches = { rounds, kahn };

/** A chain listed backwards: each recipe needs the next one, so each pass makes only one. */
const word = (i: number) => "r" + i.toString(26).split("").map((c) => String.fromCharCode(97 + parseInt(c, 26))).join("");
export const growth = measureGrowth(
  [{ approach: rounds, slot: 1 }, { approach: kahn, slot: 2 }],
  (n) => ({ recipes: Array.from({ length: n }, (_, i) => `${word(i)}: ${i === n - 1 ? "salt" : word(i + 1)}`).join(", "), supplies: "salt" }),
  [4, 8, 16, 32, 64],
);
