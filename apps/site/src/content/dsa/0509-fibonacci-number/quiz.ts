import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "What is fib(7)?", options: ["13", "8", "21"], answer: 0, why: "0, 1, 1, 2, 3, 5, 8, 13: counting from fib(0), the eighth number is 13." },
  { q: "Why is plain recursion so slow?", options: ["It works out the same smaller Fibonacci numbers many times", "Addition is slow", "It goes too deep"], answer: 0, why: "fib(n - 1) and fib(n - 2) both recompute fib(n - 3), and so on down, so the calls grow exponentially." },
  { q: "Why can the table be replaced by two numbers?", options: ["Each entry only uses the two entries just before it", "The table is always small", "Fibonacci numbers repeat"], answer: 0, why: "Older entries are never read again, so only the last two need keeping." },
];
