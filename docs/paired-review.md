# How to read the paired study

We ran two versions on the same 50 previously seen npm projects. A transparent wrapper forwarded calls on 31 baselines. Each wrapper also had two fault variants. One changed scalar results across inputs. The other changed only one specified input. Independent witness calls confirmed a change at the selected input before scoring. A hold alone earned no detection credit.

| Measure | 0.14.0 | 0.15.0 | 0.15.1 |
| --- | ---: | ---: | ---: |
| Projects with comparable exact calls | 30/50 | 32/50 | 32/50 |
| Broad faults signaled | 22/31 | 22/31 | 23/31 |
| Single-input faults signaled | 7/31 | 7/31 | 7/31 |
| Faults with explicit wrong answers | 7/62 | 9/62 | 9/62 |
| Faults that passed | 1/62 | 1/62 | 1/62 |
| Transparent controls that passed | 3/31 | 3/31 | 3/31 |

[Inspect the per-project counts](paired-results.csv). The test authors saw the sample before the study. After a regression in 0.15.0, we limited speculative group sizes for recognized chunking functions. The 0.15.1 column is a post hoc rerun. Only the suite for chunk-array changed. The additional detection versus 0.14.0 came from resolving an extensionless package entry for percentile-rank.

The 30 signals include 9 explicit errors and 21 observed changes without an explicit wrong answer. Of 32 misses, 31 stayed on hold. One single-input change in trim-trailing-lines passed. Its input was a mixed array with unclear documentation support. All denominators retain the original inputs. The offline audit found 10 inconsistent records for date-format across the two arms. They earned no detection or clearance credit.

The study measures this particular fault set. It cannot estimate general detection rates or certify releases. The new cross-function tracer supplied no retained examples in this group. Only 25 controls had comparable exact evidence. None of those produced a new error signal. That leaves six controls outside this comparison.

The public source contains aggregate counts and the per-project table. It omits the full research archive and registry inputs. The reviewer script checks the separate saved handoff experiment and the Knolo packs. It does not repeat the 50-project study.
