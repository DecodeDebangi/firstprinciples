/** Lesson 68: full-text search: words instead of letters, @@, ranking, and a GIN index. */
import type { SqlLessonData } from "../types";
import { reviews } from "../world";
import { choose, plan } from "./build";

const BODY = 2;
const text = (id: number) => reviews.rows.find((r) => r[0] === id)![BODY] as string;
const at = (ids: number[]) => ids.map((id) => reviews.rows.findIndex((r) => r[0] === id));
const field = (value: string) => ({ label: "Search reviews", value });
const found = (ids: number[]) => ({ title: "Reviews", state: "list" as const, items: ids.map((id) => ({ name: `Review ${id}`, sub: text(id) })) });

const doc = "to_tsvector('english', body)";
const searchSql = (q: string, cols = "id, body") => `SELECT ${cols}\nFROM reviews\nWHERE ${doc}\n   @@ websearch_to_tsquery('english',\n        '${q}');`;
const rankSql = "SELECT id, round(ts_rank(\n  to_tsvector('english', body),\n  websearch_to_tsquery('english',\n    'paneer or paratha'))::numeric, 3) AS rank\nFROM reviews\nWHERE to_tsvector('english', body)\n  @@ websearch_to_tsquery('english',\n    'paneer or paratha')\nORDER BY rank DESC;";
const indexSql = "CREATE INDEX reviews_search ON reviews\n  USING gin (to_tsvector('english', body));\nSET enable_seqscan = off;\nEXPLAIN (COSTS OFF)\nSELECT id FROM reviews\nWHERE to_tsvector('english', body)\n  @@ websearch_to_tsquery('english', 'cooking');\nRESET enable_seqscan;";

const COOK = [1, 6];
const words = [
  [1, "'cook':8 'perfect':7 'rajma':1 'rice':6 'spici':5 'thick':3"],
  [6, "'cook':6 'egg':2 'fresh':1 'job':9 'know':7 'roti':5 'soft':4"],
];

