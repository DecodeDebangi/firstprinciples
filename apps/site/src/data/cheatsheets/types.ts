/** Shapes shared by every pattern cheat sheet (see ../cheatsheets.ts). */

export const LANGS = [
  { id: "pseudo", name: "Pseudocode" },
  { id: "py", name: "Python" },
  { id: "java", name: "Java" },
  { id: "cpp", name: "C++" },
  { id: "js", name: "JavaScript" },
] as const;
export type Lang = (typeof LANGS)[number]["id"];

export interface SubPattern {
  id: string;
  name: string;
  /** Words in a problem statement that point here. */
  clues: string;
  /** How the window moves and when the answer is recorded, in one or two sentences. */
  how: string;
  /** What the template below solves, so readers know what to swap. */
  solves: string;
  /** Anything to know about the code: what it assumes (e.g. the shape of a list node) or a variation. */
  note?: string;
  cost: string;
  code: Record<Lang, string>;
  /** Problem folder ids; the page lists them easiest first. */
  problems: string[];
}

export interface PatternSheet {
  /** Roadmap topic name; its guide in topicGuides.ts supplies the idea and the clues. */
  topic: string;
  /** One easy, one medium and one hard problem to start with (folder ids); leave out a level the site has none of. */
  start: { easy?: string; medium?: string; hard?: string };
  terms: { term: string; meaning: string }[];
  patterns: SubPattern[];
  /** When the pattern fails and what to use instead. */
  notFor: string[];
  mistakes: string[];
}

