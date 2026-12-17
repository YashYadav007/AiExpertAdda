---
title: Statistical Thinking and Applications Fundamentals — Hinglish Learning Guide
core: 1
learning_area: Statistical Thinking and Applications Fundamentals
language: hinglish
version: "1.0"
source: User-provided English study guide
---

# Statistical Thinking and Applications Fundamentals

**Core 1 · AI Foundation | Hinglish companion with worked examples**

Is guide ka goal hai ki tum statistics ko sirf formulas yaad karke nahi, balki concept samajh kar apply kar sako. Har section ka number English guide ke corresponding section se match karta hai. Technical terminology English mein rakhi gayi hai, explanations Roman Hinglish mein hain.

**How to study:** Pehle intuition padho, phir formula ke terms samjho, worked example khud solve karo, aur end mein exam trap aur quick check dekho. Quick checks practice ke liye hain, actual Workera questions nahi.

> Scope: Yeh companion supplied syllabus ke 3 subdomains, 8 topics aur 20 numbered skills ko cover karta hai. Kuch directly relevant clarifications (jaise p-value, confidence interval, threshold effects aur negative R²) included hain taaki misleading shortcuts na seekhe jaayen.

## Contents

- [Subdomain 1 — Probability](#subdomain-1-identifying-basic-probability-concepts)
  - 1.1 Probability and independence
  - 1.2 Distributions and density functions
  - 1.3 Probability rules
- [Subdomain 2 — Statistical inference](#subdomain-2-describing-statistical-inference)
  - 2.1 Parameters and variability
  - 2.2 Statistical sampling
  - 2.3 Hypothesis testing
- [Subdomain 3 — Model performance and diagnostics](#subdomain-3-explaining-model-performance-and-diagnostics)
  - 3.1 Model evaluation metrics
  - 3.2 Residuals and error analysis
- [Quick reference cheat sheet](#quick-reference-cheat-sheet)

---

# Domain: Statistical Thinking and Applications Fundamentals

## Subdomain 1: Identifying Basic Probability Concepts

### Topic 1.1: Recognizing Probability and Independence

#### 1.1.1 Conditional Probability and Its Role in Decision-Making

**Intuition — given ka matlab kya hai?**

Imagine office mein 100 employees hain. Tum random employee choose karte ho aur poochhte ho: kya woh Python use karta hai? Lekin ab extra information milti hai ki chosen employee ML team mein hai. Ab tum poore 100 logon ki jagah sirf ML team ko consider karoge. Isi reduced sample space par probability nikalna conditional probability hai.

- Event: koi outcome ya outcomes ka group, jaise employee Python use karta hai.
- Sample space: sab possible outcomes.
- Joint probability: dono events ek saath.
- Marginal probability: kisi event ki overall probability, dusre event ko specify kiye bina.
- Conditional probability: kisi condition ke andar probability.

$$P(A\mid B)=\frac{P(A\cap B)}{P(B)},\qquad P(B)>0$$

Right side mein B condition hai. Denominator mein **condition B** aata hai, A nahi.

**Worked example — office skill survey**

| | Uses Python | Does not use Python | Total |
|---|---:|---:|---:|
| ML team | 30 | 10 | 40 |
| Other teams | 20 | 40 | 60 |
| Total | 50 | 50 | 100 |

Let A = Python user, B = ML team.

- P(A) = 50/100 = 0.50.
- P(B) = 40/100 = 0.40.
- P(A ∩ B) = 30/100 = 0.30.
- P(A given B) = 0.30/0.40 = 0.75: ML team ke andar 75% Python use karte hain.
- P(B given A) = 30/50 = 0.60: Python users ke andar 60% ML team mein hain.

Notice karo ki P(A|B) aur P(B|A) same nahi hain! Numerator dono mein same hai, lekin denominator alag hai.

**Worked example — drawing balls**

Bag: 3 red, 2 blue. First draw ke baad ball replace nahi karte.

- P(second red | first blue) = 3/4.
- P(second red | first red) = 2/4.
- First draw ke baare mein kuch nahi pata: P(second red) = 3/5, because har position mein red milne ki marginal probability same hai.

**Why decision-making mein useful hai?**

- Spam classifier: P(spam | message contains suspicious link).
- Quality control: P(defect | machine A made product).
- OCR example: P(recognition error | text is blurred). Agar blurred crop par error chance high hai, quality check ya special preprocessing apply kar sakte ho.
- Diagnostic testing: P(condition | positive result) estimate karne ke liye base rate aur test characteristics ki zaroorat hoti hai.

**Exam trap:** P(A|B)=0.8 ka matlab yeh nahi ki P(B|A)=0.8, ya B necessarily A ka cause hai.

**Quick check:** 200 images mein 50 blurred hain; blurred images mein 15 recognition failures hain. P(failure | blurred)? **Answer:** 15/50 = 30%, not 15/200.

---

#### 1.1.2 Bayes' Theorem and Its Significance

**Intuition — probability ko reverse karna**

Suppose ek model ke test results ke baare mein tumhe pata hai ki object present hone par model kitni baar positive predict karta hai. Real question aksar reverse hota hai: positive prediction milne par object sach mein present hone ka chance kitna hai? Bayes' theorem isi reverse conditional probability ko calculate karta hai.

$$P(A\mid B)=\frac{P(B\mid A)P(A)}{P(B)}$$

- Prior P(A): evidence se pehle belief.
- Likelihood P(B|A): A true ho to evidence B kitna likely hai?
- Evidence P(B): B hone ki overall probability, A true ho ya false.
- Posterior P(A|B): B dekhne ke baad updated belief.

Do exhaustive cases A aur Aᶜ ke liye:

$$P(A\mid B)=\frac{P(B\mid A)P(A)}{P(B\mid A)P(A)+P(B\mid A^c)P(A^c)}$$

Multiple mutually exclusive aur exhaustive hypotheses A₁,…,Aₙ ke liye denominator Σ P(B|Aⱼ)P(Aⱼ) hota hai.

**Worked example — rare-event detector (base rate fallacy)**

Assume 10,000 products. Defective prevalence 1%, detector sensitivity 95%, specificity 90%.

| Actual condition | Number | Flagged positive |
|---|---:|---:|
| Defective | 100 | 95 |
| Non-defective | 9,900 | 990 |
| Total | 10,000 | 1,085 |

Step by step:

1. Prior P(defect) = 0.01, P(no defect) = 0.99.
2. Likelihood P(flag | defect) = 0.95.
3. P(flag | no defect) = 1 − specificity = 0.10.
4. True positive joint probability = 0.95 × 0.01 = 0.0095.
5. Total positive probability = 0.0095 + 0.10 × 0.99 = 0.1085.
6. Posterior = 0.0095/0.1085 ≈ 0.0876 = **8.76%**.

95% sensitivity hone ke baad bhi positive flag ka matlab 95% chance of defect nahi hai. Reason: non-defective items itne zyada hain ki unka 10% false-alarm rate true detections se kaafi bada ho jata hai. Base rate ignore karna **base rate fallacy** hai. Isi exact reasoning ka use hypothetical medical-test examples mein bhi hota hai.

**Worked example — evidence strong ho to belief kaise update hota hai**

Two factories equally likely hain to produce an item. A ka defect rate 2%, B ka 8%. Item defective nikla.

$$P(B\mid D)=\frac{0.08\times0.5}{0.02\times0.5+0.08\times0.5}=0.8$$

Prior B = 50%; defect evidence ke baad posterior B = 80%. Defect ne evidence diya, lekin B certain nahi hua.

**Applications:** Naive Bayes (features ko class ke given conditionally independent assume karta hai), Bayesian inference (parameters ka belief update), Bayesian optimization, probabilistic models, decision theory (posterior plus costs).

**Exam trap:** Likelihood, posterior aur prior interchangeable nahi hain. Evidence denominator ko omit karoge to normalized posterior nahi milega.

**Quick check:** Agar positive signal A ke under aur not-A ke under equally likely hai, posterior prior se change hoga? **Answer:** Nahi; signal informative nahi hai.

---

#### 1.1.3 Independent vs. Dependent Events

**Independent:** B hone se A ka chance change nahi hota. Do fair coin flips mein first heads mila, second heads ka probability phir bhi 1/2 hai.

$$P(A\cap B)=P(A)P(B)$$

Agar relevant denominators positive hain, equivalently P(A|B)=P(A) aur P(B|A)=P(B).

**Dependent:** Condition milne par chance change hota hai. Cards without replacement: first ace nikalne ke baad second ace chance 3/51, instead of original 4/52.

**Worked example — with vs without replacement**

Bag: 4 green, 6 yellow.

- With replacement: P(two green) = 4/10 × 4/10 = 0.16.
- Without replacement: P(two green) = 4/10 × 3/9 = 0.1333.

Multiplication dono mein valid hai, but second probability correctly conditional honi chahiye. P(A)P(B) directly sirf independence par valid hai.

| Concept | Independent | Mutually exclusive |
|---|---|---|
| Can both occur? | Usually yes | No |
| P(A ∩ B) | P(A)P(B) | 0 |
| B informs about A? | No | B implies not-A |
| Example | Two dice results | Same die shows 2 and 5 |

A aur B nonzero probability wale mutually exclusive events independent **nahi** hain. Example: ek die par A=even, B=odd. P(A)=P(B)=0.5, but joint=0, not 0.25.

**Conditional independence:** A and B may appear related because common factor C dono ko affect karta hai. Given C, separate processes independent ho sakte hain. Example: same illumination condition fix karne ke baad do independent camera sensor readings ka noise independent assume kar sakte ho. Formula P(A∩B|C)=P(A|C)P(B|C).

**Independence transitive nahi hai:** A and B independent aur B and C independent hone se A and C independent automatically nahi. Example: A=first coin heads, B=second coin heads, C=first coin tails. A/B and B/C independent, A/C mutually exclusive.

**Quick check:** P(A)=0.4, P(B)=0.5, P(A∩B)=0.2. Independent? **Answer:** Yes, 0.4×0.5=0.2.

---

### Topic 1.2: Describing Probability Distributions and Density Functions

#### 1.2.1 Discrete vs. Continuous Probability Distributions

**Random variable:** Outcome ko numeric value dene ka rule. E.g., coin flips ke heads count ko X bol do. Distribution batata hai X ki possible values aur unki probabilities ka pattern.

**Discrete:** Countable values — 0,1,2,… ya finite set. PMF (Probability Mass Function) har exact value ko probability assign karta hai.

Example: fair die X ∈ {1,2,3,4,5,6}, P(X=3)=1/6. All values ki probability sum 1.

**Continuous:** Interval mein infinitely many uncountable values possible. Actual time 2.1s, 2.11s, 2.111s… ho sakta hai. PDF (Probability Density Function) curve ki height density hai. Interval ki probability curve ke neeche area se milti hai.

$$P(a\le X\le b)=\int_a^b f(x)\,dx$$

Exact point ka probability zero hota hai in an absolutely continuous distribution; iska matlab woh value impossible nahi, balki interval width zero hai.

**Example:** X uniformly distributed over 0 to 10 seconds. Density 1/10=0.1 per second.
- P(2≤X≤5)=0.1×3=0.3.
- P(X=5)=0.

| | Discrete PMF | Continuous PDF |
|---|---|---|
| Outcomes | Countable | Continuous interval |
| Point value | Actual probability | Density only |
| Total | Σ P(X=x)=1 | ∫ f(x)dx=1 |
| Examples | Defect count, die | Latency, height |

**CDF: Cumulative Distribution Function**

CDF dono types ke liye F(x)=P(X≤x). Yeh accumulated probability hai. Always non-decreasing; values 0 to 1.

- Die: F(3)=3/6=0.5; step graph.
- Uniform(0,10): F(3)=3/10=0.3; straight rising line between 0 and 10.
- P(a<X≤b)=F(b)−F(a) for either type.

A continuous distribution ka CDF continuous hota hai, but necessarily smooth/differentiable everywhere nahi.

**Exam trap:** Rounded measurement e.g. recorded height in integer centimeters discrete values store kar sakta hai, although underlying height continuous model ho sakti hai. Probability distribution appropriate measurement model par depend karti hai.

**Quick check:** Number of OCR errors in one document? **Answer:** Discrete. Time required to process it? Usually modeled continuous.

---

#### 1.2.2 Key Probability Distributions

Distribution choose karne ke liye pehle question samjho: single success/failure, fixed trials mein count, fixed interval mein count, equally likely outcomes, ya bell-shaped continuous values?

##### Normal (Gaussian) Distribution

Bell-shaped symmetric continuous distribution. μ center hai, σ spread.

$$f(x)=\frac{1}{\sigma\sqrt{2\pi}}\exp\!\left(-\frac{(x-\mu)^2}{2\sigma^2}\right),\quad \sigma>0$$

Normal model N(μ,σ²) notation mein doosra parameter variance hai.

- Mean = median = mode = μ.
- σ badhao → curve wider, peak lower (total area 1).
- μ badhao → curve right shift, shape same.
- Skewness zero, kurtosis 3 (excess kurtosis zero).
- Empirical rule: approximately 68% within μ±σ; 95% within μ±2σ; 99.7% within μ±3σ. Normal model ke liye, har arbitrary dataset ke liye nahi.

**Z-score:** value mean se kitne standard deviations door hai.

$$Z=\frac{X-\mu}{\sigma}$$

Example: Model performance score N(70, 10²). Score 85 ka Z=(85−70)/10=1.5. Score 70 se 1.5 SD above hai. 60 to 80 ka area approximately 68%. Standard normal N(0,1) use karke probability table/CDF access kar sakte hain.

Use cases: measurement errors, approximately normal biological measurements, sampling means, Gaussian modeling. Linear regression inference mein normality assumption errors par hoti hai, predictors par automatically nahi.

##### Bernoulli Distribution

Ek single trial: success=1, failure=0. Success probability p, failure 1−p (0≤p≤1).

$$P(X=1)=p,\quad P(X=0)=1-p$$

E[X]=p, Var(X)=p(1−p).

Example: OCR word correctly recognized with probability 0.9. X=1 correct, X=0 incorrect. Expected X=0.9; variance=0.9×0.1=0.09. Expected value 0.9 koi possible single outcome nahi, long-run fraction / average hai.

##### Binomial Distribution

Fixed n independent Bernoulli trials, same p each time. X counts number of successes.

$$P(X=k)=\binom nk p^k(1-p)^{n-k}$$

Combination n choose k batata hai successes ke positions kitne ways choose kar sakte hain. Mean=np; variance=np(1−p); SD=√(np(1−p)).

**Mnemonic BINS:** Binary outcomes, Independent trials, Number fixed, Same p.

Example: 5 independent fair flips; exactly 3 heads.
- Choose positions: C(5,3)=10.
- One specific pattern probability (0.5)³(0.5)²=1/32.
- Total 10/32=0.3125.

Example: 10 independent predictions, each correct probability 0.8. Expected correct predictions=8; variance=1.6. Real outcomes 0 to 10 ho sakte hain.

Bernoulli single flip hai; Binomial count of successes from multiple flips. Binomial n=1 Bernoulli hai.

Large n mein np and n(1−p) sufficiently large hon, tab normal approximation reasonable hoti hai (common rules 5 or 10; context dependent). Individual problem assumptions check karo.

##### Poisson Distribution

Fixed time, area ya space interval ke andar event count. Number of opportunities fixed hona zaroori nahi. λ = expected event count for that interval.

$$P(X=k)=\frac{\lambda^k e^{-\lambda}}{k!}$$

Mean = variance = λ; SD=√λ. Standard homogeneous Poisson process mein independent increments, roughly constant rate, aur tiny interval mein multiple arrivals ka chance negligible compared with one arrival hota hai.

Example: average 4 independent requests per hour. P(exactly 2 requests in one hour) = 4²e⁻⁴/2! ≈ 0.1465. Half-hour ke liye same rate par λ=2; P(no request)=e⁻²≈0.1353.

**Binomial vs Poisson:** 100 independent products, defective probability fixed 0.01 → Binomial(100,0.01). Rare events aur large n hone se Poisson(λ=1) approx reasonable. Direct count of defects per fixed area with appropriate rate assumptions → Poisson model.

If arrivals come in bursts or actual rate changes sharply, simple Poisson may not fit.

##### Uniform Distribution

Discrete: n equally likely values. Fair die PMF 1/6.

Continuous Uniform(a,b): equal-length subintervals ki probability equal. Individual exact values ka probability zero.

$$f(x)=\begin{cases}1/(b-a),&a\le x\le b\\0,&\text{otherwise}\end{cases}$$

Mean=(a+b)/2; variance=(b−a)²/12; CDF inside interval=(x−a)/(b−a).

Example: randomized waiting time Uniform(0,20) minutes. P(5≤X≤10)=5/20=0.25; mean=10; variance=400/12≈33.33 minutes².

Use cases: simulation, uniform random sampling. A uniform prior is a modeling choice, not universally noninformative under every parameterization.

| Distribution | Ask yourself | Example |
|---|---|---|
| Bernoulli | One binary trial? | One word correct/incorrect |
| Binomial | Fixed independent trials, same p? | Correct words among 10 under assumptions |
| Poisson | Count in fixed interval, at a rate? | Requests per hour |
| Normal | Continuous, approximately symmetric bell? | Measurement noise |
| Uniform | Equal probabilities for discrete outcomes/equal-length intervals? | Fair die or random number |

**Quick check:** Average 3 events/minute, number observed in 2 minutes? **Answer:** Poisson with λ=6 if rate/process assumptions hold.

---

#### 1.2.3 Probability Density Functions (PDF) and Their Role in Modeling Uncertainty

PDF ko probability ka concentrated map samjho. Curve ki height directly probability nahi; **width × height (or integral)** gives probability.

Requirements: f(x)≥0; total integral over support=1. Density can exceed 1; area cannot exceed 1.

Example: Uniform(0,0.5); f(x)=2 on this interval. Height 2 seemingly >100%, but total area 2×0.5=1. P(0.1≤X≤0.3)=2×0.2=0.4. Units of density inverse units of X hote hain.

PDF and CDF relation:

$$F(x)=\int_{-\infty}^{x}f(t)\,dt,\qquad f(x)=F'(x)\ \text{where differentiable}$$

**How we use densities:**
- Uncertainty description: probability intervals aur quantiles calculate.
- Expected value: E[X]=∫ xf(x)dx. Variance: ∫(x−μ)²f(x)dx.
- Maximum Likelihood Estimation: independent observations ke liye likelihood L(θ)=∏f(xᵢ|θ); parameter θ choose karo jo likelihood maximize kare. Log-likelihood turns product into sum. Likelihood is a function of θ after observing x, not itself a normalized probability distribution over θ.
- Generative modeling: e.g., Gaussian mixture weighted PDF f=w f₁+(1−w)f₂, representing two underlying populations.
- Bayesian inference: posterior density proportional to likelihood × prior; normalize to area 1.
- Goodness of fit: empirical data ko model distribution se compare.

**Worked example:** Two candidate Gaussian models have same center but different spreads. Tight cluster of observations generally gives higher likelihood to smaller spread model, all else equal; far-out observations may favor wider spread. Exact likelihood product compare karna hota hai, not just peak height.

**Quick check:** PDF at x=3 is 1.4. Is model automatically invalid? **Answer:** No; nonnegative density with total area 1 can have height >1.

---

### Topic 1.3: Identifying Probability Rules and Basic Computation

#### 1.3.1 Probability Operations: Union, Intersection, and Complement

Probability operations ko Venn diagram ki tarah imagine karo. Circle A = English documents, circle B = low-light documents.

- A ∪ B (OR): A, B, ya dono.
- A ∩ B (AND): overlapping portion, both.
- Aᶜ (NOT A): outside A.

Probability axioms: P(A)≥0, P(S)=1, disjoint events ki probabilities add hoti hain (countable additivity).

$$P(A\cup B)=P(A)+P(B)-P(A\cap B)$$

Overlap subtract karna double counting correct karta hai.

$$P(A\cap B)=P(A)P(B\mid A)=P(B)P(A\mid B)$$

If independent, intersection=P(A)P(B). If mutually exclusive, intersection=0.

$$P(A^c)=1-P(A)$$

**Worked example — OR vs AND**

100 images: 40 noisy, 30 blurry, 10 both.
- P(noisy OR blurry)=(40+30−10)/100=0.60.
- P(noisy AND blurry)=0.10.
- Neither=1−0.60=0.40.
- Only noisy=0.40−0.10=0.30.
- Are independent? 0.4×0.3=0.12 ≠ 0.10, so no.

**At least one trick:** At least one head in 3 independent fair flips. Direct calculation would sum 1,2,3 heads. Easy complement: P(no heads)=(1/2)³=1/8; P(at least one)=7/8.

At least one ≠ exactly one. Exactly one head probability = 3/8 in 3 flips.

**De Morgan's laws:**
- NOT(A OR B) = NOT A AND NOT B.
- NOT(A AND B) = NOT A OR NOT B.

**Three-event inclusion-exclusion:** Add individual probabilities, subtract every pairwise intersection, add triple intersection back. Chain rule P(A∩B∩C)=P(A)P(B|A)P(C|A∩B).

Example chain: 80% crop passes blur filter, 90% of passed crops pass contrast filter, 95% of those pass size filter. Overall pass-all=0.8×0.9×0.95=0.684.

**Quick check:** Two mutually exclusive events have chances 0.2 and 0.3. P(A OR B)=**0.5**; P(A AND B)=**0**.

---

#### 1.3.2 Law of Total Probability

Kisi event ke overall probability ko different groups ke conditional probabilities se build karna. Groups ek partition hone chahiye: mutually exclusive (overlap nahi), exhaustive (sab covered).

$$P(A)=\sum_i P(A\mid B_i)P(B_i)$$

Weighted average: larger group ka contribution naturally zyada.

**Worked example — production quality**

| Machine | Share of items | Defect rate | Joint probability |
|---|---:|---:|---:|
| A | 0.40 | 0.02 | 0.008 |
| B | 0.35 | 0.03 | 0.0105 |
| C | 0.25 | 0.05 | 0.0125 |
| Total | 1 | | 0.031 |

Overall defect chance 3.1%, not simple arithmetic average of 2%,3%,5%. Production shares weights hain.

Ab defective item mil gaya: Bayes se P(C|defect)=0.0125/0.031≈40.32%, even though C produces only 25%.

Binary partition: P(A)=P(A|B)P(B)+P(A|Bᶜ)P(Bᶜ).

Decision tree: first split group par, then event probability per group; each path multiply, relevant paths add. Mixture models aur Bayesian evidence mein same idea. Law of total expectation E[X]=E[E[X|Y]] isi weighted averaging ko conditional expected values tak extend karta hai.

**Quick check:** 60% images documents hain, error 5%; 40% scene images, error 15%. Overall error = 0.6×0.05+0.4×0.15=**9%**.

**Subdomain 1 revision:** Conditional = restricted group; Bayes = reverse conditional; independent = probability unchanged; PMF = points, PDF = density/area; choose distributions by generating process; AND = chain, OR = overlap correction, NOT = complement; total probability = weighted average.

---

## Subdomain 2: Describing Statistical Inference

### Topic 2.1: Identifying Statistical Parameters and Variability

#### 2.1.1 Key Statistical Parameters

Statistical inference ka goal limited data (sample) se population ke baare mein reliable conclusions nikalna hai. Isse pehle data ke center aur spread ko describe karna seekhte hain.

##### Mean (Expected Value)

Mean arithmetic average hai. Imagine saare observations ki values equally redistribute karo; each observation ko average milta hai.

$$\mu=\frac{1}{N}\sum_{i=1}^{N}x_i,\qquad \bar{x}=\frac{1}{n}\sum_{i=1}^{n}x_i$$

μ population mean; x̄ sample mean; N population size; n sample size. Random variable expectation:
- Discrete: E[X]=Σ xP(X=x).
- Continuous: E[X]=∫ xf(x)dx.

Example: scores 2,4,4,6,9. Mean=25/5=5. Random variable fair die expectation=(1+2+3+4+5+6)/6=3.5, even though die kabhi 3.5 nahi dikhata.

Properties:
- E[aX+b]=aE[X]+b.
- E[X+Y]=E[X]+E[Y] (independence needed nahi).
- For independent X,Y, E[XY]=E[X]E[Y] (assuming finite expectations); reverse criterion generally independence prove nahi karta.

##### Median

Sorted values ka middle, 50th percentile.
- Odd n: position (n+1)/2 (1-based).
- Even n: middle two ka average.

Example: [2,4,4,6,9] median=4. [2,4,6,8] median=(4+6)/2=5.

Median robust to extreme values. Employees' salary example, amounts in thousands: 30,35,40,45,350. Mean=100; median=40. Typical employee describe karne ke liye median better ho sakta hai.

Symmetric distribution mein mean and central median coincide when mean exists; common right-skewed data often mean>median and left-skewed often mean<median, but these are heuristics, not universal laws.

##### Mode

Most frequent value. [2,4,4,6,9] mode=4. Categories like file type: PDF, PDF, JPG, PNG → PDF mode. Multiple equally frequent modes possible; if all observations unique, often no useful mode reported.

Normal distribution: mean=median=mode. Poisson with noninteger λ: mode=floor(λ); positive integer λ: λ and λ−1 both modes.

##### Variance and Standard Deviation

Do teams same average score achieve kar sakti hain, but consistency different:

Team A: 48,50,52. Team B: 30,50,70. Dono mean 50, but Team B has much larger spread.

Variance calculates squared distances from mean (positive and negative errors cancel na hon, aur large deviations penalize hon).

Population variance:
$$\sigma^2=\frac{1}{N}\sum_{i=1}^{N}(x_i-\mu)^2$$

Sample variance:
$$s^2=\frac{1}{n-1}\sum_{i=1}^{n}(x_i-\bar{x})^2$$

SD = √variance. Variance units squared, SD original units.

**Worked example:** Observations [2,4,4,6,9], mean=5.

| Value | Deviation from 5 | Squared deviation |
|---:|---:|---:|
| 2 | −3 | 9 |
| 4 | −1 | 1 |
| 4 | −1 | 1 |
| 6 | 1 | 1 |
| 9 | 4 | 16 |
| Sum | 0 | 28 |

If these five constitute entire population: σ²=28/5=5.6, σ≈2.37.
If iid sample from a larger population with unknown mean: s²=28/4=7, s≈2.65.

**Why n−1? (Bessel correction)** Mean sample se estimate karte ho, so residual deviations ka sum forced zero. n−1 independent deviations remain. Dividing by n tends to underestimate population variance (iid sample, finite variance); n−1 gives unbiased variance estimator. Sample SD itself exactly unbiased generally nahi.

Variance ≥0; zero only if values constant. Extreme outlier squares dominate. SD is dispersion of individual observations, **not** standard error of a mean.

**Coefficient of variation:** CV=(s/x̄)×100% for meaningful positive ratio-scale mean (not when mean near zero or arbitrary zero). Relative variability compare karta hai.
Example: process A mean 100ms, SD 10ms (CV 10%); B mean 20ms, SD 4ms (CV 20%). A absolute spread larger but relatively more stable.

**Exam trap:** Variance units kg², SD units kg. Mean not necessarily median. Adding constant shifts mean/median, not variance; multiplying values by a scales variance by a² and SD by |a|.

**Quick check:** [5,5,5] sample variance? **Answer:** 0. Scores [5,5,5] plus extreme 100: mean substantially increases, median stays 5.

---

#### 2.1.2 Covariance vs. Correlation

Covariance asks: jab X apne mean se above hai, kya Y bhi generally above hai? Same direction product positive; opposite direction negative.

$$\operatorname{Cov}(X,Y)=E[(X-\mu_X)(Y-\mu_Y)]$$

Sample covariance:
$$s_{XY}=\frac{\sum_i(x_i-\bar{x})(y_i-\bar{y})}{n-1}$$

Positive covariance = tend to move together; negative = opposite direction; zero = no linear covariance, possible nonlinear relation. Covariance magnitude units par dependent and unbounded.

**Worked example:** X = [1,2,3], Y = [2,4,6]. Means X=2, Y=4.

| X | Y | X−2 | Y−4 | Product |
|---:|---:|---:|---:|---:|
| 1 | 2 | −1 | −2 | 2 |
| 2 | 4 | 0 | 0 | 0 |
| 3 | 6 | 1 | 2 | 2 |

Sample Cov=4/(3−1)=2. Sample SDs: sX=1, sY=2.

**Pearson correlation** standardized covariance hai:
$$r=\frac{s_{XY}}{s_Xs_Y}=\frac{\sum_i(x_i-\bar{x})(y_i-\bar{y})}{\sqrt{\sum_i(x_i-\bar{x})^2\sum_i(y_i-\bar{y})^2}}$$

Here r=2/(1×2)=1. Perfect increasing linear relationship. Agar Y reverse [6,4,2] ho, covariance −2 and r=−1.

- −1≤r≤1, unitless.
- Close to +1 or −1 strong linear association.
- r near zero means weak/no linear relationship, not no relationship.
- Symmetric, Cor(X,Y)=Cor(Y,X).
- Positive rescaling and translation do not alter r; negative rescaling of one variable flips sign.
- If X or Y constant, SD=0 so Pearson correlation undefined.

If Y in different units (multiply by 100), covariance becomes 200 but correlation still 1. Correlation easier to compare across pairs.

**Nonlinear relationship with zero correlation:** X=[−2,−1,0,1,2], Y=X²=[4,1,0,1,4]. Symmetric X: linear covariance zero, but Y fully determined by X! Zero correlation does not imply independence. Independence implies zero covariance when relevant finite moments exist.

**Correlation ≠ causation:** Ice cream sales and air conditioner usage both rise with temperature. Temperature common factor ho sakta hai, one doesn't necessarily cause other.

| | Covariance | Correlation |
|---|---|---|
| Direction | Sign | Sign |
| Magnitude | Units-dependent | Standardized strength |
| Range | Unbounded | [−1,1] |
| Units | X units × Y units | None |
| Zero | No linear covariance | No linear correlation |

**Quick check:** r=−0.9 vs r=+0.4, stronger linear association? **Answer:** −0.9 (use absolute magnitude for strength, sign for direction).

---

### Topic 2.2: Recognizing Statistical Sampling

#### 2.2.1 Sampling Techniques and Their Role in Making Inferences

Imagine company ke 1 lakh OCR documents ka quality estimate chahiye. Sab manually label karna expensive. Chhota representative sample lo, errors measure karo, population performance estimate karo.

- Population: target entire group.
- Sample: selected subset.
- Parameter: population quantity, e.g. true accuracy p.
- Statistic: computed from sample, e.g. sample accuracy p̂.
- Sampling distribution: statistic ka distribution if sampling procedure repeatedly repeat ho. It is not the distribution of raw observations in a single sample.

**Six sampling methods — distinguish how groups chosen**

##### Simple random sampling (SRS)
Complete population list se random n observations, without replacement: har size-n subset equally likely. Example: 10,000 document IDs se random 500. Pros: transparent, probability-based. Cons: requires frame, rare categories miss ho sakti hain.

##### Stratified sampling
Population ko important non-overlapping strata mein divide karo; har stratum se random sample. Strata internally similar on relevant dimension ho to precision improve ho sakti hai.

Example: 800 English and 200 Hebrew documents. 100 samples proportional allocation: 80 English, 20 Hebrew. If minority group study karna hai 50+50 choose kar sakte ho, but overall population estimate mein actual stratum weights use karo.

##### Cluster sampling
Natural groups (e.g. files grouped by office/scanner/school) banao. Few clusters randomly choose karo, all or some units within clusters sample. Cost-effective when spread-out population. But within-cluster similarity reduces independent information, often increases sampling variance vs SRS at same n.

Example: 100 schools mein se 10 random schools choose, selected schools ke students survey.

**Stratified vs cluster — exam trap:** Strata mein *every group* represented; clusters mein *some groups* randomly select. Stratification precision improve karna aim; clustering logistics/cost reduce karna aim. Homogeneous strata generally useful; clusters ideally individually diverse, but actual clusters often internally correlated.

##### Systematic sampling
Random start, then every kth observation. k≈N/n.

Example: 1,000 files, sample 100. k=10, random start=7 → 7,17,27,…,997. If every 10th file comes from same machine, periodic pattern bias kar sakta hai. Random start important.

##### Convenience sampling
Jo easily available, usko sample. Example: only desk neighbors survey. Fast, but likely selection bias. Probability of selection unknown; representative population inference difficult.

##### Purposive sampling
Researcher deliberately selects subject matter experts or specific cases. Example: only senior OCR engineers for expert interviews. Useful targeted insights but population-wide statistical estimates generally not justified without further assumptions.

| Method | Selection | Main issue/use |
|---|---|---|
| SRS | Random individual units | Need complete list |
| Stratified | Random within all strata | Minority coverage, precision, weights |
| Cluster | Random clusters | Lower collection cost, correlated units |
| Systematic | Random start + every kth | Periodicity |
| Convenience | Easily available | Selection bias |
| Purposive | Deliberate criteria | Targeted, subjective |

**Sampling error vs bias:** Random estimate population se different ho sakta hai even if design fair; that's sampling variability. Systematically wrong selection is bias. Larger biased sample can become very precise around wrong answer. Example: testing only pristine document images overestimates accuracy on real-world mixed images.

**Quick check:** Har department se 20 randomly chosen employees? **Answer:** Stratified. Randomly 3 departments choose, then survey all employees of those departments? Cluster.

---

#### 2.2.2 Central Limit Theorem (CLT)

**Intuition:** Raw data weird skewed ho sakta hai. But if repeated random samples le kar each sample ka average calculate karo, averages ka distribution generally bell-shaped move karta hai as sample size grows, under CLT conditions.

Imagine delivery times mostly small but some huge delays. 1 observation could be extreme. Average of 100 independent observations extremes ko smooth karta hai. Ab repeatedly 100 deliveries sample karo aur means plot karo — sampling distribution often approximately normal.

Classical iid CLT: observations independent and identically distributed with finite mean μ and finite positive variance σ². As n increases:

$$\frac{\bar{X}-\mu}{\sigma/\sqrt n}\xrightarrow{d}N(0,1)$$

For large n, write approximately X̄ ~ N(μ,σ²/n), with variance as second parameter.

$$E[\bar X]=\mu,\qquad SE(\bar X)=\frac{\sigma}{\sqrt n}$$

**Three distributions ko confuse mat karo:**
1. Population distribution: individual data, may be non-normal.
2. One sample distribution: observations in current sample.
3. Sampling distribution of mean: repeated samples ke means.

CLT third distribution ke baare mein hai, individual observations normal nahi ho jaate.

**Worked example:** Population mean 50, SD 10, iid sample n=100.
- Mean of averages=50.
- Variance of averages=100/100=1.
- SE=10/10=1.
- P(49<X̄<51)=P(−1<Z<1)≈0.683.

Original individuals ka SD ab bhi 10; 100-size averages ka SD 1. Yeh precision difference hai.

**When n=30 enough?** Common heuristic, guarantee nahi. Highly skewed/heavy-tailed finite-variance populations may need much larger n. If population normal and iid, sample mean exactly normal for any n. Very strong dependence or infinite variance classical CLT assumption break karti hai.

Applications: confidence intervals, normal approximations, hypothesis tests for means; inference from averages. For proportions under appropriate independence and enough successes/failures, similar normal approximations.

**CLT vs Law of Large Numbers:** LLN says sample mean converges towards population mean under suitable conditions; CLT describes scaled fluctuations around mean and approximate distribution.

**Quick check:** Increasing n makes raw height data more normal? **Answer:** No. Sampling distribution of average heights becomes more nearly normal under CLT.

---

#### 2.2.3 How Increasing Sample Size Affects Variability

For iid observations with variance σ²:

$$SE(\bar X)=\frac{\sigma}{\sqrt n}$$

Sample SD s estimates σ; estimated SE=s/√n. **SD measures individual variability; SE measures estimator variability.** Increasing n does not automatically reduce individual population variability.

Example: factory output measurement SD=20 units.

| n | SE | Relative SE vs n=25 |
|---:|---:|---:|
| 25 | 4 | 1 |
| 50 | 2.83 | 0.707 |
| 100 | 2 | 0.5 |
| 400 | 1 | 0.25 |

- Double sample → SE ×1/√2 ≈0.707 (29.3% reduction).
- Quadruple sample → SE halves.
- Multiply n by 9 → SE one-third.

**Confidence intervals:** Known σ and normal/large-n assumptions, approximate 95% CI for mean:
$$\bar x\pm1.96\frac{\sigma}{\sqrt n}$$

Example: x̄=100, σ=20, n=100 → SE=2; interval [96.08,103.92]. n=400, same x̄/σ → [98.04,101.96]. Width half.

95% frequentist CI ka correct interpretation: repeated samples and same method se constructed intervals about 95% of times true fixed μ contain karenge (under model assumptions). Ek realized interval includes μ or not; classical interpretation 95% probability that fixed μ is in this already observed interval nahi.

**Testing:** Same nonzero observed mean difference, smaller SE → larger absolute test statistic; under fixed real effect, power generally improves. Large n can make tiny practically irrelevant effect statistically significant. Always inspect effect size / CI, not just p-value.

**Sampling design caution:** Correlated repeated records (e.g., crops from same document) may have lower effective sample size than nominal count. Increasing records alone cannot repair bias. Formula assumes appropriate independence; other designs need adjusted SE.

**Quick check:** Current n=100 and SE=5, target SE=2.5. Required n? **Answer:** 400 (4×). Not 200.

---

### Topic 2.3: Explaining Basics of Hypothesis Testing

#### 2.3.1 Null and Alternative Hypotheses

Hypothesis testing decision-making under uncertainty hai. Sample data dekh kar ask: agar baseline claim true hota, kya observed evidence itna unusual hota ki us claim ke against conclude karein?

- H₀ (null): default claim; often no effect/no difference/equality.
- Hₐ or H₁ (alternative): meaningful competing claim.
- α significance level: prechosen allowed Type I error probability bound for test.
- Test statistic: sample estimate ko expected null value aur uncertainty se compare karta hai.
- p-value: assuming H₀ and test assumptions, probability of a test statistic as or more extreme than observed in specified alternative direction(s).

**Example — OCR latency claim:** Baseline average latency is 100 ms. New optimizer improve karta hai?

| Research question | H₀ | H₁ |
|---|---|---|
| Any change? | μ=100 | μ≠100 |
| Faster (lower time)? | μ≥100 | μ<100 |
| Slower (higher time)? | μ≤100 | μ>100 |

One-sided tests calculation usually boundary μ=100 par define hota hai. Direction analysis se pehle choose karo, after data not to chase smaller p.

**p-value intuition — courtroom style but statistical**

If H₀ assumes no change, imagine thousands repeated experiments under same null. Count how often sample produces result at least as extreme as observed appropriate test. A small p says data are unusual under H₀ + assumptions. It is not P(H₀ true | data), not chance result is merely coincidence, not effect size.

Example α=0.05:
- p=0.02: reject H₀.
- p=0.20: fail to reject H₀.
- convention often reject if p≤α.

Fail to reject does NOT prove H₀. Maybe sample insufficient, large noise, small effect. Reject does not prove alternative absolutely.

**One-tailed vs two-tailed:** A two-sided test treats unusually high/low estimates as evidence. One-sided checks prespecified direction only. If standard normal Z=−2.1, left-tail p≈0.018; two-sided p≈0.036. Right-tail p≈0.982, wrong direction for right-sided evidence.

**Decision table**

| Your decision | H₀ actually true | H₀ actually false |
|---|---|---|
| Reject H₀ | Type I error | Correct detection |
| Fail to reject H₀ | Correct non-rejection | Type II error |

**Exam trap:** Significance of a test and significance in business not same. E.g. a reliable average latency improvement of 0.1 ms may be statistically significant, but not useful enough for deployment.

**Quick check:** p=0.08, α=0.05. Verdict? **Answer:** Fail to reject H₀; evidence insufficient at chosen α, not proven equal.

---

#### 2.3.2 Z-tests, T-tests, and Chi-square Tests

Test choose karte time ask: response continuous mean hai ya categorical counts? Population SD known hai? Independent groups ya before-after same subjects?

##### Z-test — known population SD, or appropriate large-sample proportion test

One-sample mean:
$$Z=\frac{\bar X-\mu_0}{\sigma/\sqrt n}$$

Example: reference mean=100, known σ=10, n=25, x̄=104; normal population assumption.
- SE=10/5=2.
- Z=(104−100)/2=2.
- Two-sided α=.05 critical ±1.96; |2|>1.96, reject H₀.
- Two-sided p≈0.0455. Observed mean differs significantly at 5% under assumptions.

If population mean comparison σ unknown, use t-test rather than assuming an arbitrary known σ (t approximates z for large df).

Two independent population means, known σ₁, σ₂, test zero difference:
$$Z=\frac{\bar X_1-\bar X_2}{\sqrt{\sigma_1^2/n_1+\sigma_2^2/n_2}}$$

One-sample proportion:
$$Z=\frac{\hat p-p_0}{\sqrt{p_0(1-p_0)/n}}$$

Example: historical success proportion p₀=.8; n=400, observed .85. Null SE=√(.8×.2/400)=.02; Z=2.5. Right-tail p≈.0062. Need enough expected successes and failures under H₀ and independent observations.

##### T-test — population SD unknown

One-sample:
$$t=\frac{\bar X-\mu_0}{s/\sqrt n},\quad df=n-1$$

Example: n=9, x̄=53, hypothesized μ₀=50, s=6. SE=2, t=1.5, df=8. Two-sided 5% critical about 2.306; fail to reject. Sample small, approximately normal population/no strong outliers important.

t distribution heavier tails than standard normal because denominator estimated from sample. At more df → approaches normal. T-tests useful even with large n when σ unknown.

**Independent two-sample Welch t-test**
$$t=\frac{\bar X_1-\bar X_2}{\sqrt{s_1^2/n_1+s_2^2/n_2}}$$

Welch does not require equal variances; df uses Welch-Satterthwaite formula. If equal-variance assumption justified, pooled t can be used with pooled variance and df=n₁+n₂−2. Independent group comparison: separate random groups of users, e.g. two experimental conditions.

**Paired t-test:** SAME items measured before/after or deliberately matched pairs. Form one difference per pair, then one-sample t-test on differences.

$$t=\frac{\bar d}{s_d/\sqrt n},\qquad df=n-1$$

Example: same 5 documents processing latency reductions [2,4,3,5,1] ms; mean reduction=3, s_d=√2.5≈1.581, SE≈.707, t≈4.243, df=4. Two-sided critical 2.776 at α=.05, reject zero mean reduction under assumptions. Pairing controls document-to-document variation; observations across pairs should be independent. Normality relevant to differences for small n.

**Exam trap:** Two different groups → independent t. Same subjects before/after → paired t. Large n doesn't magically make unknown σ known.

##### Chi-square (χ²) tests — observed vs expected categorical frequencies

$$\chi^2=\sum\frac{(O-E)^2}{E}$$

Differences square so statistic nonnegative; large value indicates departure from null expectation. Not test of mean differences.

**Goodness of fit:** One categorical variable, compare observed counts vs expected proportions.
Example: die rolled 60 times, observed counts [8,12,9,11,10,10]. Fair die H₀ expects 10 each. χ²=(4+4+1+1+0+0)/10=1; df=6−1=5 (no fitted parameters). 5% critical ≈11.07, fail to reject fair distribution. Does not prove die fair. If parameters estimated from these counts, df may require reduction.

**Test of independence:** Two categorical variables, asks association.

| | Success | Failure | Row total |
|---|---:|---:|---:|
| Model A | 80 | 20 | 100 |
| Model B | 60 | 40 | 100 |
| Column total | 140 | 60 | 200 |

Assume distinct independent cases in rows. Expected cell = row total × column total / grand total. Each row expected success=70, failure=30.

χ²=100/70+100/30+100/70+100/30≈9.524. df=(2−1)(2−1)=1, 5% critical 3.841 → reject independence; model group and outcome associated. If comparing SAME items both models, ordinary independent chi-square setup invalid; paired method appropriate (outside supplied syllabus).

**Homogeneity:** Same computation as independence, different sampling question: do separate populations share same category distribution?

Conditions: independent observations, mutually exclusive categories, sufficiently large expected counts (rule of thumb all ≥5 for introductory scenarios; small expected counts may need alternative methods), counts rather than percentages without totals.

| Question | Test |
|---|---|
| One mean, known σ, assumptions met | Z |
| One mean, σ unknown | One-sample t |
| Two independent means, unknown variances | Welch / appropriate two-sample t |
| Before-after same subjects | Paired t |
| One categorical distribution vs expected | Chi-square goodness of fit |
| Association of two categorical variables | Chi-square independence |

**Quick check:** 12 employees tested before and after training; compare average score change. **Answer:** Paired t-test on within-employee differences, assuming appropriate conditions.

---

#### 2.3.3 Type I and Type II Errors

**Sabse important rule:** Pehle H₀ identify karo. Then decide whether H₀ true/false and whether rejected or not. Only then error name identify karo.

Imagine H₀: new code change has no effect; H₁: has effect.

- Type I error (false alarm): H₀ actually true, but reject it. No real improvement, still conclude effect. Probability α (or ≤α for a level-α test).
- Type II error (miss): H₀ actually false, but fail to reject it. Real effect exists, test misses it. Probability β for a specified actual alternative.
- Power: correctly reject false H₀ under specified alternative =1−β.

| | H₀ true | H₀ false |
|---|---|---|
| Reject H₀ | Type I, α | Correct, power=1−β |
| Fail to reject H₀ | Correct, 1−α | Type II, β |

Table assumes exact level α at relevant null value; some tests conservative.

**Memory trick:** Type I = reject an innocent/null default. Type II = missed real effect. Another trick: decide "positive" = test rejects H₀ (evidence for H₁). Then:
- False positive = wrong rejection.
- False negative = should detect real effect but fail to reject.

**Numerical example:** α=.05. Power=.80 for a specific effect. β=1−.80=.20. If 1,000 independent repeated experiments where H₀ true at exact-size null, expected ~50 false rejections; if 1,000 repeats at specified alternative, ~200 misses, ~800 detections. Do not combine these as if both truth conditions coexist.

**α vs β trade-off** (fixed design, direction, true effect, variance): reducing α makes rejection harder; Type I chance decreases, Type II chance generally increases. Increasing α reverses trade-off. Increase n can improve power at fixed α; redesign measurement to reduce noise/improve precision can also help. You can often reduce both errors by increasing sample size and choosing a stricter α, or improving information quality—sample size is not the only possible strategy.

**Factors affecting power:**
- Larger n: smaller SE, effect easier detect.
- Larger actual effect: more separation from null.
- Higher α: easier reject, more false alarms.
- Lower variance: more precise.
- One-sided vs two-sided (when direction justified).
- β and power depend on actual alternative, not constant across all false H₀ cases.

**Workplace scenarios:**
- Quality control H₀: product meets specification (for a properly defined test). Wrongly rejecting good product → Type I. Missing actual violation → Type II.
- Code regression monitoring H₀: no real slowdown. Trigger alert with no slowdown → Type I; real slowdown but no rejection → Type II.
- Criminal justice analogy H₀: innocent. Wrong conviction = Type I; acquittal of guilty = Type II. Analogy only; legal decisions aren't necessarily calibrated statistical tests.

**Quick checks:**
1. H₀ true, researcher rejected. **Type I**.
2. H₀ false, p>α. **Type II**.
3. β=.12. Power = **.88**.
4. α=.05. A single rejected null has 5% probability of being false rejection? **Not necessarily.** α describes repeated procedure under true null, not posterior probability conditional on rejection.

**Subdomain 2 revision:** Mean center, variance spread; correlation standardized linear association; sampling design matters; CLT applies to sampling means; SE scales as 1/√n; p-value is null-conditional; test based on data/design; Type I wrong reject, Type II wrong non-reject.

---

## Subdomain 3: Explaining Model Performance and Diagnostics

### Topic 3.1: Explaining Model Evaluation Metrics

#### 3.1.1 Measures of Linear Association in Regression Models

Regression ka task continuous output predict karna, e.g. processing latency in milliseconds, cost, temperature. Model performance ka question: predictions actual values ke kitne close hain, aur kya observed relationships genuinely useful hain?

##### R-Squared (Coefficient of Determination)

Imagine baseline model every observation ke liye same prediction karta hai: actual target mean. Ab trained model kitna better hai relative to baseline?

$$R^2=1-\frac{SS_{res}}{SS_{tot}}=1-\frac{\sum_i(y_i-\hat y_i)^2}{\sum_i(y_i-\bar y)^2}$$

- SS_res (also SSE): sum of squared prediction errors.
- SS_tot (SST): target variability relative to mean baseline.
- SS_reg (SSR): explained sum of squares in usual in-sample OLS with intercept.
- For in-sample OLS with intercept and nonconstant target: SST=SSR+SSE and 0≤R²≤1. Other contexts can have R²<0.

**Worked example:**

Actual y=[2,4,6], mean=4. Model prediction [3,4,5].

| y | ŷ | Error y−ŷ | Error² | (y−4)² |
|---:|---:|---:|---:|---:|
| 2 | 3 | −1 | 1 | 4 |
| 4 | 4 | 0 | 0 | 0 |
| 6 | 5 | 1 | 1 | 4 |
| Total | | | 2 | 8 |

R² = 1−2/8=0.75. Model has 75% reduction in squared error compared with predicting target mean on this evaluation set. In in-sample OLS interpretation, 75% observed variability explained by model.

**What ranges mean:**
- R²=1 → predicted values perfect on evaluated observations.
- R²=0 → same squared error as mean baseline (not necessarily no relationship).
- R²<0 → worse squared error than mean baseline.
- R² high doesn't guarantee predictions on unseen data or causal relationship.
- SS_tot=0 when all actual y equal; ordinary formula undefined. Some libraries return finite conventions; distinguish them from mathematical definition.

**Negative R² — why?** Suppose y=[2,4,6], model predicts [8,8,8]. SSE=36+16+4=56, SST=8. R²=1−56/8=−6. Model worse than baseline. Can happen on test sets, no-intercept models, or non-OLS models. Standard in-sample OLS with intercept cannot have negative R² (nonconstant y) because including mean-only fit is possible.

##### Adjusted R-Squared

Regular training R² of nested OLS models with intercept cannot decrease when predictors added: new model can set additional coefficients zero. Even useless feature may create small accidental fit improvement. Adjusted R² penalizes complexity:

$$R^2_{adj}=1-(1-R^2)\frac{n-1}{n-p-1}$$

n samples, p predictors (excluding intercept), n>p+1. Adjusted R² ≤ R² in usual setting; may decrease with useless variables or become negative.

Example: n=30.
- Model A: p=2, R²=.70. Adjusted=1−.30×29/27≈.678.
- Model B: p=5, R²=.72. Adjusted=1−.28×29/24≈.662.
Despite raw R² improvement, adjusted R² decreases. Extra predictors may not justify complexity. Final selection still use validation and context.

##### Pearson r in simple linear regression

For ordinary simple least-squares regression with intercept, same paired training observations, nonzero predictor and target variance: R²=r², sign of r matches slope. Example: r=−0.8 → R²=.64, strong negative linear relationship. R² loses direction.

Magnitude guidelines vary:
- |r| near 0: negligible/weak linear association.
- ~0.3–0.5: moderate context-dependent.
- ~0.7–0.9: often strong.
- Near 1: very strong/perfect linear association.

Do not treat these labels as universal pass/fail thresholds. In multiple regression, no single predictor's r² generally equals model R².

##### Overall F-test in regression

Tests whether all slope coefficients simultaneously zero against at least one nonzero slope.

$$F=\frac{MSR}{MSE}=\frac{SSR/p}{SSE/(n-p-1)}$$

Here MSR=explained mean square; MSE=residual mean square with residual degrees of freedom (not generic machine-learning training MSE denominator n). Standard inference assumptions include linear model specification, independent errors, constant variance, and normality for exact finite-sample F distribution.

Example: n=20, p=2, SSR=80, SSE=20. MSR=40, MSE=20/17≈1.176, F≈34 with df=(2,17). This large value would be evidence against all slopes zero at conventional α under assumptions. Use p-value/critical value to decide. F-test alone doesn't tell which predictor useful or guarantee real-world utility.

**Exam traps:** High training R² can coexist with poor test R², curved residuals, data leakage, or confounding. R² not accuracy, not correlation itself, and not causation.

**Quick check:** Test R²=−0.2. Interpretation? **Answer:** Model squared error is 1.2× mean-baseline squared error on this evaluation set.

---

#### 3.1.2 Classification Metrics: Accuracy, Precision, and Recall

Classification mein first explicitly define positive class. Spam example positive=spam; OCR error detector positive=incorrect word. Positive always means class of interest, not necessarily good outcome.

**Confusion matrix — actual vs predicted**

| Actual ↓ / Predicted → | Positive | Negative |
|---|---:|---:|
| Positive | TP | FN |
| Negative | FP | TN |

Memory: second word is predicted label.
- True positive: predicted yes, actually yes.
- False positive: predicted yes, actually no.
- False negative: predicted no, actually yes.
- True negative: predicted no, actually no.

**Worked example — 100 messages**

20 actual spam, 80 legitimate. Model flags 16 spam correctly, flags 4 legitimate incorrectly, misses 4 spam, correctly retains 76 legitimate.

| Actual ↓ / Predicted → | Spam | Not spam | Total |
|---|---:|---:|---:|
| Spam | TP=16 | FN=4 | 20 |
| Legitimate | FP=4 | TN=76 | 80 |
| Total | 20 | 80 | 100 |

##### Accuracy

$$\text{Accuracy}=\frac{TP+TN}{TP+TN+FP+FN}$$

Our example: (16+76)/100=92%.

Accuracy all correct predictions ka fraction. Balanced classes aur comparable error costs mein useful. Imbalance trap: 1,000 records, 990 negative, 10 positive; always negative model → accuracy 99%, recall 0. High accuracy doesn't imply useful detection.

##### Precision (PPV)

$$\text{Precision}=\frac{TP}{TP+FP}$$

Of all *predicted positives*, actually positive kitne? Example 16/(16+4)=80%. Precision important when false alarms costly, e.g. legitimate email spam folder mein na jaye.

##### Recall (Sensitivity, TPR)

$$\text{Recall}=\frac{TP}{TP+FN}$$

Of all *actual positives*, correctly detected kitne? Example 16/(16+4)=80%. Recall important when misses costly, e.g. missed defects, fraud or safety-relevant events.

**Precision vs recall — intuition with different denominators**

Suppose actual positives=100.
- Conservative model flags 20, all correct: precision 100%, recall 20%.
- Liberal model flags 200, includes all 100 true positives: precision 50%, recall 100%.

High precision can miss lots of actual positives; high recall can create many false positives. "Model says yes, how often right?" → precision. "Actual yes, how many found?" → recall.

##### F1 score

$$F_1=\frac{2PR}{P+R}=\frac{2TP}{2TP+FP+FN}$$

Harmonic mean gives lower metric strong influence; not simple arithmetic mean. Our spam example F1=0.8. If P=.9, R=.3: arithmetic average .6, F1=2×.9×.3/1.2=.45. Low recall penalizes.

If either P or R exactly zero and other defined, F1=0. If relevant denominator zero, metric mathematically undefined; software may use chosen zero-division convention. Report convention explicitly.

##### Fβ score

$$F_\beta=\frac{(1+\beta^2)PR}{\beta^2P+R}$$

β>1 emphasizes recall, β<1 emphasizes precision, β=1 F1. β² appears in formula: F2 uses β=2 and β²=4, not a simple arithmetic twice-weighted average.

Worked example P=.5, R=1.0: F1=.667, F2=(1+4)×.5×1/(4×.5+1)=.833. Recall-oriented score rewards high recall.

##### Specificity and false positive rate

$$\text{Specificity}=\frac{TN}{TN+FP},\qquad FPR=\frac{FP}{FP+TN}=1-\text{Specificity}$$

Our example specificity=76/80=.95, FPR=4/80=.05. False negative rate=FN/(TP+FN)=.20=1−Recall.

Do not confuse FPR with 1−precision: 1−precision=FP/(TP+FP), also false discovery proportion for predictions. Different denominators.

##### ROC curve and AUC

Most models return score/probability. A threshold converts score to class. ROC graph plots x=FPR, y=TPR across thresholds.
- Perfect ranking curve reaches (0,1) before proceeding across top.
- Random scores produce diagonal in expectation.
- AUC=1 perfect ranking; .5 chance-like ranking; below .5 worse than random ranking (reversing scores can change ranking).

ROC-AUC interpreted as probability random positive scores higher than random negative, ties get half credit. AUC summarizes discrimination across thresholds; it does not choose actual operating threshold, guarantee calibrated probabilities, or specify errors at deployment.

##### Precision-recall curve (PR curve)

Plots precision vs recall across thresholds. Particularly helpful when positives rare because precision explicitly reflects false positives among predicted positives. Random classifier's expected precision roughly positive prevalence; compare curves on same population/prevalence.

PR-AUC and average precision are related summaries but interpolation/numerical definitions can differ. Use same metric when comparing models.

| Goal | Useful metric |
|---|---|
| Balanced classes, similar error costs | Accuracy |
| Avoid false alarms | Precision plus FPR/cost |
| Avoid missed positives | Recall |
| Balance positive-class precision/recall | F1 or suitable Fβ |
| Rank discrimination across thresholds | ROC-AUC |
| Rare positives / quality at recall levels | PR curve, PR-AUC/AP |

**Multiclass caveat:** Precision/recall/F1 can be computed one-vs-rest per class. Macro average gives classes equal weight; weighted average weights classes by support; micro pools counts. Basic binary formulas still underpin these.

**Quick check:** TP=30, FP=10, FN=20, TN=40. Accuracy=(30+40)/100=.70; precision=.75; recall=.60; F1=2×.75×.60/1.35≈.667; specificity=.80; FPR=.20.

---

### Topic 3.2: Recognizing Residuals and Error Analysis

#### 3.2.1 Residuals in Regression Models

Regression sirf R² se validate nahi hota. Residuals batate hain errors ka pattern. Acha model data ka systematic structure capture karta hai; leftover errors ideally no systematic unexplained pattern.

$$e_i=y_i-\hat y_i$$

- Positive residual: actual greater than predicted → underprediction.
- Negative residual: actual less than predicted → overprediction.
- Zero: prediction exact.

**Worked example:** Actual latency [100,120,90]; prediction [110,100,90].

| Actual | Predicted | Residual | Meaning |
|---:|---:|---:|---|
| 100 | 110 | −10 | Overestimated by 10 |
| 120 | 100 | +20 | Underestimated by 20 |
| 90 | 90 | 0 | Exact |

MAE=mean absolute residual=10; generic MSE=(100+400+0)/3≈166.67; RMSE≈12.91. Included to help interpret error sizes; residuals retain sign while these aggregate magnitudes. Residuals can also be called fitted errors; distinction statistical error ε is unobserved true deviation from underlying population regression, residual e is estimated from fitted model.

**OLS residual properties (in-sample, ordinary least squares with intercept):**
- Σeᵢ=0, mean residual=0.
- Residuals orthogonal to included predictors and fitted values (zero covariance when defined).
- These are algebraic properties of fitting, not proof of correct model, normality or independent errors.
- Test-set residuals do not automatically satisfy these.

##### Raw, standardized and studentized residuals

Raw residual measured in target units. Standardized/internal studentized puts residual on more comparable scale:

$$r_i=\frac{e_i}{s\sqrt{1-h_{ii}}}$$

Here s=estimated residual SD (OLS residual standard error), hᵢᵢ=leverage. High leverage affects residual variance; scaling adjusts for it.

Deleted/external studentized:
$$t_i=\frac{e_i}{s_{(i)}\sqrt{1-h_{ii}}}$$

s_(i) estimated after omitting i; avoids a particular outlier inflating estimate of its own noise. Under classical normal regression assumptions it has a t reference distribution with appropriate residual df. |rᵢ| above 2 or 3 is a heuristic flag, not automatic removal.

Example e=8, s=4, h=.36. √(1−h)=.8; standardized residual=8/3.2=2.5. Potential unusual response worth investigating.

##### Residual plots — visual diagnosis

Residual vs fitted graph: X-axis predicted y; Y-axis residual = actual−predicted. Zero horizontal reference line.

**1. Linearity**

Good pattern: roughly random cloud around zero. Problem: clear U-shape, inverse U, waves. Model missed systematic nonlinear relationship.

```text
Residual              Residual
  +      .  .             +  *         *
       .    .                  *       *
  0 -----------           0  ----*---*----
      .   .                    * * * 
  -       .                -
     Fitted values           Fitted values
     Random cloud            Curved pattern
```

Example: true y=x², fit straight line on symmetric x. At extremes actual above line, middle below. Residuals U-shaped. Fix: polynomial terms/appropriate nonlinear form or feature transformation. Validate on held-out data.

**2. Homoscedasticity (constant error variance)**

Good: vertical thickness roughly comparable for small/large fitted y. Problem: funnel expanding (or contracting), variance depends on fitted values (heteroscedasticity).

```text
Residual
  +                 .
               .      .
          .     .
  0 --------------------
      .     .     .
                .     .
  -                   .
     low          high fitted
```

Example: model small file latency predictions stable ±2 ms but large files ±40 ms. Average trend may still be correct; unequal uncertainty makes usual homoscedastic OLS standard errors unreliable. Consider suitable log transformation when meaningful, weighted least squares (if variance model justified), or heteroscedasticity-robust standard errors for inference. Robust SE changes uncertainty estimates, not automatically predictions or variance pattern.

**3. Normality of errors**

Use Q-Q plot: X-axis theoretical normal quantiles, Y-axis ordered sample residual quantiles. Approximately straight pattern suggests normal-like residuals. Strong curvature/heavy-tail deviations suggest departures. Histogram gives rough shape; small samples noisy. Normality needed for exact small-sample classical t/F inference, not necessary by itself for OLS fitting or unbiasedness (other assumptions matter). Transformations, robust inference or suitable bootstrap may help; choose based on data-generating process.

**4. Independence / autocorrelation**

Plot residuals against time/data order. Randomly fluctuating around zero suggests no obvious serial structure. Long runs of same sign, trend or periodic cycles indicate possible dependence or omitted temporal effect.

Example: Monday–Friday all positive residuals, weekend negative, repeat weekly → model misses day-of-week structure. Include suitable calendar factors or model time dependence (lag features, time-series methods as appropriate). Data splits respect time order to avoid leakage.

**5. Outliers, leverage and influence — distinct concepts**

- **Outlier in response:** observation has unusually large residual relative to noise (vertical distance).
- **High leverage:** unusual predictor configuration X (horizontal/feature-space distance from rest for simple regression). Hat matrix H=X(XᵀX)⁻¹Xᵀ for full-rank design matrix; hᵢᵢ diagonal measures leverage. With intercept and p predictors, average leverage=(p+1)/n. Heuristic high leverage >2(p+1)/n (sometimes 3×).
- **Influence:** how much model fit or parameters change if observation removed. Depends on leverage and residual, not either alone.

```text
Case A: Y-outlier              Case B: high leverage
Y   * unusual Y               Y                  * far X,
|       . /                   |              /     on line
|     . /                     |      .    /
|   . /                       |    .   /
+----------- X                +----------------------- X

Case C: influential point
Y   . .                       * far X + off trend
|     .  .                 *
|       . . / 
|          /
+-------------------------------- X
```

Examples: train a latency model against file size.
- Medium file arrives with abnormal slow processing: large residual, ordinary leverage; may be outlier.
- Very large file perfectly fits slope: high leverage, small residual; not necessarily influential.
- Very large file with huge unexpected latency: high leverage and large residual; likely high influence; fitted regression line can rotate towards it, potentially reducing its own residual.

Cook's distance approximately combines residual size and leverage to quantify impact of deleting observation on fitted values:
$$D_i=\frac{e_i^2}{(p+1)s^2}\frac{h_{ii}}{(1-h_{ii})^2}$$

Common screening thresholds Dᵢ>4/n or >1; guidelines only. DFBETAS measures standardized coefficient changes after deleting a point; useful for which coefficient affected. Investigate source/data validity, compare fit with/without suspect point as sensitivity analysis, consider robust models, but don't discard valid rare cases simply because they challenge a model.

**Residual diagnosis table**

| What you see | Likely issue | Possible next step |
|---|---|---|
| Random cloud near zero | No obvious pattern in this plot | Check other assumptions and validation |
| Curve/U-shape | Missed nonlinearity | Nonlinear terms/transformation |
| Funnel spread | Heteroscedasticity | Consider WLS, transformation, robust SE |
| Q-Q severe tails/skew | Non-normal residuals | Investigate errors/outliers and inference method |
| Time-order cycles/runs | Dependence or temporal effect | Add time features or appropriate time-series approach |
| Large vertical residual | Possible response outlier | Investigate and compare standardized residual |
| Unusual predictor position | High leverage | Investigate and check influence |
| Large Cook's distance | Potential influential observation | Sensitivity analysis |

**Exam trap:** Random residual cloud doesn't prove all assumptions. A high R² with curved residuals is still misspecified. A small residual doesn't mean low leverage. Never blindly delete points.

**Quick check:** Scatter residual vs predicted shows spread increasing as predicted value grows, but mean residual remains near zero. **Answer:** Heteroscedasticity, not necessarily nonlinearity. A point at extremely unusual X perfectly on fitted line? High leverage, not necessarily a response outlier or influential.

---

#### 3.2.2 False Positives and False Negatives in Predictive Models

Start by defining positive class. Example: OCR post-processing error detector positive = word has actual recognition error. Model flags word for review:
- TP: erroneous word flagged.
- FP: correct word flagged (unnecessary review).
- FN: erroneous word not flagged (missed error).
- TN: correct word not flagged.

| | Actual positive | Actual negative |
|---|---|---|
| Predict positive | TP | FP |
| Predict negative | FN | TN |

**Impact by application**

| Application (positive class) | False positive | False negative | Common priority (context dependent) |
|---|---|---|---|
| Hypothetical disease screening | Healthy case flagged | Actual condition missed | Screening often favors recall, downstream confirmation matters |
| Spam (spam) | Important message blocked | Spam reaches inbox | Often precision |
| Fraud (fraudulent) | Legitimate payment blocked | Fraud missed | Costs and operational capacity determine balance |
| Search (relevant) | Irrelevant result shown | Relevant result missed | Precision at top ranks, recall for coverage |
| Safety alert (hazard) | Harmless event flagged | Actual hazard missed | Recall with safeguards against alert fatigue |
| OCR (recognition error) | Correct text flagged | Wrong text passes | Recall if errors high-cost, precision if review budget limited |

These examples describe metrics and tradeoffs, not advice for clinical, financial or security operations.

**Threshold trade-off with concrete example**

Assume 100 actual positives and 900 actual negatives. Scores high → predict positive.

| Threshold | TP | FP | FN | TN | Precision | Recall | FPR |
|---|---:|---:|---:|---:|---:|---:|---:|
| High (.8) | 50 | 10 | 50 | 890 | 83.3% | 50% | 1.11% |
| Medium (.5) | 80 | 40 | 20 | 860 | 66.7% | 80% | 4.44% |
| Low (.2) | 95 | 180 | 5 | 720 | 34.5% | 95% | 20% |

Lower threshold → more items positive, recall cannot decrease, FPR cannot decrease, FN cannot increase, FP cannot decrease (same fixed scores, standard threshold rule). Precision often declines but not guaranteed to decrease monotonically because newly included items may include a higher positive fraction than prior selected set. Higher threshold reverses recall/FPR direction; empirical precision may vary.

**Which threshold to choose?** Costs matter. Suppose cost(FN)=10 units, cost(FP)=1, total cost=10×FN+FP:
- High: 510.
- Medium: 240.
- Low: 230.
Among these three, low threshold wins. If FN cost=1, FP cost=10, high threshold cost=150 and medium=420 and low=1805; high wins. No universally best threshold. Choose using validation data, business costs/constraints, then evaluate independent test set.

**Reducing errors:**
- Reduce FP: raise threshold if acceptable recall loss; improve precision-oriented features, adjust FP cost in learning; evaluate.
- Reduce FN: lower threshold if acceptable false-alarm increase; improve recall-oriented features or cost-sensitive approach; handle imbalance via data collection or appropriate training-only resampling (SMOTE where appropriate). Validate on natural distribution.
- Reduce both where possible: improve signal/features, representative labels, model generalization, ranking quality. Probability calibration can help choose meaningful decision thresholds but does not necessarily improve ranking or automatically reduce both errors. Threshold adjustment itself trades errors off.

**Connection with hypothesis testing**

If H₀ = negative/no effect, positive decision = reject H₀, then analogous:
- Type I = false positive; α=P(reject H₀ | H₀ true), analogous to FPR=FP/(FP+TN).
- Type II = false negative; β=P(fail to reject H₀ | specified H₁ true), analogous to FNR=FN/(TP+FN).
- Power=1−β, analogous to recall=TP/(TP+FN).

Not identical frameworks: statistical α is test-design error control under specified null; observed FPR/recall estimated from evaluation data for fixed classifier. Neither equals P(actual negative | predicted positive), which is 1−precision.

**Quick check:** A model predicts 100 positives, 90 correct, and there are 150 actual positives. TP=90, FP=10, FN=60. Precision=90%, recall=60%. Raising threshold could reduce false positives but may miss more actual positives.

**Subdomain 3 revision:** R² is relative squared-error measure; adjusted R² penalizes complexity; confusion matrix definitions depend on positive class; precision uses predicted positives, recall actual positives; plots reveal model assumptions; outlier, leverage and influence are different; thresholds trade misses and false alarms.

---

## Quick Reference Cheat Sheet

### Probability

| Concept | Formula / rule |
|---|---|
| Conditional | P(A given B)=P(A∩B)/P(B) |
| Bayes | P(A given B)=P(B given A)P(A)/P(B) |
| Total probability | Σ P(A given Bᵢ)P(Bᵢ), partition Bᵢ |
| Independence | P(A∩B)=P(A)P(B) |
| OR | P(A)+P(B)−P(A∩B) |
| AND | P(A)P(B given A) |
| Complement | 1−P(A) |
| CDF | F(x)=P(X≤x) |
| PDF | Area=probability, total area 1 |

### Distribution selection

| Distribution | Type | Mean | Variance |
|---|---|---|---|
| Bernoulli(p) | One binary trial | p | p(1−p) |
| Binomial(n,p) | Success count in fixed independent trials | np | np(1−p) |
| Poisson(λ) | Event count per interval | λ | λ |
| Normal(μ,σ²) | Bell-shaped continuous | μ | σ² |
| Uniform(a,b) | Equal-length interval probability | (a+b)/2 | (b−a)²/12 |

### Inference

| Concept | Recall |
|---|---|
| Mean | Σx/n (sample); sensitive to outliers |
| Median | Middle sorted value; robust |
| Mode | Most frequent |
| Sample variance | Σ(xᵢ−x̄)²/(n−1) |
| SD | √variance |
| Covariance | Joint variation, units-dependent |
| Correlation | Cov/(SDₓ×SDᵧ); linear, unitless |
| CLT | Standardized sampling mean → standard normal under iid finite-variance conditions |
| SE of mean | σ/√n (or estimated s/√n) |
| Halve SE | 4× sample size |
| Reject H₀ | p≤α, with prespecified test |
| Type I | Reject true H₀ |
| Type II | Fail to reject false H₀ |
| Power | 1−β at specified alternative |
| Z mean test | (x̄−μ₀)/(σ/√n), known σ |
| t mean test | (x̄−μ₀)/(s/√n), df=n−1 |
| Chi-square | Σ(O−E)²/E, categorical counts |

### Diagnostics

| Metric | Formula / meaning |
|---|---|
| R² | 1−SSE/SST; negative means worse than mean baseline |
| Adjusted R² | 1−(1−R²)(n−1)/(n−p−1) |
| Accuracy | (TP+TN)/(TP+TN+FP+FN) |
| Precision | TP/(TP+FP) |
| Recall | TP/(TP+FN) |
| F1 | 2PR/(P+R) |
| Specificity | TN/(TN+FP) |
| FPR | FP/(FP+TN) |
| FNR | FN/(TP+FN) |
| ROC-AUC | Ranking across thresholds |
| Residual | Actual−predicted |
| Positive residual | Model underpredicts |
| Negative residual | Model overpredicts |
| High leverage | Unusual X/configuration |
| Influence | Fit changes substantially on deletion |

### High-yield decision checklist

1. Given B? Restrict denominator to B.
2. Reverse conditional? Bayes plus base rate.
3. At least one? Try complement.
4. Count fixed independent trials? Binomial; single binary trial? Bernoulli; events per interval? Poisson.
5. Distinguish strata (all groups sampled) from clusters (some groups selected).
6. Individual values vs repeated averages? CLT is about sampling means.
7. Unknown σ? t-test for means under assumptions; categorical counts? chi-square.
8. Read H₀ before naming Type I/II; p-value is not probability H₀ is true.
9. Which class is positive? Identify TP, FP, FN, TN before choosing metrics.
10. Misses costly? Recall; false alarms costly? Precision/FPR and costs.
11. R²=.9? Still inspect held-out performance and residual plots.
12. Funnel? Unequal variance. Curve? Missed nonlinearity. Time runs? Dependence. Unusual X? Leverage.

### Skill coverage index

| Subdomain | Numbered skills covered |
|---|---|
| 1: Probability | 1.1.1, 1.1.2, 1.1.3, 1.2.1, 1.2.2, 1.2.3, 1.3.1, 1.3.2 |
| 2: Inference | 2.1.1, 2.1.2, 2.2.1, 2.2.2, 2.2.3, 2.3.1, 2.3.2, 2.3.3 |
| 3: Diagnostics | 3.1.1, 3.1.2, 3.2.1, 3.2.2 |

**Total: 3 subdomains, 8 topics, 20 skills.** This document is an original companion to the supplied English study guide, not an official Workera exam question bank or a claim of official certification coverage beyond that guide.
