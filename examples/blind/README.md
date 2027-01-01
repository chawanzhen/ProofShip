# Blind trial on 20 npm packages

Could a consumer catch a broken example or changed behavior without first searching for a bug? We selected packages by API shape, pinned two releases each and kept skipped packages in the denominator. This convenience sample cannot estimate a defect rate for npm.

## Replay

Use Node 24. The [plan](plan.json) and [pins](pins.json) identify the selected releases. Obtain each archive from its listed npm URL, preserving the basename, in a separate directory. No installation is necessary. The replay script verifies the SHA-256 values and refuses to overwrite either stage. The generation stage reads only baselines.

```sh
node examples/blind/replay.mjs generate ./archives ./trial
```

Inspect the generated files in `trial/generate`. Review both archives for each pair before authorizing execution. Run only trusted packages in a disposable environment with no secrets and external network isolation. The second command executes the packages. It treats an expected CLI refusal as a recorded trial result. A successful replay script does not mean all pairs passed.

```sh
node examples/blind/replay.mjs run-reviewed ./archives ./trial
```

We used only package metadata to choose versions. Baseline usage and declarations informed generation, including static calibration for examples split across code fences. Source review for execution suitability was separate. We locked the final 20 suites before running the comparison and locked observations before searching public issues, releases and upstream tests. These are local hash records without independent timestamps. The 0.5.0 CLI reproduced all 40 suite and report files byte for byte under Node 24.15.0 on Windows. Version 0.6 adds invocation metadata and a repeated baseline check. Treat its output as a new run, separate from the original results below.

## Primary results

We generated 1,158 checks. The two packages with wildcard exports, `scule` and `d3-format`, stopped at static inspection with 81 checks unrun. The other 18 pairs produced 1,077 comparisons, including 1,012 calls and 65 load or export checks. Only 204 had explicit expectations, including 70 round trips. The rest can reveal change without proving correctness.

| Verdict | Pairs | Packages |
| --- | ---: | --- |
| UNCHANGED | 10 | humanize-duration, change-case, title-case, slugify, speakingurl, html-escaper, he, html-entities, number-precision, round-to |
| REVIEW | 3 | pretty-bytes, parse-ms, pluralize |
| FAILED | 2 | case-anything, entities |
| UNVERIFIED | 5 | filesize, ms, bytes, scule, d3-format |

Across checks, 982 matched, 67 were inconclusive, 24 outputs changed, 3 contradicted expectations and 1 previously available export disappeared. All 28 flagged rows reproduced individually in fresh processes. Repeated calls can represent the same underlying change.

* [case-anything](https://github.com/mesqueeb/case-anything/blob/7542643af16d1a0fba0d67d09aa6f7415557b949/README.md#L203-L207) 3.1.6 and 3.1.7 both fail the exact comparisons at lines 204 and 206. For `pathCase`, the example starts with U+0043 U+0327 and the result with U+00C7. NFC normalization makes both examples equal. The [upstream tests](https://github.com/mesqueeb/case-anything/blob/7542643af16d1a0fba0d67d09aa6f7415557b949/test/comprehensive.test.ts#L455-L493) normalize the strings and [CI succeeded](https://github.com/mesqueeb/case-anything/actions/runs/36758562434). Correcting just the two expected strings in a local README copy improved our direct checks from 51/53 to 53/53. No matching public report was found in the limited search. Maintainer awareness is unknown.
* [entities 9](https://github.com/fb55/entities/releases/tag/v9.0.0) deliberately replaced `EntityDecoder` and switched numeric references from hexadecimal to decimal. This accounts for 11 checks. Importing the old name actually fails. The new README documents the new output.
* [pretty-bytes](https://github.com/sindresorhus/pretty-bytes/blob/v7.2.0/test.js#L176-L187) stopped using scientific notation in one case. [parse-ms](https://github.com/sindresorhus/parse-ms/releases/tag/v5.0.0) fixed precision in two cases. [pluralize](https://github.com/plurals/pluralize/releases/tag/v8.0.0) changed suffix casing for six inputs through two entry points. Those 15 changes match upstream intent.

## Separate decimal experiment

Both numerical packages passed the primary comparison. Before looking up their histories we separately locked [a numeric plan](decimal-plan.json) and four suites of 80 checks. We computed expectations with Python Decimal, cross-checked them with rational arithmetic and rechecked discrepancies with direct Node calls. This is a domain-specific generator. No case in this section contributes to the 1,077 above.

```sh
python examples/blind/generate_decimal.py examples/blind/pins.json ./decimal-suites
```

Run each generated suite with [diff](../../docs/diff.md) and the matching old and new pins. All 320 outputs agreed between versions. Both `round-to` versions met all 160 expectations. Both `number-precision` 1.5.2 and 1.6.0 missed the same 12 of 160. For example, `divide('0.07', '1.25E-5')` returned 560000000 instead of 5600. Lowercase and numeric controls passed. These 12 cases trace to one representation error across six functions.

After sealing, we found [issue 58](https://github.com/camsong/number-precision/issues/58) and [upstream PR 59](https://github.com/camsong/number-precision/pull/59). The same 160 expectations against the transpiled PR base and head went from 148 to 160 matches. These were direct Node checks against source, separate from the archive trial. We did not run the upstream test runner. The shipped `--decimal-strings` option was developed **after** this finding. On the same baseline it generates 42 checks with six contradictions, excluded from the blind totals.

## Separate conversion experiment

We also locked two 80-case suites for [bytes](bytes.suite.json) and [ms](ms.suite.json) using exact integer conversion expectations before any issue lookup for these packages. The CLI rejected the initial files because each check lacked a source. We added only the source field and froze them again before execution. Inputs and expectations were unchanged. Use the matching pins and the same diff command as above.

Both versions agreed on all 160. All bytes checks matched. In ms, 22 values were exactly one floating-point step from the expected integer. For example, `1.005s` produced `1004.9999999999999` ms. Plain JavaScript multiplication gave the same results. Truncating would change 18 answers by one millisecond, rounding to nearest preserved all expected integers. This is a consumer precision observation. The package does not promise exact integer arithmetic.
