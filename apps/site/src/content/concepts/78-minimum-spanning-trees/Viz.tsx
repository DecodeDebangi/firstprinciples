import { ArrayPlayer } from "@firstprinciples/ui";
import * as mc from "../../dsa/1584-min-cost-to-connect-all-points/steps";

export default function Viz({ approach }: { approach: "kruskal" | "prim" }) {
  return <ArrayPlayer approach={mc.approaches[approach]} initialInput={mc.example} fields={mc.fields} prepare={mc.prepare} />;
}
