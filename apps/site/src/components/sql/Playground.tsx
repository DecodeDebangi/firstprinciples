import { useEffect, useRef, useState } from "react";
import { ideaSql, type Cell, type SqlLessonData } from "../../data/sql/types";
import { engine, resetData, run, tableNow, type RunOutcome } from "../../lib/sqlEngine";

const show = (v: Cell) => (v === null ? "NULL" : String(v));

function Rows({ cols, rows, label }: { cols: string[]; rows: Cell[][]; label: string }) {
  return (
    <div className="sq-grid-wrap">
      <table className="sq-grid" aria-label={label}>
        <thead><tr>{cols.map((c, j) => <th key={j} scope="col">{c}</th>)}</tr></thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>{r.map((v, j) => <td key={j} className={typeof v === "number" ? "is-num" : v === null ? "is-null" : undefined}>{show(v)}</td>)}</tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const done = (o: Extract<RunOutcome, { kind: "done" }>) => {
  const n = o.affected;
  if (/^(INSERT|UPDATE|DELETE)$/.test(o.command)) return `${o.command}: ${n} ${n === 1 ? "row" : "rows"} changed.`;
  return `${o.command} done.`;
};

/** Real Postgres on the lesson's tables: edit the query, run it, see the result and the table as it is now. */
export default function Playground({ lesson, start, exit }: { lesson: SqlLessonData; start: string; exit: () => void }) {
  const tableName = lesson.tryIt?.table ?? "dishes";
  const [text, setText] = useState(start);
  const [state, setState] = useState<"loading" | "ready" | "running" | "failed">("loading");
  const [out, setOut] = useState<RunOutcome | null>(null);
  const [live, setLive] = useState<{ cols: string[]; rows: Cell[][] } | "aborted" | null>(null);
  const box = useRef<HTMLTextAreaElement>(null);

  const refresh = async () => setLive(await tableNow(tableName));

  useEffect(() => {
    let on = true;
    engine().then(async () => { if (!on) return; await refresh(); setState("ready"); box.current?.focus(); })
      .catch(() => on && setState("failed"));
    return () => { on = false; };
  }, []);

  const go = async (sql = text) => {
    if (state === "loading" || state === "failed" || !sql.trim()) return;
    setState("running");
    setOut(await run(sql));
    await refresh();
    setState("ready");
  };
  const reset = async () => {
    setState("running");
    await resetData();
    setOut(null);
    await refresh();
    setState("ready");
  };

  return (
    <div className="sq-body">
      <div className="sq-stage sq-stage--play">
        <section className="sq-panel">
          <div className="sq-panel__top">
            <h2 className="sq-label"><label htmlFor="sq-editor">Your query</label></h2>
            <span className="sq-count">
              {state === "loading" ? "Loading Postgres…" : state === "failed" ? "Couldn't load" : state === "running" ? "Running…"
                : out && out.kind !== "error" ? `Ran in ${out.ms} ms` : "Postgres ready"}
            </span>
          </div>
          <textarea id="sq-editor" ref={box} className="sq-editor" value={text} spellCheck={false} rows={4}
            autoCapitalize="off" autoCorrect="off"
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) { e.preventDefault(); go(); } }} />
          <div className="sq-tools">
            <button type="button" className="sq-primary" onClick={() => go()} disabled={state !== "ready"}>▶ Run</button>
            <button type="button" className="sq-ghost" onClick={reset} disabled={state !== "ready"}>Reset data</button>
            <span className="sq-hint">⌘/Ctrl + Enter runs</span>
          </div>
          {state === "loading" && <p className="sq-empty">Downloading Postgres for your browser. It's a few MB, only the first time.</p>}
          {state === "failed" && <p className="sq-error__msg">Postgres couldn't load. Check your connection and reload the page.</p>}
        </section>

        <section className="sq-panel">
          <div className="sq-panel__top">
            <h2 className="sq-label">Result</h2>
            {out?.kind === "rows" && <span className="sq-count">{out.rows.length}{out.cut ? "+" : ""} {out.rows.length === 1 ? "row" : "rows"} × {out.cols.length} columns</span>}
          </div>
          {!out && <p className="sq-empty">Press Run to see what comes back.</p>}
          {out?.kind === "rows" && (!out.rows.length ? <p className="sq-empty">The query ran and returned no rows.</p>
            : out.cols.length === 1 && out.cols[0] === "QUERY PLAN" ? <pre className="sq-plan" aria-label="Query plan">{out.rows.map((r) => String(r[0])).join("\n")}</pre>
            : <Rows label="Result" cols={out.cols} rows={out.rows} />)}
          {out?.kind === "rows" && out.cut && <p className="sq-empty">Showing the first 200 rows.</p>}
          {out?.kind === "done" && <p className="sq-ok">{done(out)}</p>}
          {out?.kind === "error" && (
            <div className="sq-error" role="alert">
              <p className="sq-error__msg">Postgres says: {out.message}</p>
              {out.where && <pre className="sq-error__where">{out.where}</pre>}
              {out.hint && <p className="sq-error__hint">Hint: {out.hint}</p>}
            </div>
          )}
        </section>

        <section className="sq-panel">
          <div className="sq-panel__top">
            <h2 className="sq-label">Database · table <code>{tableName}</code> right now</h2>
            {live && live !== "aborted" && <span className="sq-count">{live.rows.length} rows</span>}
          </div>
          {live === "aborted" ? <p className="sq-empty">A transaction stopped at an error, so Postgres won't run anything until it ends. Run ROLLBACK; (or Reset data) to carry on.</p>
            : live ? <Rows label={`Table ${tableName}`} cols={live.cols} rows={live.rows} />
            : <p className="sq-empty">{state === "loading" ? "Loading…" : `There's no table called ${tableName} now. Reset data brings it back.`}</p>}
        </section>
      </div>

      <aside className="sq-card">
        <p className="sq-label">Try it yourself</p>
        <h2 className="sq-step">Real Postgres, in your browser</h2>
        <p className="sq-say">{lesson.tryIt?.say ?? "Change the query and press Run. Nothing is saved, and Reset brings the original rows back."}</p>
        {lesson.tryIt?.queries.length ? (
          <>
            <p className="sq-label">Ideas</p>
            <div className="sq-ideas">
              {lesson.tryIt.queries.map(ideaSql).map((q) => (
                <button type="button" key={q} onClick={() => { setText(q); go(q); }} disabled={state !== "ready"}><code>{q.replace(/\s*\n\s*/g, " ")}</code></button>
              ))}
            </div>
          </>
        ) : null}
        <button type="button" className="sq-ghost sq-back" onClick={exit}>← Back to the lesson</button>
      </aside>
    </div>
  );
}
