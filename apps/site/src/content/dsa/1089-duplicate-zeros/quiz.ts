import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "Why write from the back instead of the front?", options: ["Writing forward would overwrite numbers not read yet", "The back is faster to reach", "To sort the list"], answer: 0, why: "Every number moves right or stays, so the back end has room once you know the shift." },
  { q: "arr has 7 numbers and 2 zeros. Where would arr[6] land if nothing were dropped?", options: ["Position 8", "Position 6", "Position 7"], answer: 0, why: "Both zeros are before it, so it moves 2 places right: 6 + 2 = 8." },
  { q: "Why is shifting at every zero slow?", options: ["Each zero can move almost the whole list", "It counts zeros twice", "It uses a second list"], answer: 0, why: "With many zeros that's O(n) work each time: O(n²)." },
];
