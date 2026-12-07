import { measureGrowth, type Approach, type InputField, type Prepared, type Tone } from "@firstprinciples/ui";
import { UnionFind, unionSteps } from "../../concepts/43-union-find/steps";

/** Accounts separated by ";", each "Name: email email ...". */
export type Input = { accounts: string };
export const example: Input = { accounts: "Jo: jo@a jo@b; Jo: jo@c; Jo: jo@b jo@d; Mia: mia@a; Jo: jo@d jo@e" };
export const fields: InputField[] = [{ key: "accounts", label: "accounts (Name: emails; …)", kind: "raw" }];

type Acc = { name: string; emails: string[] };
const parse = (s: string): Acc[] => s.split(";").map((a) => a.trim()).filter(Boolean).map((a) => { const [name, rest = ""] = a.split(":"); return { name: name.trim(), emails: rest.trim().split(/\s+/).filter(Boolean) }; });
const text = (as: Acc[]) => as.map((a) => `${a.name}: ${a.emails.join(" ")}`).join("; ");
const answerOf = (as: Acc[]) => as.map((a) => `${a.name}: ${[...a.emails].sort().join(" ")}`).sort().join("; ");

export function prepare(raw: Input): Prepared<Input> {
  const as = parse(raw.accounts);
  if (!as.length || as.length > 7) return { error: "Give 1 to 7 accounts, separated by ;." };
  if (as.some((a) => !a.name || !/^[A-Za-z]+$/.test(a.name))) return { error: 'Start each account with a name and a colon, like "Jo: jo@a".' };
  if (as.some((a) => !a.emails.length || a.emails.length > 4)) return { error: "Give each account 1 to 4 emails." };
  if (as.some((a) => a.emails.some((e) => !/^\S+@\S+$/.test(e)))) return { error: "Each email needs an @." };
  const owner = new Map<string, string>();
  for (const a of as) for (const e of a.emails) { if (owner.has(e) && owner.get(e) !== a.name) return { error: `${e} appears under two different names.` }; owner.set(e, a.name); }
  return { input: { accounts: text(as) } };
}

type Ask = { ask?: { q: string; options: string[]; answer: number } };
const label = (as: Acc[], i: number) => `#${i} ${as[i].name}`;

const repeat: Approach<Input> = {
  id: "repeat",
  name: "Merge pairs until nothing changes",
  code: `function accountsMerge(accounts)
    repeat
        merged ← false
        for each pair of accounts a, b
            if a and b share an email
                move b's emails into a, delete b
                merged ← true
    until not merged
    sort each account's emails
    return accounts
`,
  run({ accounts }, t) {
    let as = parse(accounts).map((a, i) => ({ ...a, emails: [...new Set(a.emails)], id: i }));
    const view = () => as.map((a) => `${a.name}: ${a.emails.join(" ")}`);
    t.step({ title: "Start", line: 2, array: view(), labels: as.map((a) => `#${a.id}`), vars: { accounts: as.length }, message: `Two accounts belong to the same person if they share an email, directly or through a chain. Keep merging any two that share an email until no pair does.` });
    let pass = 0, asked = 0, changed = true;
    while (changed) {
      changed = false; pass++;
      outer: for (let i = 0; i < as.length; i++) for (let j = i + 1; j < as.length; j++) {
        const shared = as[j].emails.filter((e) => { t.op(); return as[i].emails.includes(e); });
        if (!shared.length) continue;
        let ask: Ask = {};
        if (asked < 2) { asked++; const opts = ["Merge them", "Keep them apart"]; const o2 = asked % 2 ? opts : [...opts].reverse(); ask = { ask: { q: `${as[i].name} #${as[i].id} and ${as[j].name} #${as[j].id} both list ${shared[0]}. What happens?`, options: o2, answer: o2.indexOf(opts[0]) } }; }
        const a = as[i], b = as[j];
        a.emails = [...new Set([...a.emails, ...b.emails])];
        as = as.filter((x) => x !== b);
        changed = true;
        t.step({ ...ask, title: `Merge #${b.id} into #${a.id}`, line: 6, array: view(), labels: as.map((x) => `#${x.id}`), tones: { [i]: "found" }, vars: { pass, accounts: as.length }, message: `#${a.id} and #${b.id} share ${shared.join(", ")}: same person. Move #${b.id}'s emails into #${a.id}, then start looking again.` });
        break outer;
      }
    }
    as.forEach((a) => a.emails.sort());
    t.step({ title: "Answer", line: 10, array: view(), labels: as.map((x) => `#${x.id}`), vars: { answer: answerOf(as) }, done: "found", message: `No two accounts share an email: ${as.length} people. But each merge restarted a scan of every pair: O(n³ · k) in the worst case.` });
  },
};

const uf: Approach<Input> = {
  id: "unionFind",
  name: "Union-find over accounts",
  code: `function accountsMerge(accounts)
    owner ← empty map  // email → first account
    for each index i, account in accounts
        for each email e in account
            if e in owner
                union(i, owner[e])  // same person
            else
                owner[e] ← i
    groups ← emails gathered by find(owner[e])
    return name + sorted emails of each group
`,
  run({ accounts }, t) {
    const as = parse(accounts), n = as.length;
    const U = new UnionFind(n, true, true, as.map((_, i) => label(as, i)));
    const owner = new Map<string, number>();
    const map = (hl?: string) => ({ title: "owner: email → first account", entries: [...owner].map(([e, i]) => [e, `#${i}`] as [string, string]), highlight: hl });
    t.step({ title: "Start", line: 2, array: [], trees: U.view(), map: map(), vars: { accounts: n }, message: `Each account starts as its own person. Remember the first account that listed each email; when another account lists it too, union the two accounts.` });
    let asked = 0;
    as.forEach((a, i) => a.emails.forEach((e) => {
      t.op();
      if (owner.has(e)) unionSteps(U, i, owner.get(e)!, t, { find: 6, same: 6, link: 6 }, () => ({ map: map(e) }), asked++ === 0, ["account", "owner"]);
      else { owner.set(e, i); t.step({ title: `${e} → #${i}`, line: 8, array: [], trees: U.view({ [i]: "compare" }), map: map(e), vars: { account: i }, message: `${e} is new: account #${i} is its first owner.` }); }
    }));
    const groups = new Map<number, Set<string>>();
    for (const [e, i] of owner) { const r = U.findRoot(i); if (!groups.has(r)) groups.set(r, new Set()); groups.get(r)!.add(e); t.op(); }
    const res: Acc[] = [...groups].map(([r, es]) => ({ name: as[r].name, emails: [...es].sort() }));
    const tones: Record<number, Tone> = Object.fromEntries([...groups.keys()].map((r) => [r, "found" as Tone]));
    t.step({ title: "Answer", line: 10, array: [], trees: U.view(tones), map: map(), vars: { answer: answerOf(res) }, done: "found", message: `${groups.size} trees, so ${groups.size} people. Gather each tree's emails and sort them. Every email is looked at once, plus the sort: O(E log E).` });
  },
};

export const approaches = { repeat, unionFind: uf };

export const growth = measureGrowth(
  [{ approach: repeat, slot: 1 }, { approach: uf, slot: 2 }],
  (n) => ({ accounts: Array.from({ length: n }, (_, i) => `Jo: e${i}@a e${i + 1}@a`).join("; ") }),
  [4, 8, 16, 32],
);
