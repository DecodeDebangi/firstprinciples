#!/usr/bin/env node
/**
 * Checks every live SQL lesson against real Postgres (PGlite), so a lesson can never show rows its query wouldn't
 * return. Runs before `astro build`; any problem fails the build.
 *
 * For each lesson, on a fresh database seeded from data/sql/world.ts:
 *   - steps run in order (a query runs again only when it changes, so an UPDATE shown over several steps runs once);
 *   - the table a step draws must match that table in the database at that moment;
 *   - a step's result must match the query's real result: in order when the query has ORDER BY, otherwise as a set
 *     of rows (Postgres promises no order without it); a step still building its result (`read` or `building`
 *     set) must hold only rows of the final result;
 *   - picked columns, the row being read and rows already read must exist; predict questions and the quiz need a
 *     valid answer and no repeated options;
 *   - every "Try it" idea must run, except ones marked `fails: true`, which must error.
 *
 * Usage: npm run verify:sql (from apps/site). TypeScript is loaded through Vite, as the site build does.
 */
import { fileURLToPath } from "node:url";
import { runnerImport } from "vite";
import { PGlite } from "@electric-sql/pglite";

const here = (p) => fileURLToPath(new URL(p, import.meta.url));
const load = async (p) => (await runnerImport(here(p), { configFile: false, logLevel: "error" })).module;

const { readyLessons } = await load("../src/data/sql/course.ts");
const { seedSql, world } = await load("../src/data/sql/world.ts");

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

  const db = await PGlite.create();
  await db.exec(seedSql());
  const tableNow = async (name) => {
    const [r] = await db.exec(`SELECT * FROM ${name} ORDER BY 1;`, { rowMode: "array" });
    return { cols: r.fields.map((f) => f.name), rows: r.rows };
  };

  let lastQuery = null;
  let real = null; // { cols, rows } of the last query that returned rows, or null
  for (const [i, s] of lesson.steps.entries()) {
    const at = `step ${i + 1} "${s.title}"`;

    if (s.query && s.query !== lastQuery) {
      lastQuery = s.query;
      try {
        const results = await db.exec(s.query, { rowMode: "array" });
        const withRows = [...results].reverse().find((r) => r.fields.length > 0);
        real = withRows ? { cols: withRows.fields.map((f) => f.name), rows: withRows.rows } : null;
        ok();
      } catch (e) {
        real = null;
        fail(at, `query fails in Postgres: ${e.message} (${oneLine(s.query)})`);
      }
    }

    // The table on screen is the table in the database right now.
    try {
      const t = await tableNow(s.table.name);
      if (!same(t.cols, s.table.cols)) fail(at, `table ${s.table.name} columns are [${s.table.cols}], the database has [${t.cols}]`);
      else if (!same(norm(t.rows), norm(s.table.rows))) fail(at, `table ${s.table.name} rows differ from the database's (did the lesson copy and edit them?)`);
      else ok();
    } catch (e) {
      fail(at, `table ${s.table.name} isn't in the database: ${e.message}`);
    }

    if (s.result) {
      if (!s.query) fail(at, "shows a result but has no query");
      else if (!real) fail(at, "shows a result, but its query returns no rows");
      else if (!same(s.result.cols, real.cols)) fail(at, `result columns are [${s.result.cols}], Postgres returns [${real.cols}]`);
      else {
        const want = norm(s.result.rows);
        const got = norm(real.rows);
        const building = s.read !== undefined || s.building;
        const ordered = /\border\s+by\b/i.test(s.query);
        const match = building ? within(want, got) : ordered ? same(want, got) : same(sorted(want), sorted(got));
        if (!match) {
          fail(at, `result rows differ from Postgres${building ? " (rows so far must all be in the final result)" : ordered ? "" : " (compared as a set: no ORDER BY)"}`);
          console.error(`      lesson:   ${JSON.stringify(want)}\n      postgres: ${JSON.stringify(got)}`);
        } else ok();
      }
      if (s.result.fresh !== undefined && !(s.result.fresh >= 0 && s.result.fresh < s.result.rows.length)) fail(at, `fresh row ${s.result.fresh} isn't in the result`);
    }

    const n = s.table.rows.length;
    for (const c of s.pick ?? []) if (!(c >= 0 && c < s.table.cols.length)) fail(at, `picked column ${c} doesn't exist`);
    if (s.read !== undefined && !(s.read >= 0 && s.read < n)) fail(at, `reading row ${s.read}, but the table has ${n} rows`);
    for (const r of s.done ?? []) if (!(r >= 0 && r < n)) fail(at, `done row ${r} doesn't exist`);
    if (s.read !== undefined && s.done?.includes(s.read)) fail(at, `row ${s.read} is being read and already done`);
    for (const r of s.skip ?? []) if (!s.done?.includes(r)) fail(at, `left-out row ${r} isn't in done`);
    for (const c of s.test ?? []) if (!(c >= 0 && c < s.table.cols.length)) fail(at, `tested column ${c} doesn't exist`);
    if (s.check && s.read === undefined) fail(at, "has a check but no row being read");
    if (s.ask) checkQuestion(`${at} predict`, s.ask, fail);
  }

  for (const [i, q] of lesson.quiz.entries()) checkQuestion(`quiz ${i + 1}`, q, fail);
  if (lesson.quiz.length === 0) fail("quiz", "has no questions");

  // Try it: each idea on the seeded data, rolled back afterwards so ideas don't affect each other.
  if (lesson.tryIt) {
    await db.close();
    const fresh = await PGlite.create();
    await fresh.exec(seedSql());
    if (!world.some((t) => t.name === lesson.tryIt.table)) fail("try it", `table ${lesson.tryIt.table} isn't in world.ts`);
    for (const idea of lesson.tryIt.queries) {
      const sql = typeof idea === "string" ? idea : idea.sql;
      const shouldFail = typeof idea !== "string" && idea.fails;
      await fresh.exec("BEGIN;");
      let err = null;
      try { await fresh.exec(sql); } catch (e) { err = e; }
      await fresh.exec("ROLLBACK;");
      if (err && !shouldFail) fail("try it", `"${oneLine(sql)}" fails: ${err.message}`);
      else if (!err && shouldFail) fail("try it", `"${oneLine(sql)}" is marked fails: true but runs fine`);
      else ok();
    }
    await fresh.close();
  } else {
    await db.close();
  }
}

function checkQuestion(where, q, fail) {
  checks++;
  if (!(Number.isInteger(q.answer) && q.answer >= 0 && q.answer < q.options.length)) fail(where, `answer ${q.answer} isn't one of the ${q.options.length} options`);
  if (new Set(q.options).size !== q.options.length) fail(where, "has repeated options");
}

if (problems) {
  console.error(`\nverify-sql: ${problems} problem${problems === 1 ? "" : "s"} in ${readyLessons.length} lesson${readyLessons.length === 1 ? "" : "s"}.`);
  process.exit(1);
}
console.log(`verify-sql: ${readyLessons.length} lesson${readyLessons.length === 1 ? "" : "s"}, ${checks} checks, all match Postgres.`);
