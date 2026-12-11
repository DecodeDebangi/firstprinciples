import type { APIRoute } from "astro";
import { getCollection } from "astro:content";
import { allTopics, homeTopic, practisedTopics, topicSlug } from "../data/roadmap";
import { topicGuides } from "../data/topicGuides";
import { glossary } from "../data/glossary.mjs";
import { sheets } from "../data/cheatsheets";

/**
 * /search.json: everything the header search can find, built with the site. The search box downloads it the
 * first time it opens. Fields: k = kind, t = title, u = URL, s = subtitle, w = extra words worth matching
 * (aliases, topic names), b = plain body text for matching and snippets.
 */
export type SearchItem = { k: "problem" | "read" | "topic" | "term" | "page"; t: string; u: string; s: string; w: string; b: string };

/** MDX source → plain text: drop imports, code blocks and component tags, keep the words. */
const plain = (src = "") =>
  src
    .replace(/^import .*$/gm, "")
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/<[A-Z][^>]*\/>/g, " ")
    .replace(/<\/?[A-Za-z][^>]*>/g, " ")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/[`*_#>|]/g, " ")
    .replace(/^-{3,}$/gm, " ")
    .replace(/\s+/g, " ")
    .trim();

/** Short forms people type, mapped onto the words they stand for. */
const ALIASES: Record<string, string> = {
  "Dynamic programming": "dp memo memoization memoisation tabulation knapsack",
  "Graphs": "bfs dfs breadth depth adjacency mst spanning kruskal prim",
  "Trees": "bst binary tree traversal dfs bfs",
  "Heaps": "priority queue pq",
  "Arrays & hashing": "hash map hashmap dictionary set",
  "Linked lists": "ll node pointer",
  "Big-O & complexity": "big o complexity time space",
  "Stack": "stacks queue queues lifo fifo",
  "Monotonic stack": "monotonic next greater smaller previous span histogram",
};

export const GET: APIRoute = async () => {
  const problems = await getCollection("dsa");
  const concepts = await getCollection("concepts");
  const items: SearchItem[] = [];

  for (const p of problems) {
    const home = homeTopic(p.data.topics);
    items.push({
      k: "problem", t: p.data.title, u: `/dsa/${p.id}/`,
      s: `#${p.data.leetcode.number} · ${p.data.difficulty}${home ? ` · ${home.name}` : ""}`,
      w: [p.data.leetcode.number, ...p.data.topics, ...practisedTopics(p.data.topics).map((t) => t.name)].join(" "),
      b: [p.data.summary, p.data.insight ?? "", plain(p.body)].join(" "),
    });
  }
  for (const c of concepts) {
    items.push({
      k: "read", t: c.data.title, u: `/concepts/${c.id}/`, s: `${c.data.kind} · ${c.data.topic}`,
      w: `${c.data.topic} ${ALIASES[c.data.topic] ?? ""}`,
      b: [c.data.summary, plain(c.body)].join(" "),
    });
  }
  for (const t of allTopics) {
    const hasPage = problems.some((p) => practisedTopics(p.data.topics).includes(t)) || concepts.some((c) => c.data.topic === t.name);
    if (!hasPage) continue;
    const g = topicGuides[t.name];
    items.push({
      k: "topic", t: t.name, u: `/topics/#${topicSlug(t.name)}`, s: "Topic on the map",
      w: `${t.tags.join(" ")} ${ALIASES[t.name] ?? ""}`,
      b: [t.blurb, g?.idea ?? "", ...(g?.signals ?? [])].join(" "),
    });
  }
  for (const g of glossary) {
    items.push({ k: "term", t: g.term, u: `/glossary/#${g.id}`, s: "Glossary", w: g.match.join(" "), b: g.def });
  }
  const pages: [string, string, string][] = [
    ["Practice", "/practice/", "Ten questions at a time, spaced repetition, progress backup"],
    ["Cheat sheet", "/cheatsheet/", "Every pattern on one printable page, plus the toolbox in your language"],
    ["Glossary", "/glossary/", "Every term in plain English"],
  ];
  for (const [t, u, s] of pages) items.push({ k: "page", t, u, s, w: "", b: s });
  for (const [slug, sheet] of Object.entries(sheets)) {
    const names = sheet.patterns.map((p) => p.name).join(", ");
    items.push({ k: "page", t: `${sheet.topic} cheat sheet`, u: `/cheatsheet/${slug}/`, s: `Templates in 5 languages: ${names}`,
      w: `cheat sheet template ${sheet.terms.map((x) => x.term).join(" ")}`, b: names });
  }
  items.push({ k: "page", t: "Map", u: "/topics/", s: "Every topic in order, with your progress",
    w: "roadmap topics all problems concepts reads", b: "Every topic in the order they build on each other, and your next lesson in each." });

  return new Response(JSON.stringify(items), { headers: { "Content-Type": "application/json; charset=utf-8" } });
};
