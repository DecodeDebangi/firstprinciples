import type { QuizQuestion } from "@firstprinciples/ui";

/** "Check yourself" on the page. */
export const questions: QuizQuestion[] = [
  { q: "How many items go into the heap for \"bananas\"?", options: ["4: a, n, b, s", "7", "3"], answer: 0, why: "One per different character." },
  { q: "Which character is popped first?", options: ["a: it appears 3 times", "b", "n"], answer: 0, why: "It's a max-heap by count." },
  { q: "Why is this faster than sorting all n characters?", options: ["Only the d different characters are ordered", "Heaps are faster than sorting", "It skips counting"], answer: 0, why: "d is at most the alphabet's size." },
  { q: "Another way, without a heap?", options: ["Buckets by count: one list of characters per count", "Binary search", "Two pointers"], answer: 0, why: "Then read the buckets from the highest count down: O(n)." },
];
