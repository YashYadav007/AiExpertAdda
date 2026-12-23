import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { spawn, execFileSync } from "node:child_process";
import { readFileSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { chromium } from "playwright";

const data = resolve("data");
mkdirSync(data, { recursive: true });
const dir = mkdtempSync(join(data, "browser-"));
const geminiFixture = join(dir, "gemini-fixture.mjs");
writeFileSync(geminiFixture, [
  'import { readFileSync } from "node:fs";',
  'const input = readFileSync(0, "utf8");',
  'const data = JSON.parse(input.split("\\n").at(-1));',
  'await new Promise((resolve) => setTimeout(resolve, 600));',
  'const grade = data.follow_up_answer',
  '  ? { criteria_awarded: [0, 1], feedback: "Complete reasoning.", follow_up: "" }',
  '  : { criteria_awarded: [0], feedback: "Partially correct.", follow_up: "Which group is eligible?" };',
  'console.log(JSON.stringify({ response: JSON.stringify(grade) }));',
].join("\n"));
const python = process.env.ADDA_TEST_PYTHON || "python";
const env = {
  ...process.env,
  ADDA_DB: join(dir, "test.sqlite3"),
  ADDA_SECURE_COOKIE: "0",
  ADDA_GEMINI_GRADING: "1",
  ADDA_GEMINI_ENTRY: geminiFixture,
};
const password = randomBytes(24).toString("base64url");
const url = "http://127.0.0.1:3107/";
execFileSync(
  python,
  [
    "-c",
    `from backend.storage import migrate,database,password_hash
migrate()
with database() as db:
    for user, name, role in [('qa-admin','Demo Admin','admin'),('qa-learner','Avery Morgan','student')]:
        db.execute('INSERT INTO users(username,display_name,password_hash,role) VALUES (?,?,?,?)',(user,name,password_hash('${password}'),role))
`,
  ],
  { env },
);
const server = spawn(
  python,
  [
    "-c",
    "import mimetypes, runpy; mimetypes.add_type('text/plain', '.js'); runpy.run_module('uvicorn', run_name='__main__')",
    "backend.main:app",
    "--port",
    "3107",
    "--log-level",
    "warning",
  ],
  { env, stdio: "inherit" },
);
let browser;
const errors = [];
async function signIn(page, user = "qa-learner", secret = password) {
  await page.getByLabel("Username").fill(user);
  await page.getByLabel("Password", { exact: true }).fill(secret);
  await page.getByRole("button", { name: "Enter the Adda" }).click();
  await page.getByRole("navigation", { name: "Main navigation" }).waitFor();
}
try {
  for (let i = 0; i < 60; i++) {
    try {
      await fetch(url);
      break;
    } catch (error) {
      if (i === 59) throw error;
      await new Promise((r) => setTimeout(r, 250));
    }
  }
  browser = await chromium.launch({
    headless: true,
    executablePath: process.env.CHROMIUM_PATH || undefined,
    args: ["--no-sandbox"],
  });
  const missingScript = await browser.newPage();
  await missingScript.route("**/assets/*.js", (route) => route.abort());
  await missingScript.goto(url);
  await missingScript.getByText("The app has not loaded yet.").waitFor({
    timeout: 8000,
  });
  await missingScript.close();
  const page = await browser.newPage({
    viewport: { width: 1920, height: 1080 },
  });
  page.setDefaultTimeout(8000);
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error" && !m.text().includes("401"))
      errors.push(m.text().slice(0, 320));
  });
  const shots = process.env.ADDA_SCREENSHOTS === "1";
  async function capture(name) {
    await page.evaluate(() => document.fonts.ready);
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth + 1,
      ),
      "Unexpected horizontal overflow",
    );
    if (shots)
      await page.screenshot({
        path: `screenshots/after/${name}.png`,
        animations: "disabled",
      });
  }
  await page.goto(url);
  const moduleScript = await page
    .locator('script[type="module"][src]')
    .getAttribute("src");
  assert.ok(moduleScript);
  const moduleResponse = await page.request.get(
    new URL(moduleScript, url).href,
  );
  assert.equal(moduleResponse.status(), 200);
  assert.match(moduleResponse.headers()["content-type"], /^text\/javascript\b/);
  await page.getByRole("button", { name: "Sign up" }).click();
  await page
    .getByText("Nice try, future AI expert.", { exact: false })
    .waitFor();
  await page.getByRole("button", { name: "Fine, I’ll find him." }).click();
  await page.getByRole("button", { name: "Show password" }).click();
  assert.equal(
    await page.getByLabel("Password", { exact: true }).getAttribute("type"),
    "text",
  );
  await page.getByRole("button", { name: "Hide password" }).click();
  await capture("01-login-1920");
  await signIn(page);
  await page.getByRole("heading", { name: "Welcome, Avery Morgan." }).waitFor();
  await capture("02-home-1920");
  await page.getByRole("button", { name: "Start learning" }).click();
  await page
    .getByRole("heading", { level: 1, name: /Conditional Probability/ })
    .waitFor();
  await page.locator(".katex").first().waitFor();
  await page.getByRole("button", { name: "Mark as learned" }).click();
  await page.getByRole("button", { name: "Mark as in progress" }).waitFor();
  await page.getByRole("button", { name: "Bookmark skill" }).click();
  await page.getByRole("button", { name: "Remove bookmark" }).waitFor();
  await page.getByText("Personal notes", { exact: true }).click();
  await page.getByLabel("Private notes").fill("Compare the denominators.");
  await page.getByRole("button", { name: "Save notes" }).click();
  await page.getByRole("status").filter({ hasText: "Saved" }).waitFor();
  await page.getByText("Personal notes", { exact: true }).click();
  await page.getByText("Reveal answer", { exact: true }).click();
  await page.getByText("15/50 = 30%.", { exact: true }).waitFor();
  await page.evaluate(() => window.scrollTo(0, 0));
  await capture("03-lesson-english-1920");
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.getByRole("button", { name: "Next skill" }).click();
  await page.getByRole("heading", { level: 1, name: /Bayes/ }).waitFor();
  await page.getByRole("button", { name: "Hinglish", exact: true }).click();
  await page.getByText("8.76%", { exact: true }).first().waitFor();
  await page.getByRole("slider", { name: /Prevalence/ }).press("ArrowRight");
  assert.equal(
    await page.getByRole("slider", { name: /Prevalence/ }).inputValue(),
    "2",
  );
  await page.locator("#interactive-lab").scrollIntoViewIfNeeded();
  await capture("04-bayes-hinglish-1366");
  const ids = [
    "1.1.1",
    "1.1.2",
    "1.1.3",
    "1.2.1",
    "1.2.2",
    "1.2.3",
    "1.3.1",
    "1.3.2",
    "2.1.1",
    "2.1.2",
    "2.2.1",
    "2.2.2",
    "2.2.3",
    "2.3.1",
    "2.3.2",
    "2.3.3",
    "3.1.1",
    "3.1.2",
    "3.2.1",
    "3.2.2",
  ];
  for (const id of ids) {
    await page.evaluate((id) => {
      location.hash = "learn/" + id;
    }, id);
    await page.getByText("SKILL " + id, { exact: true }).waitFor();
    await page.locator(".lab").first().waitFor();
    for (const [label, lang] of [
      ["English", "en"],
      ["Hinglish", "hi-Latn"],
    ]) {
      await page.getByRole("button", { name: label, exact: true }).click();
      await page.locator(`article[lang="${lang}"]`).first().waitFor();
      assert.equal(
        await page.locator(".katex-error").count(),
        0,
        id + " " + lang,
      );
      assert.ok((await page.locator(".reading p").count()) > 0);
    }
    assert.equal(await page.locator('svg path[d*="NaN"]').count(), 0, id);
  }
  await page.evaluate(() => {
    location.hash = "learn/2.3.2";
  });
  await page.getByText("SKILL 2.3.2", { exact: true }).waitFor();
  await page.getByLabel("Reference distribution").selectOption("Chi-square");
  assert.ok((await page.locator(".lab-stats").innerText()).includes("11.07"));
  await page.locator("#interactive-lab").scrollIntoViewIfNeeded();
  await capture("05-hypothesis-lab-1366");
  const mobile = await browser.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  mobile.setDefaultTimeout(8000);
  mobile.on("pageerror", (e) => errors.push(e.message));
  mobile.on("console", (m) => {
    if (m.type() === "error" && !m.text().includes("401"))
      errors.push(m.text().slice(0, 320));
  });
  await mobile.goto(url);
  if (shots)
    await mobile.screenshot({
      path: "screenshots/after/06-mobile-login.png",
      animations: "disabled",
    });
  await signIn(mobile);
  await mobile.goto(url + "#learn/1.1.1");
  await mobile.getByRole("button", { name: "Open curriculum" }).click();
  await mobile.getByLabel("Search skills").fill("bayes");
  await mobile.getByRole("button", { name: /Bayes/ }).click();
  await mobile.getByRole("heading", { level: 1, name: /Bayes/ }).waitFor();
  await mobile.evaluate(() => document.fonts.ready);
  assert.ok(
    await mobile.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth + 1,
    ),
    "Mobile page overflows",
  );
  if (shots)
    await mobile.screenshot({
      path: "screenshots/after/07-mobile-lesson.png",
      animations: "disabled",
    });
  await mobile.getByRole("link", { name: "Interactive lab" }).click();
  await mobile.locator(".lab").scrollIntoViewIfNeeded();
  if (shots)
    await mobile.screenshot({
      path: "screenshots/after/08-mobile-lab.png",
      animations: "disabled",
    });
  await page.reload();
  await page
    .getByRole("button", { name: "Hinglish", exact: true, pressed: true })
    .waitFor();
  await page.evaluate(() => {
    location.hash = "learn/1.1.1";
  });
  await page.getByRole("button", { name: "Mark as in progress" }).waitFor();
  await page.getByRole("button", { name: "Remove bookmark" }).waitFor();
  await page.getByText("Personal notes", { exact: true }).click();
  assert.equal(
    await page.getByLabel("Private notes").inputValue(),
    "Compare the denominators.",
  );
  await page.getByRole("button", { name: "Log out" }).click();
  await page.getByRole("button", { name: "Enter the Adda" }).waitFor();
  await signIn(page, "qa-admin");
  await page.getByRole("button", { name: "Administration" }).click();
  await page.getByLabel("Display name").fill("Second Learner");
  await page.getByLabel("Username").fill("qa-second");
  await page.getByLabel("Temporary password").fill(password);
  await page.getByRole("button", { name: "Create account" }).click();
  const row = page.getByRole("row").filter({ hasText: "qa-second" });
  await row.waitFor();
  await mobile.getByRole("button", { name: "Log out" }).click();
  await signIn(mobile, "qa-second");
  await mobile.goto(url + "#learn/1.1.1");
  await mobile.getByRole("button", { name: "Mark as learned" }).waitFor();
  await mobile.getByRole("button", { name: "Bookmark skill" }).waitFor();
  await row.getByRole("button", { name: "Deactivate" }).click();
  await row.getByText("Inactive", { exact: true }).waitFor();
  await mobile.reload();
  await mobile.getByRole("button", { name: "Enter the Adda" }).waitFor();
  await row.getByRole("button", { name: "Activate", exact: true }).click();
  await row.getByText("Active", { exact: true }).waitFor();
  await signIn(mobile, "qa-second");
  await row.getByRole("button", { name: "Reset password" }).click();
  await page.getByLabel("New password").fill(password + " reset");
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Reset password" })
    .click();
  await page.getByText("Password reset and sessions revoked.").waitFor();
  assert.equal(
    (await mobile.request.get(url + "api/me")).status(),
    401,
    "Reset must revoke the mobile session",
  );
  await mobile.goto(url + "?reset-check=1");
  await mobile.getByRole("button", { name: "Enter the Adda" }).waitFor();
  await signIn(mobile, "qa-second", password + " reset");
  const button = (name, p = page) =>
    p.getByRole("button", { name, exact: true });
  await button("Tests").click();
  await page.selectOption("[name=level]", "skill");
  await page.selectOption("[name=scope]", "3.2.1");
  await page.selectOption("[name=size]", "10");
  await capture("09-setup");
  await button("Start test").click();
  const bank = JSON.parse(readFileSync("questions/3.2.1.json", "utf8"));
  const formats = new Set();
  let total = 0;
  const saved = () =>
    page.locator(".test-status").filter({ hasText: "Saved" }).waitFor();
  for (let i = 1; i <= 10; i++) {
    await page.getByText("Question " + i + " of 10", { exact: true }).waitFor();
    const prompt = await page.locator(".testing h2").innerText();
    const { format, answer, payload } = bank.find((x) => x.prompt === prompt);
    formats.add(format);
    if (payload.plot) {
      await page.locator(".testing .plot svg").waitFor();
      await capture("13-graph");
    }
    if (format !== "subjective") total++;
    if (format === "single_select")
      await page.getByLabel(answer, { exact: true }).check();
    if (format === "multiple_select")
      for (const text of answer)
        await page.getByLabel(text, { exact: true }).check();
    if (format === "subjective")
      await page
        .locator("fieldset textarea")
        .fill("My independent interpretation");
    if (format === "fill_blank")
      await page.locator("fieldset input").fill(answer[0]);
    if (payload.items) {
      for (const [j, text] of payload.items.entries()) {
        const control = page.locator(".association select").nth(j);
        if (format === "drag_drop" && j === 0) {
          await page
            .locator("[draggable=true]")
            .first()
            .dragTo(
              page
                .locator(".destinations button")
                .filter({ hasText: answer[0] })
                .first(),
            );
          assert.equal(await control.inputValue(), answer[0]);
        } else await control.selectOption({ label: answer[j] });
      }
      if (format === "drag_drop") {
        await page.evaluate(() => scrollTo(0, 0));
        await capture("10-drag");
        await page.setViewportSize({ width: 390, height: 844 });
        await page.locator("[draggable=true]").first().click();
        await page
          .locator(".destinations button")
          .filter({ hasText: answer[0] })
          .first()
          .click();
        await page.locator("fieldset").scrollIntoViewIfNeeded();
        await capture("11-mobile-sort");
        await page.setViewportSize({ width: 1366, height: 768 });
      }
    }
    if (i === 1) {
      await button("Mark for review").click();
      await saved();
      await page.reload();
      await button("Remove flag").waitFor();
      assert.equal(
        await page
          .locator("progress[aria-label='Questions answered']")
          .getAttribute("value"),
        "1",
      );
    }
    await button("Check and lock answer").click();
    await page.locator(".solution").waitFor();
    if (format === "subjective")
      await page.getByText(/Self-review · 2 marks/).waitFor();
    else
      assert.equal(
        await page.locator(".solution strong").innerText(),
        "Correct answer",
      );
    if (i < 10) await button("Next").click();
  }
  assert.equal(formats.size, 6);
  async function submit(p) {
    await button("Submit test", p).click();
    await button("Confirm submission", p).click();
    await p.getByText("Objective score", { exact: true }).waitFor();
  }
  await submit(page);
  await page
    .getByRole("heading", { name: total + " / " + total, exact: true })
    .waitFor();
  await page.evaluate(() => scrollTo(0, 0));
  await capture("12-results");
  await page.goto(url + "#progress");
  await page.locator(".history button").first().click();
  await page.getByText("Objective score", { exact: true }).waitFor();
  for (const level of ["subdomain", "domain"]) {
    await mobile.goto(url + "#test");
    await mobile.selectOption("[name=level]", level);
    await mobile.selectOption(
      "[name=mode]",
      level === "domain" ? "revision" : "adaptive",
    );
    await mobile.selectOption("[name=feedback]", "exam");
    await mobile.uncheck("[name=subjective]");
    await button("Start test", mobile).click();
    await mobile.getByText("Question 1 of 5").waitFor();
    assert.equal(await mobile.locator(".solution").count(), 0);
    await button("Skip", mobile).click();
    await mobile.getByText("Question 2 of 5").waitFor();
    await button("Previous", mobile).click();
    await submit(mobile);
    await mobile.getByText(/5 unanswered/).waitFor();
    assert.ok(
      await mobile.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth + 1,
      ),
    );
  }
  await page.goto(url + "#test");
  await page.selectOption("[name=level]", "skill");
  await page.selectOption("[name=scope]", "3.2.1");
  await page.selectOption("[name=size]", "5");
  await page.selectOption("[name=feedback]", "exam");
  await page.check("[name=gemini]");
  await button("Start test").click();
  let wroteAnswer = false;
  for (let i = 1; i <= 5; i++) {
    await page.getByText("Question " + i + " of 5", { exact: true }).waitFor();
    const field = page.getByLabel("Your written answer", { exact: true });
    if (await field.count()) {
      await field.fill("Partially correct browser test answer");
      wroteAnswer = true;
      break;
    }
    if (i < 5) await button("Next").click();
  }
  assert.ok(wroteAnswer, "Gemini tests must offer a written question");
  await button("Submit test").click();
  await page.getByText("Gemini will check your written answers after submission.").waitFor();
  await button("Confirm submission").click();
  await page.getByText("Gemini is checking written answers…", { exact: true }).waitFor();
  await page.getByText("Which group is eligible?", { exact: true }).waitFor();
  await page.getByLabel("Your follow-up answer", { exact: true }).fill("The eligible group");
  await button("Grade follow-up").click();
  await page.getByRole("heading", { name: "60 / 300", exact: true }).waitFor();
  await page.getByText("Gemini feedback — Complete reasoning.", { exact: true }).waitFor();
  console.log("Gemini browser submission and follow-up passed with a local CLI fixture.");
  console.log(
    "Assessment UI passed all six formats, three levels, saved answers, marking and history.",
  );
  assert.deepEqual(errors, []);
  console.log(
    "Browser QA passed: 20 bilingual skills, responsive layouts, login/logout, history-backed progress, notes, bookmarks, reset and deactivation.",
  );
} finally {
  await browser?.close();
  if (server.exitCode === null && server.signalCode === null) {
    server.kill();
    await new Promise((resolve) => server.once("exit", resolve));
  }
  rmSync(dir, { recursive: true, force: true });
}
