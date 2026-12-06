import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "nums1 = [7, 7], nums2 = [7, 7, 7]. What's the answer?", options: ["[7, 7]", "[7]", "[7, 7, 7]"], answer: 0, why: "7 appears twice in both at least: min(2, 3) = 2 copies." },
  { q: "nums2 is stored on disk, too big for memory. Which approach suits it?", options: ["Count nums1, then stream nums2 past the counts", "Sort nums2 in memory", "Neither works"], answer: 0, why: "Only nums1's counts need to fit in memory." },
  { q: "In the sorted walk, nums1[i] < nums2[j]. What moves?", options: ["i", "j", "Both"], answer: 0, why: "Nothing later in nums2 is smaller, so nums1[i] can't match." },
];
