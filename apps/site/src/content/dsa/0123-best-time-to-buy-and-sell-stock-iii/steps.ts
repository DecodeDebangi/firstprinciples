import { measureGrowth, type Approach, type InputField, type Prepared } from "@firstprinciples/ui";
import { pairsCode, pairsRun, runningCode, runningRun } from "../0188-best-time-to-buy-and-sell-stock-iv/steps";

export type Input = { prices: number[] };

export const example: Input = { prices: [3, 8, 2, 5, 1, 7] };

export const fields: InputField[] = [{ key: "prices", label: "price each day", kind: "numbers" }];

export function prepare(raw: Input): Prepared<Input> {
  if (!raw.prices.length || raw.prices.length > 8) return { error: "Use 1 to 8 days so the animation fits." };
  if (raw.prices.some((x) => !Number.isInteger(x) || x < 0 || x > 99)) return { error: "Prices are whole numbers from 0 to 99." };
  return { input: raw };
}

const at2 = (code: string) => code.replace("function maxProfit(k, p)", "function maxProfit(p)").replace("    n ← length(p)\n", "    n ← length(p), k ← 2\n");

const pairs: Approach<Input> = { id: "pairs", name: "Every buy day", code: at2(pairsCode("k, p")), run: ({ prices }, t) => pairsRun(2, prices, t) };
const running: Approach<Input> = { id: "running", name: "Running best buy", code: at2(runningCode("k, p")), run: ({ prices }, t) => runningRun(2, prices, t) };

export const approaches = { pairs, running };

export const growth = measureGrowth(
  [{ approach: pairs, slot: 1 }, { approach: running, slot: 3 }],
  (n) => ({ prices: Array.from({ length: n }, (_, i) => (i * 7) % 11) }),
  [8, 16, 32, 64, 128],
);
