#!/usr/bin/env node
/**
 * Checks every live SQL lesson against real Postgres (PGlite), so a lesson can never show rows its query wouldn't
 * return. Runs before `astro build`; any problem fails the build.
 *
 * For each lesson, on a fresh database seeded from data/sql/world.ts:
 *   - steps run in order (a query runs again only when it changes, so an UPDATE shown over several steps runs once);
 *   - the table a step draws must match that table in the database at that moment, or, for a step marked `before`
 *     or one whose query fails, as it was just before the query ran;
 *   - a step marked `error` must fail with exactly that message;
 *   - a step's result must match the query's real result: in order when the query has ORDER BY, otherwise as a set
 *     of rows (Postgres promises no order without it); a step still building its result (`read` or `building`
 *     set) must hold only rows of the final result;
 *   - picked columns, the row being read and rows already read must exist; predict questions and the quiz need a
 *     valid answer and no repeated options;
 *   - a step drawing a big table's first rows (`total`) must match those rows and that count; an index panel's
 *     entries must be the table's rows sorted by the key;
 *   - each of the lesson's `claims` (facts about Postgres's insides, e.g. B-tree pages) must return what it says, on
 *     a fresh database with pageinspect;
 *   - every "Try it" idea must run, except ones marked `fails: true`, which must error: each on its own, and again
 *     all in order on one database, as a reader clicking through them would.
 *   - every lesson in data/sql/practice.ts (LeetCode links) must be a live lesson.
 *
 * Usage: npm run verify:sql (from apps/site). TypeScript is loaded through Vite, as the site build does.
 */
import { fileURLToPath } from "node:url";
import { runnerImport } from "vite";
import { PGlite, types } from "@electric-sql/pglite";
import { pageinspect } from "@electric-sql/pglite/contrib/pageinspect";
import { pg_walinspect } from "@electric-sql/pglite/contrib/pg_walinspect";

// Dates, times and JSON as Postgres's own text, as in lib/sqlEngine.ts, so they compare with the lessons' strings.
/** True when the query's own output is sorted: an ORDER BY outside every bracket (one inside OVER (...) or a subquery only orders that part). */
function sortsOutput(sql) {
  let depth = 0;
  let top = "";
  for (const ch of sql) {
    if (ch === "(") depth++;
    else if (ch === ")") depth--;
    else if (depth === 0) top += ch;
  }
  // EXPLAIN prints the plan as lines of text, top to bottom.
  return /^\s*explain\b/i.test(sql) || /\border\s+by\b/i.test(top);
}

const asText = (v) => v;
const pgOptions = { parsers: { [types.TIMESTAMPTZ]: asText, [types.TIMESTAMP]: asText, [types.DATE]: asText, [types.TIME]: asText, [types.INTERVAL]: asText, [types.JSON]: asText, [types.JSONB]: asText } };
// pageinspect and pg_walinspect, only for lessons that use them. PGlite hangs after creating a dozen or so databases
// with extensions in one process, so there is one such database, reset between uses instead of made afresh.
const extOptions = { ...pgOptions, extensions: { pageinspect, pg_walinspect } };
let extDb = null;
/** The shared database with the inspection extensions, emptied and seeded again. */
async function extFresh(seed) {
  if (!extDb) extDb = await PGlite.create(extOptions);
  else {
    await extDb.exec("ROLLBACK;");
    await extDb.exec("DISCARD ALL;"); // settings, temp tables, prepared statements, session values
    await extDb.exec("DROP SCHEMA public CASCADE; CREATE SCHEMA public;");
  }
  await extDb.exec(seed);
  return extDb;
}
/** Close a database, unless it's the shared one. */
const release = (d) => (d === extDb ? Promise.resolve() : d.close());

const here = (p) => fileURLToPath(new URL(p, import.meta.url));
const load = async (p) => (await runnerImport(here(p), { configFile: false, logLevel: "error" })).module;

const { readyLessons } = await load("../src/data/sql/course.ts");
const { practice } = await load("../src/data/sql/practice.ts");
const { seedSql, world, EXTENSIONS_SQL, USES_EXTENSIONS } = await load("../src/data/sql/world.ts");

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
// Postgres returns numeric as a string ("12.50"); compare every cell as text, keeping NULL apart.
const norm = (rows) => rows.map((r) => r.map((v) => (v === null || v === undefined ? null : String(v))));
const oneLine = (q) => q.replace(/\s*\n\s*/g, " ");
const sorted = (rows) => rows.map((r) => JSON.stringify(r)).sort();
/** Every row of `part` is in `whole`, counting repeats. */
function within(part, whole) {
  const left = sorted(whole);
  return sorted(part).every((r) => { const i = left.indexOf(r); if (i < 0) return false; left.splice(i, 1); return true; });
}

let problems = 0;
let checks = 0;

