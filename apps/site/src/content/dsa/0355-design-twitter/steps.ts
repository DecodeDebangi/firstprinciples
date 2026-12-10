import { Heap, heapTree, measureGrowth, type Approach, type InputField, type Prepared, type TreeData } from "@firstprinciples/ui";

/** Operations like "post 1 5, follow 1 2, feed 1, unfollow 1 2". The feed shows up to FEED tweets. */
export const FEED = 10;
export type Input = { ops: string };
export const example: Input = { ops: "post 1 11, post 2 21, post 3 31, post 2 22, follow 1 2, follow 1 3, post 1 12, feed 1, unfollow 1 3, feed 1" };
export const fields: InputField[] = [{ key: "ops", label: "operations", kind: "raw" }];
type Op = { kind: "post"; u: number; id: number } | { kind: "follow" | "unfollow"; u: number; v: number } | { kind: "feed"; u: number };
export function parseOps(s: string): Op[] | string {
  const out: Op[] = [];
  for (const part of s.split(/[,;\n]+/).map((x) => x.trim()).filter(Boolean)) {
    const [w, ...rest] = part.split(/\s+/); const n = rest.map(Number);
    if (n.some((x) => !Number.isInteger(x) || x < 1)) return `"${part}": use whole numbers from 1 up.`;
    if (w === "post" && n.length === 2) out.push({ kind: "post", u: n[0], id: n[1] });
    else if ((w === "follow" || w === "unfollow") && n.length === 2) out.push({ kind: w, u: n[0], v: n[1] });
    else if (w === "feed" && n.length === 1) out.push({ kind: "feed", u: n[0] });
    else return `"${part}" should be "post user tweet", "follow a b", "unfollow a b" or "feed user".`;
  }
  return out.length ? out : 'Write operations like "post 1 5, feed 1", separated by commas.';
}
export function prepare(raw: Input): Prepared<Input> {
  const o = parseOps(raw.ops); if (typeof o === "string") return { error: o };
  if (o.length > 12) return { error: "Use at most 12 operations." };
  if (raw.ops.match(/\d+/g)!.some((x) => Number(x) > 99)) return { error: "Use user and tweet numbers from 1 to 99." };
  return { input: raw };
}
type State = { time: number; tweets: Map<number, [number, number][]>; follows: Map<number, Set<number>> };
const fresh = (): State => ({ time: 0, tweets: new Map(), follows: new Map() });
const apply = (s: State, o: Op, t: { op: () => void }) => {
  t.op();
  if (o.kind === "post") { if (!s.tweets.has(o.u)) s.tweets.set(o.u, []); s.tweets.get(o.u)!.push([++s.time, o.id]); }
  else if (o.kind === "follow") { if (o.u !== o.v) { if (!s.follows.has(o.u)) s.follows.set(o.u, new Set()); s.follows.get(o.u)!.add(o.v); } }
  else if (o.kind === "unfollow") s.follows.get(o.u)?.delete(o.v);
};
const opText = (o: Op) => (o.kind === "post" ? `post ${o.u} ${o.id}` : o.kind === "feed" ? `feed ${o.u}` : `${o.kind} ${o.u} ${o.v}`);
const panel = (s: State) => ({ title: "tweets (oldest first)", entries: [...s.tweets].map(([u, ts]) => [`user ${u}${s.follows.get(u)?.size ? ` → follows ${[...s.follows.get(u)!].join(", ")}` : ""}`, ts.map(([, id]) => id).join(", ")] as [string, string]) });
const who = (s: State, u: number) => [u, ...(s.follows.get(u) ?? [])];
/** The three recording operations, written out the same way in both approaches (lines 1 to 12). */
const record = `class Twitter
    time ← 0
    tweets ← map: user → list of (time, id)
    follows ← map: user → set of users
    function postTweet(u, id)
        time += 1
        tweets[u].push((time, id))
    function follow(a, b)
        if a ≠ b then follows[a].add(b)
    function unfollow(a, b)
        follows[a].remove(b)
    function getNewsFeed(u)
`;
const opLine = (o: Op) => (o.kind === "post" ? 7 : o.kind === "follow" ? 9 : 11);
/** What a recording operation just did (call after apply). */
const opMsg = (s: State, o: Op) =>
  o.kind === "post" ? `postTweet(${o.u}, ${o.id}): tweet ${o.id} gets time ${s.time} and goes on the end of user ${o.u}'s list. O(1).`
  : o.kind === "follow" ? (o.u === o.v ? `follow(${o.u}, ${o.v}): a user can't follow themselves, so nothing changes.` : `follow(${o.u}, ${o.v}): add ${o.v} to user ${o.u}'s set. O(1).`)
  : o.kind === "unfollow" ? `unfollow(${o.u}, ${o.v}): remove ${o.v} from user ${o.u}'s set, if it's there. O(1).` : "";

