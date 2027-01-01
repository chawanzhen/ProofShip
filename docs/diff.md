# Generate consumer checks and compare npm versions

A change in a return value can be a fix. Two identical answers can both be wrong. ProofShip records the two observations separately from the expected value.

## Learn required behavior from a trusted baseline

Use Node 24 in a disposable, offline runner without credentials. **Learning loads the old package to discover root exports and runs probes twice.** It can call undocumented functions, with omitted, extra or out-of-domain arguments. Use only trusted, side-effect-free utility packages with an externally approved digest. Name filters cannot guarantee purity. For static generation use the next section.

~~~sh
node dist/proofship.cjs learn old.tgz --sha256 "$OLD_SHA256" --out learned.json
node dist/proofship.cjs baseline old.tgz --suite learned.json --sha256 "$OLD_SHA256"
node dist/proofship.cjs diff old.tgz candidate.tgz --suite learned.json --baseline-sha256 "$OLD_SHA256" --sha256 "$NEW_SHA256"
~~~

To include a downstream example or inspect branch selection, add either option to the learning command. Use fresh output paths.

~~~sh
node dist/proofship.cjs learn old.tgz --sha256 "$OLD_SHA256" --usage consumer.cjs --report paths.json --out learned.json
~~~

ProofShip statically reads JavaScript tests and examples shipped in the baseline. The optional consumer must be a regular .js, .cjs or .mjs file up to 128 KiB using the exact package name. Only supply approved, non-sensitive examples. The resulting suite can contain literal arguments, results, filenames and line numbers. The extractor parses source without running example scripts. It recognizes a limited set of unshadowed imports, CommonJS bindings, test callbacks and JSON-like literals. It can miss dynamic, disabled or indirect calls and cannot prove reachability. Inspect the selected assertions before pinning.

- `usage:` marks a supported literal assertion. Simple Tape equal or strictEqual and AVA is or deepEqual calls are tagged `usage:runner:`. They can reveal a wrong result but cannot by themselves authorize an entry for v4 publication. Loose comparisons only contribute inputs. `observed:explore:usage:` marks a stable observation of an example call. Conflicting literal assertions inside a sample set are dropped for that input.
- `observed:explore:path:` marks a compatibility check suggested by a new branch outcome. ProofShip traces a temporary copy of selected JS files, covering conditions in if statements, ternaries and the left side of logical AND and OR. It tries at most 96 proposals, selecting up to 24 that added outcomes. The original package must repeat the answer and return kind. Probe results from the copy never supply expectations.
- The report separates instrumented sites, initial outcomes, attempts, new outcomes and retained checks. Counts are local to the instrumented subset. A proposed input can add several outcomes or fail to fit the final suite. `retainedPaths` and `observedUsage` are snapshots. Neither qualifies as independent evidence. The report is diagnostic and is never required to review a frozen suite.

The v4 suite keeps the published claims it can read. It also records callable root entries by loader and export, and fingerprints of expectations that the baseline failed to confirm. Distinct rules have distinct roles.

- A literal example can supply an expected value, including a supported Node strict assertion or an explicit result label.
- An `oracle:rule:` check uses a recognized description and corroborating examples. Supported domains include bounded intervals, positive integer arithmetic, certain JSON type and character predicates, and simple formatting. An unsupported description produces no such claim.
- An `observed:` check is a compatibility snapshot. Exploration varies argument positions, numeric neighbors, text formats, arrays, objects and optional arguments. It distributes calls across entries. A new speculative call survives only when two runs agree in value and return kind and the result can round-trip through JSON. Speculative failures are discarded. Documented expectations remain visible even if the package disagrees.

- An `oracle:reference:` check matches an explicit introductory description and a single callable of the right arity per loader. The rule set covers object predicates, clamping with known argument order, identifier substitutions, thousands separators with two matching examples and simple word counts. Style-dependent rules also require matching examples. Ambiguous prose may produce no claims.
- A second wave uses only stable calls on the baseline. It tries common inputs of successful shapes, variations of units, numeric midpoints and small results reused as inputs. Each new call must repeat before it can become an `observed:explore:feedback` compatibility check. Failed or unstable new probes cannot replace first-wave expectations.

The first wave allows up to 80 checks and the second up to 240 more. The second wave reserves space for common alternative argument counts, formatted strings and collections. V4 saves compact JSON. The 8 KiB snapshot and 64 KiB suite limits still apply. Discovery sees the root function and enumerable own function values for each selected loader. Getters, nested methods and unlisted subpaths can escape discovery. More than 80 discovered entries prevent clearance. Discovery stops at 81 functions per loader.

