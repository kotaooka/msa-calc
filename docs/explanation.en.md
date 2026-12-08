# About measurement system analysis (MSA)

This tool follows the procedures of the AIAG *Measurement Systems Analysis Reference Manual*, 4th edition (2010). Only Type-1 (Cg, Cgk) is not part of the 4th edition, so it is calculated with the common formulas used in VDA 5 and elsewhere.

## Gage R&R (variables)

Several appraisers measure several parts several times each. From these data, the measurement variation is split into repeatability and reproducibility.

- **Repeatability (EV)**: variation when the same appraiser measures the same part repeatedly (mainly the gage)
- **Reproducibility (AV)**: difference between the appraisers' averages
- **Interaction (IA)**: the part of the variation where the difference between appraisers changes from part to part (ANOVA method only)
- **GRR** = √(EV² + AV² + IA²), **part variation (PV)**, **total variation (TV)** = √(GRR² + PV²)

All values in the table are standard deviations (σ). 6σ is the width of the study variation, %Contribution is the ratio of variances, and %TV and %Tolerance are ratios of standard deviations.

### Acceptance criteria (AIAG)

| %GRR | Decision |
|---|---|
| Under 10 % | Acceptable |
| 10 to 30 % | Marginal (decide by the importance of the application, the cost of the gage, the cost of repair, and so on) |
| Over 30 % | Unacceptable (needs improvement) |

Also check that the **number of distinct categories (ndc)** = 1.41 × PV / GRR (rounded down) is 5 or more.

For the denominator of %GRR, total variation (%TV) suits measurements used for process control, and tolerance (%Tolerance = 6 × GRR / tolerance) suits measurements used to accept or reject products. If the parts in the study do not represent the process variation, enter a known process standard deviation. It is then used as total variation (PV = √(TV² − GRR²)).

### Average and range method

- EV = R̿ × K1 (K1 = 1/d2, where d2 depends on the number of trials)
- AV = √[(X̄diff × K2)² − EV² / (n r)] (0 if the value under the square root is negative)
- PV = Rp × K3
- K2 and K3 are 1/d2*, the constant for estimating σ from a single range (they depend on the number of appraisers and parts)

This tool calculates d2 and d2* by numerical integration. The last digit can differ from the manual's 4-digit table, so to compare with the manual's examples or other software, select "Use the manual's table values (4 digits) for K1, K2, and K3".

Points above the upper limit of the range chart (D4 × R̿) suggest a measurement mistake or an inconsistent method. Measure them again before the analysis. On the average chart, it is desirable for half or more of the points to be outside the control limits (the measurement system can tell the parts apart).

### ANOVA method

The variance components come from a two-way analysis of variance (part × appraiser, with replication).

- Repeatability = MS(error)
- Interaction = (MS(part × appraiser) − MS(error)) / r
- Reproducibility = (MS(appraiser) − MS(part × appraiser)) / (n r)
- Part variation = (MS(part) − MS(part × appraiser)) / (k r)

Negative components are set to 0. When the interaction is not significant (p > 0.05 by default), it is pooled into error and the components are calculated again. The ANOVA method is recommended because it does not miss the interaction and its estimates from the data are more precise.

### Collecting data

- About 10 parts that represent the range of the process variation, 2 or 3 appraisers, and 2 or 3 trials
- Randomize the part order for each trial so that appraisers do not know the previous readings
- The gage resolution should be 1/10 of the tolerance (or process variation) or finer

## Bias (independent sample method)

Measure a part with a known reference value at least 10 times, and use a t-test to check whether the difference between the average and the reference value (the bias) can be regarded as 0.

- Bias = average − reference value, σr = standard deviation of the measured values, σb = σr / √n
- Confidence interval of the bias = bias ± t(n−1, 1−α/2) × σb

If the confidence interval includes 0, the bias is acceptable.

## Linearity

Measure at least 5 parts whose reference values cover the operating range, at least 10 times each, and regress the bias (measured value − reference value) on the reference value.

- Regression line: bias = b + a × reference value
- Confidence bands: b + a x ± t(gm−2, 1−α/2) × √(1/gm + (x − x̄)² / Σ(xi − x̄)²) × s

Linearity is acceptable if the bias = 0 line stays within the confidence bands over the whole operating range. The t-tests of the slope and intercept are also shown. If you enter the total variation σ, %linearity (|a| × 100) and linearity (|a| × 6σ) are shown.

## Stability

Plot periodic measurements of a reference part on a control chart, and check whether the bias or variation changes over time. Out-of-control signals are judged by the 8 rules of JIS Z 9020-2 (ISO 7870-2). With a subgroup size of 1, an I-MR chart is used, and with 2 or more, an X̄-R chart.

## Type-1 (Cg, Cgk)

This study is not part of the AIAG MSA 4th edition. A single reference part is measured 25 to 50 times in a row at the same location to evaluate the repeatability and bias of the gage alone.

- Cg = (K × tolerance) / (L × s)
- Cgk = (K/2 × tolerance − |average − reference value|) / (L/2 × s)

Common settings are K = 20 %, L = 6 (6 times s), and an acceptance limit of 1.33. You can change them to match company rules or customer requirements.

## Attribute (cross-tab method)

For measurements that are not numbers, such as accept or reject decisions, the evaluation uses data where about 50 parts are judged 3 times each by 3 appraisers.

- **κ (kappa)**: the degree of agreement beyond chance. κ = (observed agreement − chance agreement) / (1 − chance agreement). Above 0.75 indicates good agreement, and below 0.40 indicates poor agreement
- **Effectiveness**: share of parts where every trial matched the reference (90 % or more acceptable, 80 to 90 % marginal, under 80 % unacceptable)
- **Miss rate**: share of decisions that accepted a bad part (2 % or less acceptable, 2 to 5 % marginal, over 5 % unacceptable)
- **False alarm rate**: share of decisions that rejected a good part (5 % or less acceptable, 5 to 10 % marginal, over 10 % unacceptable)

The confidence interval of effectiveness is the exact binomial interval (Clopper-Pearson). Without reference decisions, only kappa between appraisers and within-appraiser agreement (share of parts judged the same in every trial) are calculated. Include parts near the accept/reject boundary, or the weaknesses of the measurement system will not show.
