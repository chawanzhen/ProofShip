# Block incomplete archives before handoff

For two trusted npm versions, [generate a suite and compare the archives](../docs/diff.md). A parsed, directly bound README answer outranks inference for the same call, even beyond the initial 32 examples. Review generated answers before execution.

Both `READY` for a baseline and `UNCHANGED` for a comparison require an actual call with `args`. Loads, exports and `"callable": true` test structure only. If these checks alone succeed, `LOAD_ONLY` or `EXPORT_ONLY` gives `UNVERIFIED`. A removed export can still fail the comparison. Use `equals` to check a known answer. Without it, matching calls show agreement only.

[中文](README.zh-CN.md) · [npm workflow](npm-preflight.yml) · [Three trials](../examples/preflight/README.md)

Use Node 24 from a trusted ProofShip checkout. The target project needs no npm dependency for this check.

```sh
node scripts/connect.mjs ../my-project
```

The installer adds a local [JavaScript Action](https://docs.github.com/en/actions/reference/workflows-and-actions/metadata-syntax) in `.github/actions/proofship/` and project skills in [`.agents/skills/proofship/`](https://developers.openai.com/codex/skills/) and [`.claude/skills/proofship/`](https://code.claude.com/docs/en/skills). It skips identical files and stops on conflicting files. It leaves workflows and user settings alone. Review all 12 files. Include `dist/proofship.cjs` and `knolo/runtime-proof/` under the Action directory, even if Git ignores them. Check your package allowlist so the tools themselves stay out of your release.

## In a coding session

Reopen the target project and name one candidate. Use the first example with Codex and the second with Claude Code.

```text
$proofship Check artifacts/library.tgz before handoff. List any missing entry points.
/proofship artifacts/site.zip --require index.html --require assets/main.js
```

To run the same checker directly, use `node .github/actions/proofship/dist/proofship.cjs inspect artifacts/library.tgz`. It emits one `proofship.preflight.v1` JSON object. Supply `--require PATH` for each additional file or `--sha256 HEX` for a previously recorded digest.

## In an existing release job

To exercise trusted package code after these static checks, add the [opt-in runtime step](../docs/runtime.md). It requires an approved archive digest and a project-owned contract. It must succeed with `PASSED` before handoff.

After checkout and the project's normal build, pack once. Adapt the [manual workflow](npm-preflight.yml) for a trusted single-package npm project with a lockfile and a build script. Replace the install and build commands as needed. Explicitly run any required generation normally done by pack hooks. The sample skips those hooks and ends at a harmless marker. Running it separately does not constrain any existing publisher.

Insert these steps into the actual release job. Use the same file for both checks, your artifact tests between them and [any eventual handoff](https://docs.npmjs.com/cli/v11/commands/npm-publish/). Do not repack the directory, continue on error or use an unconditional publish step. A separate release job needs a successful dependency, the same file and a digest retained from the earlier job.

```yaml
- uses: ./.github/actions/proofship
  id: review
  with:
    archive: artifacts/library.tgz
- uses: ./.github/actions/proofship
  with:
    archive: artifacts/library.tgz
    expected-sha256: ${{ steps.review.outputs.sha256 }}
```

`archive` is one literal file path, up to 32 MiB. For ZIP or wheel files specify `required: |` with one case-sensitive relative path per line. For npm tarballs it adds paths to the literal entry points discovered under `package/`. Omit `expected-sha256` on the first check unless you already have a trusted digest. The default `unpinned` disables byte comparison. A supplied digest must be 64 lowercase hex characters. An explicit empty string fails. Recompression changes this digest.

The action sets `verdict`, `sha256`, `missing-count` and `skipped-count` via [step outputs](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-commands). Only `PRESENT` succeeds in static mode. `MISMATCH` or `MISSING` exits 1, `ERROR` exits 2, and `UNVERIFIED` exits 3 for missing coverage. A digest mismatch takes precedence. See [archive limits](../docs/inspection.md). Presence and byte identity cannot prove that the archive runs, that the digest came from an authorized source or that tests passed. For build evidence use the [release policy](../docs/usage.md).

## Review a Knolo handoff

Require a successful step with `stage=review`, `profile=publish`, `cleared=true` and the independently approved `packet-sha256`. A runtime-only `PASSED` does not authorize release.

Opt in only for a trusted, reviewed, self-contained npm package. Both commands execute code. Use disposable Node 24 environments without secrets and block network access externally. The `publish` policy requires two runs and an exact `equals` check for every called entry. It also requires every behavior listed for that package in Knolo. Report all `missing` IDs. A missing check blocks release.

As the sender, use the approved archive and reviewed suite digests from trusted records. Choose a new packet path.

```sh
node .github/actions/proofship/dist/proofship.cjs handoff artifacts/library.tgz --sha256 "$APPROVED_SHA256" --suite suite.json --suite-sha256 "$APPROVED_SUITE_SHA256" --policy publish --proof .github/actions/proofship/knolo/runtime-proof --out packet.json
```

Only a clean run returns `HANDOFF`. It grants no release authority. As the reviewer, obtain all three approved SHA-256 digests independently. Never use the received files or the sender's report as their own approval. Match the sender's exact Node version, operating system and architecture.

```sh
node .github/actions/proofship/dist/proofship.cjs review artifacts/library.tgz --sha256 "$APPROVED_SHA256" --suite suite.json --suite-sha256 "$APPROVED_SUITE_SHA256" --policy publish --proof .github/actions/proofship/knolo/runtime-proof --packet packet.json --pin "$TRUSTED_PACKET_SHA256"
```

For Knolo, the Action supports `publish` review only. Run it separately after checkout. Use paths relative to the checkout and omit `baseline`, `baseline-sha256`, `runtime-contract` and `required`.

```yaml
- uses: ./.github/actions/proofship
  with:
    archive: artifacts/library.tgz
    expected-sha256: ${{ env.APPROVED_SHA256 }}
    suite: suite.json
    suite-sha256: ${{ env.APPROVED_SUITE_SHA256 }}
    knolo-proof: .github/actions/proofship/knolo/runtime-proof
    packet: packet.json
    packet-sha256: ${{ env.TRUSTED_PACKET_SHA256 }}
```

Either side can report `FAILED` for a wrong answer or `UNVERIFIED` for insufficient evidence. Stop on either result, mismatches or errors. Only a matching independent `publish` review with exit 0 and `PASSED` qualifies for a separate release decision. The CLI's `smoke` review can return `SMOKE_PASSED`, which never qualifies for release.

To rebuild ProofShip's bundled checker after a source change, run `npm ci --ignore-scripts`, `npm run bundle` and `npm run check:bundle` in ProofShip. Review the generated bundle and third-party notices together.
