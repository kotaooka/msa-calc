<div align="center">

<img src="icons/icon-512.png" width="112" alt="">

<h1>Measurement System Analysis (msa-calc)</h1>

<p><b>A web tool for measurement system analysis (MSA).</b><br>
It calculates <b>gage R&R</b> (ANOVA method, average and range method), <b>bias, linearity, and stability</b>, <b>Type-1 (Cg, Cgk)</b>, and <b>attribute agreement (kappa, effectiveness)</b>. The procedures and acceptance criteria follow the AIAG <i>Measurement Systems Analysis</i> reference manual, 4th edition.</p>

<p>
<a href="https://kotaooka.github.io/msa-calc/en/"><b>Open the web app</b></a> ·
<a href="https://kotaooka.github.io/qc-workbench/en/"><b>QC Workbench</b></a> ·
<a href="#features"><b>Features</b></a> ·
<a href="#verification"><b>Verification</b></a> ·
<a href="README.md" lang="ja"><b>日本語</b></a>
</p>

<p>
<a href="https://github.com/kotaooka/msa-calc/actions/workflows/test.yml"><img src="https://img.shields.io/github/actions/workflow/status/kotaooka/msa-calc/test.yml?branch=main&style=flat&label=tests" alt="tests"></a>
<img src="https://img.shields.io/badge/PWA-offline-1d5c96?style=flat" alt="PWA offline">
<a href="LICENSE"><img src="https://img.shields.io/github/license/kotaooka/msa-calc?style=flat&color=1d5c96" alt="License"></a>
</p>

<p>
<img src="docs/screenshots/en-grr.png" width="800" alt="Gage R&amp;R results">
</p>

</div>

- No installation needed: open it in your browser.
- **Your data and files never leave this device.** All calculations run in your browser.
- The fonts (BIZ UDPGothic, IBM Plex Mono) are loaded from Google Fonts, so opening the page connects to Google's servers.
- Your inputs are saved in this browser and restored the next time you open it.
- Once opened, it **works offline**. You can also add it to your phone or PC as an app.

## Features

Select **Try sample data** on each tab to see how it works. You can type data into the table, **paste a range copied in Excel into the top-left cell of the table**, or open an Excel (.xlsx) or CSV file.

### Gage R&R (variables)

From data with 2 to 10 appraisers × 2 to 10 trials × 2 to 50 parts, it calculates repeatability (EV), reproducibility (AV), interaction (IA), GRR, and part variation (PV).

![Input table](docs/screenshots/en-input.png)

- As in the AIAG data sheet, rows are appraiser × trial and columns are parts. **Tables pasted with appraiser names and part number headers are read too.** Long tables with 4 columns (part, appraiser, trial, measured value) can also be read
- **ANOVA method**: shows the ANOVA table with p-values. If the interaction is not significant, it is pooled into error. You can change the significance level for pooling, or always keep the interaction
- **Average and range method**: flags measurements beyond the limit of the range chart. For K1, K2, and K3, you can choose values from numerical integration or the manual's table values (4 digits)
- **Decision**: %GRR (percent of total variation or of tolerance) is judged as under 10 % acceptable, 10 to 30 % marginal, and over 30 % unacceptable, and the number of distinct categories (ndc) is checked to be 5 or more. You can also use a known process standard deviation as total variation
- **Charts**: components of variation, range and average charts by appraiser, measured values by part and by appraiser, and part × appraiser averages (interaction)

### Bias, linearity, and stability

| Tab | What it does |
|---|---|
| Bias | t-test and confidence interval of the bias from repeated measurements of a reference part (independent sample method) |
| Linearity | Regresses the bias on the reference value and checks whether the bias = 0 line stays within the confidence bands. t-tests of the slope and intercept, and %linearity |
| Stability | X̄-R chart of periodic measurements of a reference part (I-MR chart for a subgroup size of 1), judged by the 8 rules of JIS Z 9020-2 (ISO 7870-2) |

![Linearity results](docs/screenshots/en-linearity.png)

### Type-1 (Cg, Cgk)

Calculates Cg and Cgk from 25 to 50 consecutive measurements of a single reference part. This study is not part of the AIAG MSA 4th edition, and it uses the common formulas (K = 20 %, L = 6σ, acceptance limit 1.33, all adjustable).

### Attribute (accept or reject decisions, and so on)

