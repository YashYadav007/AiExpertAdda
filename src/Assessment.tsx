import { useEffect, useRef, useState, type ComponentProps } from "react";
import curriculum from "./content.generated.json";
import { Plot } from "./Labs";
import "./assessment.css";

type Value = string | string[] | null;
type Question = {
  id: number;
  format: string;
  prompt: string;
  value: Value;
  flagged: boolean;
  checked: boolean;
  payload: {
    options?: string[];
    items?: string[];
    plot?: {
      x: string;
      y: string;
      series: ComponentProps<typeof Plot>["series"];
    };
  };
  skill?: string;
  answer?: string | string[];
  score?: number | null;
  explanation?: string;
  gemini_review?: {
    initial_score: number;
    initial_feedback: string;
    follow_up: string;
    reply?: string;
    skipped?: boolean;
    final_feedback?: string;
  } | null;
  rubric?: {
    criteria: string[];
    max_marks: number;
    misconceptions: string[];
    example_feedback: string;
    concepts: string[];
  };
};
type Summary = {
  id: number;
  level: string;
  scope: string;
  mode: string;
  feedback: string;
  submitted_at: string | null;
  started_at: string;
  correct: number | null;
  total: number;
  size: number;
  points: number | null;
  gemini: number;
  grading_pending: number;
};
type Attempt = Summary & {
  questions: Question[];
  cursor: number;
  revision: number;
};
type Request = <T>(
  path: string,
  method?: string,
  body?: unknown,
  csrf?: string,
) => Promise<T>;
type Props = {
  api: Request;
  csrf: string;
  go: (s: string) => void;
  id?: number;
  historyOnly?: boolean;
};
const labels: Record<string, string> = {
  single_select: "Choose one",
  multiple_select: "Select all correct answers",
  match: "Match the columns",
  drag_drop: "Sort the items",
  subjective: "Written response",
  fill_blank: "Fill in the blank",
};
function title(scope: string) {
  if (scope === "statistics") return "Statistics";
  return (
    curriculum.skills.find((s) => s.id === scope)?.title ??
    Object.entries(curriculum.subdomains).find(([id]) => id === scope)?.[1] ??
    scope
  );
}
function answered(v: Value) {
  return Array.isArray(v) ? v.some(Boolean) : !!v?.trim();
}
function display(q: Question, v: Value | undefined) {
  if (!v) return "Unanswered";
  if (typeof v === "string") return v;
  return v
    .map((x, i) =>
      q.payload.items ? q.payload.items[i] + " → " + (x || "—") : x,
    )
    .join(" · ");
}
function Review({ q }: { q: Question }) {
  return (
    <div className="solution">
      <strong>
        {q.rubric
          ? "Reference answer"
          : q.score === 1
            ? "Correct answer"
            : "Answer key"}
      </strong>
      <p>{display(q, q.answer)}</p>
      {!q.rubric && <p>{q.explanation}</p>}
      {q.rubric && (
        <>
          <h4>Self-review · {q.rubric.max_marks} marks available</h4>
          <p>Key concepts — {q.rubric.concepts.join(" · ")}</p>
          <ul>
            {q.rubric.criteria.map((s) => (
              <li key={s}>1 mark — {s}</li>
            ))}
          </ul>
          <p>Watch for — {q.rubric.misconceptions.join(" · ")}</p>
          <p>Example feedback — {q.rubric.example_feedback}</p>
        </>
      )}
      <a href={"#learn/" + q.skill}>
        Review lesson {q.skill} · {title(q.skill!)}
      </a>
    </div>
  );
}
function Graph({ q }: { q: Question }) {
  const plot = q.payload.plot;
  return plot ? (
    <Plot series={plot.series} xLabel={plot.x} yLabel={plot.y} />
  ) : null;
}
function Answer({
  q,
  change,
}: {
  q: Question;
  change: (value: Value) => void;
}) {
  const { options = [], items = [] } = q.payload;
  const values = Array.isArray(q.value) ? q.value : [];
  const [selected, select] = useState<number | null>(null);
  function assign(i: number, v: string) {
    change(items.map((_, j) => (j === i ? v : (values[j] ?? ""))));
    select(null);
  }
  const sort = q.format === "drag_drop";
  if (items.length)
    return (
      <>
        {sort && (
          <>
            <p>
              Drag each item to a destination, or select an item and tap a
              destination. You can also use the dropdowns.
            </p>
            <div className="destinations">
              {options.map((x) => (
                <button
                  key={x}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    const index = items.indexOf(
                      e.dataTransfer.getData("text/plain"),
                    );
                    if (index >= 0) assign(index, x);
                  }}
                  onClick={() => {
                    if (selected !== null) assign(selected, x);
                  }}
                >
                  {x}
                  <small>
                    {items.filter((_, i) => values[i] === x).join(" · ")}
                  </small>
                </button>
              ))}
            </div>
          </>
        )}
        {items.map((s, i) => (
          <div key={s} className="association">
            {sort ? (
              <button
                draggable
                aria-pressed={selected === i}
                onDragStart={(e) => e.dataTransfer.setData("text/plain", s)}
                onClick={() => select(i)}
              >
                {s}
              </button>
            ) : (
              <span>{s}</span>
            )}
            <select
              aria-label={s}
              value={values[i] ?? ""}
              onChange={(e) => assign(i, e.target.value)}
            >
              <option value="">Choose…</option>
              {options.map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </div>
        ))}
      </>
    );
  if (q.format === "subjective")
    return (
      <label>
        Your written answer
        <textarea
          rows={7}
          maxLength={8000}
          value={String(q.value ?? "")}
          onChange={(e) => change(e.target.value)}
        />
      </label>
    );
  if (q.format === "fill_blank")
    return (
      <label>
        Your answer
        <input
          maxLength={256}
          value={String(q.value ?? "")}
          onChange={(e) => change(e.target.value)}
        />
      </label>
    );
  const multi = q.format === "multiple_select";
  return (
    <>
      {options.map((x) => (
        <label className="choice" key={x}>
          <input
            type={multi ? "checkbox" : "radio"}
            name={"answer" + q.id}
            checked={multi ? values.includes(x) : q.value === x}
            onChange={(e) =>
              change(
                multi
                  ? e.target.checked
                    ? [...values, x]
                    : values.filter((y) => y !== x)
                  : x,
              )
            }
          />
          {x}
        </label>
      ))}
    </>
  );
}
function WrittenGrade({
  q, a, position, api, csrf, onUpdate, autoGrading,
}: { q: Question; a: Attempt; position: number; onUpdate: (a: Attempt) => void; autoGrading: boolean } &
   Pick<Props, "api" | "csrf">) {
  const [reply, setReply] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const review = q.gemini_review;
  const pending = q.score == null;
  async function grade(action: "grade" | "reply" | "skip") {
    setBusy(true);
    setError("");
    try {
      onUpdate(await api<Attempt>(
        `attempts/${a.id}/written/${position}`, "POST", { action, reply }, csrf,
      ));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="solution">
      {review && (
        <>
          {!pending && <p>Gemini feedback — {review.final_feedback || review.initial_feedback}</p>}
          <p>{pending ? "Initial credit" : "Written answer credit"}{" "}
             {Math.round(100 * (q.score ?? review.initial_score))}%</p>
        </>
      )}
      {pending && !review && (
        <button disabled={busy || autoGrading} onClick={() => void grade("grade")}>
          Grade written answer with Gemini
        </button>
      )}
      {review?.follow_up && (
        <>
          <p><strong>Follow-up for this question</strong></p>
          <p>{review.follow_up}</p>
          {pending ? (
            <>
              <label>
                Your follow-up answer
                <textarea maxLength={8000} rows={4} value={reply}
                  onChange={(e) => setReply(e.target.value)} disabled={busy} />
              </label>
              <button disabled={busy || autoGrading || !reply.trim()} onClick={() => void grade("reply")}>
                Grade follow-up
              </button>{" "}
              <button disabled={busy} onClick={() => void grade("skip")}>
                Keep initial credit
              </button>
            </>
          ) : review.reply ? <p>Your follow-up answer — {review.reply}</p> : <p>Follow-up skipped.</p>}
        </>
      )}
      {busy && <p role="status">Waiting for Gemini…</p>}
      {error && <p role="alert">{error}</p>}
    </section>
  );
}

function Results({ a, go, api, csrf, onUpdate, autoGrading }: {
  a: Attempt; onUpdate: (value: Attempt) => void; autoGrading: boolean;
} & Pick<Props, "go" | "api" | "csrf">) {
  const objective = a.questions.filter((q) => q.format !== "subjective");
  const right = objective.filter((q) => q.score === 1).length;
  const wrong = objective.filter((q) => q.score === 0);
  const skipped = a.questions.filter((q) => !answered(q.value)).length;
  const written = a.questions.filter((q) => q.format === "subjective");
  const weak = a.questions.filter((q) => q.score != null && q.score < 1 && q.skill);
  function breakdown(by: "skill" | "format") {
    return (
      <section>
        <h3>{by === "skill" ? "By skill" : "By format"}</h3>
        {[...new Set(a.questions.map((q) => q[by]!))].map((key) => {
          const set = a.questions.filter((q) => q[by] === key);
          return (
            <div className="result-row" key={key}>
              <span>{by === "skill" ? title(key) : labels[key]}</span>
              <b>
                {(() => {
                  const scored = set.filter((q) => q.format !== "subjective" || a.gemini);
                  if (!scored.length) return "Self-review";
                  if (scored.some((q) => q.format === "subjective" && answered(q.value) && q.score == null))
                    return "Pending grading";
                  const earned = scored.reduce((sum, q) => sum + (q.score ?? 0), 0);
                  return earned + " / " + scored.length;
                })()}
              </b>
            </div>
          );
        })}
      </section>
    );
  }
  return (
    <>
      <p>Total score</p>
      <h1>{a.points == null ? "Grading pending" : a.points + " / 300"}</h1>
      {autoGrading
        ? <p role="status">Gemini is checking written answers…</p>
        : a.grading_pending > 0
          ? <p>Open the pending written answers below. Complete any follow-up or retry any answer that still needs grading.</p>
          : !!a.gemini && !written.some((q) => answered(q.value)) && (
              <p>Gemini had no written answers to check in this attempt.</p>
            )}
      <p>Objective score</p>
      <h2>
        {objective.length
          ? right + " / " + objective.length
          : "No objective items"}
      </h2>
      <p>
        {right} correct · {wrong.length} incorrect · {skipped} unanswered ·{" "}
        {a.gemini ? a.grading_pending + " written answers pending" : written.length + " self-review items"}
      </p>
      <p>
        {a.gemini
          ? "Objective and written questions have equal weight. Unanswered items earn zero."
          : "The total uses objective questions. Written answers are for self-review."}
      </p>
      <div className="breakdown">
        {breakdown("skill")}
        {breakdown("format")}
      </div>
      {weak.length > 0 && (
        <>
          <h3>Revisit these lessons</h3>
          {[...new Set(weak.map((q) => q.skill!))].map((id) => (
            <p key={id}>
              <a href={"#learn/" + id}>{title(id)}</a>
            </p>
          ))}
        </>
      )}
      <h2>Answer review</h2>
      {a.questions.map((q, i) => (
        <details key={q.id} open={a.gemini && q.format === "subjective" && answered(q.value) ? true : undefined}>
          <summary>
            {i + 1}. {q.prompt}{" "}
            <b>
              {" "}
              ·{" "}
              {!answered(q.value)
                ? "Unanswered"
                : q.format === "subjective"
                  ? a.gemini
                    ? q.score == null ? "Pending grading" : Math.round(q.score * 100) + "% credit"
                    : "Self-review"
                  : q.score
                    ? "Correct"
                    : "Incorrect"}
            </b>
          </summary>
          <Graph q={q} />
          <p>Your answer — {display(q, q.value)}</p>
          {!!a.gemini && q.format === "subjective" && answered(q.value) && (
            <WrittenGrade q={q} a={a} position={i + 1} api={api} csrf={csrf} onUpdate={onUpdate} autoGrading={autoGrading} />
          )}
          {(q.answer || q.explanation) && <Review q={q} />}
        </details>
      ))}
      <button onClick={() => go("test")}>Choose another test</button>
    </>
  );
}
export function Assessment({ api, csrf, go, id, historyOnly }: Props) {
  const [history, H] = useState<Summary[]>([]),
    [a, A] = useState<Attempt>(),
    [level, L] = useState("domain"),
    [message, M] = useState(""),
    [busy, B] = useState(false);
  const [geminiStatus, setGeminiStatus] = useState<{ enabled: boolean; reason?: string | null }>();
  const geminiAvailable = geminiStatus?.enabled ?? false;
  const [includeWritten, setIncludeWritten] = useState(true);
  useEffect(() => {
    if (!id && !historyOnly) {
      api<{ enabled: boolean; reason?: string | null }>("attempts/grading")
        .then(setGeminiStatus)
        .catch(() => setGeminiStatus({
          enabled: false,
          reason: "Couldn't check Gemini availability. Reload the test setup to try again.",
        }));
    }
  }, [id, historyOnly]);
  const [saved, S] = useState(""),
    [confirm, C] = useState(false);
  const revision = useRef(0),
    chain = useRef(Promise.resolve()),
    failed = useRef(false);
  const [key] = useState(() =>
    Array.from(crypto.getRandomValues(new Uint8Array(16)), (n) =>
      n.toString(16).padStart(2, "0"),
    ).join(""),
  );
  const [performance, setPerformance] = useState<
    { skill: string; correct: number; answered: number; estimate: number }[]
  >([]);
  useEffect(() => {
    if (historyOnly)
      api<typeof performance>("attempts/performance")
        .then(setPerformance)
        .catch((e) => M(e.message));
  }, [historyOnly]);
  useEffect(() => {
    if (saved !== "Saving…" && saved !== "Submitting…") return;
    function warn(e: BeforeUnloadEvent) {
      e.preventDefault();
      e.returnValue = true;
    }
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [saved]);
  useEffect(() => {
    if (id)
      api<Attempt>("attempts/" + id)
        .then((x) => {
          revision.current = x.revision;
          A(x);
        })
        .catch((e) => M(e.message));
    else
      api<Summary[]>("attempts")
        .then(H)
        .catch((e) => M(e.message));
  }, [id]);
  async function start(form: HTMLFormElement) {
    B(true);
    const data = Object.fromEntries(new FormData(form));
    try {
      const attempt = await api<Attempt>(
        "attempts",
        "POST",
        {
          ...data,
          size: Number(data.size),
          subjective: !!data.subjective,
          gemini: !!data.gemini,
          request_id: key,
        },
        csrf,
      );
      go("attempt/" + attempt.id);
    } catch (e) {
      M((e as Error).message);
      B(false);
    }
  }
  function save(changes: Partial<Question>, cursor: number, action = "save") {
    if (!a || busy || failed.current) return;
    const index = a.cursor - 1;
    const current = { ...a.questions[index], ...changes };
    const updated = {
      ...a,
      cursor,
      questions: a.questions.map((q, i) => (i === index ? current : q)),
    };
    A(updated);
    if (action !== "save") B(true);
    S(action === "submit" ? "Submitting…" : "Saving…");
    const task = chain.current
      .then(async () => {
        if (failed.current) return;
        const next = await api<Attempt>(
          "attempts/" + a.id,
          "PATCH",
          {
            position: index + 1,
            cursor,
            revision: revision.current,
            answer: current.value,
            flagged: current.flagged,
            action,
          },
          csrf,
        );
        revision.current = next.revision;
        if (task === chain.current) {
          S("Saved");
          if (action !== "save" || next.submitted_at) A(next);
          if (action === "submit" && next.gemini) {
            try {
              for (const [index, item] of next.questions.entries()) {
                if (item.format !== "subjective" || !answered(item.value) ||
                    item.score != null || item.gemini_review) continue;
                A(await api<Attempt>(
                  `attempts/${next.id}/written/${index + 1}`,
                  "POST", { action: "grade" }, csrf,
                ));
              }
            } catch (e) {
              M((e as Error).message + " Your test was submitted. Retry from Answer review.");
            }
          }
          B(false);
        }
      })
      .catch((e) => {
        failed.current = true;
        M(e.message + " Reload to see the last saved answer.");
        S("Save failed");
        B(true);
      });
    chain.current = task;
  }
  useEffect(() => {
    if (a) window.scrollTo({ top: 0, behavior: "instant" });
  }, [a?.cursor, a?.submitted_at]);
  const q = a?.questions[a.cursor - 1];
  const historyView = (
    <section className="history">
      {historyOnly && performance.length > 0 && (
        <>
          <h2>Statistics practice</h2>
          <p>
            Correct out of answered objective questions, weakest estimates
            first. Estimated mastery adds one success and one miss to temper
            small samples. Reading and self-review don’t affect it.
          </p>
          {performance.map((x) => (
            <div className="result-row" key={x.skill}>
              <a href={"#learn/" + x.skill}>{title(x.skill)}</a>
              <span>
                {x.correct} / {x.answered} · {Math.round(100 * x.estimate)}%
                estimated
              </span>
            </div>
          ))}
        </>
      )}
      <h2>Test history</h2>
      {!history.length && <p>No attempts yet.</p>}
      {history.map((h) => (
        <button key={h.id} onClick={() => go("attempt/" + h.id)}>
          <span>
            {title(h.scope)}
            <small>
              {h.mode} · {h.feedback} ·{" "}
              {new Date(h.started_at).toLocaleString()}
            </small>
          </span>
          <strong>
            {h.submitted_at
              ? h.points == null ? "Grading pending" : h.points + " / 300"
              : "Resume"}
          </strong>
        </button>
      ))}
    </section>
  );
  return (
    <div className="testing">
      {message && (
        <p role="alert" className="error">
          {message}
        </p>
      )}
      {historyOnly ? (
        historyView
      ) : !id ? (
        <>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void start(e.currentTarget);
            }}
          >
            <h2>Set up a test</h2>
            <p>
              Original Statistics practice questions. Select a scope and how you
              want to study.
            </p>
            <div className="test-config">
              <label>
                Level
                <select
                  name="level"
                  value={level}
                  onChange={(e) => L(e.target.value)}
                >
                  <option value="domain">Domain test</option>
                  <option value="subdomain">Subdomain test</option>
                  <option value="skill">Skill test</option>
                </select>
              </label>
              <label>
                Coverage
                <select name="scope" key={level}>
                  {level === "domain" ? (
                    <option value="statistics">Statistics · all skills</option>
                  ) : level === "skill" ? (
                    curriculum.skills.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.id} · {s.title}
                      </option>
                    ))
                  ) : (
                    Object.entries(curriculum.subdomains).map(([k, v]) => (
                      <option value={k} key={k}>
                        {v}
                      </option>
                    ))
                  )}
                </select>
              </label>
              <label>
                Selection
                <select name="mode">
                  <option value="standard">Standard · balanced</option>
                  <option value="adaptive">
                    Adaptive · weak and untested concepts
                  </option>
                  <option value="revision">
                    Revision · past mistakes first
                  </option>
                </select>
              </label>
              <label>
                Feedback
                <select name="feedback">
                  <option value="practice">Practice · check as you go</option>
                  <option value="exam">Exam · review after submission</option>
                </select>
              </label>
              <label>
                Questions
                <select name="size">
                  <option>5</option>
                  <option>10</option>
                </select>
              </label>
              <label className="check">
                <input type="checkbox" name="subjective" checked={includeWritten}
                  onChange={(e) => setIncludeWritten(e.target.checked)} />{" "}
                Include written questions
              </label>
              <div>
                <label className="check">
                  <input type="checkbox" name="gemini" disabled={!includeWritten || !geminiAvailable} />{" "}
                  Count written answers toward the score with Gemini
                </label>
                <small>
                  {geminiStatus
                    ? geminiAvailable
                      ? "Written answers and their rubrics are sent to Google after submission."
                      : geminiStatus.reason ?? "Gemini grading is unavailable on this server."
                    : "Checking Gemini availability…"}
                </small>
              </div>
            </div>
            <button className="primary" disabled={busy}>
              Start test
            </button>
          </form>
          {historyView}
        </>
      ) : !a || !q ? (
        <p>Opening attempt…</p>
      ) : a.submitted_at ? (
        <Results a={a} go={go} api={api} csrf={csrf} onUpdate={A} autoGrading={busy} />
      ) : (
        <>
          <div className="test-status">
            <strong>
              Question {a.cursor} of {a.questions.length}
            </strong>
            <span>
              {a.feedback} · {a.mode} · {saved}
            </span>
          </div>
          <progress
            value={a.questions.filter((x) => answered(x.value)).length}
            max={a.questions.length}
            aria-label="Questions answered"
          />
          <div className="navigator">
            {a.questions.map((v, i) => (
              <button
                key={v.id}
                disabled={busy}
                aria-label={"Question " + (i + 1)}
                className={answered(v.value) ? "filled" : ""}
                aria-current={a.cursor === i + 1 ? "step" : undefined}
                onClick={() => save({}, i + 1)}
              >
                {i + 1}
                {v.flagged ? " ⚑" : ""}
              </button>
            ))}
          </div>
          <div className="test-status">
            <span>{labels[q.format]}</span>
            <button
              disabled={busy}
              onClick={() => save({ flagged: !q.flagged }, a.cursor)}
            >
              {q.flagged ? "Remove flag" : "Mark for review"}
            </button>
          </div>
          <h2>{q.prompt}</h2>
          {q.format === "subjective" && (
            <p>{a.gemini ? "Gemini checks this written answer after you submit the test." : "This written question is for self-review."}</p>
          )}
          <Graph q={q} />
          <fieldset disabled={busy || q.checked} key={q.id}>
            <Answer q={q} change={(value) => save({ value }, a.cursor)} />
          </fieldset>
          {q.checked ? (
            <Review q={q} />
          ) : (
            a.feedback === "practice" && !(a.gemini && q.format === "subjective") && (
              <button
                className="primary"
                disabled={!answered(q.value) || busy}
                onClick={() => save({}, a.cursor, "check")}
              >
                Check and lock answer
              </button>
            )
          )}
          {!q.checked && answered(q.value) && (
            <button
              disabled={busy}
              onClick={() => save({ value: null }, a.cursor)}
            >
              Clear response
            </button>
          )}
          <div className="test-nav">
            <button
              disabled={busy || a.cursor === 1}
              onClick={() => save({}, a.cursor - 1)}
            >
              Previous
            </button>
            <button
              disabled={busy || q.checked}
              onClick={() => save({}, (a.cursor % a.questions.length) + 1)}
            >
              Skip
            </button>
            <button
              disabled={busy || a.cursor === a.questions.length}
              onClick={() => save({}, a.cursor + 1)}
            >
              Next
            </button>
            <button className="primary" disabled={busy} onClick={() => C(true)}>
              Submit test
            </button>
          </div>
          {saved === "Submitting…" && <p role="status">Submitting your test…</p>}
          {confirm && (
            <div
              className="confirmation"
              role="alertdialog"
              aria-label="Confirm submission"
            >
              <p>
                {a.questions.filter((x) => !answered(x.value)).length}{" "}
                unanswered · {a.questions.filter((x) => x.flagged).length}{" "}
                flagged. Submission locks all answers.
              </p>
              <p>
                {a.gemini
                  ? a.questions.some((q) => q.format === "subjective" && answered(q.value))
                    ? "Gemini will check your written answers after submission."
                    : "There are no written answers for Gemini to check."
                  : "Gemini grading is off for this attempt."}
              </p>
              <button autoFocus onClick={() => C(false)}>
                Keep working
              </button>{" "}
              <button
                className="primary"
                disabled={busy}
                onClick={() => {
                  C(false);
                  save({}, a.cursor, "submit");
                }}
              >
                Confirm submission
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
