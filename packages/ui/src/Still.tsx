import { ArrayCells } from "./ArrayCells";
import { ListView } from "./ListView";
import { TreeView } from "./TreeView";
import { GraphView, BoardView } from "./GraphView";
import { SceneView } from "./SceneView";
import { Tracer, type Approach } from "./trace";
import "./player.css";

/**
 * One frame of an approach's animation, drawn with the same views as the player and no controls.
 * Rendered at build time (no client directive), e.g. as the picture on a map card.
 * `at` picks the step: 0 is the first, 1 the last.
 */
export function Still<I>({ approach, input, at = 0.5 }: { approach: Approach<I>; input: I; at?: number }) {
  const t = new Tracer();
  approach.run(input, t);
  const steps = t.steps;
  const step = steps[Math.min(steps.length - 1, Math.max(0, Math.round((steps.length - 1) * at)))];
  const g = step.grid;
  // A step with only a table (DP tables, timelines) shows the table, as the lesson's stage does.
  const tableOnly = g && g.rows.length > 0 && !step.scene && !step.trees && !step.graphs && !step.board && !step.lists && (step.hideStage || step.array.length === 0);
  const view = tableOnly ? (
      <div className={`fp-grid${g.dense ? " is-dense" : ""}${g.rowLabels ? " has-rowlabels" : ""}`}
        style={g.rowLabels ? { gridTemplateColumns: `auto repeat(${Math.max(...g.rows.map((r) => r.length), g.colLabels?.length ?? 0)}, auto)` } : undefined}>
        {g.colLabels && (
          <div className="fp-grid__row">
            {g.rowLabels && <span className="fp-gcell fp-glabel is-rowlabel" />}
            {g.colLabels.map((v, c) => <span key={c} className="fp-gcell fp-glabel">{v}</span>)}
          </div>
        )}
        {g.rows.map((row, r) => (
          <div className="fp-grid__row" key={r}>
            {g.rowLabels && <span className="fp-gcell fp-glabel is-rowlabel">{g.rowLabels[r]}</span>}
            {row.map((v, c) => {
              const tone = g.tones?.[`${r},${c}`];
              return <span key={c} className={`fp-gcell${tone ? ` fp-cell--${tone}` : ""}`}>{v}</span>;
            })}
          </div>
        ))}
      </div>
    )
    : step.scene ? <SceneView step={step} />
    : step.trees ? <TreeView step={step} />
    : step.graphs ? <GraphView step={step} />
    : step.board ? <BoardView step={step} />
    : step.lists ? <ListView step={step} />
    : <ArrayCells step={step} />;
  return <div className="fp-still" aria-hidden="true">{view}</div>;
}
