import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "With k = 3, how many different picks are possible?", options: ["4", "3", "6"], answer: 0, why: "0, 1, 2 or 3 from the left; the rest from the right." },
  { q: "Moving from 2-left-1-right to 1-left-2-right changes which cards?", options: ["Give back the 2nd card, take the 2nd-last", "Give back the 1st card, take the last", "All three change"], answer: 0, why: "Only one card on each end changes between neighbouring splits." },
  { q: "Another view of the same answer:", options: ["Total of all cards minus the smallest window of n - k in the middle", "The k largest cards", "The middle k cards"], answer: 0, why: "The cards left behind always form one run of n - k." },
];
