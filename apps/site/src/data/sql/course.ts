/**
 * The SQL course outline. A lesson with `ready: true` has a data file in ./lessons/ and a page at /sql/<slug>/;
 * the rest show on the course page as "Soon".
 */
import type { SqlLessonData } from "./types";
import { lesson as appAsks } from "./lessons/an-app-asks-for-a-list";
import { lesson as whereRows } from "./lessons/where-keep-some-rows";
import { lesson as andOrNot } from "./lessons/and-or-and-not";
import { lesson as nulls } from "./lessons/null-the-missing-value";
import { lesson as orderBy } from "./lessons/order-by-and-limit";
import { lesson as distinct } from "./lessons/distinct";
import { lesson as caseWhen } from "./lessons/case";
import { lesson as likeIn } from "./lessons/like-and-in";
import { lesson as keys } from "./lessons/keys";
import { lesson as innerJoin } from "./lessons/inner-join";
import { lesson as leftJoin } from "./lessons/left-join";
import { lesson as onVsWhere } from "./lessons/on-vs-where";
import { lesson as selfJoin } from "./lessons/self-join";
import { lesson as exists } from "./lessons/exists-and-not-exists";
import { lesson as aggregates } from "./lessons/aggregates";
import { lesson as groupBy } from "./lessons/group-by";
import { lesson as having } from "./lessons/having-vs-where";
import { lesson as countStar } from "./lessons/count-star-vs-column";
import { lesson as fanOut } from "./lessons/join-fan-out";
import { lesson as dates } from "./lessons/dates-and-time-zones";
import { lesson as queryOrder } from "./lessons/query-order";
import { lesson as subqueries } from "./lessons/subqueries";
import { lesson as correlated } from "./lessons/correlated-subqueries";
import { lesson as ctes } from "./lessons/ctes";
import { lesson as recursive } from "./lessons/recursive-ctes";
import { lesson as setOps } from "./lessons/set-operations";
import { lesson as views } from "./lessons/views";
import { lesson as windows } from "./lessons/windows-vs-group-by";
import { lesson as partitionBy } from "./lessons/partition-by";
import { lesson as ranks } from "./lessons/row-number-rank-dense-rank";
import { lesson as topN } from "./lessons/top-n-per-group";
import { lesson as running } from "./lessons/running-totals";
import { lesson as lagLead } from "./lessons/lag-and-lead";
import { lesson as writes } from "./lessons/insert-update-delete";
import { lesson as constraints } from "./lessons/constraints";
import { lesson as foreignKeys } from "./lessons/foreign-keys-and-on-delete";
import { lesson as upsert } from "./lessons/upsert";
import { lesson as transactions } from "./lessons/transactions";
import { lesson as fullScan } from "./lessons/full-scan-vs-index";
import { lesson as bTree } from "./lessons/inside-a-b-tree";
import { lesson as composite } from "./lessons/composite-indexes";
import { lesson as writeCost } from "./lessons/what-indexes-cost-on-writes";
import { lesson as explain } from "./lessons/reading-explain";
import { lesson as injection } from "./lessons/sql-injection-and-parameters";
import { lesson as nPlus1 } from "./lessons/n-plus-1-queries";
import { lesson as paging } from "./lessons/offset-vs-keyset-pagination";
import { lesson as locks } from "./lessons/two-people-one-row-locks";
import { lesson as schemaChange } from "./lessons/changing-a-schema-without-downtime";
import { lesson as normalise } from "./lessons/normalisation-in-plain-words";
import { lesson as manyToMany } from "./lessons/one-to-many-and-many-to-many";
import { lesson as keysPick } from "./lessons/picking-keys";
import { lesson as typesPick } from "./lessons/picking-types";
import { lesson as denormalise } from "./lessons/when-to-denormalise";
import { lesson as functions } from "./lessons/everyday-functions";
import { lesson as moreJoins } from "./lessons/more-join-types";
import { lesson as pivoting } from "./lessons/filter-and-pivoting";
import { lesson as moreWindows } from "./lessons/more-window-functions";
import { lesson as isolation } from "./lessons/isolation-levels-and-deadlocks";
import { lesson as jsonIdx } from "./lessons/json-and-special-indexes";
import { lesson as mvcc } from "./lessons/what-an-update-really-does";
import { lesson as vacuum } from "./lessons/vacuum-and-bloat";
import { lesson as joinAlgos } from "./lessons/how-joins-are-run";
import { lesson as stats } from "./lessons/statistics-and-estimates";
import { lesson as wal } from "./lessons/the-write-ahead-log";
import { lesson as toast } from "./lessons/where-big-values-go";
import { lesson as dbCode } from "./lessons/functions-procedures-and-triggers";
import { lesson as lateral } from "./lessons/lateral-joins";
import { lesson as fts } from "./lessons/full-text-search";
import { lesson as merge } from "./lessons/merge";
import { lesson as partitions } from "./lessons/partitioning";
import { lesson as roles } from "./lessons/roles-and-permissions";

