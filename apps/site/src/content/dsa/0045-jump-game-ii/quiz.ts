import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "nums = [1, 4, 1, 1, 1]. How many jumps?", options: ["2", "1", "4"], answer: 0, why: "Spot 0 only reaches spot 1; spot 1 jumps up to 4 spots, straight to the end." },
  { q: "Why loop only up to the second-to-last spot?", options: ["You never jump from the last spot", "The last spot is always 0", "To avoid going out of range"], answer: 0, why: "Reaching i = end at the last spot would count a jump that isn't needed." },
  { q: "When i reaches end, where does the next level end?", options: ["At far, the farthest any spot so far can reach", "At i + nums[i]", "At end + 1"], answer: 0, why: "Any spot in the current level could be the one you jump from, so take the farthest reach among them." },
];
