import type { QuizQuestion } from "@firstprinciples/ui";

export const questions: QuizQuestion[] = [
  { q: "Reversed as a 32-bit number, what does n = 1 become?", options: ["2147483648 (only the first bit set)", "1", "0"], answer: 0, why: "The only 1 is the last of 32 bits; mirrored it becomes the first, the 2³¹ place." },
  { q: "Why must the bit-by-bit loop run all 32 rounds even after n becomes 0?", options: ["n's leading zeros become out's trailing zeros, and each needs a shift", "To count the 1s", "Because n might become negative"], answer: 0, why: "Each round shifts out left once; stopping early leaves the bits too far right." },
  { q: "Which mask picks the right 8-bit block of every 16-bit pair?", options: ["0x00ff00ff", "0xff00ff00", "0x0000ffff"], answer: 0, why: "ff is eight 1s; 0x00ff00ff has them in the right byte of each half." },
];
