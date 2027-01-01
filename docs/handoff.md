# Can another agent reproduce a release decision?

A green build can still ship the wrong behavior. In the [two-package demo](../examples/handoff/README.md), one agent checks a tarball against reviewed expectations derived from an older README. Another receives the packet without the first agent's conversation, verifies the Knolo rule, runs the candidate again, and compares the complete packet. No step publishes a package.

## Try the saved evidence

Open [the offline replay](../examples/handoff/index.html) or inspect [the four results](../examples/handoff/evidence/summary.json). Use Node 24 and run the following commands from a trusted checkout. The first command installs pinned dependencies. Subsequent commands work offline without running the two target packages.

~~~sh
npm --prefix knolo ci --ignore-scripts --no-fund --no-audit
npm --prefix knolo run verify:runtime
node examples/handoff/verify.mjs
~~~

The [Knolo evidence](../knolo/README.md#runtime-evidence) includes the V5 image, state root, pinned digest, redacted query receipts, verification and citations. The verifier checks internal consistency. Trust the distribution and input pins independently. To rerun the actual package code, follow [the isolated execution instructions](../examples/handoff/README.md).

## Which policy was applied?

Both sides verify the independently pinned image and replay the authorized query. They check the query plan, exact returned object and complete byte range. They read the thresholds from that object. No fallback is allowed if the rule is missing.

| Knolo query | Minimum successful calls | Minimum matching exact values | Fresh consumers per side | Successful review |
|---|---:|---:|---:|---|
| smoke candidate | 1 | 0 | 1 | SMOKE_PASSED |
| publish candidate | 1 | 1 | 2 | PASSED |

For publication, the minimum of one is a floor. Each called entry, identified by its import mode and export, needs a matching `equals` assertion. A package may have additional [required behaviors](../knolo/runtime-rules/publish/SKILL.md). Each must match the complete approved call and expected value. Only the top-level source label is ignored. Missing IDs produce `UNVERIFIED`. A reproducible wrong value takes precedence and produces `FAILED`.

Knolo supplies two obligations for `strip-comments` and three for `strip-indent`. Other packages get the per-entry rule. An omitted API absent from both the suite and the policy is outside the claim. Regenerate and review older suites before approval. The generator records shared top-level object arguments with `aliases`. It skips unsupported nested sharing. Do not reuse 0.8 packets with the new policy.

A receiver must choose the intended profile independently. The Action always selects publish for packet review. Both profiles reject a wrong answer. Missing observations, an unstable result, or insufficient coverage prevent clearance. A receipt identifies the retrieved policy. It cannot establish that the suite covers the entire product or that an inferred expectation is correct.

## Use your own inputs

Only execute reviewed, self-contained npm tarballs in a disposable environment without secrets or network access. Follow the [runtime restrictions](runtime.md). Ordinary checks within one consumer share module state. Use the same trusted CLI build, OS, architecture and exact Node version on both sides. The measured trial used Node 24.15.0 on Linux x64.

Generate a draft from the baseline, review the expected behavior, and approve its digest. Keep the reviewed suite unchanged when fixing the package. A broken baseline can still supply documented expectations. Its identity is recorded in the suite. Handoff checks one candidate directly and never executes that baseline. Use [diff](diff.md) separately to measure changes between versions.

~~~sh
node dist/proofship.cjs generate old.tgz --out suite.json
node dist/proofship.cjs handoff candidate.tgz --sha256 ARCHIVE_SHA --suite suite.json --suite-sha256 SUITE_SHA --policy publish --proof knolo/runtime-proof --out packet.json
~~~

The sender creates a new file exclusively. Successful evidence collection returns HANDOFF with cleared=false. A stable wrong answer produces a FAILED packet, useful for independent confirmation. Reviewers must obtain the expected package and suite digests from their own trusted inputs and the packet digest over a separate trusted channel. Do not take a digest from an untrusted copy it is meant to check. The packet contains input values and observations. Keep private data out of public examples.

~~~sh
node dist/proofship.cjs review candidate.tgz --sha256 ARCHIVE_SHA --suite suite.json --suite-sha256 SUITE_SHA --policy publish --proof knolo/runtime-proof --packet packet.json --pin PACKET_SHA
~~~

An independent review recreates all packet bytes, including the recorded sender verdict. A different candidate, policy, runtime, or observation cannot reuse a prior approval. Only a successful publish review returns cleared=true. Exit 1 means FAILED or MISMATCH, 2 indicates an error, and 3 means UNVERIFIED. Gate on the command, profile and verdict together. A successful handoff or smoke command also exits 0. See [Action setup](../integrations/README.md).

## Recompute one decision without executing a candidate

Run the [standalone checker](../knolo/independent.mjs) from the repository root after installing the Knolo dependencies. Substitute three digests from independent approval records.

~~~sh
node knolo/independent.mjs packet.json suite.json CANDIDATE_SHA SUITE_SHA PACKET_SHA
~~~

The checker uses Node and the official Knolo core only. It checks the pinned image and the authorized query, then derives the result from the frozen checks and observations. Exit codes 0, 1, 2 and 3 mean consistent success, confirmed failure, invalid evidence and insufficient evidence. It always returns `executed=false` and `cleared=false`. Only a fresh publish review can clear a candidate. The offline checker cannot establish what code ran or who approved the inputs.

## What happened in the trial?

The 38 checks for `strip-comments` retain the original 16 expectations. The 59 checks for `strip-indent` now have 19. We added one reviewed expectation to the existing default-export call from the old README example at line 26. The original generated suite lacked this expectation and left the local repair unverified. All original and repaired pairs used the same reviewed suite within each package. The smaller gap suites intentionally omit a required behavior. They run separately from the full handoff.

The two agents used separate conversation contexts of the same model. Each ran the same CLI against four opaque candidate IDs in a new network-isolated Linux environment. The controller checked the four packet hashes against a separate local replay before handing them to the reviewer. The reviewer received the packets, identical approved inputs and pins, without the producer's assessment. It separately checked a shorter example for each project using plain Node and ran the Action entry point locally.

The 12 and 6 mismatches describe two known defect families. Both original packages failed. Both local repairs passed the same frozen checks. The test does not establish when either bug was introduced. No new upstream release, deployed workflow, human approval, or independent model vendor is implied. The [negative controls](../examples/handoff/evidence/control/negative.json) cover altered inputs, wrong profiles, substituted receipts and missing evidence. The protocol relies on independent approval and fresh execution. It cannot authenticate human identity or force the two commands to run on separate machines.

## Read the risk summary

The `handoff` and `review` CLI JSON summaries add `risk.level` and counts after evaluating the original policy. The digest-pinned packet, exit codes and GitHub Action clearance rule are unchanged. A mismatch or early error may have no summary. Hold the release in that case. Only a successful pinned publish review with `cleared: true` can authorize publication.

| Level | Interpretation |
|---|---|
| BLOCK | A repeatable wrong answer or return kind, or repeated root load failures with a prior learned call on the same loader. |
| CHANGE | A stable compatibility snapshot changed. Check the intended behavior and other incomplete calls. |
| HOLD | Missing independent evidence, baseline conflicts, instability or insufficient observations. |
| READY | The producer can transfer evidence for review. |
| CLEAR | A publish review passed. |
| SMOKE | A smoke review passed. Publication still requires a publish review. |

Counts refer to checks and missing requirements. Multiple failed calls can have one root cause. An unavailable module can produce BLOCK while the formal verdict stays UNVERIFIED. This flags the package for investigation without rewriting the verifier's decision.
