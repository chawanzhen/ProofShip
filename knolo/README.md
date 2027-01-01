# Offline Knolo policies for ProofShip

**Live compatibility check.** [Try the lab](https://chawanzhen.github.io/ProofShip/) or [run it in Node](../lab/README.md). The `compat candidate` query retrieves a [two-run replay rule](compat-rules/compat/SKILL.md). Inspect its [image](compat-proof/rules.v5), [trusted pin](compat-pin.mjs), [receipt](compat-proof/compat.json) and [official verification and citation](compat-proof/verification.json). This separate image leaves the earlier release and runtime pins unchanged.

**Lane 3 reviewer path.** From the repository root, run the [two commands in the project guide](../README.md#verify-locally). Start with the [runtime image](runtime-proof/rules.v5) and the [publish receipt](runtime-proof/publish.json). They drive the package review in [the interactive case](../index.html). The build image below covers a separate ZIP example.

## Build evidence

A maintainer has a matching build and passing source tests. The package itself has never been exercised. Can an agent mark it ready for review? For distribution?

| Requested channel | Knolo query | Required evidence from the retrieved rule | Result for this build |
|---|---|---|---|
| [Preview](rules/preview/SKILL.md) | `preview candidate` | Source tests | PASS for preview |
| [Release](rules/release/SKILL.md) | `release candidate` | Source tests and a check against the built payload | UNVERIFIED · ARTIFACT_MISSING |

The same build record and the same bytes produce different decisions. A valid preview receipt still fails if supplied for release. Both channels also require the trusted build pin, recipe, inputs and payload to match.

### Run the offline check

In this directory, use Node 22.2+ and npm. The first command downloads pinned packages unless cached. All later steps run locally.

```sh
npm ci --ignore-scripts --no-audit --no-fund
npm test
npm run --silent verify
npm run demo
```

- `verify` checks the included image and receipts with the same loader used by ProofShip. It also runs official `knolo receipt verify` and `knolo receipt cite` for both bundles. Compare the JSON to [the saved outputs](proof/verification.json).
- `demo` builds a fresh pack, mounts it and repeats both queries and verification. It prints a new `run-*` directory. Replay it with `node verify.mjs <directory>`. The image must be byte-identical to the trusted pin. Fresh receipts have new IDs and timestamps.
- For a direct CLI check on one receipt, run the following from this directory.

```sh
node node_modules/@knolo/cli/bin/knolo.mjs receipt verify proof/release.json --pack proof/rules.v5
node node_modules/@knolo/cli/bin/knolo.mjs receipt cite proof/release.json --pack proof/rules.v5
```

### What the checker trusts

The [V5 image](proof/rules.v5) contains two original Apache-2.0 policy notes, one chunk each. These are example release policies for ProofShip. They make no claim about an external standard.

| [Pack pin](proof/pin.json) | Value |
|---|---|
| SHA-256 | `27418b1155ebe9a37f8fb1d683cbb6c27bafe427ab2b90b07084c432b7bb96f3` |
| State root | `sha256-771e35d7ecf76ee9323c91432968c29a61789ab05c4f71dc060a82cbcb0ec34f` |

[Build](build.mjs) uses an empty temporary home, the bundled rules and an empty managed-skills directory. It checks that memory, transcripts and files have no source roots before invoking Box. It calls the read-only MCP server over local stdio, runs `knolo_search` and `knolo_get`, compares each complete result and exports [preview](proof/preview.json) and [release](proof/release.json) with caller redaction. Queries contain only the public channel name and the word “candidate”.

The [build policy loader](index.mjs) reads the requested query bundle and replays its authorized search using the official core library. It checks the requested phrase and query plan, enforces one complete returned object from the intended source, then parses the required checks directly from that object's bytes. It never consults the generated report to make a decision. Missing, swapped or truncated evidence stops the lookup.

The policy pin lives in the trusted loader outside the evidence directory. Changing that policy requires a reviewed pin change. Protect this code, the chosen channel and the build evidence pin separately from the candidate. A receipt verifies retrieval integrity. It cannot establish who ran the tests, guarantee test quality or certify an untested package.

## Runtime evidence

The [runtime image](runtime-proof/rules.v5) contains two separate rules for package calls. Both block wrong answers. Incomplete results cannot clear either profile.

| Rule | Query | Minimum calls | Minimum calls with expected values | Runs |
|---|---|---:|---:|---:|
| [Smoke](runtime-rules/smoke/SKILL.md) | [`smoke candidate`](runtime-proof/smoke.json) | 1 | 0 | 1 |
| [Publish](runtime-rules/publish/SKILL.md) | [`publish candidate`](runtime-proof/publish.json) | 1 | 1 | 2 |

The publish rule also requires an exact expectation for each called entry. Five named checks specify the inputs, mode, export and expected results for the two [demo packages](../docs/handoff.md). Source labels alone cannot satisfy them.

The [runtime loader](runtime-policy.mjs) checks the [pack pin](runtime-proof/pin.json) against these trusted values before it [replays the selected query](replay.mjs) and reads the complete rule.

| Pin | Value |
|---|---|
| SHA-256 | `3dd216c939132bdeee4878874ab6a6e2c0bd3d44e0a2c6d2b8117658d41a18fc` |
| State root | `sha256-94fc008e399ce325ce68777acb99442da15b675002ca22560ce04c0a75759c01` |

In this directory, replay both runtime receipts and compare the official CLI results with [verification.json](runtime-proof/verification.json). The demo rebuilds the image with Box, repeats the MCP queries and exports fresh receipts with the CLI.

```sh
npm run --silent verify:runtime
npm run demo:runtime
```

Use `node verify.mjs --runtime <directory>` to replay the directory printed by the demo. The image bytes must match. The receipt IDs and timestamps change. To verify and cite a single bundled receipt, run these commands.

```sh
node node_modules/@knolo/cli/bin/knolo.mjs receipt verify runtime-proof/publish.json --pack runtime-proof/rules.v5
node node_modules/@knolo/cli/bin/knolo.mjs receipt cite runtime-proof/publish.json --pack runtime-proof/rules.v5
```

Part of the [Knolo open-source challenge](https://github.com/HiveForensics-AI/knolo-core/issues/294) Lane 3 example. The lockfile selects Box 0.1.2, MCP 0.2.4, CLI 6.2.11 and Core 6.2.4.