for (const { slug, data: lesson } of readyLessons) {
  const fail = (where, msg) => { problems++; console.error(`  ✗ ${where}: ${msg}`); };
  const ok = () => { checks++; };
  console.log(`${slug}`);

  const sqlOf = (l) => [...l.steps.map((st) => st.query ?? ""), ...(l.tryIt?.queries ?? []).map((q) => (typeof q === "string" ? q : q.sql))].join("\n");
  const inside = USES_EXTENSIONS.test(sqlOf(lesson));
  /** A fresh database seeded with the world (and the inspection extensions, if this lesson uses them). */
  const freshDb = async (ext = inside) => {
    if (ext) return extFresh(`${seedSql()}\n${EXTENSIONS_SQL}`);
    const d = await PGlite.create(pgOptions);
    await d.exec(seedSql());
    return d;
  };
  const db = await freshDb();
  const tableNow = async (name) => {
    const [r] = await db.exec(`SELECT * FROM ${name} ORDER BY 1;`, { rowMode: "array" });
    return { cols: r.fields.map((f) => f.name), rows: r.rows };
  };

  const drawn = new Set(lesson.steps.flatMap((st) => [st.table.name, st.join?.table.name].filter(Boolean)));
  /** Every drawn table as it was just before the latest query ran (kept as is if the database can't be read). */
  let snapshot = new Map();
  const takeSnapshot = async () => {
    try {
      const next = new Map();
      // A table that can't be read now (not made yet, or a failed transaction) keeps its last picture.
      for (const name of drawn) next.set(name, await tableNow(name).catch(() => snapshot.get(name)));
      snapshot = next;
    } catch { /* inside a failed transaction: nothing has changed since the last snapshot */ }
  };

  let lastQuery = null;
  let lastError = null; // the message the last query failed with, or null
  let real = null; // { cols, rows } of the last query that returned rows, or null
  for (const [i, s] of lesson.steps.entries()) {
    const at = `step ${i + 1} "${s.title}"`;

    if (s.query && s.query !== lastQuery) {
      lastQuery = s.query;
      await takeSnapshot();
      try {
        const results = await db.exec(s.query, { rowMode: "array" });
        const withRows = [...results].reverse().find((r) => r.fields.length > 0);
        real = withRows ? { cols: withRows.fields.map((f) => f.name), rows: withRows.rows } : null;
        lastError = null;
        ok();
      } catch (e) {
        real = null;
        lastError = e.message;
        if (!s.error) fail(at, `query fails in Postgres: ${e.message} (${oneLine(s.query)})`);
      }
    }
    if (s.error) {
      if (!s.query) fail(at, "shows an error but has no query");
      else if (lastError === null) fail(at, `should fail with "${s.error}", but the query runs fine`);
      else if (lastError !== s.error) fail(at, `shows the error "${s.error}", but Postgres says "${lastError}"`);
      else ok();
      if (s.result) fail(at, "shows both an error and a result");
    }

    // The tables on screen are the tables in the database right now.
    for (const shown of [s.table, s.join?.table].filter(Boolean)) {
      try {
        const t = s.before || s.error ? snapshot.get(shown.name) : await tableNow(shown.name);
        if (!t) throw new Error("it didn't exist before this query");
        const big = shown === s.table && s.total !== undefined;
        if (big && t.rows.length !== s.total) fail(at, `table ${shown.name} has ${t.rows.length} rows, the step says ${s.total}`);
        if (big) t.rows = t.rows.slice(0, shown.rows.length);
        if (!same(t.cols, shown.cols)) fail(at, `table ${shown.name} columns are [${shown.cols}], the database has [${t.cols}]`);
        else if (!same(norm(t.rows), norm(shown.rows))) fail(at, `table ${shown.name} rows differ from the database's${s.before || s.error ? " before this query ran" : " (did the lesson edit them wrongly, or should this step draw the table as it was before its query, before: true?)"}`);
        else ok();
      } catch (e) {
        fail(at, `table ${shown.name} isn't in the database: ${e.message}`);
      }
    }

    if (s.index) {
      const keys = s.index.on;
      const bad = keys.find((c) => !s.table.cols.includes(c));
      if (bad) fail(at, `index ${s.index.name} is on ${bad}, which isn't a column of ${s.table.name}`);
      else {
        const shownRows = s.table.rows; // the drawn table (already checked against the database above)
        const col = (c) => s.table.cols.indexOf(c);
        const want = shownRows.map((r) => [...keys.map((c) => r[col(c)]), r[0]])
          .sort((a, b) => { for (let j = 0; j < a.length; j++) { if (a[j] === b[j]) continue; if (a[j] === null) return 1; if (b[j] === null) return -1; return a[j] < b[j] ? -1 : 1; } return 0; });
        if (!same(norm(want), norm(s.index.entries))) fail(at, `index ${s.index.name} entries aren't the table's rows sorted by (${keys}): expected ${JSON.stringify(want)}`);
        else ok();
        const n = s.index.entries.length;
        for (const e of [...(s.index.read ?? []), ...(s.index.hit ?? []), ...(s.index.fresh === undefined ? [] : [s.index.fresh])]) if (!(e >= 0 && e < n)) fail(at, `index entry ${e} doesn't exist`);
      }
    }

    if (s.result && s.draft) {
      // Work in progress drawn by the lesson; nothing to compare it with.
      if (!s.query) fail(at, "shows a result but has no query");
    } else if (s.result) {
      if (!s.query) fail(at, "shows a result but has no query");
      else if (!real) fail(at, "shows a result, but its query returns no rows");
      else if (!same(s.result.cols, real.cols)) fail(at, `result columns are [${s.result.cols}], Postgres returns [${real.cols}]`);
      else {
        const want = norm(s.result.rows);
        const got = norm(real.rows);
        const building = s.read !== undefined || s.building;
        const ordered = sortsOutput(s.query);
        const match = building ? within(want, got) : ordered ? same(want, got) : same(sorted(want), sorted(got));
        if (!match) {
          fail(at, `result rows differ from Postgres${building ? " (rows so far must all be in the final result)" : ordered ? "" : " (compared as a set: no ORDER BY)"}`);
          console.error(`      lesson:   ${JSON.stringify(want)}\n      postgres: ${JSON.stringify(got)}`);
        } else ok();
      }
      if (s.result.fresh !== undefined && !(s.result.fresh >= 0 && s.result.fresh < s.result.rows.length)) fail(at, `fresh row ${s.result.fresh} isn't in the result`);
    }

    // The query panel fits about 54 characters at desktop width; longer lines wrap mid-clause.
    for (const line of (s.query ?? "").split("\n")) if (line.length > 54) fail(at, `query line is ${line.length} characters (54 fit): "${line.trim()}"`);
    const n = s.table.rows.length;
    for (const c of s.pick ?? []) if (!(c >= 0 && c < s.table.cols.length)) fail(at, `picked column ${c} doesn't exist`);
    if (s.read !== undefined && !(s.read >= 0 && s.read < n)) fail(at, `reading row ${s.read}, but the table has ${n} rows`);
    for (const r of s.done ?? []) if (!(r >= 0 && r < n)) fail(at, `done row ${r} doesn't exist`);
    if (s.read !== undefined && s.done?.includes(s.read)) fail(at, `row ${s.read} is being read and already done`);
    for (const r of s.skip ?? []) if (!s.done?.includes(r)) fail(at, `left-out row ${r} isn't in done`);
    for (const r of s.lit ?? []) if (!(r >= 0 && r < n)) fail(at, `lit row ${r} doesn't exist`);
    for (const c of s.test ?? []) if (!(c >= 0 && c < s.table.cols.length)) fail(at, `tested column ${c} doesn't exist`);
    if (s.check && s.read === undefined) fail(at, "has a check but no row being read");
    const queryLines = (s.query ?? "").split("\n").length;
    for (const l of s.lines ?? []) if (!(l >= 0 && l < queryLines)) fail(at, `highlighted line ${l} isn't in the query`);
    for (const c of s.show ?? []) if (!(c >= 0 && c < s.table.cols.length)) fail(at, `shown column ${c} doesn't exist`);
    for (const [r, c] of s.changed ?? []) if (!(r >= 0 && r < n && c >= 0 && c < s.table.cols.length)) fail(at, `changed cell [${r}, ${c}] isn't in the table`);
    for (const r of s.gone ?? []) if (!(r >= 0 && r < n)) fail(at, `deleted row ${r} isn't in the table`);
    if (s.gone?.length && !s.before) fail(at, "strikes out deleted rows, so it should draw the table as it was before (before: true)");
    for (const c of [...(s.pick ?? []), ...(s.test ?? [])]) if (s.show && !s.show.includes(c)) fail(at, `column ${s.table.cols[c]} is highlighted but not shown`);
    if (s.join) {
      const j = s.join.table;
      for (const c of s.join.show ?? []) if (!(c >= 0 && c < j.cols.length)) fail(at, `shown column ${c} isn't in ${j.name}`);
      for (const c of [...(s.join.pick ?? []), ...(s.join.test ?? [])]) if (s.join.show && !s.join.show.includes(c)) fail(at, `column ${j.cols[c]} of ${j.name} is highlighted but not shown`);
      for (const r of s.join.match ?? []) if (!(r >= 0 && r < j.rows.length)) fail(at, `matching row ${r} isn't in ${j.name}`);
      for (const c of [...(s.join.pick ?? []), ...(s.join.test ?? [])]) if (!(c >= 0 && c < j.cols.length)) fail(at, `column ${c} isn't in ${j.name}`);
    }
    if (s.as && !new RegExp(`\\bAS\\s+${s.as}\\b`, "i").test(s.query ?? "")) fail(at, `the table is labelled "${s.as}" but the query has no AS ${s.as}`);
    if (s.join?.as && !new RegExp(`\\bAS\\s+${s.join.as}\\b`, "i").test(s.query ?? "")) fail(at, `the joined table is labelled "${s.join.as}" but the query has no AS ${s.join.as}`);
    if (s.ask) checkQuestion(`${at} predict`, s.ask, fail);
    if (s.ask && i === 0) fail(at, "has a predict question, but the first step is never asked (questions come before a step)");
  }

  // Claims about Postgres's insides, on a fresh database that can inspect index pages.
  if (lesson.claims?.length) {
    const pg = await freshDb(true);
    for (const c of lesson.claims) {
      try {
        const [r] = await pg.exec(c.sql, { rowMode: "array" });
        if (!same(norm(r.rows), norm(c.expect))) fail(`claim "${c.what}"`, `Postgres returns ${JSON.stringify(r.rows)}, the lesson says ${JSON.stringify(c.expect)}`);
        else ok();
      } catch (e) { fail(`claim "${c.what}"`, `query fails: ${e.message}`); }
    }
    await release(pg);
  }

  for (const [i, q] of lesson.quiz.entries()) checkQuestion(`quiz ${i + 1}`, q, fail);
  if (lesson.quiz.length === 0) fail("quiz", "has no questions");

  // Try it: each idea on the seeded data, rolled back afterwards so ideas don't affect each other.
  if (lesson.tryIt) {
    await release(db);
    const fresh = await freshDb();
    if (!world.some((t) => t.name === lesson.tryIt.table)) fail("try it", `table ${lesson.tryIt.table} isn't in world.ts`);
    for (const idea of lesson.tryIt.queries) {
      const sql = typeof idea === "string" ? idea : idea.sql;
      await fresh.exec("BEGIN;");
      let err = null;
      try { await fresh.exec(sql); } catch (e) { err = e; }
      await fresh.exec("ROLLBACK;");
      const problem = ideaProblem(idea, err);
      if (problem) fail("try it", `"${oneLine(sql)}" ${problem}`);
      else ok();
    }
    // Readers often click the ideas in order on one database, so each must still behave as marked after the ones
    // before it (an INSERT reusing an id the previous idea added would fail for the wrong reason).
    await fresh.exec(`DROP SCHEMA public CASCADE; CREATE SCHEMA public;\n${seedSql()}${inside ? `\n${EXTENSIONS_SQL}` : ""}`);
    for (const [k, idea] of lesson.tryIt.queries.entries()) {
      const sql = typeof idea === "string" ? idea : idea.sql;
      let err = null;
      try { await fresh.exec(sql); } catch (e) { err = e; }
      const problem = ideaProblem(idea, err);
      if (problem) fail("try it, in order", `idea ${k + 1} "${oneLine(sql)}", after the ideas before it, ${problem}`);
      else ok();
    }
    await release(fresh);
  } else {
    await release(db);
  }
}

