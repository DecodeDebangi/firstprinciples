import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "With 5 buckets, which bucket holds key 12?", options: ["Bucket 2", "Bucket 12", "Bucket 0"], answer: 0, why: "12 mod 5 = 2." },
  { q: "Keys 3 and 8 both land in bucket 3. What happens?", options: ["Both live in bucket 3's list", "8 overwrites 3", "8 moves to bucket 4"], answer: 0, why: "Chaining keeps every key that lands in a bucket in that bucket's list." },
  { q: "When do buckets stop being O(1)?", options: ["When many keys land in the same bucket", "When keys are large numbers", "Never"], answer: 0, why: "Work per call is the length of one bucket's list." },
];
