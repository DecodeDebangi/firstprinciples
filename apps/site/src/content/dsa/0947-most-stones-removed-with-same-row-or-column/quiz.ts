import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "Why is the answer stones minus groups?", options: ["Each group can be removed down to exactly one stone", "Each group loses one stone", "Only stones on the edge can go"], answer: 0, why: "Remove stones from the outside of the group inwards, keeping one; the last one has nothing left to share a line with." },
  { q: "Stones (0, 0) and (2, 2) and (0, 2). How many groups?", options: ["1", "2", "3"], answer: 0, why: "(0, 2) shares row 0 with (0, 0) and column 2 with (2, 2), linking all three." },
  { q: "In the union-find version, what are the items?", options: ["Rows and columns", "Stones", "Squares of the board"], answer: 0, why: "Each stone joins its row and its column, so the lines form the groups." },
];
