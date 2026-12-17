import jStat from "jstat";

export const mean = (values: number[]) =>
  values.reduce((sum, x) => sum + x, 0) / values.length;
export const ratio = (n: number, d: number) => (d ? n / d : NaN);
export const se = (sd: number, n: number) => sd / Math.sqrt(n);
export const totalProbability = (weights: number[], rates: number[]) =>
  weights.reduce((sum, w, i) => sum + w * rates[i], 0);

export function describe(values: number[], sample: boolean) {
  const center = mean(values);
  const sorted = [...values].sort((a, b) => a - b);
  const middle = (sorted.length - 1) / 2;
  const median = (sorted[Math.floor(middle)] + sorted[Math.ceil(middle)]) / 2;
  const variance = ratio(
    values.reduce((sum, x) => sum + (x - center) ** 2, 0),
    values.length - Number(sample),
  );
  return { mean: center, median, variance, sd: Math.sqrt(variance) };
}

export function bayes(
  prevalence: number,
  sensitivity: number,
  specificity: number,
) {
  const tp = prevalence * sensitivity,
    fp = (1 - prevalence) * (1 - specificity);
  return { tp, fp, posterior: ratio(tp, tp + fp) };
}

export function metrics(tp: number, fn: number, fp: number, tn: number) {
  return {
    Accuracy: ratio(tp + tn, tp + fn + fp + tn),
    Precision: ratio(tp, tp + fp),
    Recall: ratio(tp, tp + fn),
    F1: ratio(2 * tp, 2 * tp + fp + fn),
    Specificity: ratio(tn, tn + fp),
    FPR: ratio(fp, fp + tn),
    FNR: ratio(fn, fn + tp),
  };
}

export type Point = [number, number];
export function regression(points: Point[]) {
  const mx = mean(points.map(([x]) => x)),
    my = mean(points.map(([, y]) => y));
  const sxx = points.reduce((s, [x]) => s + (x - mx) ** 2, 0),
    syy = points.reduce((s, [, y]) => s + (y - my) ** 2, 0);
  const sxy = points.reduce((s, [x, y]) => s + (x - mx) * (y - my), 0);
  const slope = ratio(sxy, sxx),
    intercept = my - slope * mx;
  return {
    slope,
    intercept,
    r: ratio(sxy, Math.sqrt(sxx * syy)),
    cov: ratio(sxy, points.length - 1),
    predict: (x: number) => intercept + slope * x,
    leverage: (x: number) => 1 / points.length + ratio((x - mx) ** 2, sxx),
  };
}

export function rSquared(actual: number[], predicted: number[]) {
  const center = mean(actual);
  return (
    1 -
    ratio(
      actual.reduce((s, y, i) => s + (y - predicted[i]) ** 2, 0),
      actual.reduce((s, y) => s + (y - center) ** 2, 0),
    )
  );
}

export function seeded(seed: number) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return (seed + 0.5) / 4294967296;
  };
}

export const sequence = (count: number) =>
  Array.from({ length: count }, (_, i) => i);
export const span = (start: number, end: number, count = 120) =>
  sequence(count + 1).map((i) => start + ((end - start) * i) / count);

export function reference(family: string, df: number) {
  if (family === "Chi-square")
    return {
      pdf: (x: number) =>
        x === 0 ? (df === 2 ? 0.5 : 0) : jStat.chisquare.pdf(x, df),
      cdf: (x: number) => jStat.chisquare.cdf(x, df),
      inv: (p: number) => jStat.chisquare.inv(p, df),
    };
  if (family === "Student t")
    return {
      pdf: (x: number) => jStat.studentt.pdf(x, df),
      cdf: (x: number) => jStat.studentt.cdf(x, df),
      inv: (p: number) => jStat.studentt.inv(p, df),
    };
  return {
    pdf: (x: number) => jStat.normal.pdf(x, 0, 1),
    cdf: (x: number) => jStat.normal.cdf(x, 0, 1),
    inv: (p: number) => jStat.normal.inv(p, 0, 1),
  };
}

export function hypothesis(
  family: string,
  df: number,
  alpha: number,
  observed: number,
  tail: string,
) {
  const dist = reference(family, df);
  const low =
    tail === "Right"
      ? -Infinity
      : dist.inv(tail === "Two-sided" ? alpha / 2 : alpha);
  const high =
    tail === "Left"
      ? Infinity
      : dist.inv(1 - (tail === "Two-sided" ? alpha / 2 : alpha));
  const cdf = dist.cdf(observed);
  const p =
    tail === "Two-sided"
      ? 2 * Math.min(cdf, 1 - cdf)
      : tail === "Left"
        ? cdf
        : 1 - cdf;
  return { dist, low, high, p };
}

export function distribution(kind: string, p: number, n: number) {
  switch (kind) {
    case "Bernoulli":
      return {
        discrete: true,
        min: 0,
        max: 1,
        pdf: (x: number) => (x === 0 ? 1 - p : x === 1 ? p : 0),
        cdf: (x: number) => (x < 0 ? 0 : x < 1 ? 1 - p : 1),
      };
    case "Binomial":
      return {
        discrete: true,
        min: 0,
        max: n,
        pdf: (x: number) => jStat.binomial.pdf(x, n, p),
        cdf: (x: number) =>
          x < 0 ? 0 : x >= n ? 1 : jStat.binomial.cdf(Math.floor(x), n, p),
      };
    case "Poisson":
      return {
        discrete: true,
        min: 0,
        max: Math.ceil(n + 5 * Math.sqrt(n)),
        pdf: (x: number) => jStat.poisson.pdf(x, n),
        cdf: (x: number) => (x < 0 ? 0 : jStat.poisson.cdf(Math.floor(x), n)),
      };
    case "Uniform":
      return {
        discrete: false,
        min: 0,
        max: n,
        pdf: (x: number) => (x >= 0 && x <= n ? 1 / n : 0),
        cdf: (x: number) => Math.max(0, Math.min(1, x / n)),
      };
    default:
      return {
        discrete: false,
        min: -4 * n,
        max: 4 * n,
        pdf: (x: number) => jStat.normal.pdf(x, 0, n),
        cdf: (x: number) => jStat.normal.cdf(x, 0, n),
      };
  }
}