/** What's wrong with how an idea ran, or null. A `fails` idea must fail with an error containing `because`. */
function ideaProblem(idea, err) {
  if (typeof idea === "string") return err ? `fails: ${err.message}` : null;
  if (!err) return "is marked fails: true but runs fine";
  if (!err.message.includes(idea.because)) return `fails for another reason: "${err.message}" (expected "${idea.because}")`;
  return null;
}

function checkQuestion(where, q, fail) {
  checks++;
  if (!(Number.isInteger(q.answer) && q.answer >= 0 && q.answer < q.options.length)) fail(where, `answer ${q.answer} isn't one of the ${q.options.length} options`);
  if (new Set(q.options).size !== q.options.length) fail(where, "has repeated options");
}

if (extDb) await extDb.close();

// LeetCode practice links (data/sql/practice.ts) must belong to a live lesson and point at a problem slug.
const live = new Set(readyLessons.map((l) => l.slug));
for (const [slug, list] of Object.entries(practice)) {
  checks++;
  if (!live.has(slug)) { problems++; console.error(`  ✗ practice: "${slug}" isn't a live lesson`); }
  for (const x of list) if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(x.slug)) { problems++; console.error(`  ✗ practice: ${slug} has a bad LeetCode slug "${x.slug}"`); }
}

if (problems) {
  console.error(`\nverify-sql: ${problems} problem${problems === 1 ? "" : "s"} in ${readyLessons.length} lesson${readyLessons.length === 1 ? "" : "s"}.`);
  process.exit(1);
}
console.log(`verify-sql: ${readyLessons.length} lesson${readyLessons.length === 1 ? "" : "s"}, ${checks} checks, all match Postgres.`);
