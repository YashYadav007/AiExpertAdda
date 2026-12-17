import { useId, useState, type ReactNode } from "react";
import { FlaskConical, RefreshCw } from "lucide-react";
import {
  bayes,
  describe,
  distribution,
  hypothesis,
  mean,
  metrics,
  reference,
  regression,
  rSquared,
  se,
  seeded,
  sequence,
  span,
  totalProbability,
  type Point,
} from "./math";

const fmt = (x: number, d = 3) =>
  Number.isFinite(x) ? Number(x.toFixed(d)).toString() : "Undefined";
const pct = (x: number) =>
  Number.isFinite(x) ? `${fmt(x * 100, 2)}%` : "Undefined";
const purple = "#6652cc",
  green = "#27816a",
  orange = "#c16c32";
type Series = {
  points: Point[];
  color?: string;
  kind?: "line" | "dots" | "bars" | "area" | "step";
  name?: string;
};
export function Plot({
  series,
  xLabel,
  yLabel,
  xRange,
  yRange,
  zero = false,
}: {
  series: Series[];
  xLabel: string;
  yLabel: string;
  xRange?: Point;
  yRange?: Point;
  zero?: boolean;
}) {
  const points = series
    .flatMap((s) => s.points)
    .filter((p) => p.every(Number.isFinite));
  const [minX, maxX] = xRange ?? [
    Math.min(...points.map((p) => p[0])),
    Math.max(...points.map((p) => p[0])),
  ];
  const [minY, maxY] = yRange ?? [
    Math.min(0, ...points.map((p) => p[1])),
    Math.max(0, ...points.map((p) => p[1])),
  ];
  const x = (v: number) => 58 + ((v - minX) / (maxX - minX || 1)) * 490;
  const y = (v: number) => 207 - ((v - minY) / (maxY - minY || 1)) * 186;
  const uid = useId();
  return (
    <figure className="plot">
      <svg
        viewBox="0 0 575 255"
        role="img"
        aria-label={`${yLabel} versus ${xLabel}`}
      >
        <defs>
          <clipPath id={uid}>
            <rect x="57" y="20" width="492" height="188" />
          </clipPath>
        </defs>
        {span(minY, maxY, 4).map((v, i) => (
          <g key={i}>
            <line x1="58" x2="548" y1={y(v)} y2={y(v)} stroke="#dedbea" />
            <text x="51" y={y(v) + 4} textAnchor="end">
              {fmt(v, 2)}
            </text>
          </g>
        ))}
        {span(minX, maxX, 5).map((v, i) => (
          <g key={i}>
            <line y1="207" y2="213" x1={x(v)} x2={x(v)} stroke="#aaa2bc" />
            <text x={x(v)} y="230" textAnchor="middle">
              {fmt(v, 2)}
            </text>
          </g>
        ))}
        <line x1="58" y1="21" x2="58" y2="207" stroke="#aaa2bc" />
        <text x="303" y="250" textAnchor="middle">
          {xLabel}
        </text>
        <text transform="translate(13 115) rotate(-90)" textAnchor="middle">
          {yLabel}
        </text>
        <g clipPath={`url(#${uid})`}>
          {zero && (
            <line
              x1="58"
              x2="548"
              y1={y(0)}
              y2={y(0)}
              stroke="#857c98"
              strokeDasharray="5 4"
            />
          )}
          {series.map(
            ({ points: values, color = purple, kind = "line" }, i) => {
              if (!values.length) return null;
              if (kind === "dots")
                return (
                  <g key={i}>
                    {values.map(([a, b], j) => (
                      <circle
                        key={j}
                        cx={x(a)}
                        cy={y(b)}
                        r="4.5"
                        fill={color}
                        fillOpacity=".8"
                      >
                        <title>
                          {fmt(a)}, {fmt(b)}
                        </title>
                      </circle>
                    ))}
                  </g>
                );
              if (kind === "bars")
                return (
                  <g key={i}>
                    {values.map(([a, b], j) => {
                      const w = Math.min(40, 440 / values.length);
                      return (
                        <rect
                          key={j}
                          x={x(a) - w / 2}
                          y={y(b)}
                          width={w}
                          height={Math.max(0, y(0) - y(b))}
                          rx="2"
                          fill={color}
                        >
                          <title>
                            {fmt(a)}, {fmt(b)}
                          </title>
                        </rect>
                      );
                    })}
                  </g>
                );
              const path = values
                .map(([a, b], j) =>
                  j === 0
                    ? `M${x(a)},${y(b)}`
                    : kind === "step"
                      ? `H${x(a)} V${y(b)}`
                      : `L${x(a)},${y(b)}`,
                )
                .join(" ");
              return (
                <path
                  key={i}
                  d={
                    kind === "area"
                      ? `${path} L${x(values.at(-1)![0])},${y(0)} L${x(values[0][0])},${y(0)} Z`
                      : path
                  }
                  fill={kind === "area" ? color : "none"}
                  stroke={kind === "area" ? "none" : color}
                  strokeWidth="2.5"
                />
              );
            },
          )}
        </g>
      </svg>
      {series.some((s) => s.name) && (
        <figcaption>
          {series
            .filter((s) => s.name)
            .map((s) => (
              <span key={s.name}>
                <i style={{ background: s.color ?? purple }} />
                {s.name}
              </span>
            ))}
        </figcaption>
      )}
    </figure>
  );
}
function Slider({
  label,
  value,
  onChange,
  min = 0,
  max = 100,
  step = 1,
  suffix = "",
}: {
  label: string;
  value: number;
  onChange: (n: number) => void;
  min?: number;
  max?: number;
  step?: number;
  suffix?: string;
}) {
  return (
    <label className="slider">
      <span>
        {label}
        <output>
          {value}
          {suffix}
        </output>
      </span>
      <input
        type="range"
        aria-label={label}
        value={value}
        min={min}
        max={max}
        step={step}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </label>
  );
}
function Select({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: string[];
  onChange: (s: string) => void;
}) {
  return (
    <label className="select">
      <span>{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)}>
        {options.map((s) => (
          <option key={s}>{s}</option>
        ))}
      </select>
    </label>
  );
}
function Stats({ values }: { values: Record<string, ReactNode> }) {
  return (
    <dl className="lab-stats">
      {Object.entries(values).map(([k, v]) => (
        <div key={k}>
          <dt>{k}</dt>
          <dd>{v}</dd>
        </div>
      ))}
    </dl>
  );
}
function Lab({
  name,
  description,
  children,
}: {
  name: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <section className="lab">
      <div className="lab-head">
        <div className="lab-icon">
          <FlaskConical size={20} />
        </div>
        <div>
          <span className="eyebrow">INTERACTIVE LAB</span>
          <h2>{name}</h2>
        </div>
      </div>
      <p className="lab-intro">{description}</p>
      {children}
    </section>
  );
}
function Venn({ conditional }: { conditional: boolean }) {
  const [a, setA] = useState(conditional ? 50 : 40),
    [b, setB] = useState(conditional ? 40 : 30);
  const [raw, setBoth] = useState(conditional ? 30 : 10),
    [op, setOp] = useState("Union");
  const low = Math.max(0, a + b - 100),
    high = Math.min(a, b),
    both = Math.min(high, Math.max(low, raw));
  const id = useId();
  const active = conditional ? "Condition B" : op;
  return (
    <Lab
      name={conditional ? "The smaller sample space" : "Set operations"}
      description="Edit the event counts in a population of 100. The shaded regions identify the events used in the calculation. Circle areas are schematic."
    >
      <div className="lab-layout">
        <div className="controls">
          <Slider label="Count in A" value={a} onChange={setA} />
          <Slider
            label="Count in B"
            value={b}
            onChange={setB}
            min={conditional ? 1 : 0}
          />
          <Slider
            label="Count in both"
            value={both}
            min={low}
            max={high}
            onChange={setBoth}
          />
          {!conditional && (
            <Select
              label="Operation"
              value={op}
              options={["Union", "Intersection", "Complement of A"]}
              onChange={setOp}
            />
          )}
        </div>
        <svg
          viewBox="0 0 365 218"
          className="venn"
          role="img"
          aria-label={`Venn diagram highlighting ${active}`}
        >
          <defs>
            <clipPath id={id}>
              <circle cx="132" cy="107" r="66" />
            </clipPath>
            <mask id={id + "m"}>
              <rect width="365" height="218" fill="white" />
              <circle cx="132" cy="107" r="66" fill="black" />
            </mask>
          </defs>
          <rect x="8" y="12" width="349" height="192" rx="12" fill="#f5f2fb" />
          {active === "Complement of A" && (
            <rect
              x="8"
              y="12"
              width="349"
              height="192"
              rx="12"
              fill="#dcd4fa"
              mask={`url(#${id}m)`}
            />
          )}
          <circle
            cx="132"
            cy="107"
            r="66"
            fill={active === "Union" ? "#dcd4fa" : "none"}
            stroke={purple}
          />
          <circle
            cx="224"
            cy="107"
            r="66"
            fill={active === "Union" || conditional ? "#dcd4fa" : "none"}
            stroke={purple}
          />
          <circle
            cx="224"
            cy="107"
            r="66"
            fill={
              active === "Intersection" || conditional || active === "Union"
                ? "#a99ae6"
                : "none"
            }
            clipPath={`url(#${id})`}
          />
          <text x="102" y="74">
            A
          </text>
          <text x="249" y="74">
            B
          </text>
          <text x="108" y="115">
            {a - both}
          </text>
          <text x="178" y="115">
            {both}
          </text>
          <text x="247" y="115">
            {b - both}
          </text>
          <text x="321" y="186">
            {100 - a - b + both}
          </text>
        </svg>
      </div>
      <Stats
        values={
          conditional
            ? {
                "P(A ∩ B)": pct(both / 100),
                "P(B)": pct(b / 100),
                "P(A given B)": pct(both / b),
              }
            : {
                "P(A ∪ B)": pct((a + b - both) / 100),
                "P(A ∩ B)": pct(both / 100),
                "P(Aᶜ)": pct(1 - a / 100),
              }
        }
      />
    </Lab>
  );
}
function Bayes() {
  const [p, P] = useState(1),
    [s, S] = useState(95),
    [c, C] = useState(90);
  const { tp, fp, posterior } = bayes(p / 100, s / 100, c / 100);
  return (
    <Lab
      name="The base-rate effect"
      description="Among all flagged products, what fraction are truly defective? Counts are expected values per 10,000 products."
    >
      <div className="lab-layout">
        <div className="controls">
          <Slider label="Prevalence" value={p} onChange={P} suffix="%" />
          <Slider label="Sensitivity" value={s} onChange={S} suffix="%" />
          <Slider label="Specificity" value={c} onChange={C} suffix="%" />
        </div>
        <div className="bayes-chart">
          <strong>Composition of positive flags</strong>
          <div
            className="stack"
            aria-label={`${pct(posterior)} true positives`}
          >
            <i
              style={{
                width: `${Number.isFinite(posterior) ? posterior * 100 : 0}%`,
              }}
            />
            <b style={{ flex: Number.isFinite(posterior) ? 1 : 0 }} />
          </div>
          <div className="chart-key">
            <span>● True positives</span>
            <span>● False positives</span>
          </div>
        </div>
      </div>
      <Stats
        values={{
          "Posterior P(defect | flag)": pct(posterior),
          "True positives": fmt(tp * 10000, 1),
          "False positives": fmt(fp * 10000, 1),
        }}
      />
    </Lab>
  );
}
function Independence() {
  const [g, G] = useState(4),
    [y, Y] = useState(6);
  const first = g / (g + y),
    without = (g - 1) / (g + y - 1);
  return (
    <Lab
      name="Draw twice from the bag"
      description="Replacing the first green ball restores the original probability for the second draw. Compare both experiments."
    >
      <div className="controls two">
        <Slider label="Green balls" min={1} max={20} value={g} onChange={G} />
        <Slider label="Yellow balls" min={1} max={20} value={y} onChange={Y} />
      </div>
      <div
        className="ball-bag"
        aria-label={`${g} green balls and ${y} yellow balls`}
      >
        {sequence(g + y).map((i) => (
          <i key={i} style={{ background: i < g ? green : "#e1ac54" }} />
        ))}
      </div>
      <table>
        <thead>
          <tr>
            <th>Experiment</th>
            <th>P(second green | first green)</th>
            <th>P(two greens)</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>With replacement</td>
            <td>{pct(first)}</td>
            <td>{pct(first ** 2)}</td>
          </tr>
          <tr>
            <td>Without replacement</td>
            <td>{pct(without)}</td>
            <td>{pct(first * without)}</td>
          </tr>
        </tbody>
      </table>
    </Lab>
  );
}
function Distributions({ initial }: { initial: string }) {
  const [kind, K] = useState(initial),
    [mode, M] = useState("Mass / density"),
    [n, N] = useState(4),
    [p, P] = useState(50),
    [position, T] = useState(50);
  const d = distribution(kind, p / 100, n),
    probe = d.discrete
      ? Math.round((d.max * position) / 100)
      : d.min + ((d.max - d.min) * position) / 100;
  const isCdf = mode === "CDF";
  const end = d.discrete
    ? d.max + 0.6
    : d.max + (kind === "Uniform" ? n * 0.12 : 0);
  const start = d.discrete ? -0.6 : d.min - (kind === "Uniform" ? n * 0.12 : 0);
  const xs = d.discrete
    ? isCdf
      ? [start, ...sequence(d.max + 1), end]
      : sequence(d.max + 1)
    : kind === "Uniform" && !isCdf
      ? [start, -0.000001, 0, n, n + 0.000001, end]
      : span(start, end);
  const series: Series = {
    points: xs.map((x) => [x, isCdf ? d.cdf(x) : d.pdf(x)]),
    kind: isCdf && d.discrete ? "step" : d.discrete && !isCdf ? "bars" : "line",
  };
  const label = isCdf
    ? "Cumulative probability"
    : d.discrete
      ? "Probability mass"
      : "Probability density";
  return (
    <Lab
      name="Distribution explorer"
      description="Compare point mass, continuous density and cumulative probability. A continuous density can exceed 1 while the full area remains 1."
    >
      <div className="lab-layout">
        <div className="controls">
          <Select
            label="Distribution"
            value={kind}
            options={["Normal", "Bernoulli", "Binomial", "Poisson", "Uniform"]}
            onChange={K}
          />
          <Select
            label="Vertical axis"
            value={mode}
            options={["Mass / density", "CDF"]}
            onChange={M}
          />
          {["Binomial", "Bernoulli"].includes(kind) && (
            <Slider
              label="Success probability"
              value={p}
              onChange={P}
              suffix="%"
            />
          )}
          {kind !== "Bernoulli" && (
            <Slider
              label={
                {
                  Normal: "Standard deviation (mean 0)",
                  Binomial: "Trials",
                  Poisson: "Expected event count",
                  Uniform: "Upper bound (lower bound 0)",
                }[kind]!
              }
              min={1}
              max={20}
              value={n}
              onChange={N}
            />
          )}
          <Slider
            label="Probe position along x-axis"
            value={position}
            onChange={T}
            suffix="%"
          />
        </div>
        <Plot
          series={[
            series,
            {
              kind: "dots",
              points: [[probe, isCdf ? d.cdf(probe) : d.pdf(probe)]],
              color: orange,
            },
          ]}
          xLabel="Outcome x"
          yLabel={label}
          xRange={[start, end]}
          yRange={isCdf ? [0, 1] : undefined}
        />
      </div>
      <Stats
        values={{
          "Outcome x": fmt(probe),
          [d.discrete ? "P(X = x)" : "Density at x"]: fmt(d.pdf(probe), 4),
          "P(X ≤ x)": pct(d.cdf(probe)),
        }}
      />
    </Lab>
  );
}
function Tree() {
  const [a, A] = useState(40),
    [raw, B] = useState(35),
    [r, R] = useState([2, 3, 5]);
  const b = Math.min(raw, 100 - a),
    shares = [a, b, 100 - a - b];
  const total = totalProbability(
    shares.map((v) => v / 100),
    r.map((v) => v / 100),
  );
  return (
    <Lab
      name="Build the probability tree"
      description="Production shares partition all items. Multiply along each branch, then add the defective branches."
    >
      <div className="controls two">
        <Slider label="Machine A share" value={a} onChange={A} suffix="%" />
        <Slider
          label="Machine B share"
          value={b}
          max={100 - a}
          onChange={B}
          suffix="%"
        />
        {r.map((v, i) => (
          <Slider
            key={i}
            label={`Machine ${"ABC"[i]} defect rate`}
            value={v}
            onChange={(n) => R(r.map((x, j) => (j === i ? n : x)))}
            suffix="%"
          />
        ))}
      </div>
      <svg
        viewBox="0 0 480 230"
        className="tree"
        role="img"
        aria-label="Probability tree from item to machine to defect outcome"
      >
        <text x="14" y="116">
          Item
        </text>
        {r.map((v, i) => {
          const y = 44 + i * 71;
          return (
            <g key={i}>
              <path
                d={`M45 111 L170 ${y} M265 ${y} L347 ${y - 13} M265 ${y} L347 ${y + 15}`}
                fill="none"
                stroke="#b1a8cd"
              />
              <rect
                x="170"
                y={y - 15}
                width="95"
                height="30"
                rx="7"
                fill="#e9e4f8"
              />
              <text x="182" y={y + 5}>
                {"ABC"[i]} · {shares[i]}%
              </text>
              <text x="353" y={y - 9}>
                Defect · {v}%
              </text>
              <text x="353" y={y + 19}>
                Clear · {100 - v}%
              </text>
            </g>
          );
        })}
      </svg>
      <Stats
        values={{
          "Total P(defect)": pct(total),
          "Path A": pct((a * r[0]) / 10000),
          "Path B": pct((b * r[1]) / 10000),
          "Path C": pct((shares[2] * r[2]) / 10000),
        }}
      />
    </Lab>
  );
}
function Descriptive() {
  const [text, T] = useState("2, 4, 4, 6, 9"),
    [extra, E] = useState(false),
    [basis, B] = useState("Sample (n − 1)");
  const a = text.trim()
    ? text
        .trim()
        .split(/[ ,;\s]+/)
        .map(Number)
    : [];
  const valid =
    a.length > 0 &&
    a.length <= 100 &&
    a.every((x) => Number.isFinite(x) && Math.abs(x) <= 1e9);
  const data = extra ? [...a, 100] : a,
    d = describe(data, basis.startsWith("Sample"));
  return (
    <Lab
      name="Center, spread and an outlier"
      description="Start with the guide’s five scores. Add an extreme score and compare the movement of the mean and median."
    >
      <div className="controls two">
        <label>
          Scores
          <input
            value={text}
            maxLength={1000}
            onChange={(e) => T(e.target.value)}
          />
        </label>
        <Select
          label="Variance denominator"
          value={basis}
          options={["Sample (n − 1)", "Population (n)"]}
          onChange={B}
        />
      </div>
      <label className="check">
        <input
          type="checkbox"
          checked={extra}
          onChange={(e) => E(e.target.checked)}
        />{" "}
        Include score 100
      </label>
      {valid ? (
        <>
          <Plot
            series={[{ points: data.map((v, i) => [i + 1, v]), kind: "dots" }]}
            xLabel="Observation index"
            yLabel="Score"
          />
          <Stats
            values={{
              Mean: fmt(d.mean),
              Median: fmt(d.median),
              Variance: fmt(d.variance),
              "Standard deviation": fmt(d.sd),
            }}
          />
        </>
      ) : (
        <p role="status">
          Enter 1–100 finite numbers separated by commas or spaces.
        </p>
      )}
    </Lab>
  );
}
function Association() {
  const [mode, M] = useState("Linear"),
    [s, S] = useState(2),
    [noise, N] = useState(0);
  const rng = seeded(82);
  const points: Point[] = [-2, -1, 0, 1, 2].map((x) => [
    x,
    s * (mode === "Linear" ? x : x * x) + noise * (rng() - 0.5),
  ]);
  const r = regression(points);
  return (
    <Lab
      name="Linear association and units"
      description="Rescale the response, add noise, or switch to a symmetric nonlinear relationship. Observe how sample covariance and Pearson r respond."
    >
      <div className="lab-layout">
        <div className="controls">
          <Select
            label="Relationship"
            value={mode}
            options={["Linear", "Quadratic"]}
            onChange={M}
          />
          <Slider
            label="Y multiplier"
            min={-4}
            max={4}
            value={s}
            onChange={S}
          />
          <Slider label="Noise amplitude" max={15} value={noise} onChange={N} />
        </div>
        <Plot
          series={[{ points, kind: "dots" }]}
          xLabel="Predictor X"
          yLabel="Response Y"
        />
      </div>
      <Stats
        values={{ "Sample covariance": fmt(r.cov), "Pearson r": fmt(r.r) }}
      />
    </Lab>
  );
}
function Sampling() {
  const [method, M] = useState("Simple random"),
    [seed, S] = useState(1);
  const population = sequence(80),
    rng = seeded(seed);
  const shuffle = (list: number[]) => {
    const result = [...list];
    for (let i = result.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [result[i], result[j]] = [result[j], result[i]];
    }
    return result;
  };
  const groups = sequence(8).map((g) => population.slice(g * 10, g * 10 + 10));
  const start = Math.floor(rng() * 5);
  const selection =
    method === "Stratified"
      ? groups.flatMap((g) => shuffle(g).slice(0, 2))
      : method === "Cluster"
        ? shuffle(sequence(8))
            .slice(0, 2)
            .flatMap((i) => groups[i])
        : method === "Systematic"
          ? population.filter((i) => i % 5 === start)
          : method === "Convenience"
            ? population.slice(0, 16)
            : method === "Purposive"
              ? population.slice(-16)
              : shuffle(population).slice(0, 16);
  const score = (i: number) => 36 + Math.floor(i / 10) * 6 + (i % 10) * 2;
  return (
    <Lab
      name="Sample the population"
      description="Each row is a group of ten. Dark cells are selected. Compare a probability sample with selections that favor the first or last rows."
    >
      <div className="controls inline">
        <Select
          label="Selection method"
          value={method}
          onChange={M}
          options={[
            "Simple random",
            "Stratified",
            "Cluster",
            "Systematic",
            "Convenience",
            "Purposive",
          ]}
        />
        <button onClick={() => S(seed + 1)}>
          <RefreshCw size={15} /> Draw again
        </button>
      </div>
      <div
        className="population"
        aria-label={`${selection.length} selected of 80`}
      >
        {population.map((i) => (
          <span
            className={selection.includes(i) ? "selected" : ""}
            key={i}
            title={`Group ${Math.floor(i / 10) + 1}, score ${score(i)}`}
          >
            {score(i)}
          </span>
        ))}
      </div>
      <Stats
        values={{
          "Selected units": selection.length,
          "Population mean": fmt(mean(population.map(score))),
          "Sample mean": fmt(mean(selection.map(score))),
          Draw: seed,
        }}
      />
    </Lab>
  );
}
function SamplingMean({ simulate }: { simulate: boolean }) {
  const [n, N] = useState(simulate ? 10 : 100),
    [sd, S] = useState(simulate ? 1 : 20),
    [seed, Q] = useState(52);
  const rng = seeded(seed),
    sigma = se(sd, n),
    center = simulate ? sd : 100;
  const means = simulate
    ? sequence(1000).map(() =>
        mean(sequence(n).map(() => -sd * Math.log(rng()))),
      )
    : [];
  const lo = simulate ? Math.min(...means) : center - 4 * sd,
    hi = simulate ? Math.max(...means) : center + 4 * sd;
  const bins = sequence(22).map(() => 0);
  if (simulate)
    means.forEach(
      (v) => bins[Math.min(21, Math.floor(((v - lo) / (hi - lo)) * 22))]++,
    );
  const normal = reference("Z", 0);
  return (
    <Lab
      name={
        simulate
          ? "Build a sampling distribution"
          : "Sample size and standard error"
      }
      description={
        simulate
          ? "Each of 1,000 runs draws independent observations from a right-skewed exponential population and records the sample mean."
          : "Compare the standard error at the selected sample size with the result from quadrupling the sample size."
      }
    >
      <div className="controls two">
        <Slider
          label="Sample size n"
          value={n}
          min={1}
          max={simulate ? 100 : 400}
          onChange={N}
        />
        <Slider
          label="Population standard deviation"
          value={sd}
          min={1}
          max={40}
          onChange={S}
        />
      </div>
      {simulate ? (
        <>
          <button onClick={() => Q(seed + 1)}>
            <RefreshCw size={15} /> Repeat simulation
          </button>
          <Plot
            series={[
              {
                points: bins.map((v, i) => [
                  lo + ((i + 0.5) * (hi - lo)) / 22,
                  v,
                ]),
                kind: "bars",
              },
            ]}
            xLabel="Sample mean"
            yLabel="Number of runs"
          />
        </>
      ) : (
        <Plot
          series={[
            {
              points: span(-4, 4).map((z) => [
                center + z * sigma,
                normal.pdf(z) / sigma,
              ]),
              name: `n = ${n}`,
            },
            {
              points: span(-4, 4).map((z) => [
                center + (z * sigma) / 2,
                normal.pdf(z) / (sigma / 2),
              ]),
              color: green,
              name: `n = ${4 * n}`,
            },
          ]}
          xLabel="Sample mean"
          yLabel="Density"
          xRange={[center - 4 * sigma, center + 4 * sigma]}
        />
      )}
      <Stats
        values={{
          "Expected mean": fmt(center),
          "Theoretical SE": fmt(sigma),
          ...(simulate
            ? { "Observed SD of means": fmt(describe(means, true).sd) }
            : {
                "SE at 4n": fmt(sigma / 2),
                "95% CI half-width": fmt(1.96 * sigma),
              }),
        }}
      />
    </Lab>
  );
}
function Tests({ families }: { families: boolean }) {
  const [family, F] = useState("Z"),
    [rawTail, T] = useState("Two-sided"),
    [alpha, A] = useState(5),
    [rawObserved, O] = useState(2),
    [df, D] = useState(5);
  const chi = family === "Chi-square",
    tail = chi ? "Right" : rawTail,
    observed = chi ? Math.max(0, rawObserved) : rawObserved;
  const { dist, low, high, p } = hypothesis(
    family,
    df,
    alpha / 100,
    observed,
    tail,
  );
  const start = chi ? 0 : Math.min(-5, Number.isFinite(low) ? low - 0.5 : 0),
    end = Math.max(
      chi ? dist.inv(0.999) : 5,
      Number.isFinite(high) ? high + 0.5 : 0,
      observed + 0.5,
    );
  const curve = (a: number, b: number): Point[] =>
    span(a, b).map((x) => [x, dist.pdf(x)]);
  const series: Series[] = [
    { points: curve(start, end), name: "Null distribution" },
  ];
  if (low > start)
    series.unshift({
      points: curve(start, low),
      color: "#e6b694",
      kind: "area",
      name: "Rejection region",
    });
  if (high < end)
    series.unshift({
      points: curve(high, end),
      color: "#e6b694",
      kind: "area",
      name: low > start ? undefined : "Rejection region",
    });
  series.push({
    points: [
      [observed, 0],
      [observed, dist.pdf(observed)],
    ],
    color: green,
    name: "Observed statistic",
  });
  return (
    <Lab
      name="Under the null hypothesis"
      description="Set the direction before reading the result. Shaded tails contain the rejection region at the selected significance level."
    >
      <div className="lab-layout">
        <div className="controls">
          {families && (
            <Select
              label="Reference distribution"
              value={family}
              onChange={F}
              options={["Z", "Student t", "Chi-square"]}
            />
          )}
          {!chi && (
            <Select
              label="Alternative"
              value={tail}
              onChange={T}
              options={["Two-sided", "Left", "Right"]}
            />
          )}
          <Slider
            label="Significance level α"
            value={alpha}
            min={1}
            max={20}
            onChange={A}
            suffix="%"
          />
          <Slider
            label="Observed statistic"
            value={observed}
            min={chi ? 0 : -5}
            max={chi ? 40 : 5}
            step={0.1}
            onChange={O}
          />
          {family !== "Z" && (
            <Slider
              label="Degrees of freedom"
              value={df}
              min={chi ? 2 : 1}
              max={30}
              onChange={D}
            />
          )}
        </div>
        <Plot series={series} xLabel="Test statistic" yLabel="Null density" />
      </div>
      <Stats
        values={{
          "p-value": p < 0.0001 ? "<0.0001" : fmt(p, 4),
          "Critical values": [low, high]
            .filter(Number.isFinite)
            .map((v) => fmt(v))
            .join(" / "),
          Decision: p <= alpha / 100 ? "Reject H₀" : "Fail to reject H₀",
        }}
      />
    </Lab>
  );
}
function Power() {
  const [alpha, A] = useState(5),
    [effect, E] = useState(0.5),
    [n, N] = useState(25);
  const dist = reference("Z", 0),
    crit = dist.inv(1 - alpha / 100),
    shift = effect * Math.sqrt(n),
    beta = dist.cdf(crit - shift);
  const right = Math.max(4, shift + 4),
    curve = (a: number, b: number, mu: number): Point[] =>
      span(a, b).map((x) => [x, dist.pdf(x - mu)]);
  return (
    <Lab
      name="Type I error, Type II error and power"
      description="A right-sided Z test with known population SD. The effect size is the true mean shift in population standard deviations."
    >
      <div className="controls three">
        <Slider
          label="Significance level α"
          value={alpha}
          min={1}
          max={20}
          onChange={A}
          suffix="%"
        />
        <Slider
          label="True effect size"
          value={effect}
          min={0.05}
          max={1.2}
          step={0.05}
          onChange={E}
        />
        <Slider label="Sample size" value={n} min={2} max={100} onChange={N} />
      </div>
      <Plot
        xLabel="Standardized test statistic"
        yLabel="Density"
        series={[
          {
            points: curve(crit, right, 0),
            kind: "area",
            color: "#bcadf3",
            name: "Type I area α",
          },
          {
            points: curve(-4, crit, shift),
            kind: "area",
            color: "#b8e0ce",
            name: "Type II area β",
          },
          { points: curve(-4, right, 0), name: "Null" },
          {
            points: curve(-4, right, shift),
            color: green,
            name: "Specified alternative",
          },
        ]}
      />
      <Stats
        values={{
          α: pct(alpha / 100),
          β: pct(beta),
          Power: pct(1 - beta),
          "Critical Z": fmt(crit),
        }}
      />
    </Lab>
  );
}
function Fit() {
  const [mode, M] = useState("Guide prediction"),
    [v, V] = useState(8);
  const actual = [2, 4, 6],
    points: Point[] = actual.map((y, i) => [i + 1, y]),
    fit = regression(points);
  const predictions =
    mode === "Fitted OLS"
      ? points.map(([x]) => fit.predict(x))
      : mode === "Guide prediction"
        ? [3, 4, 5]
        : [v, v, v];
  return (
    <Lab
      name="Fit, residuals and negative R²"
      description="The line gives the predictions. Orange segments show the difference between each observation and its prediction. The mean baseline predicts 4."
    >
      <div className="controls two">
        <Select
          label="Prediction rule"
          value={mode}
          onChange={M}
          options={["Guide prediction", "Fitted OLS", "Constant prediction"]}
        />
        {mode === "Constant prediction" && (
          <Slider label="Constant" min={0} max={10} value={v} onChange={V} />
        )}
      </div>
      <Plot
        xLabel="Observation x"
        yLabel="Target y"
        yRange={[0, 10]}
        xRange={[0.75, 3.25]}
        series={[
          {
            points: [
              [1, 4],
              [3, 4],
            ],
            color: green,
            name: "Mean baseline",
          },
          { points: predictions.map((y, i) => [i + 1, y]), name: "Prediction" },
          ...actual.map((y, i) => ({
            points: [
              [i + 1, y],
              [i + 1, predictions[i]],
            ] as Point[],
            color: orange,
            name: i === 0 ? "Residual" : undefined,
          })),
          { points, kind: "dots", name: "Actual values" },
        ]}
      />
      <Stats
        values={{
          "R²": fmt(rSquared(actual, predictions)),
          "Squared error": fmt(
            actual.reduce((s, y, i) => s + (y - predictions[i]) ** 2, 0),
          ),
          "Mean-baseline squared error": 8,
        }}
      />
    </Lab>
  );
}
function Confusion() {
  const [counts, C] = useState([16, 4, 4, 76]);
  return (
    <Lab
      name="Build a confusion matrix"
      description="Edit the four counts. Metrics with a zero denominator are undefined."
    >
      <table className="matrix">
        <thead>
          <tr>
            <th>Actual ↓ / Predicted →</th>
            <th>Positive</th>
            <th>Negative</th>
          </tr>
        </thead>
        <tbody>
          {["Positive", "Negative"].map((name, i) => (
            <tr key={name}>
              <th>{name}</th>
              {counts.slice(i * 2, i * 2 + 2).map((n, j) => {
                const k = i * 2 + j,
                  key = ["TP", "FN", "FP", "TN"][k];
                return (
                  <td key={key}>
                    <label>
                      {key}
                      <input
                        type="number"
                        min="0"
                        max="1000000"
                        value={n}
                        onChange={(e) =>
                          C(
                            counts.map((c, m) =>
                              m === k
                                ? Math.max(
                                    0,
                                    Math.min(
                                      1e6,
                                      Math.floor(Number(e.target.value)),
                                    ),
                                  )
                                : c,
                            ),
                          )
                        }
                      />
                    </label>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
      <Stats
        values={Object.fromEntries(
          Object.entries(
            metrics(counts[0], counts[1], counts[2], counts[3]),
          ).map(([k, v]) => [k, pct(v)]),
        )}
      />
    </Lab>
  );
}
const thresholdProfiles = [
  { score: 0.9, tp: 50, fp: 10 },
  { score: 0.65, tp: 30, fp: 30 },
  { score: 0.35, tp: 15, fp: 140 },
  { score: 0.1, tp: 5, fp: 720 },
];
function thresholdCounts(threshold: number) {
  const active = thresholdProfiles.filter((v) => v.score >= threshold);
  const tp = active.reduce((s, v) => s + v.tp, 0),
    fp = active.reduce((s, v) => s + v.fp, 0);
  return {
    tp,
    fp,
    fn: 100 - tp,
    tn: 900 - fp,
    m: metrics(tp, 100 - tp, fp, 900 - fp),
  };
}
function Threshold() {
  const [threshold, T] = useState(50),
    [fnCost, F] = useState(10),
    [fpCost, P] = useState(1);
  const current = thresholdCounts(threshold / 100),
    m = current.m;
  const runs = [1, ...thresholdProfiles.map((p) => p.score)].map(
    thresholdCounts,
  );
  const roc: Point[] = runs.map(({ m }) => [m.FPR, m.Recall]);
  const pr: Point[] = runs
    .filter(({ m }) => Number.isFinite(m.Precision))
    .map(({ m }) => [m.Recall, m.Precision]);
  const auc = roc
    .slice(1)
    .reduce((s, [x, y], i) => s + ((x - roc[i][0]) * (y + roc[i][1])) / 2, 0);
  const ap = pr.reduce(
    (s, [x, y], i) => s + (x - (pr[i - 1]?.[0] ?? 0)) * y,
    0,
  );
  return (
    <Lab
      name="Move the classification threshold"
      description="Four score bands reproduce the guide’s 1,000-item example at thresholds 0.8, 0.5 and 0.2. A score equal to the cutoff counts as positive."
    >
      <div className="controls three">
        <Slider label="Threshold" value={threshold} onChange={T} suffix="%" />
        <Slider
          label="Cost per missed positive"
          value={fnCost}
          max={25}
          onChange={F}
        />
        <Slider
          label="Cost per false alarm"
          value={fpCost}
          max={25}
          onChange={P}
        />
      </div>
      <div className="paired-plots">
        <Plot
          xLabel="False positive rate"
          yLabel="True positive rate"
          xRange={[0, 1]}
          yRange={[0, 1]}
          series={[
            {
              points: [
                [0, 0],
                [1, 1],
              ],
              color: "#a9a3b3",
            },
            { points: roc },
            { points: [[m.FPR, m.Recall]], kind: "dots", color: orange },
          ]}
        />
        <Plot
          xLabel="Recall"
          yLabel="Precision"
          xRange={[0, 1]}
          yRange={[0, 1]}
          series={[
            { points: pr },
            {
              points: Number.isFinite(m.Precision)
                ? [[m.Recall, m.Precision]]
                : [],
              kind: "dots",
              color: orange,
            },
          ]}
        />
      </div>
      <Stats
        values={{
          TP: current.tp,
          FP: current.fp,
          FN: current.fn,
          TN: current.tn,
          Precision: pct(m.Precision),
          Recall: pct(m.Recall),
          "ROC-AUC": fmt(auc),
          "Average precision": fmt(ap),
          "Total cost": current.fn * fnCost + current.fp * fpCost,
        }}
      />
    </Lab>
  );
}
function Diagnostics() {
  const [pattern, P] = useState("Random cloud"),
    [view, V] = useState("Residuals vs fitted"),
    [mode, M] = useState("Influential point"),
    [include, I] = useState(true);
  const rng = seeded(7);
  const base: Point[] = sequence(24).map((i) => {
    const x = i / 2,
      e = 2 * (rng() - 0.5);
    const error =
      pattern === "Curve"
        ? e + 0.22 * (x - 5.75) ** 2
        : pattern === "Funnel"
          ? e * (0.2 + x)
          : pattern === "Time dependence"
            ? e + 2 * Math.sin(i / 3)
            : e;
    return [x, 2 + x + error];
  });
  const fit = regression(base),
    residuals = base.map(([x, y]) => y - fit.predict(x));
  const norm = reference("Z", 0);
  const diagnostic: Point[] =
    view === "Normal Q–Q"
      ? [...residuals]
          .sort((a, b) => a - b)
          .map((e, i) => [norm.inv((i + 0.5) / base.length), e])
      : base.map(([x], i) => [
          view === "Residuals vs fitted" ? fit.predict(x) : i + 1,
          residuals[i],
        ]);
  const xp = mode === "Response outlier" ? 5.8 : 18,
    yp = fit.predict(xp) + (mode === "High leverage on trend" ? 0 : 9);
  const combined: Point[] = [...base, [xp, yp]],
    withPoint = regression(combined);
  const chosen = include ? withPoint : fit;
  const mse =
    combined.reduce((sum, [x, y]) => sum + (y - withPoint.predict(x)) ** 2, 0) /
    (combined.length - 2);
  const h = withPoint.leverage(xp),
    e = yp - withPoint.predict(xp),
    cook = ((e ** 2 / (2 * mse)) * h) / (1 - h) ** 2;
  return (
    <>
      <Lab
        name="Read the residuals"
        description="Fit an ordinary least-squares line to reproducible data. Change the error pattern and switch diagnostic views."
      >
        <div className="controls two">
          <Select
            label="Data pattern"
            value={pattern}
            options={["Random cloud", "Curve", "Funnel", "Time dependence"]}
            onChange={P}
          />
          <Select
            label="Diagnostic view"
            value={view}
            options={[
              "Residuals vs fitted",
              "Normal Q–Q",
              "Residuals vs order",
            ]}
            onChange={V}
          />
        </div>
        <Plot
          xLabel={
            view === "Normal Q–Q"
              ? "Theoretical normal quantile"
              : view === "Residuals vs fitted"
                ? "Fitted value"
                : "Observation order"
          }
          yLabel="Residual"
          zero={view !== "Normal Q–Q"}
          series={[{ points: diagnostic, kind: "dots" }]}
        />
        <Stats
          values={{
            "Mean residual": fmt(mean(residuals)),
            RMSE: fmt(Math.sqrt(mean(residuals.map((e) => e ** 2)))),
          }}
        />
      </Lab>
      <Lab
        name="Outlier, leverage or influence?"
        description="The orange point is the candidate observation. Toggle its inclusion to see how much the regression line changes. The statistics describe the candidate in the fit that includes it."
      >
        <div className="controls inline">
          <Select
            label="Candidate point"
            value={mode}
            options={[
              "Response outlier",
              "High leverage on trend",
              "Influential point",
            ]}
            onChange={M}
          />
          <label className="check">
            <input
              type="checkbox"
              checked={include}
              onChange={(e) => I(e.target.checked)}
            />{" "}
            Include in fitted line
          </label>
        </div>
        <Plot
          xLabel="Predictor x"
          yLabel="Response y"
          series={[
            {
              points: [
                [0, chosen.predict(0)],
                [xp > 12 ? xp : 11.5, chosen.predict(xp > 12 ? xp : 11.5)],
              ],
              name: "Fitted line",
            },
            { points: base, kind: "dots" },
            {
              points: [[xp, yp]],
              kind: "dots",
              color: orange,
              name: "Candidate observation",
            },
          ]}
        />
        <Stats
          values={{
            Leverage: fmt(h),
            "Candidate residual": fmt(e),
            "Cook’s distance": fmt(cook),
            "Slope change": fmt(withPoint.slope - fit.slope),
          }}
        />
      </Lab>
    </>
  );
}
export function SkillLab({ id }: { id: string }) {
  switch (id) {
    case "1.1.1":
      return <Venn conditional />;
    case "1.1.2":
      return <Bayes />;
    case "1.1.3":
      return <Independence />;
    case "1.2.1":
      return <Distributions initial="Bernoulli" />;
    case "1.2.2":
      return <Distributions initial="Normal" />;
    case "1.2.3":
      return <Distributions initial="Uniform" />;
    case "1.3.1":
      return <Venn conditional={false} />;
    case "1.3.2":
      return <Tree />;
    case "2.1.1":
      return <Descriptive />;
    case "2.1.2":
      return <Association />;
    case "2.2.1":
      return <Sampling />;
    case "2.2.2":
      return <SamplingMean simulate />;
    case "2.2.3":
      return <SamplingMean simulate={false} />;
    case "2.3.1":
      return <Tests families={false} />;
    case "2.3.2":
      return <Tests families />;
    case "2.3.3":
      return <Power />;
    case "3.1.1":
      return <Fit />;
    case "3.1.2":
      return (
        <>
          <Confusion />
          <Threshold />
        </>
      );
    case "3.2.1":
      return <Diagnostics />;
    case "3.2.2":
      return <Threshold />;
    default:
      return null;
  }
}
