import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "Jobs 1–5 $90, 3–4 $80 and 4–6 $20. Which choice earns the most?", options: ["3–4 and 4–6, for $100", "1–5 alone, for $90", "All three, for $190"], answer: 0, why: "1–5 overlaps both others; 3–4 and 4–6 only touch at 4, which is allowed, and earn 80 + 20 = 100." },
  { q: "Why sort the jobs by end time for the table?", options: ["Then the jobs that finish before job i starts are a block at the front, which a binary search can find", "Because longer jobs pay more", "To use the jobs that end last first"], answer: 0, why: "With ends sorted, 'every job ending by time s' is the first j jobs, so dp[j] holds their best profit." },
  { q: "Job i starts at 4. The end times, sorted, are 3, 4, 5, 6. How many jobs can come before it?", options: ["2: the ones ending at 3 and 4", "1: only the one ending at 3", "3"], answer: 0, why: "A job ending exactly at 4 doesn't clash with one starting at 4, so the search counts ends ≤ 4." },
  { q: "What does dp[i] = max(dp[i − 1], profit + dp[j]) compare?", options: ["Leaving job i out against using it with the best of the jobs that end by its start", "The two most profitable jobs", "Job i against job j"], answer: 0, why: "Every schedule of the first i jobs either leaves the i-th out or uses it; those are the only two cases." },
];
