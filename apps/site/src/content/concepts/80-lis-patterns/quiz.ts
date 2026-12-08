import type { QuizQuestion } from "@firstprinciples/ui";

/** "Check yourself" on the page, and part of the question bank on /practice/. */
export const questions: QuizQuestion[] = [
  { q: "dp holds the longest increasing chain ending at each of [2, 7, 4, 9] so far: 1, 2, 2. What is dp for 9?", options: ["3", "4", "2"], answer: 0, why: "9 fits after all three; the best of them is 2, so 1 + 2 = 3." },
  { q: "Why is the answer the largest dp[i], not dp[n − 1]?", options: ["The longest chain can end at any item", "dp[n − 1] is always 1", "Because the list is sorted"], answer: 0, why: "dp[i] is the best chain ending exactly at i; the overall best might end earlier." },
  { q: "tails is [2, 5, 9] and the next number is 6. What happens?", options: ["6 replaces 9", "6 is added at the end", "6 replaces 5"], answer: 0, why: "9 is the first ending not smaller than 6, and a chain of length 3 can now end with 6 instead, which is better." },
  { q: "The items can be taken in any order. What usually comes first?", options: ["Sorting them, so every possible earlier item comes before", "A binary search", "Reversing them"], answer: 0, why: "The table only looks back, so every item that could come before another must be earlier in the list." },
  { q: "What does the O(n²) table cost in time?", options: ["O(n²): each item looks at every earlier item", "O(n log n)", "O(2ⁿ)"], answer: 0, why: "Item i checks i earlier items, and 1 + 2 + … + n is about n² / 2." },
];