Enter a reference decision for each part and the decisions of each appraiser and trial (OK/NG, 1/0, pass/fail, and so on).

- Kappa between appraisers and against the reference (cross-tab method)
- Effectiveness (with a 95 % confidence interval), miss rate, false alarm rate, and within-appraiser agreement for each appraiser, and effectiveness of the whole system
- Judged by the AIAG criteria (effectiveness 90 % and 80 %, miss rate 2 % and 5 %, false alarm rate 5 % and 10 %, kappa 0.75 and 0.40)

![Attribute results](docs/screenshots/en-attribute.png)

### Saving

Results as an Excel file, print or PDF, and charts as PNG.

## Calculation definitions

The formulas and the standards and documents they are based on are in the Methods tab of the app (source: [docs/explanation.en.md](docs/explanation.en.md)).

## Notes on use

- Gage R&R and attribute studies support only crossed designs where every cell has a value. Nested designs (such as destructive testing) are not supported
- **Old .xls files cannot be opened.** Save them as .xlsx in Excel. CSV files can be UTF-8 or Shift_JIS
- If the average and range method uses constants from numerical integration, the 4th digit can differ from the manual's examples (which use 4-digit constants). To compare, select the option to use the manual's table values
- Use the results as input to your own decisions

## Verification

The calculations are implemented without external libraries, and tests compare them with values calculated by other methods (run by GitHub Actions on every push).

- Range distribution constants d2, d3, and d2*: compared with numerical integration in scipy (a different formula, from the probability density of the range), and with the manual's table values of K1, K2, and K3
- Gage R&R: for 5 designs (with interaction, large appraiser differences, small part differences, and so on), compared with the average and range method and with variance components, p-values, %GRR, and ndc from the statsmodels ANOVA
- Bias and linearity: compared with the scipy t-test and regression (linregress), and with the confidence band values
- Attribute: compared with kappa from scikit-learn and with exact confidence intervals from the scipy beta distribution
- Reading tables (with headers, merged cells, long format, and so on)
- **English version**: every Japanese string in the page and scripts has a translation, the generated English page matches the Japanese page, no Japanese remains in the English page, the placeholders ({0} and so on) match, and the messages from the calculation code are translated

### Comparison with published certified values

The comparisons above use values that were calculated separately. In addition, the tool is checked against data whose answers are published (`tests/published.js`, run on every push). It uses the [Statistical Reference Datasets (StRD)](https://www.nist.gov/itl/products-and-services/statistical-reference-datasets) published by the U.S. National Institute of Standards and Technology (NIST) to check the accuracy of statistical software. The certified values are given to 15 digits.

| Calculation | Data used | Result |
|---|---|---|
| Sums of squares and EV of gage R&R (ANOVA method) | 11 ANOVA datasets (SiRstv, AtmWtAg, SmLs01 to 09; up to 18,009 points) | 12 to 16 digits agree for the 4 lower-difficulty sets, about 10 to 11 for the 4 average sets, and about 4 to 5 for the 3 higher-difficulty sets |
| Slope, intercept, and residual standard deviation of linearity | Linear regression dataset Norris (36 points) | 11 to 14 digits agree (the slope is compared as slope − 1) |
| Average and σr of bias | 7 univariate datasets (PiDigits, Mavro, Michelso, NumAcc1 to 4) | 14 or more digits for the average, 8 to 15 digits for σr |

- About 15 agreeing digits is the limit of computer arithmetic (double precision)
- The higher-difficulty SmLs07 to 09 have values like 1000000000000.4 that share 13 digits. Rounding when the values are read alone limits the agreement to about 4.3 digits, and the tool reaches that limit. The 8 to 9 digits of σr (NumAcc3 and 4) have the same cause. Real measurements are not affected at this level
- The ANOVA method is checked by entering one-way data as the same values for 2 appraisers. The two-way sums of squares are then twice the one-way ones, and the repeatability mean square equals the one-way within-group mean square
- This comparison showed that values sharing many digits caused a loss of digits in the ANOVA sums of squares (for SmLs09, which shares 13 digits, not even 1 digit of the part sum of squares agreed, and SmLs04 to 06, which share 7 digits, lost about 2 digits). The calculation was changed to shift the values first (2026-10-11), and the table above shows the results after that change

## For developers

File layout, tests, and the release steps are in [docs/development.md](docs/development.md) (in Japanese).

## License

[MIT License](LICENSE)
