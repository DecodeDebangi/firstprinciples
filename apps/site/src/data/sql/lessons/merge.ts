/** Lesson 69: MERGE: sync a table with a list in one statement, updating, inserting and deleting. */
import type { Cell, SqlLessonData, SqlTable } from "../types";
import { riders } from "../world";
import { choose } from "./build";

/** The courier agency's list of riders today: Sunita's full name, Joseph gone, Priya new. */
const roster: SqlTable = { name: "roster", cols: ["id", "name"], rows: [[1, "Imran"], [2, "Sunita Rao"], [4, "Priya"]] };
const rosterSql = "CREATE TABLE roster (id integer, name text);\nINSERT INTO roster VALUES (1, 'Imran'),\n  (2, 'Sunita Rao'), (4, 'Priya');";
const mergeSql = "MERGE INTO riders AS r\nUSING roster AS s ON s.id = r.id\nWHEN MATCHED AND r.name <> s.name THEN\n  UPDATE SET name = s.name\nWHEN NOT MATCHED THEN\n  INSERT VALUES (s.id, s.name)\nWHEN NOT MATCHED BY SOURCE THEN DELETE\nRETURNING merge_action() AS did, r.id, r.name;";
const againSql = `-- the next morning, the same list\n${mergeSql}`;

const byId = (t: SqlTable, id: Cell) => t.rows.findIndex((r) => r[0] === id);
const after: SqlTable = {
  ...riders,
  rows: [...riders.rows.filter((r) => byId(roster, r[0]) >= 0).map((r) => roster.rows[byId(roster, r[0])]), ...roster.rows.filter((s) => byId(riders, s[0]) < 0)],
};
const did: Cell[][] = [["UPDATE", 2, "Sunita Rao"], ["DELETE", 3, "Joseph"], ["INSERT", 4, "Priya"]];
const team = (t: SqlTable) => ({ title: "Riders", state: "list" as const, items: t.rows.map((r) => ({ name: String(r[1]), sub: `Rider ${r[0]}` })) });
const view = (match: number[]) => ({ table: roster, as: "s", match });
const base = { query: mergeSql, wire: "to-db" as const, table: riders, as: "r", before: true };

