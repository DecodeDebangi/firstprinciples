import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "nums1 = [1, 1, 2], nums2 = [1, 1]. What's the answer?", options: ["[1]", "[1, 1]", "[1, 2]"], answer: 0, why: "Each common value appears once in the answer." },
  { q: "Why build a set from nums1?", options: ["So \"is y in nums1?\" takes O(1)", "To sort nums1", "To count repeats"], answer: 0, why: "Without it, each lookup is a scan of nums1." },
  { q: "Can the answer come back in any order?", options: ["Yes", "No, it must be sorted", "Only reversed"], answer: 0, why: "Any order is accepted; this page sorts it to compare." },
];
