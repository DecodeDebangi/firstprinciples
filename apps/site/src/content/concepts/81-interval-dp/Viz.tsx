import { ArrayPlayer } from "@firstprinciples/ui";
import * as pal from "../../dsa/0516-longest-palindromic-subsequence/steps";
import * as burst from "../../dsa/0312-burst-balloons/steps";

export default function Viz({ approach }: { approach: "ends" | "split" }) {
  if (approach === "ends") return <ArrayPlayer approach={pal.approaches.table} initialInput={pal.example} fields={pal.fields} prepare={pal.prepare} />;
  return <ArrayPlayer approach={burst.approaches.table} initialInput={burst.example} fields={burst.fields} prepare={burst.prepare} />;
}
