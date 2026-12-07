import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "A customer pays $20. The till has three $5s and one $10. What change should you give?", options: ["$10 + $5", "Three $5s", "Either: it never matters"], answer: 0, why: "A $5 helps with both $10s and $20s; the $10 only helps with $20s. Keep the $5s." },
  { q: "Bills [5, 5, 5, 10, 20, 10]. Can everyone be served?", options: ["Yes", "No"], answer: 0, why: "After the $10: two $5s and one $10. The $20 gets $10 + $5, leaving one $5 for the last $10." },
  { q: "Why is one running total of money not enough?", options: ["$15 as a $5 and a $10 can't change a $20", "Totals can get too big", "$20 notes count twice"], answer: 0, why: "Change must be made from actual notes: $15 needs three $5s or a $10 and a $5." },
];