const sortAll: Approach<Input> = {
  id: "sort", name: "Gather every tweet, sort by time",
  code: record + `        all ← every tweet by u or anyone u follows
        sort all by time, newest first
        return the first 10 of all
`,
  run(raw, t) {
    const s = fresh(), feeds: string[] = [];
    if (t.record) t.step({ title: "Start", line: 2, array: [], map: panel(s), vars: {}, message: `A feed is the ${FEED} newest tweets by the user and everyone they follow. The direct way gathers all of those tweets and sorts them.` });
    for (const o of parseOps(raw.ops) as Op[]) {
      if (o.kind !== "feed") { apply(s, o, t); if (t.record) t.step({ title: opText(o), line: opLine(o), array: [], map: panel(s), vars: { op: opText(o) }, message: opMsg(s, o) }); continue; }
      const all = who(s, o.u).flatMap((v) => s.tweets.get(v) ?? []); t.op(all.length);
      all.sort((a, b) => { t.op(); return b[0] - a[0]; });
      const f = all.slice(0, FEED).map(([, id]) => id); feeds.push(f.join(" "));
      if (t.record) t.step({ title: `feed ${o.u}`, line: 15, array: f, map: panel(s), vars: { op: opText(o), gathered: all.length }, message: `feed ${o.u}: gather all ${all.length} tweets by users ${who(s, o.u).join(", ")}, sort them, keep the newest ${FEED}: ${f.join(", ") || "none"}.` });
    }
    if (t.record) t.step({ title: "Answer", line: 15, array: [], map: panel(s), vars: { feeds: feeds.join(" | ") }, done: "found", message: `Feeds: ${feeds.map((f) => `[${f.split(" ").join(", ")}]`).join(", ")}. Each feed sorts every gathered tweet: O(T log T) for T tweets, though only ${FEED} are shown.` });
  },
};

const merge: Approach<Input> = {
  id: "heap", name: "Merge the newest tweets with a heap",
  code: record + `        heap ← max-heap of each user's newest tweet
        out ← []
        while heap not empty and length(out) < 10
            (time, id, v, i) ← pop heap
            out.push(id)
            if i > 0
                push v's tweet i − 1 onto heap
        return out
`,
  run(raw, t) {
    const s = fresh(), feeds: string[] = [];
    type I = { id: string; val: string; time: number; tid: number; v: number; i: number };
    let asked = 0;
    if (t.record) t.step({ title: "Start", line: 2, array: [], map: panel(s), vars: {}, message: `Each user's tweets are already in time order, so a feed is a merge of a few sorted lists, newest first. Start a max-heap with each followed user's newest tweet; popping one brings in that user's next newest. Stop after ${FEED}.` });
    for (const o of parseOps(raw.ops) as Op[]) {
      if (o.kind !== "feed") { apply(s, o, t); if (t.record) t.step({ title: opText(o), line: opLine(o), array: [], map: panel(s), vars: { op: opText(o) }, message: opMsg(s, o) }); continue; }
      const H = new Heap<I>((a, b) => a.time > b.time, () => t.op());
      for (const v of who(s, o.u)) { const ts = s.tweets.get(v); if (ts?.length) { const i = ts.length - 1; H.push({ id: `t${ts[i][0]}`, val: `${ts[i][1]}`, time: ts[i][0], tid: ts[i][1], v, i }); } }
      const view = (): TreeData[] => [{ ...heapTree(H.items) }];
      const f: number[] = [];
      if (t.record) t.step({ title: `feed ${o.u}`, line: 13, array: [], map: panel(s), trees: view(), vars: { op: opText(o) }, message: `feed ${o.u}: the heap starts with the newest tweet of each of users ${who(s, o.u).join(", ")}.` });
      while (H.size && f.length < FEED) {
        const top = H.peek()!;
        const ask = t.record && asked < 1 && H.size > 1 ? (asked++, { ask: { q: `The heap holds tweets ${H.items.map((x) => x.tid).join(", ")}. Which is next in the feed?`, options: [...new Set([String(top.tid), ...H.items.map((x) => String(x.tid))])].slice(0, 3), answer: 0 } }) : {};
        const x = H.pop()!; f.push(x.tid);
        if (x.i > 0) { const ts = s.tweets.get(x.v)!; H.push({ id: `t${ts[x.i - 1][0]}`, val: `${ts[x.i - 1][1]}`, time: ts[x.i - 1][0], tid: ts[x.i - 1][1], v: x.v, i: x.i - 1 }); }
        if (t.record) t.step({ ...(ask.ask && ask.ask.options.length > 1 ? ask : {}), title: `take ${x.tid}`, line: 19, array: [...f], map: panel(s), trees: view(), vars: { op: opText(o) }, message: `Pop tweet ${x.tid}, the newest left${x.i > 0 ? `; user ${x.v}'s next newest joins` : `; user ${x.v} has no older tweets`}.` });
      }
      feeds.push(f.join(" "));
    }
    if (t.record) t.step({ title: "Answer", line: 20, array: [], map: panel(s), vars: { feeds: feeds.join(" | ") }, done: "found", message: `Feeds: ${feeds.map((f) => `[${f.split(" ").join(", ")}]`).join(", ")}. A feed costs O(F + ${FEED} log F) for F users followed, however many tweets they've posted.` });
  },
};

export const approaches = { sort: sortAll, heap: merge };
/** One user follows 3 others who each posted n tweets; then one feed. */
export const growth = measureGrowth(
  [{ approach: sortAll, slot: 1 }, { approach: merge, slot: 3 }],
  (n) => ({ ops: [...Array.from({ length: n }, (_, k) => `post ${2 + (k % 3)} ${k + 1}`), "follow 1 2", "follow 1 3", "follow 1 4", "feed 1"].join(", ") }),
  [8, 16, 32, 64, 128, 256],
);
