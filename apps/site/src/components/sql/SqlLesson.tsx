import { useCallback, useEffect, useState } from "react";
import { ideaSql, type BTreeView, type Cell, type IndexView, type SqlLessonData, type SqlResult, type SqlStep } from "../../data/sql/types";
import { leetcodeUrl, type Practice } from "../../data/sql/practice";
import Playground from "./Playground.tsx";
import "./sql.css";

export interface SqlLessonProps {
  lesson: SqlLessonData;
  chapter: string;
  next?: { title: string; href?: string };
  /** LeetCode problems to practise this lesson on (data/sql/practice.ts). */
  practice?: Practice[];
}

const text = (v: Cell) => (v === null ? "NULL" : String(v));

function Grid({ cols, rows, pick, test, read, done, skip, match, fresh, show, changed, gone, label }: {
  cols: string[]; rows: Cell[][]; pick?: number[]; test?: number[]; read?: number; done?: number[]; skip?: number[]; match?: number[]; fresh?: number; show?: number[]; changed?: [number, number][]; gone?: number[]; label: string;
}) {
  const shown = show ?? cols.map((_, j) => j);
  const colClass = (j: number) => [pick?.includes(j) ? "is-pick" : "", test?.includes(j) ? "is-test" : ""].join(" ").trim();
  return (
    <div className="sq-grid-wrap">
      <table className="sq-grid" aria-label={label}>
        <thead>
          <tr>{shown.map((j) => <th key={cols[j]} scope="col" className={colClass(j) || undefined}>{cols[j]}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i} className={[i === read || match?.includes(i) ? "is-read" : "", done?.includes(i) ? "is-done" : "", skip?.includes(i) ? "is-skip" : "", fresh !== undefined && i >= fresh ? "is-fresh" : "", gone?.includes(i) ? "is-gone" : ""].join(" ").trim() || undefined}>
              {shown.map((j) => r[j]).map((v, k) => (
                <td key={k} className={[colClass(shown[k]), typeof v === "number" ? "is-num" : "", v === null ? "is-null" : "", changed?.some(([ri, ci]) => ri === i && ci === shown[k]) ? "is-changed" : ""].join(" ").trim() || undefined}>{text(v)}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** The decision on the row being read, under the table. */
function Check({ step }: { step: SqlStep }) {
  const c = step.check;
  if (!c || step.read === undefined) return null;
  const tone = c.pass === true ? "yes" : c.pass === false ? "no" : "unknown";
  const verdict = c.verdict ?? (c.pass === true ? "kept" : c.pass === false ? "left out" : "unknown, so left out");
  return (
    <p className={`sq-check sq-check--${tone}`} key={`${step.read}-${c.text}`}>
      <span className="sq-check__row">Row {step.read + 1}</span>
      <span className="sq-check__text">{c.text}</span>
      <span className={c.verdict ? "sq-check__verdict sq-check__verdict--value" : "sq-check__verdict"}>{verdict}</span>
    </p>
  );
}

function Phone({ step }: { step: SqlStep }) {
  const a = step.app;
  return (
    <div className="sq-phone" aria-label={`The app screen: ${a.title}`}>
      <div className="sq-phone__bar"><span>9:41</span><span aria-hidden="true">▮▮▮</span></div>
      <div className="sq-phone__title">{a.title}</div>
      {a.chips && a.chips.length > 0 && (
        <div className="sq-chips" aria-label="Filters on">{a.chips.map((c) => <span key={c} className="sq-chip">{c}</span>)}</div>
      )}
      <div className="sq-phone__body">
        {a.field && (
          <label className="sq-field"><span className="sq-field__label">{a.field.label}</span><span className="sq-field__value" key={a.field.value}>{a.field.value}</span></label>
        )}
        {a.state === "empty" && <p className="sq-phone__note">Nothing to show yet.</p>}
        {a.state === "waiting" && (
          <>
            {[0, 1, 2].map((k) => <div key={k} className="sq-skel" aria-hidden="true"><span /><span /></div>)}
            <p className="sq-phone__note">Waiting for the database…</p>
          </>
        )}
        {a.state === "list" && a.items?.map((it, k) => (
          <div key={k} className="sq-item" style={{ animationDelay: `${k * 70}ms` }}>
            <span className="sq-item__name">{it.name}</span><span className="sq-item__sub">{it.sub}</span>
          </div>
        ))}
        {a.state === "table" && a.table && <MiniTable r={a.table} />}
        {a.state === "error" && <div className="sq-alert" role="status"><span aria-hidden="true">!</span> Couldn't save</div>}
        {a.note && <p className="sq-phone__note">{a.note}</p>}
      </div>
    </div>
  );
}

/** An EXPLAIN result: Postgres's plan as the text it prints, one line per row. */
const isPlan = (r: SqlResult) => r.cols.length === 1 && r.cols[0] === "QUERY PLAN";
function Plan({ r }: { r: SqlResult }) {
  return (
    <pre className={r.hl?.length ? "sq-plan has-hl" : "sq-plan"} aria-label="Query plan">{r.rows.map((row, i) => (
      <span key={i} className={r.hl?.includes(i) ? "sq-line is-hl" : "sq-line"}>{text(row[0])}{"\n"}</span>
    ))}</pre>
  );
}

function IndexPanel({ ix }: { ix: IndexView }) {
  const cols = [...ix.on, "→ row"];
  return (
    <section className="sq-panel">
      <div className="sq-panel__top">
        <h2 className="sq-label">Index <code>{ix.name}</code> on ({ix.on.join(", ")})</h2>
        <span className="sq-count">{ix.entries.length} entries, sorted</span>
      </div>
      <div className="sq-grid-wrap">
        <table className="sq-grid sq-grid--index" aria-label={`Index ${ix.name}`}>
          <thead><tr>{cols.map((c) => <th key={c} scope="col">{c}</th>)}</tr></thead>
          <tbody>{ix.entries.map((e, i) => (
            <tr key={i} className={[ix.hit?.includes(i) ? "is-hit" : ix.read?.includes(i) ? "is-read" : "", ix.fresh === i ? "is-fresh" : ""].join(" ").trim() || undefined}>
              {e.map((v, j) => <td key={j} className={typeof v === "number" ? "is-num" : undefined}>{text(v)}</td>)}
            </tr>
          ))}</tbody>
        </table>
      </div>
    </section>
  );
}

/** Leaf pages to draw: the first two, the one being visited with its neighbours, and the last, with gaps between. */
function leafPicks(count: number, at?: number): (number | null)[] {
  const keep = new Set([0, 1, count - 1, ...(at === undefined ? [] : [at - 1, at, at + 1])].filter((k) => k >= 0 && k < count));
  const out: (number | null)[] = [];
  [...keep].sort((a, b) => a - b).forEach((k, i, all) => { if (i > 0 && k > all[i - 1] + 1) out.push(null); out.push(k); });
  return out;
}
function BTree({ t }: { t: BTreeView }) {
  const leaves = Math.ceil(t.total / t.perLeaf);
  const first = (k: number) => k * t.perLeaf + 1;
  const last = (k: number) => Math.min((k + 1) * t.perLeaf, t.total);
  const target = t.find === undefined ? undefined : Math.floor((t.find - 1) / t.perLeaf);
  const picks = leafPicks(leaves, target);
  const stage = t.at ?? "root";
  return (
    <section className="sq-panel">
      <div className="sq-panel__top">
        <h2 className="sq-label">Index <code>{t.name}</code>: a B-tree</h2>
        <span className="sq-count">1 root + {leaves} leaf pages</span>
      </div>
      <div className="sq-btree" aria-label={`B-tree with a root page and ${leaves} leaf pages`}>
        <div className={t.find !== undefined ? "sq-bt-root is-on" : "sq-bt-root"}>
          <span className="sq-bt-cap">root page</span>
          {picks.map((k, i) => k === null ? <span key={i} className="sq-bt-gap">…</span>
            : <span key={i} className={k === target && t.find !== undefined ? "sq-bt-key is-hit" : "sq-bt-key"}>{k === 0 ? "−∞" : `≥${first(k)}`}</span>)}
        </div>
        <div className="sq-bt-leaves">
          {picks.map((k, i) => k === null ? <span key={i} className="sq-bt-gap">…</span> : (
            <div key={i} className={k === target && stage !== "root" ? "sq-bt-leaf is-hit" : "sq-bt-leaf"}>
              <span className="sq-bt-cap">leaf {k + 1}</span>
              <span>{first(k)}–{last(k)}</span>
            </div>
          ))}
        </div>
        {t.find !== undefined && (
          <p className="sq-bt-path">
            Find {t.find}: <span className={stage === "root" ? "is-now" : ""}>root</span> → <span className={stage === "leaf" ? "is-now" : ""}>leaf {target! + 1}</span> → <span className={stage === "row" ? "is-now" : ""}>the row in the table</span>
          </p>
        )}
      </div>
    </section>
  );
}

function MiniTable({ r }: { r: SqlResult }) {
  return (
    <table className="sq-mini">
      <thead><tr>{r.cols.map((c) => <th key={c} scope="col">{c}</th>)}</tr></thead>
      <tbody>{r.rows.map((row, i) => <tr key={i}>{row.map((v, j) => <td key={j}>{text(v)}</td>)}</tr>)}</tbody>
    </table>
  );
}

function Quiz({ lesson, again, next, tryIt, practice = [] }: { lesson: SqlLessonData; again: () => void; next?: SqlLessonProps["next"]; tryIt: () => void; practice?: Practice[] }) {
  const qs = lesson.quiz;
  const [k, setK] = useState(0);
  const [picked, setPicked] = useState<(number | null)[]>(() => qs.map(() => null));
  const right = picked.filter((p, i) => p === qs[i].answer).length;
  const q = qs[k];
  const mine = picked[k];
  if (!q) {
    return (
      <div className="sq-end">
        <p className="sq-label">Check yourself · done</p>
        <h2 className="sq-end__title">{right} of {qs.length} right</h2>
        {next && (next.href
          ? <a className="sq-next" href={next.href}><span className="sq-label">Next lesson</span>{next.title} →</a>
          : <div className="sq-next is-soon"><span className="sq-label">Next lesson · soon</span>{next.title}</div>)}
        <button type="button" className="sq-primary" onClick={tryIt}>Try it yourself: run real SQL</button>
        {practice.length > 0 && (
          <div className="sq-practice">
            <p className="sq-label">Practise on LeetCode</p>
            <ul>
              {practice.map((x) => <li key={x.n}><a href={leetcodeUrl(x)} target="_blank" rel="noopener">{x.n}. {x.title} ↗</a></li>)}
            </ul>
          </div>
        )}
        <button type="button" className="sq-ghost" onClick={again}>Watch again</button>
      </div>
    );
  }
  return (
    <div className="sq-quiz" aria-label="Check yourself">
      <p className="sq-label">Check yourself · {k + 1} of {qs.length}</p>
      <h2 className="sq-quiz__q">{q.q}</h2>
      <div className="sq-opts">
        {q.options.map((o, i) => (
          <button type="button" key={i} disabled={mine !== null} onClick={() => setPicked(picked.map((p, j) => (j === k ? i : p)))}
            className={mine === null ? "" : i === q.answer ? "is-right" : i === mine ? "is-wrong" : "is-dim"}>{o}</button>
        ))}
      </div>
      {mine !== null && (
        <>
          <p className="sq-say">{mine === q.answer ? "Right. " : "Not quite. "}{q.why}</p>
          <button type="button" className="sq-primary" onClick={() => setK(k + 1)}>{k + 1 < qs.length ? "Next question" : "Finish"}</button>
        </>
      )}
    </div>
  );
}

export default function SqlLesson({ lesson, chapter, next, practice }: SqlLessonProps) {
  const steps = lesson.steps;
  const end = steps.length;
  const [k, setK] = useState(0);
  // A step with `ask` is asked before it's shown: `asking` holds that step while the stage still shows the one before.
  const [asking, setAsking] = useState<number | null>(null);
  const [answer, setAnswer] = useState<number | null>(null);
  const [answered, setAnswered] = useState<Set<number>>(() => new Set());
  // The playground's starting query while it's open, else null.
  const [play, setPlay] = useState<string | null>(null);

  const go = useCallback((to: number) => {
    const t = Math.max(0, Math.min(end, to));
    setAnswer(null);
    if (t === k + 1 && t < end && steps[t].ask && !answered.has(t)) { setAsking(t); return; }
    setAsking(null);
    setK(t);
  }, [k, end, steps, answered]);

  // Phones: the pinned step card can fold down to its title and Back / Next. Remembered per browser.
  const FOLD_KEY = "firstprinciples:sql-card-folded";
  const [folded, setFolded] = useState(false);
  useEffect(() => { try { setFolded(localStorage.getItem(FOLD_KEY) === "1"); } catch {} }, []);
  const fold = (v: boolean) => { setFolded(v); try { localStorage.setItem(FOLD_KEY, v ? "1" : "0"); } catch {} };

  // ?step=N (1-based) opens a step directly; the URL follows along so a step can be shared.
  useEffect(() => {
    const n = Number(new URLSearchParams(location.search).get("step"));
    if (n >= 1 && n <= end) setK(n - 1);
  }, [end]);
  useEffect(() => {
    const u = new URL(location.href);
    if (k === 0) u.searchParams.delete("step"); else u.searchParams.set("step", String(Math.min(k, end - 1) + 1));
    history.replaceState(null, "", u);
  }, [k, end]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement;
      if (play !== null || el.closest("input, textarea, select, [contenteditable]") || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === "ArrowRight") { e.preventDefault(); if (asking === null) go(k + 1); }
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        if (asking !== null) { setAsking(null); setAnswer(null); } else go(k - 1);
      }
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [go, k, asking, play]);

  const done = k === end;
  const s = steps[Math.min(k, end - 1)];
  const q = asking !== null ? steps[asking].ask! : null;

  // Join lessons draw a second table and some queries run long, so on wide screens the result moves under the
  // phone to stay in view.
  const joins = steps.some((st) => st.join || (st.query?.split("\n").length ?? 0) > 9);
  const resultPanel = (where: string) => (
    <section className={`sq-panel ${where}`.trim()}>
      <div className="sq-panel__top">
        <h2 className="sq-label">Result{s.draft && s.result ? " · so far" : ""}</h2>
        {s.result && !isPlan(s.result) && <span className="sq-count">{s.result.rows.length} {s.result.rows.length === 1 ? "row" : "rows"} × {s.result.cols.length} columns</span>}
        {s.result && isPlan(s.result) && <span className="sq-count">the plan, read from the most indented line out</span>}
      </div>
      {s.error
        ? <p className="sq-fail" key={s.error}><span className="sq-fail__tag">ERROR</span> {s.error}</p>
        : s.result && isPlan(s.result)
        ? <Plan r={s.result} />
        : s.result
        ? <Grid label="Result" cols={s.result.cols} rows={s.result.rows} fresh={s.result.fresh} />
        : <p className="sq-empty">{s.query && /^\s*(INSERT|UPDATE|DELETE|ALTER|CREATE|DROP|BEGIN|COMMIT|ROLLBACK)/im.test(s.query) && s.wire === "to-app" ? "Done. The query returned no rows." : "Nothing yet."}</p>}
    </section>
  );

  return (
    <div className="sq">
      <header className="sq-head">
        <p className="sq-label">SQL · {chapter}</p>
        <h1>{lesson.title}</h1>
        <p className="sq-brief">{lesson.brief}</p>
      </header>

      {play !== null ? <Playground lesson={lesson} start={play} exit={() => setPlay(null)} /> : (
      <div className="sq-body">
        <div className="sq-stage">
          <div className="sq-col">
            <section className="sq-panel sq-panel--app">
              <h2 className="sq-label">The app</h2>
              <Phone step={s} />
            </section>
            {joins && resultPanel("sq-result--side")}
          </div>

          <div className="sq-col">
            <section className="sq-panel">
              <div className="sq-panel__top">
                <h2 className="sq-label">The query</h2>
                {s.wire && <span className={`sq-wire sq-wire--${s.wire}`} key={`${k}-${s.wire}`}>{s.wire === "to-db" ? "app → database" : "database → app"}</span>}
                <button type="button" className="sq-try" onClick={() => setPlay(s.query ?? (lesson.tryIt?.queries[0] && ideaSql(lesson.tryIt.queries[0])) ?? "SELECT *\nFROM dishes;")}
                  title="Edit this query and run it on real Postgres in your browser">✎ Try it</button>
              </div>
              {s.query
                ? <pre className={s.lines ? "sq-query has-lines" : "sq-query"} key={s.query}><code>{s.lines
                    ? s.query.split("\n").map((l, i) => <span key={i} className={s.lines!.includes(i) ? "sq-line is-hl" : "sq-line"}>{l}{"\n"}</span>)
                    : s.query}</code></pre>
                : <p className="sq-empty">No query sent yet.</p>}
            </section>

            <section className="sq-panel">
              <div className="sq-panel__top">
                <h2 className="sq-label">Database · table <code>{s.table.name}</code>{s.as && <> as <code>{s.as}</code></>}</h2>
                <span className="sq-count">{s.total ? `${s.total.toLocaleString("en-US")} rows · first ${s.table.rows.length} shown` : `${s.table.rows.length} rows`}</span>
              </div>
              <Grid label={`Table ${s.table.name}`} cols={s.table.cols} rows={s.table.rows} pick={s.pick} test={s.test} read={s.read} done={s.done} skip={s.skip} match={s.lit} show={s.show} changed={s.changed} gone={s.gone} />
              <Check step={s} />
            </section>

            {s.index && <IndexPanel ix={s.index} />}
            {s.btree && <BTree t={s.btree} />}

            {s.join && (
              <section className="sq-panel">
                <div className="sq-panel__top">
                  <h2 className="sq-label">Joined · table <code>{s.join.table.name}</code>{s.join.as && <> as <code>{s.join.as}</code></>}</h2>
                  <span className="sq-count">{s.join.match ? `${s.join.match.length} matching` : `${s.join.table.rows.length} rows`}</span>
                </div>
                <Grid label={`Joined table ${s.join.table.name}`} cols={s.join.table.cols} rows={s.join.table.rows} pick={s.join.pick} test={s.join.test} match={s.join.match} show={s.join.show} />
              </section>
            )}

            {resultPanel(joins ? "sq-result--main" : "")}
          </div>
        </div>

        <aside className={folded && !done && asking === null ? "sq-card sq-card--folded" : "sq-card"}>
          {done ? <Quiz lesson={lesson} again={() => go(0)} next={next} practice={practice} tryIt={() => setPlay((lesson.tryIt?.queries[0] && ideaSql(lesson.tryIt.queries[0])) ?? "SELECT *\nFROM dishes;")} /> : q ? (
            <div className="sq-quiz">
              <p className="sq-label">Predict · before step {asking! + 1}</p>
              <h2 className="sq-quiz__q">{q.q}</h2>
              <div className="sq-opts">
                {q.options.map((o, i) => (
                  <button type="button" key={i} disabled={answer !== null} onClick={() => { setAnswer(i); setAnswered(new Set(answered).add(asking!)); }}
                    className={answer === null ? "" : i === q.answer ? "is-right" : i === answer ? "is-wrong" : "is-dim"}>{o}</button>
                ))}
              </div>
              {answer !== null && (
                <button type="button" className="sq-primary" onClick={() => { setK(asking!); setAsking(null); setAnswer(null); }}>
                  {answer === q.answer ? "Right. Show me" : "Show me"}
                </button>
              )}
              <button type="button" className="sq-ghost" onClick={() => { setK(asking!); setAsking(null); setAnswer(null); }}>Skip</button>
            </div>
          ) : (
            <>
              <div className="sq-cardtop">
                <div>
                  <p className="sq-label">Step {k + 1} of {end}</p>
                  <h2 className="sq-step">{s.title}</h2>
                </div>
                <button type="button" className="sq-fold" aria-expanded={!folded} aria-controls="sq-say" onClick={() => fold(!folded)}>
                  {folded ? "Show" : "Hide"}
                  <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d={folded ? "m6 15 6-6 6 6" : "m6 9 6 6 6-6"} /></svg>
                </button>
              </div>
              {/* Folded, the words are hidden from sight but still announced. */}
              <p className="sq-say" id="sq-say" aria-live="polite">{s.say}</p>
              <div className="sq-nav">
                <button type="button" className="sq-ghost" onClick={() => go(k - 1)} disabled={k === 0}>← Back</button>
                <button type="button" className="sq-primary" onClick={() => go(k + 1)}>{k + 1 === end ? "Check yourself →" : "Next →"}</button>
              </div>
            </>
          )}
          <ol className="sq-strip" aria-label="Steps">
            {steps.map((st, i) => (
              <li key={i}>
                <button type="button" onClick={() => { setAsking(null); setAnswer(null); setK(i); }} title={`${i + 1}. ${st.title}`}
                  aria-label={`Step ${i + 1}: ${st.title}`} aria-current={i === k && !done ? "step" : undefined}
                  className={i < k || done ? "is-seen" : ""} />
              </li>
            ))}
          </ol>
          <p className="sq-keys">← → to step</p>
        </aside>
      </div>
      )}
    </div>
  );
}
