import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import { createRoot } from "react-dom/client";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Bookmark,
  Check,
  ChevronDown,
  ChevronRight,
  CircleHelp,
  Cpu,
  Eye,
  EyeOff,
  FlaskConical,
  GraduationCap,
  History,
  Layers3,
  LockKeyhole,
  LogOut,
  PanelLeft,
  Search,
  Settings2,
  Sparkles,
  SquarePen,
  X,
} from "lucide-react";
import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import "@fontsource-variable/plus-jakarta-sans";
import "@fontsource-variable/fraunces";
import "katex/dist/katex.min.css";
import curriculum from "./content.generated.json";
import { SkillLab } from "./Labs";
import "./style.css";
import { Assessment } from "./Assessment";

type Language = "en" | "hi";
type User = {
  id: number;
  username: string;
  display_name: string;
  role: "admin" | "student";
  language: Language;
};
type Auth = { user: User; csrf: string };
type RecordData = {
  completed: number;
  bookmarked: number;
  notes: string;
  visited_at: string | null;
};
type Progress = {
  records: Record<string, RecordData>;
  visits: { skill: string; visited_at: string }[];
};
type Guide = {
  reference: Record<Language, string>;
  lessons: Record<string, Record<Language, string>>;
};
type Skill = (typeof curriculum.skills)[number];
const initialProgress: Progress = { records: {}, visits: [] };
const skills = curriculum.skills;
const skillName = (id: string) => skills.find((s) => s.id === id)?.title ?? id;
const coreNames = [
  "AI Foundation",
  "AI Core",
  "AI Specialization",
  "Generative AI",
];
const areas = [
  "Agentic AI Fluency",
  "Beyond LLMs",
  "Deep Learning Fundamentals",
  "Statistical Thinking and Applications Fundamentals",
];
const sectionNames: Record<string, string> = {
  "1": "Basic probability",
  "2": "Statistical inference",
  "3": "Model diagnostics",
};

