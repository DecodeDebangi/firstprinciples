import { ArrayPlayer } from "@firstprinciples/ui";
import * as nd from "../../dsa/0743-network-delay-time/steps";
import * as me from "../../dsa/1631-path-with-minimum-effort/steps";

export default function Viz({ approach }: { approach: "dijkstra" | "bellman" | "effort" }) {
  if (approach === "effort") return <ArrayPlayer approach={me.approaches.dijkstra} initialInput={me.example} fields={me.fields} prepare={me.prepare} />;
  return <ArrayPlayer approach={nd.approaches[approach]} initialInput={nd.example} fields={nd.fields} prepare={nd.prepare} />;
}
