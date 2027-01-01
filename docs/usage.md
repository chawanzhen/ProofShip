# Use ProofShip in a release review

Use Node.js 24 with npm. Run `npm ci --ignore-scripts --no-audit --no-fund` once at the root. Local checks need only the root dependencies. To use named Knolo profiles also install from the [Knolo lockfile](../knolo/README.md). Review recipes and dependencies before execution.

## Start with a rebuild

Use this for a reproducible build. Run from the repository root. The example checks the report shipped with ProofShip. It uses installed Chrome, or Edge when `PROOFSHIP_BROWSER=msedge`.

```sh
node bin/proofship.mjs rebuild showcase/index.html --recipe showcase/recipe.json
```

The CLI takes a snapshot of the candidate, runs the trusted recipe into a fresh temporary folder, compares again and removes its scratch directory. A candidate that changes during the build stops the check. A rebuild with timestamps or random output may flag a legitimate difference. Use the original record in that case.

## Separate build and review

For a first run, choose a new destination with an existing parent. The example below uses [proofship.json](../proofship.json) from the current working directory.

```sh
node bin/proofship.mjs record review-run
```

It prints the evidence path and a SHA-256 pin. Save the pin in a protected build log or pass it through a separate trusted channel. Archive the **contents** of `review-run/payload`. Keep the evidence outside that ZIP. A single file can be compared by its basename. Replace `SAVED_PIN` below with the original pin.

```sh
node bin/proofship.mjs check review-run/payload/index.html --evidence review-run/evidence.json --pin SAVED_PIN
node bin/proofship.mjs check release.zip --evidence review-run/evidence.json --pin SAVED_PIN --policy release --json
```

`check` needs the reviewed recipe and its declared inputs in the workspace. It reads the record and compares the current files. It executes no recipe commands and runs no candidate content. The `pin` in the **check result** describes the file just read. Never treat that observed value as an independent source of trust.

## Write a recipe

Place a JSON file next to your project. Recipes are independent of ProofShip's installation location. Run the CLI by its absolute path and provide `--recipe` when the filename differs from the default.

```json
{
  "inputs": ["src", "scripts", "package.json", "package-lock.json"],
  "test": ["node", "--test", "src/app.test.mjs"],
  "build": ["node", "scripts/build.mjs", "{out}"],
  "smoke": ["node", "scripts/check-built.mjs", "{out}"]
}
```

- Declare explicit non-overlapping files or directories, relative to the recipe. Use forward slashes. Include code, imported modules, build scripts, templates, tests, dependency locks and configuration that affect the build. The recipe itself is always hashed. There is no glob or dependency discovery.
- Each command is an argument array, working directory set to the recipe folder, inherited environment, shell disabled. Pass `{out}` as a separate argument. The build writes into this empty directory. Have the smoke test read that directory and exercise meaningful behavior. Keep generated files and caches out of the declared inputs.
- All commands must exit zero. ProofShip checks the declared inputs and recipe after each step and checks the built files before and after smoke. A failed run may leave files for diagnosis. Pick another new directory for the next run.
- Leaving out `smoke` creates evidence suitable for a preview. The default `local` policy and the Knolo `release` policy require the additional test. A failed smoke test prevents issuing a record entirely.

See the [Python menu](../examples/python-site/README.md) for a working example with nested paths.

## Consume the result

Use `--json` for a single JSON object on stdout. Child command logs go to stderr. A successful `record` returns `pin`, `evidence`, `payloadSha256` and `checks`. Check and rebuild results list `reasons`, matching `actions`, per-path `inputChanges` and `changes`, and the selected `policy`. The Knolo profiles include the verified rule, object and receipt identifiers.

| Exit | Meaning | Review action |
|---|---|---|
| 0 | PASS or successfully recorded | Confirm the requested channel. Recording alone does not approve a candidate. |
| 1 | MISMATCH | Inspect the recipe, input differences and added, missing or changed payload files. |
| 2 | ERROR | Correct invalid input, command failure, unsupported archive or unavailable policy. |
| 3 | UNVERIFIED | Recover the independent pin or run the required checks. |

For an agent or CI job, require exit 0, `verdict === "PASS"` and the intended profile. Source and artifact flags describe what a record claims. An untrusted pin keeps the whole verdict unverified. A failed policy lookup has no fallback. A preview only authorizes review.

## Trust and limits

1. Protect the verifier, the selected profile, recipe, builder and original evidence pin. Anyone who controls both a record and its pin can replace both. Hashes do not identify a signer.
2. Use a stable workspace. The snapshots cover declared files at step boundaries. External tools, environment variables, transient edits, dependencies outside the declaration and the quality of test assertions need separate controls. Commands run with the caller's access and have no sandbox. Use a CI timeout.
3. The record contains declared paths, sizes, hashes, command output digests and basic runtime metadata. Review paths and build logs before sharing. Child output can contain secrets. The public policy image is built separately from two authored rules.
4. A payload identity covers regular file paths and bytes. ZIP metadata, permissions and empty directories are excluded. See [format and limits](payload.md). Validate executable bits, signatures and archive extraction safety separately.
5. A Knolo receipt attests retrieval of the selected rule. The trusted build record, required test results and file comparison determine the verdict. A passing result cannot tell whether a user requirement was left untested.
