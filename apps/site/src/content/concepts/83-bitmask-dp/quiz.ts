import type { QuizQuestion } from "@firstprinciples/ui";

/** "Check yourself" on the page, and part of the question bank on /practice/. */
export const questions: QuizQuestion[] = [
  { q: "With 4 items, which mask stands for the set of items 1 and 3?", options: ["1010", "0101", "1100"], answer: 0, why: "Bits count from the right, starting at 0: bits 1 and 3 set gives 1010." },
  { q: "Why does looping from mask 0 up to 2ⁿ − 1 reach every set after the smaller sets it is built from?", options: ["Adding an item sets a bit, which always makes the number bigger", "Because masks are stored sorted", "Because 2ⁿ − 1 is odd"], answer: 0, why: "A set built by adding items to another set is a bigger number, so the loop has already finished every set it comes from." },
  { q: "A problem has 15 items and asks for the best order to visit them. Roughly how many entries does dp[mask][last] have?", options: ["2¹⁵ × 15, about half a million", "15!, about 1.3 trillion", "15², 225"], answer: 0, why: "One entry per set of visited items (2¹⁵ = 32,768) for each of the 15 possible last items." },
  { q: "When is a bitmask DP a bad fit?", options: ["When n is around 50, since 2⁵⁰ sets is far too many", "When the order of the items doesn't matter", "When n is 10"], answer: 0, why: "The table has 2ⁿ entries; past about 20 to 25 items that's too large to fill." },
];
