# Test the archive from a consumer's directory

An entry file can exist while its imports fail. Even a successful import can return the wrong result. Write the smallest behavior a user needs, then run it against the exact tarball from your trusted build.

**This runs code.** Keep `inspect` for unknown downloads. Use Node 24+ in a disposable, secret-free environment with network access disabled by the operator. Never enable runtime checks for untrusted pull requests. The child clears environment variables, limits filesystem access to the temporary consumer and uses [Node permissions](https://nodejs.org/download/release/latest-v24.x/docs/api/permissions.html). These guard against accidents. They do not contain hostile code or guarantee network isolation.

## Write the acceptance condition

Save a reviewed JSON file outside the archive. This [real example](../examples/runtime/zh.json) catches a regression missed by 33 existing JavaScript tests.

```json
{
  "package": "camelcase",
  "checks": [
    { "mode": "import", "export": "default", "args": ["用户Id"], "equals": "用户Id" }
  ]
}
```

Describe 1 to 12 checks in up to 64 KiB. Use the exact npm name, including its scope. Unknown fields are errors.

| Field | Use |
|---|---|
| `mode` | `import` or `require`, resolved by package name using the native Node loader. |
| `subpath` | Optional public path such as `./time`. Defaults to the package root. |
| `export` | Optional own export name. Use `default` for an ES default function. Omit it to call a directly exported CommonJS function. |
| `callable` | Set to `true` to check that the export is a function without calling it. Omit `args` and `equals`. |
| `args` and `equals` | Supply both to call the function and compare by strict deep equality. An explicit `sync` check snapshots an immediate value before queued microtasks. Omit the return constraint to await the result. Use `args: []` for a call with no arguments. Omit both for a load or export check. |
| `aliases` | Optional array of pairs such as `[[1,0]]`. Pass argument 0 again as argument 1 by reference. The two object or array values must match. Destinations must increase and each source must be an earlier independent argument. |
| `receiver` | For a method call, set `export` to the method name. Use `module` to bind `this` to the loaded module or `default` to bind it to the module's default export. Omit for a standalone call. |
| `returns` | Use `sync` for an immediate value or `promise` for a Promise or thenable. Omit to accept either kind. A mismatch reports `WRONG_RETURN_KIND` even when the resolved value matches. |
| `project` | Use `version` for the returned object's own `version` string. Use `isoDate` for a valid JavaScript `Date`. ProofShip compares its `toISOString()` result with a UTC string such as `"2024-02-29T12:34:56.000Z"`. A wrong type, missing field or invalid date reports `WRONG_RESULT_SHAPE`. |
| `setup` | Before one call, assign the default export of a public subpath of the same package to an existing writable own data property on the root default export. |

For example, this check calls `api.convert(2)` with `api = require('example')`. Omitting `receiver` would call the detached function.

```json
{ "mode": "require", "receiver": "module", "export": "convert", "args": [2], "returns": "sync", "equals": 4 }
```

For a package named `translations`, this check imports the default dictionary from `translations/languages/es.js`, sets `word.unit` and calls the root default function `word("ok")`.

```json
{
  "mode": "import", "export": "default",
  "setup": { "property": "unit", "from": "./languages/es.js", "export": "default" },
  "args": ["ok"], "equals": "sí"
}
```

Use `setup` only with `import` at the package root. To call a method instead, set `receiver` to `default` and `export` to the method name. Use a single property name. Nested paths, `constructor`, `prototype` and `__proto__` are invalid. A failed subpath import or an unavailable setting reports `SETUP_ERROR`. Each check with `setup` gets its own process. Ordinary checks within one [comparison suite](diff.md) share a consumer and module state.

Use finite JSON numbers. Contracts and [comparison suites](diff.md) reject negative zero and integers outside ±9007199254740991, including nested values. Use a string for a larger integer only when the API accepts or returns a string. ProofShip compares numbers and strings as different types.

## Check the exact bytes

First run your source tests and pack once. Record the approved SHA-256 in the trusted build. Use this value at handoff. A digest supplied by the same party as an unknown download cannot establish trust.

```sh
node bin/proofship.mjs runtime candidate.tgz --contract acceptance.json --sha256 "$APPROVED_SHA256"
```

After [installation](../integrations/README.md), replace `bin/proofship.mjs` with `.github/actions/proofship/dist/proofship.cjs`. Repeat any `--require relative/path` constraints. The runtime check requires all static checks and the digest to pass. It places the verified regular files in a fresh consumer under `node_modules/<name>`. It never runs an installer or lifecycle hook. Each check starts a fresh Node process, waits up to 10 seconds for startup and completion, and requires a separate result receipt and a successful exit. Package logs cannot grant a pass. It stops at the first failure and removes the temporary directory.

Only self-contained npm tarballs up to 32 MiB are supported. External dependencies, peers, optional dependencies and bundled node_modules produce `UNVERIFIED`. See [other limits](inspection.md). This mode does not test browsers, native addons, interacting services, binary permissions, install scripts or every supported Node version.

## Put it before the handoff

Inside the same trusted job, after checkout, build and tests, use the path emitted by [Pack once](../integrations/npm-preflight.yml). Keep the reviewed contract outside the package. Replace the second static check with these steps, retaining the initial `review` step. The final guard prevents an accidentally disabled runtime check from counting as approval.

```yaml
- name: Exercise the reviewed artifact
  id: smoke
  uses: ./.github/actions/proofship
  with:
    archive: ${{ steps.pack.outputs.archive }}
    expected-sha256: ${{ steps.review.outputs.sha256 }}
    runtime-contract: acceptance.json
- name: Confirm runtime receipt
  shell: pwsh
  env:
    RESULT: ${{ steps.smoke.outputs.verdict }}
  run: |
    if ($env:RESULT -ne 'PASSED') { throw 'Missing runtime approval' }
```

Only hand off the same unchanged file. A later job must check the original pinned digest again. The Action keeps the [four step outputs](../integrations/README.md). Omitting `runtime-contract` uses the static default `disabled`. A blank value is invalid.

The CLI emits one `proofship.runtime.v1` record. Require exit 0 and `PASSED`, the intended archive and contract digests and all expected checks in order. The runtime section identifies Node and the contract hash. `FAILED` (exit 1) reports load, export, invocation, value or process failures. Inspect `code` before attributing timeouts or process failures to the package. `MISSING` and `MISMATCH` also exit 1. Invalid configuration or unreadable inputs exit 2. Unsupported checks exit 3. All hold the release.

A runtime result covers the selected behaviors and environment. To bind source tests and a smoke test to the built output in Knolo, use a [release recipe](usage.md) that declares the contract and checker as inputs and invokes this command in its smoke step.
