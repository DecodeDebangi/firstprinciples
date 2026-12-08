import { ArrayPlayer } from "@firstprinciples/ui";
import * as lis from "../../dsa/0300-longest-increasing-subsequence/steps";

export default function Viz({ approach }: { approach: "table" | "tails" }) {
  return <ArrayPlayer approach={lis.approaches[approach]} initialInput={lis.example} fields={lis.fields} prepare={lis.prepare} />;
}