The publish policy requires a direct independent expectation per discovered or exercised entry. For parameterized claims it normally needs two independently supported inputs. In v4, one literal README example may also qualify for a plain unary string or number function with a scalar result. This requires at least 12 other distinct inputs of the same type on that entry in the feedback wave, at least two different results of the example's output type, and compatible return kinds. This is a compatibility tradeoff. Snapshots alone cannot establish correctness. Unstable calls, missing requirements, baseline conflicts and changed values still block. V4 fingerprints include the source label. V3 retains the original diversity rule and 80-check limit.

Inspect and pin the **whole suite digest** before opening the candidate. Someone able to edit the suite can also edit its list of required checks. See [handoff and review](handoff.md). Existing v1 manual suites keep their policy. A v2 suite lacks a discovered surface and baseline conflict list. Regenerate it for full protection. Use the original verifier to replay archived decisions.

Investigate a non-ready baseline first. A changed learned answer yields `CHANGED` in a comparison and `OBSERVED_CHANGE` in a handoff. A stable disagreement on a claim that already failed baseline confirmation yields `BASELINE_CONFLICT`. Both hold publication. A new stable violation of an independent answer yields `FAILED`. Calls sharing a module can share state. Unseen inputs and time-dependent behavior remain blind spots.

## Discover downstream archives

Supply a flat directory of npm tarballs. The CLI inspects manifests, selects up to eight distinct compatible projects per baseline and checks the dependency ranges in the archives. It favors projects with more usable calls and breaks ties by file order. The directory is limited to 256 .tgz files totaling 128 MiB. Use one input method per run, either discovery or the strict pin list below.

~~~sh
node dist/proofship.cjs learn old.tgz --sha256 "$OLD_SHA256" --discover clients/archives --report learning.json --out suite.json
~~~

Discovery reads local data only. The report gives the number scanned, unreadable and compatible, and the SHA-256 of each selected client. Invalid archives are counted and skipped. Preserve those bytes and the report for replay. Use explicit pins when a missing or changed client must fail the run. The package being learned runs code. Use a trusted baseline in isolation.

### Optional public lookup

These two Python helpers are separate from the CLI. They require Python 3.10+, curl, Node and the installed semver dependency. They contact public deps.dev and npm servers. Use public package names only. A sample file can contain a single package.

~~~json
{"rows":[{"name":"kleur","old":{"version":"4.1.0"},"repo":"lukeed/kleur"}]}
~~~

~~~sh
python scripts/downstream/discover.py targets.json exact.json
python scripts/downstream/discover.py targets.json defaults.json --default-names
python scripts/downstream/collect.py targets.json node_modules/semver clients exact.json defaults.json --depth 5
~~~

The public directory supplies a limited sample, which can change. The second search expands the names considered. The target version stays pinned. The collector checks runtime dependencies, published SHA-512 integrity, package identity, license and repository, and records local SHA-256 values in inventory.json. Review audit.json for exclusions. The offline scanner also supports optional and peer declarations. A dependency declaration alone gives no evidence that the client calls an API.

### What a learned check means

The JS parser follows a bounded subset of straight-line local calls through up to eight frames. It recognizes fixed values, parameters and simple functions. It stops on unsupported branches, recursion, reassignment and unknown arguments. Calls marked `flow2` have two wrapper frames. A source location is a static candidate, with no claim of actual reachability. No consumer code runs. Only stable values from two baseline runs can be stored as observed expectations.

The additional reference families cover digit grouping, positive integers, hex colors, whole chunks, sorted quantile endpoints and odd medians, whitespace, final line feeds, dominant newlines, simple casing, subsequences, plain object equality and declared regular expression punctuation. Activation depends on the wording, available examples and export signatures. They compute results independently of the package. An inconsistent exact baseline is held for review. In adaptive suites the new math and text rules and third-party runner claims alone cannot authorize a release. A separate contract example is required. Check the report fields retainedConsumers, retainedFlows and retainedReferences separately because an input can be both a downstream call and a traced call.

## Learn from pinned downstream projects

For a trusted utility you can add a local JSON manifest of consumer archives. Prepare one to eight records with a plain filename beside the manifest and an independently approved lowercase SHA-256. Use previously reviewed archives containing no sensitive values. The source label records the consumer digest, JS path and line. Literal values may be copied to a distributable suite.