export interface SqlLessonRef { slug: string; title: string; data?: SqlLessonData }
export interface SqlChapter {
  n: number;
  /** The day the chapter went live (YYYY-MM-DD): it orders "Recently added" on the map. */
  added: string;
  title: string;
  blurb: string;
  lessons: SqlLessonRef[];
}

const soon = (title: string): SqlLessonRef => ({ slug: title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""), title });
const ready = (data: SqlLessonData): SqlLessonRef => ({ slug: data.slug, title: data.title, data });

export const chapters: SqlChapter[] = [
  { n: 1, added: "2026-12-23", title: "Reading one table", blurb: "How a screen gets its rows, and how to pick, filter and sort them.", lessons: [
    ready(appAsks), ready(whereRows), ready(andOrNot), ready(nulls), ready(orderBy), ready(distinct), ready(caseWhen), ready(likeIn),
  ] },
  { n: 2, added: "2026-12-23", title: "Combining tables", blurb: "Why data is split across tables, and every way to put it back together.", lessons: [
    ready(keys), ready(innerJoin), ready(leftJoin), ready(onVsWhere), ready(selfJoin), ready(exists),
  ] },
  { n: 3, added: "2026-12-24", title: "Summaries", blurb: "Counting, adding and grouping, and the traps that double your totals.", lessons: [
    ready(aggregates), ready(groupBy), ready(having), ready(countStar), ready(fanOut), ready(dates), ready(queryOrder),
  ] },
  { n: 4, added: "2026-12-24", title: "Building bigger queries", blurb: "Queries inside queries, named steps, trees and set operations.", lessons: [
    ready(subqueries), ready(correlated), ready(ctes), ready(recursive), ready(setOps), ready(views),
  ] },
  { n: 5, added: "2026-12-24", title: "Window functions", blurb: "Rankings, running totals and looking at the row before.", lessons: [
    ready(windows), ready(partitionBy), ready(ranks), ready(topN), ready(running), ready(lagLead),
  ] },
  { n: 6, added: "2026-12-25", title: "Changing data", blurb: "Inserting, updating and deleting safely.", lessons: [
    ready(writes), ready(constraints), ready(foreignKeys), ready(upsert), ready(transactions),
  ] },
  { n: 7, added: "2026-12-25", title: "Speed", blurb: "What an index is, and how to read the database's plan.", lessons: [
    ready(fullScan), ready(bTree), ready(composite), ready(writeCost), ready(explain),
  ] },
  { n: 8, added: "2026-12-25", title: "SQL inside an app", blurb: "The mistakes that show up only in real apps.", lessons: [
    ready(injection), ready(nPlus1), ready(paging),
    ready(locks), ready(schemaChange),
  ] },
  { n: 9, added: "2026-12-25", title: "Designing tables", blurb: "Splitting data well, and when not to.", lessons: [
    ready(normalise), ready(manyToMany), ready(keysPick), ready(typesPick), ready(denormalise),
  ] },
  { n: 10, added: "2026-12-25", title: "More of the toolbox", blurb: "The functions, joins and features that real queries keep reaching for.", lessons: [
    ready(functions), ready(moreJoins), ready(pivoting), ready(moreWindows), ready(isolation), ready(jsonIdx),
  ] },
  { n: 11, added: "2026-12-25", title: "Inside the database", blurb: "What Postgres really does with your rows: versions, clean-up, joins, estimates, the log and big values.", lessons: [
    ready(mvcc), ready(vacuum), ready(joinAlgos), ready(stats), ready(wal), ready(toast),
  ] },
  { n: 12, added: "2026-12-25", title: "Power tools", blurb: "Code inside the database, per-row subqueries, search, syncing, huge tables and who may see what.", lessons: [
    ready(dbCode), ready(lateral), ready(fts), ready(merge), ready(partitions), ready(roles),
  ] },
];

/** Every lesson in order, numbered across the course. */
export const allLessons = chapters.flatMap((c) => c.lessons.map((l) => ({ ...l, chapter: c })));
export const readyLessons = allLessons.filter((l) => l.data);
