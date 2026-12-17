# Statistics question bank

The bank contains 1,000 original practice questions in 20 version-controlled skill files. They follow the English companion and preserved Hinglish guide. They are not official Workera examination questions.

| Skill | Single | Multiple | Match | Sort | Written | Blank | Total |
|---|---|---|---|---|---|---|---|
| 1.1.1 | 15 | 10 | 5 | 5 | 10 | 5 | 50 |
| 1.1.2 | 15 | 10 | 5 | 5 | 10 | 5 | 50 |
| 1.1.3 | 15 | 10 | 5 | 5 | 10 | 5 | 50 |
| 1.2.1 | 15 | 10 | 5 | 5 | 10 | 5 | 50 |
| 1.2.2 | 15 | 10 | 5 | 5 | 10 | 5 | 50 |
| 1.2.3 | 15 | 10 | 5 | 5 | 10 | 5 | 50 |
| 1.3.1 | 15 | 10 | 5 | 5 | 10 | 5 | 50 |
| 1.3.2 | 15 | 10 | 5 | 5 | 10 | 5 | 50 |
| 2.1.1 | 15 | 10 | 5 | 5 | 10 | 5 | 50 |
| 2.1.2 | 15 | 10 | 5 | 5 | 10 | 5 | 50 |
| 2.2.1 | 15 | 10 | 5 | 5 | 10 | 5 | 50 |
| 2.2.2 | 15 | 10 | 5 | 5 | 10 | 5 | 50 |
| 2.2.3 | 15 | 10 | 5 | 5 | 10 | 5 | 50 |
| 2.3.1 | 15 | 10 | 5 | 5 | 10 | 5 | 50 |
| 2.3.2 | 15 | 10 | 5 | 5 | 10 | 5 | 50 |
| 2.3.3 | 15 | 10 | 5 | 5 | 10 | 5 | 50 |
| 3.1.1 | 15 | 10 | 5 | 5 | 10 | 5 | 50 |
| 3.1.2 | 15 | 10 | 5 | 5 | 10 | 5 | 50 |
| 3.2.1 | 15 | 10 | 5 | 5 | 10 | 5 | 50 |
| 3.2.2 | 15 | 10 | 5 | 5 | 10 | 5 | 50 |

Each item records a stable ID, skill, format, difficulty, prompt, payload, answer, explanation, concept, lesson reference, review status and version. Written items also include a reference answer, expected concepts, two marking criteria, misconceptions and example feedback.

## Review and validation

The automated validator checks every file, ID, format count, option key, interaction mapping, rubric and chart payload before importing in one transaction. The prompt similarity scan uses word-set overlap within each skill, with a threshold of 0.78. It currently flags no pairs. This heuristic cannot establish semantic uniqueness.

The author reviewed all 1,000 questions. A separate content pass checked the 200 written prompts, reference answers and misconceptions against their expected reasoning. All items now have author-reviewed status. No question has independent reviewer approval. Written answers support rubric-based self-review and remain excluded from automatic scoring. Review status and content versions are recorded in every JSON file.

Independent arithmetic tests cover 87 numerical blank-answer keys, including conditional probability, posterior calculation, variance, covariance, standard error, test statistics, R², classification metrics and residual standardization. Scoring tests check every objective key, incorrect multi-select subsets and altered matching assignments. Twelve questions contain data-backed graphs using the existing SVG chart component.

## Examples of the six formats

### Single Select

Question 11101 · skill 1.1.1

Of 80 scans, 20 are blurred and six of those fail. What is the observed failure rate given blur?

Choices — 30% · 25% · 7.5% · 10%

Reference — 30%

The six failures belong to the 20 blurred scans. Dividing by 80 gives the joint rate.

### Multiple Select

Question 11116 · skill 1.1.1

Which records enter the denominator for P(refund given premium)?

Choices — Refunded basic orders · Premium orders refunded · Premium renewals with no refund · Unrefunded basic orders

Reference — Premium renewals with no refund · Premium orders refunded

Every premium order qualifies regardless of refund status.

### Match

Question 11126 · skill 1.1.1

Match each entry with its interpretation. Help-desk denominators.

Items — Escalated given urgent · Urgent given escalation · Both among all

Choices — Escalated tickets · Entire queue · Urgent tickets

Reference — Urgent tickets · Escalated tickets · Entire queue

The condition defines the reference population. Include successes and failures from that group before calculating the error share.

### Drag Drop

Question 11131 · skill 1.1.1

Sort records for estimating errors given mobile use.

Items — Desktop failure · Mobile failure · Mobile success · Desktop success

Choices — Exclude · Include

Reference — Exclude · Include · Include · Exclude

The condition defines the reference population. Include successes and failures from that group before calculating the error share.

### Subjective

Question 11136 · skill 1.1.1

A dashboard labels 12 night failures divided by 80 night scans as the share of failures occurring at night. How should the team correct the label or the calculation?

Reference — The current ratio measures failure given night. For the share of failures occurring at night, divide the 12 night failures by all failures across shifts.

The current ratio measures failure given night. For the share of failures occurring at night, divide the 12 night failures by all failures across shifts.

### Fill Blank

Question 11146 · skill 1.1.1

Of 50 failed uploads, 15 use Wi-Fi. How many observations form the denominator when estimating Wi-Fi use given failure?

Reference — 50

Failure is the condition. All 50 failed attempts qualify, including the 35 that did not use Wi-Fi.

## Reproduce checks

Run from the root with the project Python environment active.

    python -m backend.bank
    python -m backend.bank --import
    python -m unittest discover -s tests -p "test_*.py"
    npm run test:math
    npm run build
    npm run test:browser

The importer validates first, then upserts in one write transaction. Reimporting leaves 1,000 rows. Attempt snapshots preserve past wording and keys when the bank changes.
