import type { CollectionEntry } from "astro:content";
import { homeTopic, practisedTopics, type RoadmapTopic } from "../data/roadmap";
import { practicePlan } from "./plan";

type Problem = CollectionEntry<"dsa">;
type Read = CollectionEntry<"concepts">;

/**
 * A topic as one path: its reads in reading order, then the problems that live under it in practice-plan order.
 * The lesson's "In this topic" list and the map's cards both use this, so they always agree.
 */
export function topicPath(topic: RoadmapTopic, problems: Problem[], concepts: Read[]) {
  const reads = concepts.filter((c) => c.data.topic === topic.name).sort((a, b) => a.data.order - b.data.order);
  // The topic page's practice plan, keeping only the problems whose home is this topic.
  const groups = practicePlan(problems.filter((q) => practisedTopics(q.data.topics).includes(topic)))
    .map((g) => ({ ...g, list: g.list.filter((q) => homeTopic(q.data.topics) === topic) }))
    .filter((g) => g.list.length);
  const path = groups.flatMap((g) => g.list);
  /** Every item in order, as the progress bar draws it: `r:<read id>` or `p:<problem id>`. */
  const items = [
    ...reads.map((c) => ({ key: `r:${c.id}`, name: shortTitle(c.data.title), href: `/concepts/${c.id}/` })),
    ...path.map((q) => ({ key: `p:${q.id}`, name: q.data.title, href: `/dsa/${q.id}/` })),
  ];
  return { reads, groups, path, items };
}

/** A read's short name: its title before the colon. */
export const shortTitle = (t: string) => t.split(":")[0];