class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
  }
}
async function api<T>(
  path: string,
  method = "GET",
  body?: unknown,
  csrf?: string,
): Promise<T> {
  const response = await fetch("/api/" + path, {
    method,
    headers: {
      ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
      ...(csrf ? { "X-CSRF-Token": csrf } : {}),
      ...(path === "login" ? { "X-Adda-Login": "1" } : {}),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data = await response.json();
  if (!response.ok)
    throw new ApiError(
      typeof data.detail === "string"
        ? data.detail
        : (data.detail?.[0]?.msg ?? "Request failed."),
      response.status,
    );
  return data;
}
function Brand() {
  return (
    <span className="brand">
      <span className="brand-mark">
        <Sparkles size={19} strokeWidth={2.25} />
      </span>{" "}
      AI Expert <b>Adda</b>
    </span>
  );
}
function MathArt() {
  return (
    <div className="math-art" aria-hidden="true">
      <svg viewBox="0 0 560 235" fill="none">
        <defs>
          <pattern
            id="art-grid"
            width="35"
            height="35"
            patternUnits="userSpaceOnUse"
          >
            <path d="M35 0H0V35" stroke="#544d72" strokeWidth=".7" />
          </pattern>
          <linearGradient id="art-area" x1="0" y1="0" x2="0" y2="1">
            <stop stopColor="#a893ff" stopOpacity=".55" />
            <stop offset="1" stopColor="#a893ff" stopOpacity=".04" />
          </linearGradient>
        </defs>
        <rect x="0" y="0" width="560" height="235" fill="url(#art-grid)" />
        <path
          d="M0 201C94 201 112 194 155 146C198 97 204 31 279 31C354 31 361 97 406 145C450 192 478 201 560 201V235H0Z"
          fill="url(#art-area)"
        />
        <path
          d="M0 201C94 201 112 194 155 146C198 97 204 31 279 31C354 31 361 97 406 145C450 192 478 201 560 201"
          stroke="#c4b4ff"
          strokeWidth="2.8"
        />
        <path
          d="M279 31V203M155 146V203M406 145V203"
          stroke="#9f8dd5"
          strokeDasharray="5 6"
        />
        <path d="M0 202H560" stroke="#776794" />
        <circle cx="279" cy="31" r="6" fill="#e4d9ff" />
        <circle cx="155" cy="146" r="5" fill="#d9f0b9" />
        <circle cx="406" cy="145" r="5" fill="#efc5ac" />
        <text x="273" y="225">
          μ
        </text>
        <text x="141" y="225">
          −σ
        </text>
        <text x="393" y="225">
          +σ
        </text>
      </svg>
    </div>
  );
}
function SignIn({ onLogin }: { onLogin: (a: Auth) => void }) {
  const [show, S] = useState(false),
    [error, E] = useState(""),
    [pending, P] = useState(false);
  const modal = useRef<HTMLDialogElement>(null);
  async function login(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    E("");
    P(true);
    const form = new FormData(e.currentTarget);
    try {
      onLogin(await api<Auth>("login", "POST", Object.fromEntries(form)));
    } catch (err) {
      E((err as Error).message);
    } finally {
      P(false);
    }
  }
  return (
    <div className="login-page">
      <header className="login-header">
        <Brand />
        <span>
          <LockKeyhole size={14} /> Private learning space
        </span>
      </header>
      <main className="login-main">
        <section className="login-art">
          <div className="art-copy">
            <span className="eyebrow">
              <span className="dot" /> WORKERA STUDY GROUP
            </span>
            <h1>
              AI Expert <em>Adda</em>
            </h1>
            <p>
              Because AI experts aren’t born.
              <br /> They’re trained.
            </p>
          </div>
          <MathArt />
          <div className="art-footer">
            <span>
              <BookOpen size={16} /> Workera AI Expert preparation
            </span>
            <span>01 / AI FOUNDATION</span>
          </div>
        </section>
        <section className="login-form-side">
          <form className="login-form" onSubmit={login}>
            <div className="login-icon">
              <GraduationCap size={24} />
            </div>
            <h2>Welcome to the Adda.</h2>
            <p>Sign in with the account your administrator gave you.</p>
            <label>
              Username
              <input
                name="username"
                autoComplete="username"
                placeholder="Your username"
                required
                maxLength={40}
              />
            </label>
            <label>
              Password
              <span className="password-wrap">
                <input
                  name="password"
                  autoComplete="current-password"
                  placeholder="Your password"
                  type={show ? "text" : "password"}
                  required
                  maxLength={256}
                />
                <button
                  type="button"
                  className="icon-button"
                  aria-label={show ? "Hide password" : "Show password"}
                  onClick={() => S(!show)}
                >
                  {show ? <EyeOff size={19} /> : <Eye size={19} />}
                </button>
              </span>
            </label>
            {error && (
              <p className="error" role="alert">
                {error}
              </p>
            )}
            <button className="primary enter" disabled={pending}>
              {pending ? "Signing in…" : "Enter the Adda"}
              <ArrowRight size={18} />
            </button>
            <div className="signup">
              Need an account?{" "}
              <button
                type="button"
                className="text-button"
                onClick={() => modal.current?.showModal()}
              >
                Sign up
              </button>
            </div>
          </form>
        </section>
      </main>
      <footer className="login-footer">
        <span>AI Expert Adda</span>
        <span>Built for curious colleagues.</span>
      </footer>
      <dialog ref={modal}>
        <div className="login-icon">☕</div>
        <h2>Nice try, future AI expert. 👀</h2>
        <p>Your friendly developer holds the keys to this Adda.</p>
        <p>If he hasn’t given you a username and password yet, go find him.</p>
        <p>Bribing him with chai may or may not help.</p>
        <form method="dialog">
          <button className="primary">Fine, I’ll find him.</button>
        </form>
      </dialog>
    </div>
  );
}
function MarkdownBody({ body }: { body: string }) {
  return (
    <Markdown
      remarkPlugins={[remarkGfm, remarkMath]}
      rehypePlugins={[[rehypeKatex, { strict: "ignore" }]]}
      components={{
        table: ({ children }) => (
          <div className="table-scroll">
            <table>{children}</table>
          </div>
        ),
        a: ({ href, children }) => <a href={href}>{children}</a>,
      }}
    >
      {body}
    </Markdown>
  );
}
function Content({ body }: { body: string }) {
  const chunks = body.split(
    /\n(?=(?:\*\*(?:Worked example|Example|Exam traps?|Quick checks?|Subdomain \d revision|Intuition)[^\n]*\*\*|##### ))/gi,
  );
  return (
    <>
      {chunks.map((chunk, i) => {
        const quick = chunk.match(/^\*\*(Quick checks?):\*\*\s*/i);
        if (quick) {
          const copy = chunk.slice(quick[0].length);
          const answer = copy.split(/\*\*Answer:\*\*\s*/i);
          if (answer.length > 1)
            return (
              <section className="callout quick" key={i}>
                <span className="eyebrow">
                  <CircleHelp size={15} /> QUICK CHECK
                </span>
                <MarkdownBody body={answer[0]} />
                <details>
                  <summary>Reveal answer</summary>
                  <MarkdownBody body={answer.slice(1).join("\n")} />
                </details>
              </section>
            );
          const list = copy.trimStart().startsWith("1.");
          const known = [
            {
              marker: "P(A OR B)=",
              question: "Find the union and intersection probabilities.",
            },
            {
              marker: "Overall error =",
              question: "Find the overall error rate.",
            },
            {
              marker: "Accuracy=(30+40)",
              question:
                "Compute accuracy, precision, recall, F1, specificity and the false positive rate.",
            },
            {
              marker: "TP=90, FP=10",
              question: "Find TP, FP, FN, precision and recall.",
            },
          ].find((rule) => copy.includes(rule.marker));
          const cut = known ? copy.indexOf(known.marker) : -1;
          const inline = known
            ? [copy, copy.slice(0, cut) + " " + known.question, copy.slice(cut)]
            : list
              ? undefined
              : copy.match(/^([\s\S]*?\?)\s*([\s\S]+)$/);
          if (list) {
            const items = copy.trim().split(/\n(?=\d+\.\s)/);
            return (
              <section className="callout quick" key={i}>
                <span className="eyebrow">
                  <CircleHelp size={15} /> QUICK CHECKS
                </span>
                {items.map((item, j) => {
                  const split = item
                    .replace(/^\d+\.\s/, "")
                    .match(/^([\s\S]*?)\s*(\*\*[^*]+\*\*[\s\S]*)$/);
                  return (
                    <div key={j}>
                      <MarkdownBody body={split?.[1] ?? item} />
                      {split && (
                        <details>
                          <summary>Reveal answer</summary>
                          <MarkdownBody body={split[2]} />
                        </details>
                      )}
                    </div>
                  );
                })}
              </section>
            );
          }
          return (
            <section className="callout quick" key={i}>
              <span className="eyebrow">
                <CircleHelp size={15} /> QUICK CHECK
              </span>
              <MarkdownBody
                body={
                  inline?.[1] ??
                  "Try the check before revealing the worked result."
                }
              />
              <details>
                <summary>Reveal answer</summary>
                <MarkdownBody body={inline?.[2] ?? copy} />
              </details>
            </section>
          );
        }
        if (/^\*\*Worked example/i.test(chunk)) {
          const m = chunk.match(/^\*\*(Worked example[^*]*)\*\*\s*([\s\S]*)$/i);
          if (m)
            return (
              <details open className="worked" key={i}>
                <summary>{m[1].replace(/:$/, "")}</summary>
                <MarkdownBody body={m[2]} />
              </details>
            );
        }
        const kind = /^\*\*Exam trap/i.test(chunk)
          ? "trap"
          : /^\*\*Subdomain \d revision/i.test(chunk)
            ? "revision"
            : /^\*\*Intuition/i.test(chunk)
              ? "intuition"
              : "";
        return (
          <div className={kind ? "callout " + kind : undefined} key={i}>
            <MarkdownBody body={chunk} />
          </div>
        );
      })}
    </>
  );
}
function ProgressBar({ completed }: { completed: number }) {
  return (
    <div
      className="progress-bar"
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={20}
      aria-valuenow={completed}
      aria-label="Skills read"
    >
      <i style={{ width: `${completed * 5}%` }} />
    </div>
  );
}
function Admin({
  csrf,
  onError,
}: {
  csrf: string;
  onError: (e: unknown) => void;
}) {
  type Account = {
    id: number;
    username: string;
    display_name: string;
    role: string;
    active: number;
  };
  const [status, S] = useState<{ users: Account[]; migrations: number } | null>(
      null,
    ),
    [message, M] = useState(""),
    [target, T] = useState<Account | null>(null),
    [pending, P] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  async function refresh() {
    S(await api("admin/users"));
  }
  useEffect(() => {
    void refresh().catch(onError);
  }, []);
  async function act(
    path: string,
    method: string,
    body: unknown,
    message: string,
  ) {
    P(true);
    try {
      await api(path, method, body, csrf);
      await refresh();
      M(message);
      return true;
    } catch (e) {
      onError(e);
      return false;
    } finally {
      P(false);
    }
  }
  return (
    <main className="page admin">
      <h1>Administration</h1>
      <p>Manage student accounts on this host.</p>
      <div className="admin-grid">
        <section className="surface">
          <h2>Create student account</h2>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const form = e.currentTarget;
              if (
                await act(
                  "admin/users",
                  "POST",
                  Object.fromEntries(new FormData(form)),
                  "Student account created.",
                )
              )
                form.reset();
            }}
          >
            <label>
              Display name
              <input name="display_name" required maxLength={80} />
            </label>
            <label>
              Username
              <input name="username" required pattern="[a-zA-Z0-9_.\-]{3,40}" />
            </label>
            <label>
              Temporary password
              <input
                name="password"
                type="password"
                autoComplete="new-password"
                required
                minLength={12}
                maxLength={256}
              />
            </label>
            <button className="primary" disabled={pending}>
              Create account
            </button>
          </form>
        </section>
        <section className="surface">
          <h2>System status</h2>
          <p>{status ? "Local database connected" : "Checking database…"}</p>
          <p>{status?.migrations ?? "—"} migrations applied</p>
          <p>
            {status?.users.filter((u) => u.role === "student").length ?? "—"}{" "}
            student accounts
          </p>
        </section>
      </div>
      <section className="surface">
        <h2>Accounts</h2>
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Username</th>
                <th>Role</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {status?.users.map((u) => (
                <tr key={u.id}>
                  <td>{u.display_name}</td>
                  <td>{u.username}</td>
                  <td>{u.role}</td>
                  <td>{u.active ? "Active" : "Inactive"}</td>
                  <td>
                    {u.role === "student" && (
                      <div className="inline">
                        <button
                          disabled={pending}
                          onClick={() => {
                            T(u);
                            dialog.current?.showModal();
                          }}
                        >
                          Reset password
                        </button>
                        <button
                          disabled={pending}
                          onClick={() =>
                            void act(
                              `admin/users/${u.id}`,
                              "PATCH",
                              { active: !u.active },
                              u.active
                                ? "Account deactivated and sessions revoked."
                                : "Account activated.",
                            )
                          }
                        >
                          {u.active ? "Deactivate" : "Activate"}
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p role="status">{message}</p>
      </section>
      <dialog ref={dialog}>
        <h2>Reset password</h2>
        <p>{target?.display_name} will need to sign in again.</p>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const form = e.currentTarget;
            if (
              target &&
              (await act(
                `admin/users/${target.id}`,
                "PATCH",
                Object.fromEntries(new FormData(form)),
                "Password reset and sessions revoked.",
              ))
            ) {
              form.reset();
              dialog.current?.close();
            }
          }}
        >
          <label>
            New password
            <input
              name="password"
              type="password"
              autoComplete="new-password"
              required
              minLength={12}
              maxLength={256}
            />
          </label>
          <div className="inline">
            <button className="primary" disabled={pending}>
              Reset password
            </button>
            <button type="button" onClick={() => dialog.current?.close()}>
              Cancel
            </button>
          </div>
        </form>
      </dialog>
    </main>
  );
}
function Home({
  user,
  progress,
  go,
}: {
  user: User;
  progress: Progress;
  go: (route: string) => void;
}) {
  const last = progress.visits[0]?.skill,
    done = Object.values(progress.records).filter((r) => r.completed).length;
  const icons = [Layers3, Cpu, FlaskConical, Sparkles];
  const descriptions = ["Statistics · 20 skills", "", "", ""];
  return (
    <main className="page home">
      <div className="welcome">
        <div>
          <h1>Welcome, {user.display_name}.</h1>
          <p>AI Expert study plan</p>
        </div>
        <div className="greeting-icon">
          <Sparkles size={30} />
        </div>
      </div>
      <section className="continue">
        <div>
          <span className="eyebrow">STATISTICS · CORE 1</span>
          <h2>{last ? skillName(last) : "Start with statistical thinking"}</h2>
          <p>
            {last
              ? "Pick up from your last visited skill."
              : "Explore probability, inference and model diagnostics through hands-on labs."}
          </p>
          <button
            className="primary"
            onClick={() => go("learn/" + (last ?? skills[0].id))}
          >
            {last ? "Continue learning" : "Start learning"}
            <ArrowRight size={17} />
          </button>
        </div>
        <div className="home-progress">
          <div>
            <strong>
              {done}
              <small> / 20</small>
            </strong>
            <BookOpen size={22} />
          </div>
          <ProgressBar completed={done} />
          <p>Statistics skills read</p>
        </div>
      </section>
      <h2 className="section-title">Your learning path</h2>
      <div className="core-grid">
        {coreNames.map((name, i) => {
          const Icon = icons[i];
          return (
            <article className={`core-card tone-${i}`} key={name}>
              <div className="core-top">
                <span className="core-icon">
                  <Icon size={25} />
                </span>
                <span className={i === 0 ? "pill active-pill" : "pill"}>
                  {i === 0 ? "Available" : "Content pending"}
                </span>
              </div>
              <span className="eyebrow">CORE {i + 1}</span>
              <h3>{name}</h3>
              <p>{descriptions[i]}</p>
              {i === 0 ? (
                <button className="text-button" onClick={() => go("core")}>
                  Explore core <ArrowUpRight size={17} />
                </button>
              ) : (
                <span className="muted">
                  <LockKeyhole size={14} /> Unavailable
                </span>
              )}
            </article>
          );
        })}
      </div>
    </main>
  );
}
function Core({ go }: { go: (route: string) => void }) {
  return (
    <main className="page">
      <div className="crumb">
        <button onClick={() => go("home")}>Home</button>
        <ChevronRight size={14} /> AI Foundation
      </div>
      <h1>AI Foundation</h1>
      <p>Choose a learning area.</p>
      <div className="area-grid">
        {areas.map((a, i) => (
          <article className="surface area-card" key={a}>
            <span className="core-icon">
              {i === 3 ? <BookOpen size={24} /> : <Layers3 size={24} />}
            </span>
            <span className={i === 3 ? "pill active-pill" : "pill"}>
              {i === 3 ? "20 skills" : "Content pending"}
            </span>
            <h2>{a}</h2>
            {i === 3 ? (
              <button className="primary" onClick={() => go("statistics")}>
                Open Statistics <ArrowRight size={16} />
              </button>
            ) : (
              <p>Learning material is pending.</p>
            )}
          </article>
        ))}
      </div>
    </main>
  );
}
function StudySessions({
  visits,
  go,
}: {
  visits: Progress["visits"];
  go: (route: string) => void;
}) {
  const groups: Progress["visits"][] = [];
  for (const visit of visits) {
    const group = groups.at(-1);
    if (
      !group ||
      Date.parse(group.at(-1)!.visited_at) - Date.parse(visit.visited_at) >
        30 * 60 * 1000
    ) {
      groups.push([visit]);
    } else {
      group.push(visit);
    }
  }
  return (
    <section className="surface session-list">
      <h2>
        <History size={19} /> Recent study sessions
      </h2>
      {groups.length ? (
        groups.map((entries, i) => (
          <details key={i} open={i === 0}>
            <summary>
              {new Date(entries[0].visited_at).toLocaleString()} ·{" "}
              {entries.length} {entries.length === 1 ? "visit" : "visits"}
            </summary>
            {entries.map((v, j) => (
              <div className="visit" key={j}>
                <button
                  className="text-button"
                  onClick={() => go("learn/" + v.skill)}
                >
                  {skillName(v.skill)}
                </button>
                <time dateTime={v.visited_at}>
                  {new Date(v.visited_at).toLocaleTimeString()}
                </time>
              </div>
            ))}
          </details>
        ))
      ) : (
        <p>No lesson visits yet.</p>
      )}
    </section>
  );
}
function StatsPage({
  csrf,
  progress,
  go,
  tab,
}: {
  progress: Progress;
  go: (route: string) => void;
  tab: string;
  csrf: string;
}) {
  const done = Object.values(progress.records).filter(
    (r) => r.completed,
  ).length;
  const last = progress.visits[0]?.skill;
  return (
    <main className="page">
      <div className="crumb">
        <button onClick={() => go("home")}>Home</button>
        <ChevronRight size={14} />
        <button onClick={() => go("core")}>AI Foundation</button>
      </div>
      <h1>Statistical Thinking and Applications Fundamentals</h1>
      <div className="tabs">
        {[
          ["statistics", "Learn & Understand"],
          ["test", "Test Yourself"],
          ["progress", "My Progress"],
        ].map(([id, label]) => (
          <button
            aria-current={tab === id ? "page" : undefined}
            key={id}
            onClick={() => go(id)}
          >
            {label}
          </button>
        ))}
      </div>
      {tab === "test" ? (
        <Assessment api={api} csrf={csrf} go={go} />
      ) : tab === "progress" ? (
        <>
          <Assessment historyOnly api={api} csrf={csrf} go={go} />
          <section className="surface">
            <h2>Reading progress</h2>
            <p>{done} of 20 skills read.</p>
            <ProgressBar completed={done} />
            <div className="progress-list">
              {skills.map((s) => (
                <button key={s.id} onClick={() => go("learn/" + s.id)}>
                  <span>
                    {s.id} · {s.title}
                  </span>
                  <span>
                    {progress.records[s.id]?.completed
                      ? "Completed reading"
                      : progress.records[s.id]?.visited_at
                        ? "In progress"
                        : "Not started"}
                  </span>
                </button>
              ))}
            </div>
          </section>
          <section className="surface">
            <h2>
              <Bookmark size={19} /> Bookmarks
            </h2>
            {Object.entries(progress.records)
              .filter(([, r]) => r.bookmarked)
              .map(([id]) => (
                <button key={id} onClick={() => go("learn/" + id)}>
                  {skillName(id)}
                </button>
              ))}
            {!Object.values(progress.records).some((r) => r.bookmarked) && (
              <p>No saved bookmarks.</p>
            )}
          </section>
          <StudySessions visits={progress.visits} go={go} />
        </>
      ) : (
        <>
          <section className="continue">
            <div>
              <span className="eyebrow">
                3 SUBDOMAINS · 8 TOPICS · 20 SKILLS
              </span>
              <h2>Learn through examples and experiments</h2>
              <p>
                Read in English or Hinglish and explore the interactive labs as
                you go.
              </p>
              <button
                className="primary"
                onClick={() => go("learn/" + (last ?? skills[0].id))}
              >
                {last ? "Continue learning" : "Start the first lesson"}
                <ArrowRight size={17} />
              </button>
            </div>
            <div className="home-progress">
              <strong>
                {done}
                <small> / 20</small>
              </strong>
              <ProgressBar completed={done} />
              <p>Skills read</p>
            </div>
          </section>
          <div className="core-grid three-domains">
            {Object.entries(curriculum.subdomains).map(([id, title]) => (
              <button
                className="surface domain-card"
                key={id}
                onClick={() =>
                  go(
                    "learn/" +
                      skills.find((s) => s.id.startsWith(id + "."))!.id,
                  )
                }
              >
                <span className="eyebrow">SUBDOMAIN {id}</span>
                <h2>{title}</h2>
                <ArrowRight size={19} />
              </button>
            ))}
          </div>
        </>
      )}
    </main>
  );
}
function Curriculum({
  skill,
  progress,
  go,
  close,
}: {
  skill: Skill;
  progress: Progress;
  go: (route: string) => void;
  close: () => void;
}) {
  const [query, Q] = useState("");
  const sub = skill.id.split(".")[0],
    topic = skill.id.split(".").slice(0, 2).join(".");
  const done = Object.values(progress.records).filter(
    (r) => r.completed,
  ).length;
  const all = skills.filter((s) =>
    (s.id + " " + s.title).toLowerCase().includes(query.trim().toLowerCase()),
  );
  return (
    <aside className="curriculum">
      <div className="sidebar-title">
        <div>
          <span className="eyebrow">CORE 1 · LEARNING AREA 4</span>
          <h2>Statistics</h2>
        </div>
        <button
          className="icon-button"
          onClick={close}
          aria-label="Collapse curriculum"
        >
          <PanelLeft size={19} />
        </button>
      </div>
      <div className="sidebar-progress">
        <span>Reading progress</span>
        <b>{done} / 20</b>
        <ProgressBar completed={done} />
      </div>
      <label className="search">
        <Search size={16} />
        <input
          placeholder="Find a skill…"
          aria-label="Search skills"
          value={query}
          onChange={(e) => Q(e.target.value)}
        />
      </label>
      <nav aria-label="Statistics curriculum">
        {Object.entries(curriculum.subdomains).map(([sid]) => {
          const subset = all.filter((s) => s.id.startsWith(sid + "."));
          if (!subset.length) return null;
          return (
            <details
              key={sid + sub + Boolean(query)}
              open={sid === sub || Boolean(query)}
            >
              <summary>
                <ChevronRight size={15} />
                <span>{sectionNames[sid]}</span>
                <small>{subset.length}</small>
              </summary>
              {Object.entries(curriculum.topics)
                .filter(([tid]) => tid.startsWith(sid + "."))
                .map(([tid, t]) => {
                  const list = subset.filter((s) => s.id.startsWith(tid + "."));
                  if (!list.length) return null;
                  return (
                    <details
                      className="topic"
                      key={tid + topic + Boolean(query)}
                      open={tid === topic || Boolean(query)}
                    >
                      <summary>
                        <ChevronRight size={14} />
                        {t}
                      </summary>
                      {list.map((s) => (
                        <button
                          key={s.id}
                          className="skill-link"
                          aria-current={s.id === skill.id ? "page" : undefined}
                          onClick={() => go("learn/" + s.id)}
                        >
                          <span
                            className={
                              progress.records[s.id]?.completed
                                ? "skill-dot done"
                                : progress.records[s.id]?.visited_at
                                  ? "skill-dot started"
                                  : "skill-dot"
                            }
                          >
                            {progress.records[s.id]?.completed ? (
                              <Check size={10} />
                            ) : null}
                          </span>
                          <span>{s.title}</span>
                        </button>
                      ))}
                    </details>
                  );
                })}
            </details>
          );
        })}
        {!all.length && <p className="muted">No matching skills.</p>}
      </nav>
      <button
        className="sidebar-back text-button"
        onClick={() => go("statistics")}
      >
        <ArrowLeft size={16} /> Statistics overview
      </button>
    </aside>
  );
}
function Notes({
  record,
  save,
}: {
  record?: RecordData;
  save: (notes: string) => Promise<boolean>;
}) {
  const [draft, D] = useState(record?.notes ?? ""),
    [saved, S] = useState(false);
  useEffect(() => {
    if (record?.notes && draft === "") D(record.notes);
  }, [record?.notes]);
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        S(await save(draft));
      }}
    >
      <label>
        Private notes
        <textarea
          value={draft}
          maxLength={12000}
          rows={5}
          onChange={(e) => {
            D(e.target.value);
            S(false);
          }}
        />
      </label>
      <button>Save notes</button>
      {saved && (
        <span className="saved" role="status">
          Saved
        </span>
      )}
    </form>
  );
}
function Lesson({
  skill,
  guide,
  language,
  progress,
  go,
  changeLanguage,
  patch,
}: {
  skill: Skill;
  guide: Guide;
  language: Language;
  progress: Progress;
  go: (route: string) => void;
  changeLanguage: (lang: Language) => void;
  patch: (body: Record<string, unknown>) => Promise<boolean>;
}) {
  const [side, S] = useState(() => window.innerWidth > 900),
    [pending, P] = useState(false);
  const index = skills.indexOf(skill),
    record = progress.records[skill.id],
    parts = guide.lessons[skill.id][language].split(
      /\n(?=\*\*Worked example|##### |\*\*Exam trap|\*\*Quick check)/i,
    );
  const intro = parts.shift() ?? "";
  return (
    <div className={`learning ${side ? "with-sidebar" : ""}`}>
      {side && (
        <Curriculum
          skill={skill}
          progress={progress}
          go={(route) => {
            if (window.innerWidth <= 900) S(false);
            go(route);
          }}
          close={() => S(false)}
        />
      )}
      <main className="lesson">
        <div className="lesson-toolbar">
          <div className="crumb">
            {!side && (
              <button
                className="icon-button"
                aria-label="Open curriculum"
                onClick={() => S(true)}
              >
                <PanelLeft size={19} />
              </button>
            )}
            <button onClick={() => go("core")}>AI Foundation</button>
            <ChevronRight size={13} />
            <button onClick={() => go("statistics")}>Statistics</button>
            <ChevronRight size={13} />
            <span>Learn & Understand</span>
          </div>
          <div className="lesson-actions">
            <div className="switch" aria-label="Lesson language">
              <button
                aria-pressed={language === "en"}
                onClick={() => changeLanguage("en")}
              >
                English
              </button>
              <button
                aria-pressed={language === "hi"}
                onClick={() => changeLanguage("hi")}
              >
                Hinglish
              </button>
            </div>
            <button
              className="icon-button bookmark"
              aria-label={
                record?.bookmarked ? "Remove bookmark" : "Bookmark skill"
              }
              aria-pressed={Boolean(record?.bookmarked)}
              onClick={() => void patch({ bookmarked: !record?.bookmarked })}
            >
              <Bookmark
                size={19}
                fill={record?.bookmarked ? "currentColor" : "none"}
              />
            </button>
          </div>
        </div>
        <header className="lesson-head">
          <div className="lesson-meta">
            <span className="skill-tag">SKILL {skill.id}</span>
            <span>{sectionNames[skill.id[0]]}</span>
            {record?.completed === 1 && (
              <span className="pill active-pill">
                <Check size={13} /> Read
              </span>
            )}
          </div>
          <h1>{skill.title}</h1>
          <div className="lesson-links">
            <a
              href="#interactive-lab"
              onClick={(e) => {
                e.preventDefault();
                document.getElementById("interactive-lab")?.scrollIntoView();
              }}
            >
              <FlaskConical size={15} /> Interactive lab <ArrowDown size={13} />
            </a>
            <a
              href="#study-tools"
              onClick={(e) => {
                e.preventDefault();
                document.getElementById("study-tools")?.scrollIntoView();
              }}
            >
              <SquarePen size={15} /> Study tools
            </a>
          </div>
        </header>
        <article
          className="reading"
          lang={language === "hi" ? "hi-Latn" : "en"}
        >
          <Content body={intro} />
        </article>
        <div id="interactive-lab">
          <SkillLab key={skill.id} id={skill.id} />
        </div>
        {parts.length > 0 && (
          <article
            className="reading"
            lang={language === "hi" ? "hi-Latn" : "en"}
          >
            <Content body={parts.join("\n")} />
          </article>
        )}
        <div className="study-tools" id="study-tools">
          <details>
            <summary>
              <SquarePen size={17} /> Personal notes <ChevronDown size={16} />
            </summary>
            <Notes
              key={skill.id}
              record={record}
              save={(notes) => patch({ notes })}
            />
          </details>
          <details>
            <summary>
              <BookOpen size={17} /> Quick reference and formulas{" "}
              <ChevronDown size={16} />
            </summary>
            <div className="reading">
              <MarkdownBody body={guide.reference[language]} />
            </div>
          </details>
        </div>
        <div className="lesson-bottom">
          <button
            disabled={index === 0}
            onClick={() => go("learn/" + skills[index - 1].id)}
          >
            <ArrowLeft size={16} /> Previous skill
          </button>
          <button
            className="primary"
            disabled={pending}
            onClick={async () => {
              P(true);
              try {
                await patch({ completed: !record?.completed });
              } finally {
                P(false);
              }
            }}
          >
            <Check size={17} />
            {record?.completed ? "Mark as in progress" : "Mark as learned"}
          </button>
          <button
            disabled={index === skills.length - 1}
            onClick={() => go("learn/" + skills[index + 1].id)}
          >
            Next skill <ArrowRight size={16} />
          </button>
        </div>
      </main>
    </div>
  );
}
function currentRoute() {
  return location.hash.slice(1) || "home";
}
function App() {
  const [auth, A] = useState<Auth | null | undefined>(undefined),
    [route, R] = useState(currentRoute),
    [progress, G] = useState(initialProgress),
    [error, E] = useState("");
  const [guide, setGuide] = useState<Guide | null>(null);
  const id = route.startsWith("learn/") ? route.slice(6) : "",
    skill = skills.find((s) => s.id === id);
  function handleError(e: unknown) {
    if (e instanceof ApiError && e.status === 401) {
      A(null);
      G(initialProgress);
    } else E((e as Error).message);
  }
  function go(next: string) {
    if (location.hash !== "#" + next) location.hash = next;
  }
  useEffect(() => {
    const listener = () => {
      R(currentRoute());
      window.scrollTo(0, 0);
    };
    addEventListener("hashchange", listener);
    api<Auth>("me")
      .then(A)
      .catch((e) => {
        A(null);
        if (e.status !== 401) handleError(e);
      });
    return () => removeEventListener("hashchange", listener);
  }, []);
  useEffect(() => {
    if (!auth) return;
    let active = true;
    const result = skill
      ? api<Progress>(
          "progress/" + skill.id,
          "PATCH",
          { visited: true },
          auth.csrf,
        )
      : api<Progress>("progress");
    result
      .then((p) => {
        if (active) G(p);
      })
      .catch((e) => {
        if (active) handleError(e);
      });
    return () => {
      active = false;
    };
  }, [auth?.csrf, skill?.id]);
  useEffect(() => {
    if (!auth || !skill || guide) return;
    let active = true;
    api<Guide>("guide")
      .then((g) => {
        if (active) setGuide(g);
      })
      .catch((e) => {
        if (active) handleError(e);
      });
    return () => {
      active = false;
    };
  }, [auth?.csrf, Boolean(skill), guide]);
  if (auth === undefined)
    return (
      <main className="loading">
        <Brand />
        <p>Opening your study space…</p>
      </main>
    );
  if (!auth)
    return (
      <SignIn
        onLogin={(a) => {
          E("");
          G(initialProgress);
          setGuide(null);
          go("home");
          A(a);
        }}
      />
    );
  const { user, csrf } = auth;
  async function patch(body: Record<string, unknown>) {
    if (!skill) return false;
    try {
      G(await api<Progress>("progress/" + skill.id, "PATCH", body, csrf));
      return true;
    } catch (e) {
      handleError(e);
      return false;
    }
  }
  async function changeLanguage(language: Language) {
    try {
      await api("preferences", "PATCH", { language }, csrf);
      A((old) => (old ? { ...old, user: { ...old.user, language } } : old));
    } catch (e) {
      handleError(e);
    }
  }
  return (
    <>
      <header className="app-header">
        <button
          className="brand-button"
          onClick={() => go("home")}
          aria-label="AI Expert Adda home"
        >
          <Brand />
        </button>
        <nav aria-label="Main navigation">
          <button
            aria-current={route === "home" ? "page" : undefined}
            onClick={() => go("home")}
          >
            Home
          </button>
          <button
            aria-current={
              route === "core" || route === "statistics" || skill
                ? "page"
                : undefined
            }
            onClick={() => go("core")}
          >
            Learn
          </button>
          <button
            aria-current={
              route === "test" || route.startsWith("attempt/")
                ? "page"
                : undefined
            }
            onClick={() => go("test")}
          >
            Tests
          </button>
          <button
            aria-current={route === "progress" ? "page" : undefined}
            onClick={() => go("progress")}
          >
            My progress
          </button>
        </nav>
        <div className="account">
          {user.role === "admin" && (
            <button
              className="icon-button"
              aria-label="Administration"
              onClick={() => go("admin")}
            >
              <Settings2 size={20} />
            </button>
          )}
          <span className="avatar" title={user.display_name}>
            {user.display_name
              .trim()
              .split(/\s+/)
              .slice(0, 2)
              .map((w) => w[0])
              .join("")
              .toUpperCase()}
          </span>
          <button
            className="icon-button"
            aria-label="Log out"
            onClick={async () => {
              try {
                await api("logout", "POST", undefined, csrf);
                A(null);
                G(initialProgress);
                setGuide(null);
                go("home");
              } catch (e) {
                handleError(e);
              }
            }}
          >
            <LogOut size={19} />
          </button>
        </div>
      </header>
      {error && (
        <div className="toast" role="alert">
          {error}
          <button
            className="icon-button"
            aria-label="Dismiss error"
            onClick={() => E("")}
          >
            <X size={16} />
          </button>
        </div>
      )}
      {skill ? (
        guide ? (
          <Lesson
            guide={guide}
            skill={skill}
            language={user.language}
            progress={progress}
            go={go}
            patch={patch}
            changeLanguage={(lang) => void changeLanguage(lang)}
          />
        ) : (
          <main className="page">
            <p>Opening the lesson…</p>
          </main>
        )
      ) : /^attempt\/\d+$/.test(route) ? (
        <main className="page attempt">
          <a href="#test">← Statistics tests</a>
          <Assessment
            api={api}
            key={route}
            csrf={csrf}
            go={go}
            id={Number(route.split("/")[1])}
          />
        </main>
      ) : route === "admin" && user.role === "admin" ? (
        <Admin csrf={csrf} onError={handleError} />
      ) : route === "core" ? (
        <Core go={go} />
      ) : ["statistics", "progress", "test"].includes(route) ? (
        <StatsPage csrf={csrf} tab={route} progress={progress} go={go} />
      ) : (
        <Home user={user} progress={progress} go={go} />
      )}
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