~~~json
[{"file":"shop.tgz","sha256":"<64 lowercase hex digits>"}]
~~~

~~~sh
node dist/proofship.cjs learn old.tgz --sha256 "$OLD_SHA256" --consumers consumers.json --report learning.json --out suite.json
~~~

ProofShip never installs or launches the consumer. It reads the archive locally, checks the digest and requires a different package with a direct dependency, optional dependency or peer declaration naming the baseline. A version range that does not accept the baseline is recorded and skipped. A malformed archive, duplicate pin, absent dependency or digest mismatch fails learning. The consumer list itself must come from a trusted source.

The parser looks for direct JS loader bindings, including selected aliases, and nested calls with literal arguments. It cannot establish reachability or infer dynamic values. Files over 128 KiB are skipped and each consumer gets a 1 MiB parsing budget. Up to 32 distinct inputs enter selection across clients. Only stable original-package observations can become `observed:explore:downstream:` checks. Assertions in a downstream package cannot supply expected values. The optional report lists the compatible consumers, matching files, candidate counts and final retained count. The older `--usage` option reads a single explicitly trusted file and can admit its Node assertions.

Constraints share the second-wave budget with feedback and branch selection. Simple declaration literals, stable examples and comparisons in exported JS functions suggest at most 36 extra calls. Typical examples include an array and one of its members, a length and its neighbors or a finite optional parameter. Unsupported declarations and overloaded signatures may be skipped. Guessed boundaries can be outside the valid domain. `observed:explore:constraint:` always means a repeated compatibility snapshot. Inspect `constraintCandidates` and `retainedConstraints` separately.

## Generate without executing either archive

Use the previous release as the baseline. Save its independently approved digest. Retain the digest of the new package at the trusted packing step. Use a fresh output name. These commands run from ProofShip's root. In a connected project the CLI is `.github/actions/proofship/dist/proofship.cjs`.

```sh
node dist/proofship.cjs generate old.tgz --out suite.json
```

Generation reads the manifest, selected type declarations, README examples and API descriptions. It never imports the package or evaluates README code. Within a fenced example it can resolve local `const` and `let` literals, including multiline arrays and objects. It can miss multiline calls, overloads and computed values.

When upgrading to 0.9, regenerate older suites in a new file. Compare the calls, `aliases`, `receiver`, `returns`, `setup`, `project` and expected values. Carry over independent requirements. Inferred rules can produce false positives. Check the cited lines and surrounding text before treating a mismatch as a bug.

For the same call, a parsed, directly bound README answer takes priority over an inferred answer. This also applies to examples outside the 32 selected for the initial suite. For example, if the 33rd example says `tidy(' ')` returns `' '`, a blank-line rule cannot replace that answer with `''`. Size and count limits can still omit the call.

If two directly bound examples give different literal answers to the same call, generation stops with both line numbers. Review their context and write an explicit suite. If both answers agree, an immediate result provides a stronger constraint than an awaited one.

| Source prefix | Review question |
| --- | --- |
| `manifest:` or `types:` | Is the public name correct? Check aliases and sample array arguments. `callable: true` checks that the export is a function without invoking it. |
| `README:L` | Does this line call a method or a standalone function? Does the example promise an immediate value? |
| `conditional:` | Does the output depend on the platform or on a configuration change ProofShip cannot replay? The call has no `equals`. |
| `inferred:` | Is a binding inferred from another block, declarations or a package name valid here? |
| `rule:comment-*` or `rule:blank-*` | When an option is false, which comment type should remain? Should blank-only input become an empty string while interior blank lines survive? |
| `rule:json-equal`, `rule:json-clone` or `rule:json-merge` | Check strict equality, the value of a copy, key precedence and array concatenation. Matching values cannot establish that a clone has independent references. |
| `rule:levenshtein` or `rule:sorted-search` | Does each edit cost one? Do `has`, `gt` or `gte` use the documented membership, index and missing-value conventions on ascending arrays? |
| `duration:` | Do omitted numeric units in a declared `Duration` result default to zero? The whole object must match. |
| `fixed-date:` or `digits:` | Does the formatter accept an explicit date before the mask? Does the documented digit limit apply to this positive integer argument? |
| `boundary:` | Does this API accept the new first argument? Some duration and byte examples keep their unit and vary the magnitude. |
| `version:` | Do the derived range boundaries and dotted prerelease identifiers fit the documented `satisfies` or `inc` behavior? |
| `roundtrip:` | Is the pair actually reversible for this input? |
| `decimal:` | Is this fractional argument allowed to be a string in scientific notation? |

