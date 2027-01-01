# Replay a handoff with an independent reviewer

For a local audit without running third-party code from the target packages, use the [reviewer commands](../../README.md#verify-locally). The saved handoff was recorded with ProofShip 0.9.0. The steps below run a new experiment. See [third-party notices](THIRD-PARTY.txt) for the upstream examples and patch context.

Run the same [suites](suites/) on two npm releases and two local repairs.
The `strip-comments` patch respects the `line: false` and `block: false` options.
The `strip-indent` patch removes whitespace from blank lines.
Both patches keep the original version number. Neither is an upstream release.

## Prepare the archives

1. Use a trusted copy of ProofShip on each side. Review [pins.json](pins.json), the suites, and [repair.py](repair.py).
2. Obtain the two archives listed under `url` separately. Save `strip-comments@2.0.1` as `input/original/strip-comments.tgz` and `strip-indent@4.1.1` as `input/original/strip-indent.tgz`. The older versions identify the suite baselines. This replay never runs them.
3. From the repository root, use Python 3 to create a new directory for the patched archives.

```sh
python examples/handoff/repair.py ./input/original ./input/repaired
```

Inspect the two `.patch` files and review all four archives before executing them.
Check the repaired digests against `repairedSha256` in `pins.json`. If a build differs, stop and investigate. Keep the approved pins unchanged.

## Send four packets

Both Node commands execute package code. Use trusted packages in disposable environments with no secrets and networking disabled externally. Match the exact Node 24 version, operating system, and CPU architecture on both sides. The scripts never fetch or install packages. Pass `--run-reviewed` only after approving the inputs for execution. The flag provides no isolation.

```sh
node examples/handoff/replay.mjs send ./input ./packets --run-reviewed
```

Choose a new output directory. The sender writes four packets and `packets/send.json`. Each console line includes the packet filename, verdict, clearance, and SHA-256 digest.

## Approve the packet digests separately

1. Transfer only the four packets to the reviewer's `packets/` directory. Keep a separate trusted copy of the archives and suites on the review side.
2. Have the approver check each filename and digest against the sender's original run through an authenticated channel separate from the packet transfer. Include both failed cases.
3. Store the approved values in the reviewer's `input/packet-pins.json`. Replace each placeholder below with 64 lowercase hexadecimal characters. Protect this file from changes by the packet sender. Never derive approval from the received packets or their accompanying summary.

```json
{
  "strip-comments-original.json": "<approved digest>",
  "strip-comments-repaired.json": "<approved digest>",
  "strip-indent-original.json": "<approved digest>",
  "strip-indent-repaired.json": "<approved digest>"
}
```

## Review the packets

```sh
node examples/handoff/replay.mjs review ./input ./packets --run-reviewed
```

The reviewer uses the bundled CLI and Knolo `publish` policy to rerun each suite and compare the fresh evidence with the pinned packet. Review ignores `send.json` and creates `packets/review.json` once. Both summaries record each CLI exit code and report by packet filename.

| Archive | Sender verdict | Sender exit | Reviewer verdict | Reviewer exit | Cleared at review |
| --- | --- | --- | --- | --- | --- |
| Original, each package | `FAILED` | 1 | `FAILED` | 1 | false |
| Local repair, each package | `HANDOFF` | 0 | `PASSED` | 0 | true |

The sender always reports `cleared: false`. The replay script exits zero when all four outcomes match the table for its stage. A passing review covers the pinned suite and runtime only.