export const lesson: SqlLessonData = {
  slug: "full-text-search",
  title: "Full-text search",
  brief: "LIKE matches letters, so a search for \"cooking\" misses \"cooked\". Full-text search matches words: Postgres cuts text into word stems, matches them against what was typed, ranks the results and can index them.",
  steps: [
    {
      title: "LIKE matches letters",
      say: "A reader types cooking into the review search. ILIKE looks for those exact letters, and no review has them: review 1 says cooked and review 6 says cooks. The search comes back empty, though two reviews are about cooking.",
      query: "SELECT id, body\nFROM reviews\nWHERE body ILIKE '%cooking%';",
      wire: "to-app",
      table: reviews,
      lit: at(COOK),
      result: { cols: ["id", "body"], rows: [] },
      app: { title: "Reviews", state: "list", field: field("cooking"), items: [], note: "No reviews found" },
    },
    {
      title: "Text into words",
      say: "to_tsvector cuts text into words, drops filler words (was, and, the), and cuts each word to its stem, with its position: cooked and cooks both become cook, spicy becomes spici. Stems aren't always real words; they only have to match each other.",
      query: `SELECT id, ${doc} AS words\nFROM reviews\nWHERE id IN (1, 6);`,
      wire: "to-app",
      table: reviews,
      lit: at(COOK),
      result: { cols: ["id", "words"], rows: words },
      app: { title: "Reviews", state: "waiting" },
    },
    {
      title: "Match words with @@",
      say: "websearch_to_tsquery turns what was typed into the same stems: cooking becomes 'cook'. @@ asks whether a review's words contain it, and now both reviews are found.",
      query: searchSql("cooking"),
      wire: "to-app",
      table: reviews,
      lit: at(COOK),
      lines: [3],
      result: { cols: ["id", "body"], rows: COOK.map((id) => [id, text(id)]) },
      app: { ...found(COOK), field: field("cooking") },
      ask: { q: "Does a search for cooking now find review 6, which says \"cooks\"?", ...choose(["Yes: both become cook", "No: the letters differ"], "Yes: both become cook") },
    },
    {
      title: "Search the way people type",
      say: "websearch_to_tsquery reads a search box the way search engines do: words must all appear, \"quotes\" keep a phrase together, or offers a choice, and - leaves a word out. spicy -chicken finds review 1; review 2 is spicy too, but it's about chicken.",
      query: searchSql("spicy -chicken"),
      wire: "to-app",
      table: reviews,
      lit: at([1, 2]),
      result: { cols: ["id", "body"], rows: [[1, text(1)]] },
      app: { ...found([1]), field: field("spicy -chicken") },
      ask: { q: "Reviews 1 and 2 both say spicy; review 2 mentions chicken. Which does spicy -chicken find?", ...choose(["Review 1", "Review 2", "Both"], "Review 1") },
    },
    {
      title: "Best match first",
      say: "ts_rank scores how well a review matches. For paneer or paratha, review 3 has both words and scores 0.061; review 5 has only paratha and scores half that. Sort by the score and the best match comes first.",
      query: rankSql,
      wire: "to-app",
      table: reviews,
      lit: at([3, 5]),
      result: { cols: ["id", "rank"], rows: [[3, "0.061"], [5, "0.030"]] },
      app: { ...found([3, 5]), field: field("paneer or paratha") },
    },
    {
      title: "An index for words",
      say: "Without an index, every search runs to_tsvector on every review. A GIN index stores, for each stem, the rows that contain it, like the index at the back of a book. The query must use the same expression the index was built on, and then the plan reads the index. (Six rows would be quicker to scan, so this switches scans off to show the plan a big table would get.)",
      query: indexSql,
      wire: "to-app",
      table: reviews,
      lit: at(COOK),
      lines: [0, 1],
      result: plan([
        "Bitmap Heap Scan on reviews",
        "  Recheck Cond: (to_tsvector('english'::regconfig, body) @@ '''cook'''::tsquery)",
        "  ->  Bitmap Index Scan on reviews_search",
        "        Index Cond: (to_tsvector('english'::regconfig, body) @@ '''cook'''::tsquery)",
      ], [2]),
      app: { ...found(COOK), field: field("cooking") },
    },
  ],
  tryIt: {
    table: "reviews",
    say: "Real Postgres. Search the reviews with your own words, or look at how a sentence is cut into stems.",
    queries: [
      "SELECT id, body FROM reviews\nWHERE to_tsvector('english', body)\n  @@ websearch_to_tsquery('english', 'paratha');",
      "SELECT to_tsvector('english', 'The riders were riding quickly');",
      "SELECT id, body FROM reviews\nWHERE to_tsvector('english', body)\n  @@ websearch_to_tsquery('english', '\"perfectly cooked\"');",
      "SELECT id, ts_headline('english', body,\n  websearch_to_tsquery('english', 'spicy'))\nFROM reviews\nWHERE to_tsvector('english', body)\n  @@ websearch_to_tsquery('english', 'spicy');",
    ],
  },
  quiz: [
    {
      q: "Why does a full-text search for cooking find \"cooked\"?",
      options: ["Both words are cut to the stem cook", "It matches any word starting with c", "It ignores the search word"],
      answer: 0,
      why: "to_tsvector and the query both reduce words to stems, and stems are what get compared.",
    },
    {
      q: "In websearch_to_tsquery, what does spicy -chicken mean?",
      options: ["Has spicy and doesn't have chicken", "Has spicy or chicken", "The phrase spicy chicken"],
      answer: 0,
      why: "A minus sign leaves out rows with that word; words without one must all appear.",
    },
    {
      q: "What kind of index speeds up to_tsvector(...) @@ query?",
      options: ["A GIN index on the same to_tsvector expression", "A B-tree on body", "No index can help"],
      answer: 0,
      why: "GIN keeps, for each stem, the rows that contain it. The query has to use the exact expression the index was built on.",
    },
  ],
};
