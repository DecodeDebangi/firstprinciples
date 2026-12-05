import type { QuizQuestion } from "@firstprinciples/ui";

/** "Check yourself" on the page. */
export const questions: QuizQuestion[] = [
  { q: "Links 1 → 2 (5), 1 → 3 (1), 3 → 2 (1). Fastest time to 2 from 1?", options: ["2", "5", "6"], answer: 0, why: "1 → 3 → 2 takes 1 + 1." },
  { q: "What does the answer equal?", options: ["The largest of the shortest times to each node", "The sum of all shortest times", "The shortest time to node n"], answer: 0, why: "Every node must have heard the signal." },
  { q: "The heap pops node 4 at time 9, but 4 was already finished at 6. What happens?", options: ["Skip it", "Set its time to 9", "Return 9"], answer: 0, why: "It's an out-of-date entry." },
  { q: "Why can Bellman-Ford need several rounds?", options: ["A round may check a link before its start node's time is known", "It sorts the links each round", "It only checks one link per round"], answer: 0, why: "Later rounds pass improvements further along." },
];
