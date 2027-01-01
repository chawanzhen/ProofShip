# ProofShip

**[Try the live Knolo regression lab](https://chawanzhen.github.io/ProofShip/)** · [Reproduce locally](lab/README.md) · [Rule and receipt](knolo/compat-proof/verification.json)

All three Knolo versions can read a Cortex answer they wrote themselves. Can they still read yesterday's answer? Your browser runs three published packages on the same 6.2.6 record. **6.2.6 passes, 6.2.7 blocks, 6.2.8 passes.** Change the question to see all three reject it. Switch to the fresh example to generate another record locally.

ProofShip reproduces [a regression documented and fixed by revfactory in Knolo #2700](https://github.com/HiveForensics-AI/knolo-core/pull/2700). The [pinned rule](knolo/compat-rules/compat/SKILL.md) defines the checks. It contains no verdict table. Use `node scripts/compat.mjs --candidate 6.2.7` after the Knolo install below to see the release gate exit 1.

**Can one agent catch a release mistake that another agent missed?** ProofShip checks a package against a publish rule retrieved from Knolo. The sender supplies a test packet. A separate reviewer decides whether the evidence is enough.

[Open the case locally](index.html) · [Verify locally](#verify-locally) · [Runtime pack and receipts](knolo/README.md#runtime-evidence) · [中文说明](README.zh-CN.md)

## Follow one release in a minute

Download the source ZIP and extract it. Open `index.html` in a browser and choose **Play 24s tour**. The page works offline. On GitHub, use the table below.

A real release of `strip-comments@2.0.1` deleted a line comment even when line removal was disabled. The pinned [Knolo publish rule](knolo/runtime-rules/publish/SKILL.md) requires proof that `//update` survives this call.

```js
strip("//update", { line: false })
```

| What the reviewer received | What the evidence shows | Decision |
| --- | --- | --- |
| [One passing test](examples/handoff/evidence/review/olive-gap.json) | It checked block removal and skipped line preservation. | **UNVERIFIED** |
| [The same package with the full suite](examples/handoff/evidence/review/olive.json) | The call returned `""` on both runs. | **FAILED** |
| [A local patch with the same full suite](examples/handoff/evidence/review/maple.json) | The call returned `"//update"`. All 16 expectations passed. | **PASSED** |

The original and patched packages share a version number. Their byte digests distinguish them. These results come from a recorded ProofShip 0.9.0 handoff. The repair is local. Select `strip-indent@4.1.1` to inspect a second case.

## Verify locally

Use **Node.js 24.15.0** and npm. Open a terminal in the extracted folder containing both `index.html` and `knolo`. For the prepared ZIP, enter `cd ProofShip` from its parent directory. The first command downloads the locked Knolo dependencies. The second runs offline. You can skip the root dependency install for this check.

```sh
npm --prefix knolo ci --ignore-scripts --no-audit --no-fund
node scripts/judge.mjs
```

The last line should read

```text
PASS  4 saved receipts, 7 saved scenarios, 2 fresh MCP queries. No release authorized.
```

**Why do I see FAILED?** The verifier expects the original packages to fail. It exits successfully only when the recorded decisions agree with the evidence. The seven scenarios cover two omissions, two original releases, two local repairs, and a changed packet with a new digest.

ProofShip 0.15.1 checks the archived evidence without launching the example packages. It also rebuilds the runtime image with Knolo Box. A local MCP server answers two fresh queries. The CLI exports, verifies, and cites each receipt. Fresh IDs change. The image pin must match. To execute the target packages separately, follow the [isolated replay guide](examples/handoff/README.md).

## What Knolo decides

The reviewer looks up `publish candidate` and reads the returned rule. It requires two runs, an exact expectation for every called entry, and the listed package behaviors. A packet built under the smoke policy yields **MISMATCH** during publish review. Replacing the publish receipt file with a valid [smoke receipt](knolo/runtime-proof/smoke.json) yields **ERROR** before that comparison. [Inspect both controls](examples/handoff/evidence/control/negative.json).

| Runtime Knowledge Image | Pinned value |
| --- | --- |
| SHA-256 | `3dd216c939132bdeee4878874ab6a6e2c0bd3d44e0a2c6d2b8117658d41a18fc` |
| stateRoot | `sha256-94fc008e399ce325ce68777acb99442da15b675002ca22560ce04c0a75759c01` |

[Image](knolo/runtime-proof/rules.v5) · [Publish receipt](knolo/runtime-proof/publish.json) · [Official verify and cite output](knolo/runtime-proof/verification.json) · [Rebuild both packs](knolo/README.md) · [Independent reviewer](knolo/independent.mjs)

A receipt proves which rule the agent retrieved. The [offline audit](docs/handoff.md) checks consistency against trusted pins. It cannot establish the sender's identity or grant clearance. A release decision applies only to the behaviors checked.

## Where the checks fall short

In a repeat study on 50 previously seen projects, the 0.15.1 candidate signaled 30 of 62 injected faults. Nine had an explicit wrong-answer verdict. The rest of the signals included compatibility changes. One faulty package passed. Only 3 of 31 transparent controls passed. The [evaluation notes](docs/paired-review.md) explain the limits. Keep project-specific tests and a human decision for production.

## Use ProofShip in another project

- [Check an archive or rebuild a ZIP](docs/usage.md). The [ZIP demo](showcase/index.html) shows the same file passing preview and stopping at release.
- [Learn a pinned behavior suite](docs/diff.md) from a trusted baseline. Runtime learning executes code.
- [Review a handoff](docs/handoff.md) or [integrate with GitHub Actions, Claude Code or Codex](integrations/README.md).
- [Run the full test suite](docs/development.md) and [inspect the CI workflow](.github/workflows/ci.yml).

## License and authorship

ProofShip and its original Knolo rules use [Apache-2.0](LICENSE). See [bundled dependencies](dist/THIRD-PARTY.txt) and [upstream example notices](examples/handoff/THIRD-PARTY.txt). The project, packs, tests, and documentation were developed with Codex assistance for the [Knolo Open-Source Challenge, Lane 3](https://github.com/HiveForensics-AI/knolo-core/issues/294).
