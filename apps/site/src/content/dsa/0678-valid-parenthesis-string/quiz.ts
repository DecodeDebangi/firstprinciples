import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "lo is 0 and hi is 2. The next character is *. What are lo and hi now?", options: ["lo 0, hi 3", "lo -1, hi 3", "lo 0, hi 2"], answer: 0, why: "* lowers lo to -1 and raises hi to 3, then lo is clamped back to 0." },
  { q: "Is \"*(\" balanced for some choice?", options: ["No", "Yes"], answer: 0, why: "The ( comes last, so nothing after it can close it: lo ends at 1." },
  { q: "When should the range approach return false early?", options: ["When hi drops below 0", "When lo drops below 0", "When it sees a *"], answer: 0, why: "hi < 0 means even with every * as (, there are more ) than ( so far." },
];
