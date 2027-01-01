# Check whether a Knolo upgrade can replay saved answers

[Open the replay lab](https://chawanzhen.github.io/ProofShip/). All three readers can verify answers they wrote themselves. Only 6.2.6 and 6.2.8 can also verify both examples from 6.2.6.

Switch from **Upstream example** to **Fresh example**. Select **Change question** to see all three readers reject the same answer for a different question. Select **Restore** to try the original again.

## Reproduce the regression

Run these commands from the repository root with Node.js 24.15.0 and npm.

```sh
npm --prefix knolo ci --ignore-scripts --no-audit --no-fund
node scripts/compat.mjs
```

The CLI checks two V4 Cortex records. The first is Knolo's [saved trace](trace-core-6.2.6.json) for `valve inspection`. For the second, the lab runs `@knolo/core` 6.2.6 to generate a new answer to `rollback guide`.

| Reader | Original question, twice per record | Different question | Verdict |
| --- | --- | --- | --- |
| 6.2.6 | Accepted both times | Rejected | PASS |
| 6.2.7 | `CORTEX_RECEIPT_MISMATCH` both times | Rejected | BLOCK |
| 6.2.8 | Accepted both times | Rejected | PASS |

The default command exits 0 when it reproduces this pattern on both records. To make one reader's result determine the exit code, select a candidate.

```sh
node scripts/compat.mjs --candidate 6.2.7
```

Expect `@knolo/core@6.2.7 BLOCK` and exit 1. A candidate must pass both examples to exit 0. An `UNVERIFIED` verdict exits 2. These checks cover two records and one operation. They cannot authorize a release.

## Check the evidence

The browser verifies the [saved rule receipt](../knolo/compat-proof/compat.json) against the [pinned image digest and state root](../knolo/compat-pin.mjs). The CLI also rebuilds the [rule](../knolo/compat-rules/compat/SKILL.md) and queries Knolo MCP for `compat candidate`. Look for a new receipt ID and the same image digest on the `Fresh MCP rule` line. Each example has its own digest below that line.

## Test another reader

1. Add an exact npm alias for the new `@knolo/core` version in [knolo/package.json](../knolo/package.json), following `core628`. Update the lockfile with `npm --prefix knolo install --ignore-scripts --no-audit --no-fund`.
2. Import the alias and its `/cortex` exports in [compat-engine.mjs](../knolo/compat-engine.mjs). Append a row to `readers`. Keep 6.2.6 first so the writer stays fixed.
3. Add the version to `versions` and the usage text in [compat.mjs](../scripts/compat.mjs). Keep the historical assertions scoped to the original three rows with `rows.slice(0, 3)`.
4. Run `node scripts/compat.mjs --candidate VERSION` with the new version number. Check both records before deciding whether to upgrade.

## Build the original three-reader site

After installing the Knolo dependencies, run `npm ci --ignore-scripts --no-audit --no-fund` and `node scripts/pages.mjs` from the repository root. Open `.proofship/pages/index.html` or run `node scripts/verify-lab.mjs` with Chrome installed. The browser checks the embedded V5 receipt locally. It never sends the typed question to a server.

## Upstream credit

revfactory documented and fixed the regression in [Knolo Core #2700](https://github.com/HiveForensics-AI/knolo-core/pull/2700). The [upstream trace at commit 97292b8](https://github.com/HiveForensics-AI/knolo-core/blob/97292b8797ca248dbdace958f6fbc1118e253492/conformance/cortex/v1/trace-core-6.2.6.json) is reproduced unmodified under the [Apache License 2.0](../LICENSE). See [lab/NOTICE](NOTICE).
