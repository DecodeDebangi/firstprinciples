import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "Keys 1 and 3 have both been used twice; 1 was used longer ago. Which is evicted?", options: ["1", "3", "Both"], answer: 0, why: "Ties on use count go to the least recently used key." },
  { q: "Why does a brand-new key set minFreq to 1?", options: ["It has been used once, and nothing can have fewer uses", "Keys start at 0", "It resets the cache"], answer: 0, why: "Every cached key has at least 1 use." },
  { q: "Why is each use-count list kept most recent first?", options: ["So its back is the least recent, ready to evict in O(1)", "To sort by value", "To save memory"], answer: 0, why: "Within one count, the oldest use goes first." },
];
