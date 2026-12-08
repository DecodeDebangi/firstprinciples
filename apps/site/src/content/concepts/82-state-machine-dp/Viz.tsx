import { ArrayPlayer } from "@firstprinciples/ui";
import * as stock from "../../dsa/0309-best-time-to-buy-and-sell-stock-with-cooldown/steps";
import * as vowels from "../../dsa/1220-count-vowels-permutation/steps";

export default function Viz({ approach }: { approach: "stock" | "vowels" }) {
  if (approach === "stock") return <ArrayPlayer approach={stock.approaches.states} initialInput={stock.example} fields={stock.fields} prepare={stock.prepare} />;
  return <ArrayPlayer approach={vowels.approaches.states} initialInput={vowels.example} fields={vowels.fields} prepare={vowels.prepare} />;
}
