# Eight archives that passed file inspection

These are historical npm archives with no local changes. We wrote the checks from public entry examples and upstream regression tests available **after** the problems were reported. Each comparison uses the same contract on both versions. The sample measures whether an explicit check can hold the broken version. It does not show automatic discovery or estimate accuracy.

| Contract | Failed | Passed | Behavior |
|---|---|---|---|
| [camelcase](zh.json) | 10.0.0 | 10.0.1 | [The capital I after Chinese characters](https://github.com/sindresorhus/camelcase/commit/c02f56b1557506103280d96496b1ff8f96803f8c) should survive. |
| [sip.js](sip.json) | 0.20.1 | 0.21.0 | [Native ESM loading](https://github.com/onsip/SIP.js/commit/930462fbf3bbbc7f04202ff00645672dfdbb912f) should expose Web. No call or socket is started. |
| [semver](range.json) | 7.8.4 | 7.8.5 | [The tilde range](https://github.com/npm/node-semver/commit/9c8692ae05416e9dbe88d95ffe2b80e6964550fe) should include the requested prerelease. |
| [semver](inc.json) | 7.8.1 | 7.8.2 | [A dotted prerelease identifier](https://github.com/npm/node-semver/commit/bea6028694a75e840f48b288ac019e9644cfe6e8) should retain its prefix on increment. |

## What the original tests covered

For camelcase, each version's npm files matched the corresponding [old source](https://github.com/sindresorhus/camelcase/tree/328428291b2f5c0e41dd4a2d0e5a942eb9de3b70) or [fixed source](https://github.com/sindresorhus/camelcase/tree/78cb275991c513b7fc824a4ba8f6a99de021df57). Running `node --test test.js` passed all 33 original and 37 fixed JavaScript tests in their respective checkouts. Running the fixed tests on the original code reproduced four failures. This excludes lint and type checks. The original output was `用户id` instead of `用户Id`.

For semver we used the successful upstream CI records for [7.8.4](https://github.com/npm/node-semver/actions/runs/27243192280) and [7.8.1](https://github.com/npm/node-semver/actions/runs/26245056177). We did not repeat those entire suites. For SIP.js, historical test status is unknown. Its old package contains lib/version.js but requests ./version from an ES module. The finding concerns native Node ESM. A browser bundler may resolve the same source differently.

## Repeat the comparison

Use [the trust and execution guidance](../../docs/runtime.md). Review the public URLs and SHA-256 values in [cases.json](cases.json), download the eight npm files into a separate directory and review their code before running anything. Supply the path to those original files. The command intentionally does not fetch and execute remote code in one step.

```sh
node examples/runtime/replay.mjs /path/to/reviewed-files --run-reviewed
```

The runner first checks each pin with the static checker. It verifies the runtime verdict, failure category and observed wrong value where applicable. Its own exit 0 means all eight outcomes matched the recorded cases. Use the direct runtime command to gate a release.

## Generate and replay a release cycle

Use the same eight reviewed files and Node 24. This command executes the packages. It needs a new output directory.

```sh
node examples/runtime/cycle.mjs /path/to/reviewed-files ./cycle --run-reviewed
```

The [runner](cycle.mjs) checks all eight digests first. Each pair uses its fixed archive to generate one suite. The runner never opens the handwritten contract files. It checks the suite digest and both archive digests on each comparison. For each of the three behavior suites it requires a `READY` baseline, an unchanged control, a blocked rollback and an unchanged restore. The SIP fixture only tests exports. Its control and restore must load every target and still return `UNVERIFIED` with `EXPORT_ONLY`. The rollback must exhibit a real load error. Read `summary.json` and each pair's `regression.json`. A `REVIEW` exits 1 and asks a maintainer to assess a change. `FAILED` exits 1 for a broken check. Missing evidence cannot count as a detection.

This is a known-fault regression test. The generator was developed with knowledge of these failure modes. The restored archive is byte-identical to the control. The replay tests the release decision when reverting and restoring a known fix. It does not test a new independent fix or measure detection on unseen packages.
