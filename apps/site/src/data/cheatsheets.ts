/**
 * Pattern cheat sheets: one page per topic at /cheatsheet/<topic slug>/ (pages/cheatsheet/[topic].astro), one file
 * per sheet in ./cheatsheets/. Problems are folder ids in content/dsa; the page fails to build if one is missing.
 * Templates come in pseudocode (the default) and four languages; every version solves the same small problem so
 * they can be run and compared. Pseudocode lines stay within 52 characters.
 */
import type { PatternSheet } from "./cheatsheets/types";
import { slidingWindow } from "./cheatsheets/sliding-window";
import { bitManipulation } from "./cheatsheets/bit-manipulation";
import { dynamicProgramming } from "./cheatsheets/dynamic-programming";
import { unionFind } from "./cheatsheets/union-find";
import { backtracking } from "./cheatsheets/backtracking";
import { tries } from "./cheatsheets/tries";
import { trees } from "./cheatsheets/trees";
import { monotonicStack } from "./cheatsheets/monotonic-stack";
import { stack } from "./cheatsheets/stack";
import { sorting } from "./cheatsheets/sorting";
import { strings } from "./cheatsheets/strings";
import { twoPointers } from "./cheatsheets/two-pointers";
import { greedyAndIntervals } from "./cheatsheets/greedy-and-intervals";
import { graphs } from "./cheatsheets/graphs";
import { heaps } from "./cheatsheets/heaps";
import { binarySearch } from "./cheatsheets/binary-search";
import { linkedLists } from "./cheatsheets/linked-lists";
import { arraysAndHashing } from "./cheatsheets/arrays-and-hashing";

export { LANGS, type Lang, type PatternSheet, type SubPattern } from "./cheatsheets/types";

export const sheets: Record<string, PatternSheet> = {
  "bit-manipulation": bitManipulation,
  "dynamic-programming": dynamicProgramming,
  "union-find": unionFind,
  "backtracking": backtracking,
  "tries": tries,
  "trees": trees,
  "monotonic-stack": monotonicStack,
  "stack": stack,
  "sorting": sorting,
  "strings": strings,
  "two-pointers": twoPointers,
  "greedy-and-intervals": greedyAndIntervals,
  "graphs": graphs,
  "heaps": heaps,
  "binary-search": binarySearch,
  "linked-lists": linkedLists,
  "arrays-and-hashing": arraysAndHashing,
  "sliding-window": slidingWindow,
};
