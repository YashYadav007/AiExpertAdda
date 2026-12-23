# AI Expert Adda

Because AI experts aren’t born. They’re trained.

AI Expert Adda is a locally hosted study space for colleagues preparing for the Workera AI Expert examination. Core 1 includes the 20-skill **Statistical Thinking and Applications Fundamentals** module in English and Hinglish, with worked examples, reveal-answer checks, interactive labs, personal notes, bookmarks and reading progress. The Tests section includes 1,000 original Statistics questions with server-side scoring.

![English Statistics lesson](screenshots/after/03-lesson-english-1920.png)

## Start on Windows

Install Git for Windows, Python 3.12 with the Python launcher, and Node.js 22.12 or later. Open Command Prompt in a writable local folder on an NTFS volume and run these commands for first-time setup:

```bat
git clone https://github.com/YashYadav007/AiExpertAdda.git
cd AiExpertAdda
scripts\setup.cmd
scripts\create-admin.cmd adda-admin "Site Administrator"
scripts\start.cmd
```

Enter and confirm a unique administrator password when prompted. The minimum length is 12 characters. Open [http://127.0.0.1:3000](http://127.0.0.1:3000) and sign in. Open **Administration** using the settings icon, then create an individual student account for each colleague.

If you downloaded the source ZIP, extract it, open Command Prompt inside `ai-expert-adda`, and start at `scripts\setup.cmd`.

On subsequent runs, open Command Prompt in the project folder and run `scripts\start.cmd`. The server runs in that terminal. Press **Ctrl+C** for a graceful shutdown, or run `scripts\stop.cmd` from a second Command Prompt.

Setup needs access to the approved Python and npm package registries. After setup, the application serves the compiled frontend, API, guide and fonts from the same machine and works without any external service.

### If startup says server.pid already exists

Older launchers left a PID file behind if the server window closed abruptly. Pull the latest update and restart. The launcher now uses an operating system lock that expires when the process exits. If a server is still running, use that window or stop it before starting again. For an older launch, press Ctrl+C in its terminal.

### If the page is blank

Run `scripts\setup.cmd` again and check that it finishes successfully. Then run `scripts\start.cmd` and leave that terminal open. Wait for Uvicorn to print its listening address, then open that address in Chrome or Edge. The default is [http://127.0.0.1:3000](http://127.0.0.1:3000). The startup script serves both the page and its API. Opening `index.html` directly or serving the source folder with Live Server skips that startup path.

If Uvicorn reports that port 3000 is already in use, set `ADDA_PORT=3001` in `.env`, start again and open [http://127.0.0.1:3001](http://127.0.0.1:3001). If the correct address still fails, check the first red error in **F12 → Console** or the first failed `/assets/` request in **Network**.

## Grade written answers with Gemini CLI on Windows

From the project folder in Command Prompt, run these commands one at a time.

~~~bat
git pull --ff-only origin main
scripts\setup.cmd
scripts\gemini-setup.cmd
gemini
~~~

In Gemini CLI, sign in with your authorized Google account. Exit the CLI after signing in. If the command is missing after installation, reopen Command Prompt. Stop any running Adda server with Ctrl+C, then run the command below.

~~~bat
scripts\start-gemini.cmd
~~~

Open http://127.0.0.1:3000 and select **Include written questions** and **Count written answers toward the score with Gemini** when setting up a test. Submitting starts written grading. If grading is interrupted, reopen the test and select **Grade written answer with Gemini** on the pending item. A partial answer gets one follow-up on the same question. Answer it for a chance to earn the remaining credit or keep the initial credit. A retry after an error uses the same follow-up.

Test scores are shown out of **300**. All scored items have equal weight. In a five-item test with written grading enabled, full credit is 60 points per item. In a ten-item test it is 30. With self-review, the points are distributed over the objective items. An omitted scored item earns zero. When an answered written item still needs a grade or follow-up, the total stays pending. Adaptive tests direct more questions to weaker skills and concepts based on completed scoring, including written answers when available.

Gemini runs under the Windows user who starts Adda. Google receives the written response, the question, its rubric and any follow-up answer. Use an authorized account and approved study material. Ordinary startup and the Cloudflare Quick Tunnel demo work without Gemini. If Gemini grading is temporarily unavailable, your answers stay saved and you can retry from the attempt history. The test setup checks whether the CLI is installed. Google sign-in and quota are verified when grading starts.

If grading stalls or fails, run **scripts\\check-gemini.cmd** from the same CMD account. It sends a sample question through the same CLI grading code and reports a connection or sign-in problem. After fixing the issue, reopen the submitted Gemini attempt and retry from Answer review. If you created the test with Gemini grading off, start a new test with the Gemini checkbox selected.

If the check still reports sign-in, try a plain background request in the same CMD window.

~~~bat
gemini -p "Reply only OK" --output-format json
~~~

If Gemini asks you to authenticate, run **gemini**, complete the browser sign-in, and send a short prompt to confirm it works. Type **/quit** to return to CMD and rerun the background request. Interactive Gemini and Adda can run in separate windows under the same Windows user. If Google requires a Cloud project for a work account, use the project approved by your organization. If the background request works but the Adda check still fails, report the check's error message without including credentials.

Adda detects the entry point from the installed Gemini CLI package. If you previously set ADDA_GEMINI_ENTRY to an old path, clear it with `set ADDA_GEMINI_ENTRY=` in CMD and remove any stale setting from .env. For custom installations, the optional override should point to the absolute JavaScript path listed under bin.gemini in the installed package.json. Use a dedicated CLI profile without custom context or extensions for grading.

## Test from a phone or another network with Cloudflare

After setup, install Cloudflare's tunnel client once in Windows Command Prompt.

~~~bat
winget install --id Cloudflare.cloudflared -e
~~~

Reopen Command Prompt in the project folder and run the following command.

~~~bat
scripts\cloudflare-test.cmd
~~~

Open the printed HTTPS link ending in `trycloudflare.com` on any internet-connected device. Sign in as **tester** with the random password printed in the same terminal. The link is public, and Cloudflare handles the HTTPS traffic. Keep credentials private and use only sample data. On a work laptop, use this only if your company permits public tunnels.

Keep the laptop awake and the window open. Ctrl+C ends sharing and discards the temporary database. Each launch creates a new link and login. Devices using the same login share test progress. Your usual localhost app and database stay separate. No domain, Cloudflare account or inbound firewall rule is needed. If a Cloudflare configuration file is already present, Quick Tunnels may be unavailable on that profile.

## Upgrade an existing installation

Stop the server with Ctrl+C. In the existing checkout run the following commands one at a time. Confirm the backup succeeded before updating. Keep your database and existing administrator account.

```bat
scripts\backup.cmd
git pull --ff-only
scripts\setup.cmd
scripts\start.cmd
```

## Take a test

Choose **Tests** in the main navigation. Pick the Statistics domain, one subdomain or one skill, then select five or ten questions. Standard spreads coverage, Adaptive uses your history and Revision starts with outstanding errors. Practice lets you check and lock individual answers. Exam withholds explanations until submission. Leave written questions enabled for rubric-based self-review or clear the checkbox for an entirely automatic score.

Wait for **Saved** before refreshing. **My progress** lists unfinished and submitted attempts, lesson links, observed performance and estimated mastery. Blank scored items earn zero points. Written answers count toward the 300-point total when Gemini grading is enabled for that attempt.

The [question bank report](QUESTION_BANK.md) documents coverage, sample questions and review limits. This public repository includes the keys for practice. These are original study exercises and carry no claim of official Workera exam content.

## Backup on Windows

Run `scripts\backup.cmd` to create a timestamped SQLite snapshot under `backups\`. You may pass a new destination path as the first argument. Protect backups with the same access controls as the live database.

To verify and restore a backup, stop the app and restore into a fresh filename:

```bat
.venv\Scripts\python.exe -m backend.manage restore backups\your-backup.sqlite3 data\restored.sqlite3
```

Set `ADDA_DB=data/restored.sqlite3` in `.env` and start the app. The restored database keeps the saved accounts and progress. Existing sessions are revoked during restore. This procedure preserves the previous database file.

## Company network deployment

Use loopback for initial setup. For colleague access, obtain company approval for the listener, firewall scope, TLS certificate and storage location. Use the internal hostname or IP covered by the certificate. Put the certificate and private key in an approved location, grant the service account access, and set these values in `.env`:

```dotenv
ADDA_HOST=0.0.0.0
ADDA_PORT=3000
ADDA_SECURE_COOKIE=1
ADDA_TLS_CERT=C:/approved/adda-cert.pem
ADDA_TLS_KEY=C:/approved/adda-key.pem
```

Start the app and verify `https://<internal-hostname>:3000/` locally and from an authorized colleague’s computer. Restrict inbound TCP access to the approved network and keep the laptop awake while serving. Use OS access controls for the application directory, database, TLS key and backups. Each colleague needs an individual app account.

## Source material

The Hinglish file is preserved byte-for-byte from the source repository. The supplied repository and workspace attachments did not contain the original English README, so the English Markdown is a **derived English companion**. It follows the same skill identifiers, explanations, equations, worked examples and checks. Practice material carries no claim of official Workera exam-question coverage. [Hinglish source](https://github.com/YashYadav007/DOCUMENTAISTUDY/blob/main/Statistical_Thinking_Fundamentals_Hinglish.md)

## Development and verification

Run `npm ci`, install `requirements.txt` in the active Python environment, and run `npm run build`. The FastAPI server serves `dist` after a successful production build. The frontend build also invokes the curriculum importer.

Install `httpx==0.28.1` for the backend suite, and install Chromium for browser QA with `npx playwright install chromium`. To use a compatible installed browser, set `CHROMIUM_PATH` to its executable. Set `ADDA_SCREENSHOTS=1` before the browser suite to update the screenshot inventory.

```text
python -m backend.bank
python -m unittest discover -s tests -p "test_*.py"
npm run test:math
npm run test:browser
```

See [test results](TEST_REPORT.md), [architecture](ARCHITECTURE.md), [project state](PROJECT_STATE.md) and [handover](HANDOVER.md).

## Captured views

| View | Before | After |
|---|---|---|
| Login | [Original](screenshots/01-login-1920.png) | [Revised](screenshots/after/01-login-1920.png) |
| Home | [Original](screenshots/02-home-1920.png) | [Revised](screenshots/after/02-home-1920.png) |
| Lesson | [Original](screenshots/03-lesson-english-1920.png) | [Revised](screenshots/after/03-lesson-english-1920.png) |
| Mobile lab | [Original](screenshots/08-mobile-lab.png) | [Revised](screenshots/after/08-mobile-lab.png) |

[Setup](screenshots/after/09-setup.png) · [Graph question](screenshots/after/13-graph.png) · [Sorting](screenshots/after/10-drag.png) · [Mobile sorting](screenshots/after/11-mobile-sort.png) · [Results](screenshots/after/12-results.png)
