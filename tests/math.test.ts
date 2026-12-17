import assert from "node:assert/strict";
import test from "node:test";
import {
  bayes,
  describe,
  distribution,
  hypothesis,
  metrics,
  reference,
  regression,
  rSquared,
  se,
  totalProbability,
} from "../src/math";
const near = (actual: number, expected: number, tolerance = 0.0001) =>
  assert.ok(
    Math.abs(actual - expected) < tolerance,
    `${actual} vs ${expected}`,
  );
test("guide: conditional, Bayes and total probability", () => {
  near(0.3 / 0.4, 0.75);
  near(bayes(0.01, 0.95, 0.9).posterior, 95 / 1085);
  near(bayes(0.01, 0.95, 0.9).fp * 10000, 990);
  near(totalProbability([0.4, 0.35, 0.25], [0.02, 0.03, 0.05]), 0.031);
  assert.ok(Number.isNaN(bayes(0, 1, 1).posterior));
});
test("guide: Bernoulli, Binomial, Poisson, Uniform and Normal", () => {
  near(distribution("Bernoulli", 0.9, 1).pdf(1), 0.9);
  near(distribution("Binomial", 0.5, 5).pdf(3), 0.3125);
  near(distribution("Poisson", 0.5, 4).pdf(2), 0.1465);
  near(
    distribution("Uniform", 0.5, 20).cdf(10) -
      distribution("Uniform", 0.5, 20).cdf(5),
    0.25,
  );
  near(
    distribution("Normal", 0.5, 1).cdf(1) -
      distribution("Normal", 0.5, 1).cdf(-1),
    0.68269,
  );
});
test("guide: descriptive, association and sampling", () => {
  const d = describe([2, 4, 4, 6, 9], true);
  assert.deepEqual([d.mean, d.median, d.variance], [5, 4, 7]);
  near(describe([2, 4, 4, 6, 9], false).variance, 5.6);
  const fit = regression([
    [1, 2],
    [2, 4],
    [3, 6],
  ]);
  near(fit.cov, 2);
  near(fit.r, 1);
  near(fit.predict(4), 8);
  near(
    regression([
      [-2, 4],
      [-1, 1],
      [0, 0],
      [1, 1],
      [2, 4],
    ]).r,
    0,
  );
  near(se(20, 100), 2);
  near(se(20, 400), 1);
});
test("guide: test statistics and reference distributions", () => {
  near(hypothesis("Z", 5, 0.05, 2, "Two-sided").p, 0.0455);
  near(hypothesis("Student t", 8, 0.05, 1.5, "Two-sided").high, 2.306, 0.001);
  near(hypothesis("Chi-square", 5, 0.05, 1, "Right").high, 11.07, 0.001);
  const power = 1 - reference("Z", 0).cdf(reference("Z", 0).inv(0.95) - 2.5);
  near(power, 0.8038);
});
test("guide: R-squared, negative R-squared and confusion matrix", () => {
  near(rSquared([2, 4, 6], [3, 4, 5]), 0.75);
  near(rSquared([2, 4, 6], [8, 8, 8]), -6);
  const m = metrics(16, 4, 4, 76);
  near(m.Accuracy, 0.92);
  near(m.Precision, 0.8);
  near(m.Recall, 0.8);
  near(m.F1, 0.8);
  near(m.FPR, 0.05);
  assert.ok(Number.isNaN(metrics(0, 1, 0, 9).Precision));
});