export const lesson: SqlLessonData = {
  slug: "merge",
  title: "MERGE",
  brief: "Syncing a table with a list means three jobs: update the rows that changed, add the new ones, remove the ones that are gone. MERGE does all three in one statement, with a rule for each case.",
  steps: [
    {
      title: "The agency's list arrives",
      say: "Each morning the courier agency sends its list of riders, loaded here into a table called roster. Compared with ours: rider 2's name now reads Sunita Rao, Joseph has left, and Priya is new.",
      query: rosterSql,
      wire: "to-db",
      table: riders,
      join: { table: roster, match: [] },
      app: { title: "Riders", state: "empty", note: "3 riders received" },
    },
    {
      title: "Matched, but nothing changed",
      say: "MERGE pairs each roster row with a rider by id. Imran is on both lists with the same name, so WHEN MATCHED AND r.name <> s.name is false, and no rule applies: Imran's row isn't touched at all.",
      ...base,
      read: 0,
      join: view([0]),
      lines: [1, 2],
      check: { text: "'Imran' <> 'Imran' is false", pass: false, verdict: "left alone" },
      app: { title: "Riders", state: "waiting" },
    },
    {
      title: "Matched and changed: UPDATE",
      say: "Rider 2 is on both lists, and the names differ, so the first rule runs: UPDATE SET name = s.name. Inside MERGE, UPDATE has no table name and no WHERE: it changes the row that matched.",
      ...base,
      read: 1,
      done: [0],
      join: view([1]),
      lines: [2, 3],
      changed: [[1, 1]],
      check: { text: "'Sunita' <> 'Sunita Rao'", pass: true, verdict: "update" },
      app: { title: "Riders", state: "waiting" },
      ask: { q: "Rider 2 is on both lists, with a different name. Which rule runs?", ...choose(["WHEN MATCHED: UPDATE", "WHEN NOT MATCHED: INSERT", "None"], "WHEN MATCHED: UPDATE") },
    },
    {
      title: "Only in our table: DELETE",
      say: "Joseph (rider 3) isn't on the agency's list. NOT MATCHED BY SOURCE means a row of ours with no partner in the list, and its rule deletes the row. Rider 3 has no orders, so the foreign key allows it.",
      ...base,
      read: 2,
      done: [0, 1],
      join: view([]),
      lines: [6],
      changed: [[1, 1]],
      gone: [2],
      check: { text: "no roster row with id 3", pass: true, verdict: "delete" },
      app: { title: "Riders", state: "waiting" },
    },
    {
      title: "Only in the list: INSERT",
      say: "Priya (id 4) is in the list but not in our table: WHEN NOT MATCHED, so Priya is inserted. INSERT inside MERGE has no table name either; it always goes into the target.",
      ...base,
      done: [0, 1, 2],
      join: view([2]),
      lines: [4, 5],
      changed: [[1, 1]],
      gone: [2],
      app: { title: "Riders", state: "waiting" },
    },
    {
      title: "One statement, three changes",
      say: "RETURNING with merge_action() says what happened to each row. Imran isn't listed: that row was left alone. The whole MERGE is one statement, so if any part failed (say Joseph had orders), none of it would happen.",
      query: mergeSql,
      wire: "to-app",
      table: after,
      as: "r",
      join: view([]),
      changed: [[1, 1]],
      lit: [after.rows.length - 1],
      result: { cols: ["did", "id", "name"], rows: did },
      app: team(after),
    },
    {
      title: "Run it again",
      say: "The next morning the list hasn't changed. Run the same MERGE and every row matches with the same name: nothing to do, and RETURNING comes back empty. A sync that can safely run twice is one you can rerun after a failure.",
      query: againSql,
      wire: "to-app",
      table: after,
      as: "r",
      join: view([]),
      result: { cols: ["did", "id", "name"], rows: [] },
      app: { ...team(after), note: "No changes" },
      ask: { q: "The same MERGE runs again with the same list. How many rows change?", ...choose(["0", "3", "1"], "0") },
    },
  ],
  tryIt: {
    table: "riders",
    say: "Real Postgres. Sync a list of your own into riders or dishes, and watch merge_action().",
    queries: [
      "MERGE INTO riders AS r\nUSING (VALUES (3, 'Joseph M'), (5, 'Farah')) AS s (id, name)\n  ON s.id = r.id\nWHEN MATCHED THEN UPDATE SET name = s.name\nWHEN NOT MATCHED THEN INSERT VALUES (s.id, s.name)\nRETURNING merge_action(), r.*;",
      "MERGE INTO dishes AS d\nUSING (VALUES (1, 130), (2, 180)) AS s (id, price)\n  ON s.id = d.id\nWHEN MATCHED AND d.price <> s.price THEN\n  UPDATE SET price = s.price\nRETURNING merge_action(), d.id, d.price;",
      { sql: "MERGE INTO riders AS r\nUSING (VALUES (9)) AS s (id) ON s.id = r.id\nWHEN NOT MATCHED BY SOURCE THEN DELETE;", fails: true, because: "foreign key" },
    ],
  },
  quiz: [
    {
      q: "In MERGE, which rule handles a row that's in our table but not in the incoming list?",
      options: ["WHEN NOT MATCHED BY SOURCE", "WHEN NOT MATCHED", "WHEN MATCHED"],
      answer: 0,
      why: "The incoming list is the source. NOT MATCHED (BY TARGET) is a list row we don't have; BY SOURCE is a row of ours the list doesn't have.",
    },
    {
      q: "What can MERGE do that INSERT ... ON CONFLICT can't?",
      options: ["Delete rows that aren't in the list", "Insert new rows", "Update a row whose key is taken"],
      answer: 0,
      why: "ON CONFLICT handles insert-or-update; MERGE adds conditions per case and a DELETE for rows missing from the source.",
    },
    {
      q: "A matched row passes no rule's condition. What does MERGE do to it?",
      options: ["Nothing", "Deletes it", "Raises an error"],
      answer: 0,
      why: "A row that no WHEN clause applies to is left as it is.",
    },
  ],
};
