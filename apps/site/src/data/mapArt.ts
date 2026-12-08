/**
 * The picture on each map card: one frame of a real animation from that topic.
 * `from` is a content folder with a steps.ts, `approach` one of its approach ids, and `at` how far through
 * the animation to take the frame (0 = first step, 1 = last). Big-O has no animation, so its card draws growth curves.
 */
export interface Art { from: string; approach: string; at?: number; /** How much to shrink the frame (default 0.62); short rows of cells look better larger. */ zoom?: number }

export const mapArt: Record<string, Art> = {
  "Coding basics": { from: "concepts/16-arrays-and-indices", approach: "biggest", at: 0.6, zoom: 0.9 },
  "Arrays & hashing": { from: "dsa/0001-two-sum", approach: "hash", at: 0.7, zoom: 0.9 },
  "Strings": { from: "dsa/0125-valid-palindrome", approach: "pointers", at: 0.5, zoom: 0.72 },
  "Sorting": { from: "concepts/02-sorting-which-one-when", approach: "merge", at: 0.55, zoom: 0.9 },
  "Two pointers": { from: "dsa/0011-container-with-most-water", approach: "pointers", at: 0.4, zoom: 0.9 },
  "Stack": { from: "dsa/0020-valid-parentheses", approach: "stack", at: 0.5, zoom: 0.9 },
  "Monotonic stack": { from: "dsa/0496-next-greater-element-i", approach: "stack", at: 0.6, zoom: 0.9 },
  "Binary search": { from: "dsa/0704-binary-search", approach: "iterative", at: 0.5 },
  "Sliding window": { from: "dsa/0003-longest-substring-without-repeating-characters", approach: "window", at: 0.6, zoom: 0.9 },
  "Linked lists": { from: "dsa/0206-reverse-linked-list", approach: "iterative", at: 0.5 },
  "Trees": { from: "dsa/0226-invert-binary-tree", approach: "dfs", at: 0.6 },
  "Tries": { from: "dsa/0208-implement-trie-prefix-tree", approach: "trie", at: 0.7 },
  "Heaps": { from: "dsa/1046-last-stone-weight", approach: "heap", at: 0.08 },
  "Backtracking": { from: "dsa/0078-subsets", approach: "backtrack", at: 0.6 },
  "Graphs": { from: "dsa/0994-rotting-oranges", approach: "bfs", at: 0.6 },
  "Union-find": { from: "dsa/0547-number-of-provinces", approach: "unionFind", at: 0.7 },
  "Dynamic programming": { from: "dsa/0198-house-robber", approach: "table", at: 0.6 },
  "Greedy & intervals": { from: "dsa/0056-merge-intervals", approach: "sort", at: 0.6 },
  "Bit manipulation": { from: "dsa/0338-counting-bits", approach: "fromHalf", at: 0.6, zoom: 0.5 },
};
