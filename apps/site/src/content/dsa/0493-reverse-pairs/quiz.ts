import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "Is (5, 2) a reverse pair when 5 comes first?", options: ["Yes: 5 > 4", "No: 5 isn't more than 10", "Only if they're next to each other"], answer: 0, why: "5 is more than double 2." },
  { q: "Why do the halves need to be sorted before counting across?", options: ["So the pointer into the right half only moves forward", "So the merge is stable", "Sorting removes duplicates"], answer: 0, why: "A bigger left number clears at least as many right numbers, so j never moves back." },
  { q: "Why count before merging rather than during it?", options: ["The pair test (more than double) isn't the merge order (bigger)", "Merging deletes numbers", "Counting after is impossible"], answer: 0, why: "A separate two-pointer pass handles the 2× test; the merge then just sorts." },
];
