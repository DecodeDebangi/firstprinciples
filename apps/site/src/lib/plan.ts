import type { CollectionEntry } from "astro:content";
import { videos } from "../data/videos";

type Problem = CollectionEntry<"dsa">;

const rank = { Easy: 0, Medium: 1, Hard: 2 } as const;
/** Easy before Medium before Hard, then by LeetCode number. */
export const byEase = (a: Problem, b: Problem) =>
  rank[a.data.difficulty] - rank[b.data.difficulty] || a.data.leetcode.number - b.data.leetcode.number;

export const videoOf = (p: Problem): string | undefined => videos[p.data.leetcode.number];

export interface PlanGroup {
  key: "watch" | "try" | "own" | "more";
  title: string;
  sub: string;
  /** Show each problem's video link in this group. */
  showVideo: boolean;
  list: Problem[];
}

/**
 * A topic's problems as a practice plan, easiest first within each part:
 * 1. Watch, then solve: up to 20 problems that have a video.
 * 2. Try first: up to 20 more with a video, to attempt for 30 minutes before watching.
 * 3. On your own: the next 10, video or not.
 * 4. More practice: the rest.
 * A topic with fewer than 50 problems keeps the same shape, scaled down: its hardest fifth (and any problem without
 * a video) is "On your own", and the rest are shared evenly between parts 1 and 2 (the easier half first).
 */
export function practicePlan(all: Problem[]): PlanGroup[] {
  const sorted = [...all].sort(byEase);
  const small = sorted.length < 50;
  const hardest = small ? sorted.slice(sorted.length - Math.floor(sorted.length / 5)) : [];
  const withVideo = sorted.filter((p) => videoOf(p) && !hardest.includes(p));
  const n1 = small ? Math.ceil(withVideo.length / 2) : 20;
  const watch = withVideo.slice(0, n1);
  const tryFirst = withVideo.slice(n1, n1 + 20);
  const used = new Set([...watch, ...tryFirst]);
  const rest = sorted.filter((p) => !used.has(p));
  const groups: PlanGroup[] = [
    { key: "watch", title: "Watch, then solve", sub: "Watch the video walkthrough first, then write the solution yourself.", showVideo: true, list: watch },
    { key: "try", title: "Try first", sub: "Give each one 30 minutes on your own. Stuck? Watch its video, then finish it.", showVideo: true, list: tryFirst },
    { key: "own", title: "On your own", sub: "No video. Work these out yourself, however long it takes.", showVideo: false, list: small ? rest : rest.slice(0, 10) },
    { key: "more", title: "More practice", sub: "Everything else in this topic.", showVideo: true, list: small ? [] : rest.slice(10) },
  ];
  return groups.filter((g) => g.list.length > 0);
}

/** The plan as one flat list, in order. */
export const planOrder = (all: Problem[]) => practicePlan(all).flatMap((g) => g.list);
