import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { spawn, execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { join, resolve } from "node:path";
import { chromium } from "playwright";

const data = resolve("data");
mkdirSync(data, { recursive: true });
const dir = mkdtempSync(join(data, "browser-"));
const python = process.env.ADDA_TEST_PYTHON || "python";
const env = {
  ...process.env,
  ADDA_DB: join(dir, "test.sqlite3"),
  ADDA_SECURE_COOKIE: "0",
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
        path: `screenshots/${name}.png`,
        animations: "disabled",
      });
  }
  await page.goto(url);
  const moduleScript = await page
    .locator('script[type="module"][src]')
    .getAttribute("src");
  assert.ok(moduleScript);
  const moduleResponse = await page.request.get(new URL(moduleScript, url).href);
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
      path: "screenshots/06-mobile-login.png",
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
      path: "screenshots/07-mobile-lesson.png",
      animations: "disabled",
    });
  await mobile.getByRole("link", { name: "Interactive lab" }).click();
  await mobile.locator(".lab").scrollIntoViewIfNeeded();
  if (shots)
    await mobile.screenshot({
      path: "screenshots/08-mobile-lab.png",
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
