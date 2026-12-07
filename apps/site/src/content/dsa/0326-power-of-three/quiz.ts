import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "Dividing 54 by 3 repeatedly: 54 → 18 → 6 → 2. Is 54 a power of 3?", options: ["No: it ends at 2, not 1", "Yes: it divided three times", "Only if 2 is"], answer: 0, why: "A power of 3 divides down exactly to 1." },
  { q: "Why does dividing 3¹⁹ work as a test?", options: ["3 is prime, so 3¹⁹'s only divisors are powers of 3", "3¹⁹ is odd", "Every number divides 3¹⁹"], answer: 0, why: "A prime power's divisors are the smaller powers of that prime." },
  { q: "Is 1 a power of 3?", options: ["Yes: 3⁰ = 1", "No", "Only for n > 0"], answer: 0, why: "Any number to the power 0 is 1." },
];
