import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "Why visit the indexes in increasing nums1?", options: ["Then every index already visited has a smaller nums1, so it's allowed", "So nums2 is sorted too", "So the heap never needs a pop"], answer: 0, why: "The allowed set only grows as nums1 increases." },
  { q: "Two indexes both have nums1 = 4. Can either use the other's nums2?", options: ["No: the other isn't strictly smaller", "Yes, always", "Only the one with the smaller index"], answer: 0, why: "The rule is nums1[j] < nums1[i], so equal values are excluded; answer the group before adding it." },
  { q: "The heap (k = 2) holds 5 and 8 with total 13. 9 is pushed. What is the total after the pop?", options: ["17", "22", "14"], answer: 0, why: "Push 9 (total 22), pop the smallest, 5: 17." },
];
