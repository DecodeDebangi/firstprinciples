import type { QuizQuestion } from "@firstprinciples/ui";

/** "Check yourself" on the page. */
export const questions: QuizQuestion[] = [
  { q: "d[2][0] = 3 and d[0][4] = 4, while d[2][4] = 9. What does via = 0 set d[2][4] to?", options: ["7", "9", "3"], answer: 0, why: "Going through 0 costs 3 + 4." },
  { q: "Two cities both reach the fewest others. Which is returned?", options: ["The one with the larger number", "The one with the smaller number", "Either"], answer: 0, why: "That's the problem's tie rule." },
  { q: "Which loop must be outermost in Floyd-Warshall?", options: ["The one over via", "The one over i", "Any of them"], answer: 0, why: "Each round relies on the table being complete for the earlier vias." },
  { q: "Why does this problem need all-pairs distances?", options: ["Every city's count needs its distance to every other city", "To find one path", "To detect cycles"], answer: 0, why: "It asks a question about every city." },
];
