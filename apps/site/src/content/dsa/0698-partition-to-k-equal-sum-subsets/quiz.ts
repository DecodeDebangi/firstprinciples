import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "The numbers [2, 3, 4, 5] add up to 14. Can they be split into 3 groups with equal sums?", options: ["No: 14 doesn't divide into 3 equal parts", "Yes: 2 + 5, 3 + 4 and nothing", "Yes, if the groups may be empty"], answer: 0, why: "Each group would need 14 ÷ 3, which isn't a whole number, so no split works." },
  { q: "With 4 numbers, mask 0101 is the set of which numbers?", options: ["nums[0] and nums[2]", "nums[1] and nums[3]", "The first two numbers"], answer: 0, why: "Bit i stands for nums[i], counting from the right: 0101 has bits 0 and 2 set." },
  { q: "Target 4, fill[mask] = 3, and an unused number is 1. What happens?", options: ["The new mask gets fill 0: the open group is full and closes", "The new mask gets fill 4", "It's too big to add"], answer: 0, why: "3 + 1 = 4 reaches the target, so that group closes and the next group starts empty: 4 mod 4 = 0." },
  { q: "Why does the mask alone describe the state, without the separate group sums?", options: ["Groups are filled one at a time, so the used numbers' sum says how many are full and how full the open one is", "Because masks are sorted", "Because every number is the same size"], answer: 0, why: "With one open group at a time, the sum of the used numbers fixes everything: full groups = sum ÷ target, open fill = sum mod target." },
];