A `proofship.suite.v1` file names the package and its `baselineSha256`. It allows 1 to 80 checks in 64 KiB. Each check needs a `source` and a `mode` of `import` or `require`. Remove stateful calls. Add independent expectations for important behavior that generation missed. Keep the reviewed file outside the package and record its SHA-256.

Comparison calls use the [runtime fields](runtime.md#write-the-acceptance-condition) at the package root and can omit `equals` to compare observations. Use `receiver` to preserve a method's `this`. A literal README answer without `await` sets `returns` to `sync`. An awaited example alone cannot establish that the function returns a Promise.

Review any `setup` inferred from an assignment such as `word.unit = es`. Both default imports must appear in the same example. The subpath supplies the value for a writable own field of the root default export. For a returned object, `"project": "version"` selects its own version string. For date parsers, `"project": "isoDate"` compares valid `Date` results as UTC strings.

For a round trip, provide one string argument, set `inverse` to the second export name and set `equals` to the original string. Omit `project` and `setup`. Use finite numbers, exclude negative zero and keep integers within ±9007199254740991. Generation rejects unsafe integer arguments and expectations in parsed examples.

Two optional generation modes use separate output files.

```sh
node dist/proofship.cjs generate old.tgz --runtime-contract --out acceptance.json
node dist/proofship.cjs generate old.tgz --decimal-strings --out notation.json
```

The first produces a [single-package contract](runtime.md) from up to 12 directly bound README calls with literal answers. The second makes a separate comparison suite for APIs supporting decimal strings. For a documented numeric result it changes one non-integer operand at a time, retaining the answer. It also recognizes a numeric answer followed by a comma, the word “not” and a numeric counterexample. Review each position. A numeric-only API can legitimately reject all strings. Both modes fail if they cannot generate a usable check.

## Check the baseline alone

**`baseline`, `diff` and `reproduce` execute package code.** Only run reviewed, self-contained npm packages on a disposable Node 24 runner without secrets. Disable network access externally. Node permissions do not isolate hostile code. Never run untrusted pull requests. Keep secrets out of cases and reports.

```sh
node dist/proofship.cjs baseline old.tgz --suite suite.json --sha256 "$OLD_SHA256"
```

Use this command to check a suite before you have a candidate. Look for exit 0, schema `proofship.baseline.v1` and verdict `READY`. Each of the two runs uses a fresh consumer directory. Within each run, ordinary checks share a process and module state. Each check with `setup` runs in a separate process. The candidate follows the same process rules. ProofShip installs no dependencies.

Read `baselineCheck.coverage` to see what the suite tested. Check `baselineCheck.issues` for one-based check numbers.

| Coverage | What it establishes |
| --- | --- |
| `loads` and `exports` | The package loads or an export exists. Even `"callable": true` only checks that the export is a function. |
| `calls` | A check with `args` invokes the function. Use `"args": []` for a call without arguments. A comparison can detect a change without knowing the right answer. |
| `expected` | A call with `equals` also checks the result against a specified value. Review that value independently. |

| `baselineCheck.status` | Meaning |
| --- | --- |
| `READY` | Both runs agree, every check succeeds and the suite makes at least one call. An `equals` value is optional for comparison. |
| `EXPORT_ONLY` | The suite checks exports, possibly alongside loads, without calling a function. Add a call. |
| `LOAD_ONLY` | Both runs loaded the package but checked no exports or calls. Add coverage. |
| `UNSTABLE` | The two observations differ. Compare `before` and `repeat` for that case. |
| `CONFLICT` | A stable observation contradicts an expected value or return kind. Verify the requirement independently. |
| `INCOMPLETE` | A check could not complete successfully. Inspect the issue code. |

## Run a reviewed suite

`diff` always runs the same two baseline checks, then runs the candidate once. You can skip the standalone command. A non-ready baseline can still yield evidence about the candidate, including a fix.

```sh
node dist/proofship.cjs diff old.tgz new.tgz --suite suite.json --baseline-sha256 "$OLD_SHA256" --sha256 "$NEW_SHA256"
```

The CLI verifies both archive digests, the suite's baseline binding, package names and static coverage before execution. Use `--require relative/path` for extra candidate files. ProofShip rechecks input digests after execution. To rule out order effects, rerun an affected check alone in a copy of the suite.

Read the `proofship.diff.v1` report and exit status together. Check both archive digests, the suite digest, Node version, `baselineCheck` and individual cases. Only `UNCHANGED` permits the next step.

| Verdict | Exit | Meaning |
| --- | --- | --- |
| `UNCHANGED` | 0 | The baseline is `READY`. At least one call ran. Every covered observation matches, including any expectations. |
| `FAILED` | 1 | A working check broke or its return kind changed (`REGRESSION`). A candidate that violates an expectation can also fail (`VIOLATION`), even if the baseline has the same defect. |
| `REVIEW` | 1 | An unpinned observation changed (`CHANGED`) or a previously unmet expectation now holds (`FIXED`). Check migration intent. |
| `UNVERIFIED` | 3 | `LOAD_ONLY` or `EXPORT_ONLY` coverage, unstable observations, incomplete static checks, unsupported dependencies or Node, two failed calls, process limits or an unsupported result. |
| `MISSING` / `MISMATCH` | 1 | A required file or a digest check failed. |
| `ERROR` | 2 | Invalid input or execution error. |

When structural checks alone succeed, `baseline` and `diff` return `UNVERIFIED`. A removed export can still cause `FAILED`. A switch between a synchronous value and a Promise is a regression even if the resolved values match. The report records `returns` and, for a round trip, `inverseReturns`. An explicit `returns` constrains the first call.

For an optional [Knolo handoff and independent review](../integrations/README.md#review-a-knolo-handoff), the `publish` policy requires two runs, an exact expectation for each called entry and every behavior listed for that package in the approved Knolo image. `UNCHANGED` alone cannot satisfy that policy.

For mixed results, failures outrank review and review outranks inconclusive checks. Always read the counts. Each process has a 10 second timeout. Results must fit in 8 KiB of lossless JSON each. Objects with special prototypes, negative zero and non-finite numbers can remain unverified. Strings compare by exact code units without Unicode normalization.

## Reproduce a value mismatch

Use the reviewed suite and the candidate's approved digest. Choose a new `.mjs` file. This command runs the candidate.

```sh
node dist/proofship.cjs reproduce new.tgz --suite suite.json --sha256 "$NEW_SHA256" --out repro.mjs
```

Append `--case 1` to select the first check in the suite, or omit it for automatic selection. Check numbers start at 1. Only a direct call with an observable result that differs from an exact `equals` value qualifies. Checks with `setup`, `project` or `inverse` are excluded. A thrown error or a change in return kind alone is insufficient.

ProofShip checks the mismatch twice in isolation. For `rule:blank-lines:` it can shorten whitespace while keeping the expected result `""`. For `rule:comment-preserve:` it can reduce the input to one comment and expect that same comment back. It keeps a reduction only if the mismatch repeats twice in isolation.

Exit 0 and `REPRODUCED` mean ProofShip wrote the script. The release verdict still applies. Compare `original` and `reduced` in the `proofship.reproduction.v1` record. Check `caseIndex`, `candidateSha256`, `suiteSha256` and `verifiedRuns`.

Review the script before running `node repro.mjs` in a clean, offline environment without secrets. Place it beside a trusted `node_modules` installation containing the exact candidate. The script resolves the package by name and does not verify the archive digest. It prints `expected` and `actual` and exits 1 when they differ.

## Use the local Action

After [connecting the project](../integrations/README.md) and reviewing the suite, use this in a trusted job. Supply immutable files and digests from the trusted build process. Pin the reviewed suite in that workflow's trusted checkout. Use a separate step for a single-version runtime contract.

```yaml
- uses: ./.github/actions/proofship
  id: diff
  with:
    archive: new.tgz
    expected-sha256: ${{ env.NEW_SHA256 }}
    baseline: old.tgz
    baseline-sha256: ${{ env.OLD_SHA256 }}
    suite: suite.json
- name: Require a complete comparison
  shell: pwsh
  env:
    VERDICT: ${{ steps.diff.outputs.verdict }}
  run: |
    if ($env:VERDICT -ne 'UNCHANGED') { throw 'Review comparison' }
```

The Action logs the baseline check, suite and baseline digests, outcome counts and affected check numbers. Use the CLI for full observations. Do not use `continue-on-error` or an unconditional publishing step. Review intentional changes before updating a baseline.

See the [blind trial](../examples/blind/README.md) for pinned artifacts, expected-value generation and replay instructions.
