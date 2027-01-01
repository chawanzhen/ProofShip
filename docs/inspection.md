# Check the files in an archive

Run `npm ci --ignore-scripts --no-audit --no-fund` from a trusted checkout with Node 24. The local inspector only needs the root install.

## Drag and drop

1. Run `npm start`, or double-click `Open-ProofShip.cmd` on Windows. If no browser opens, use the printed loopback URL.
2. Drop an npm tarball into the window. For a ZIP or wheel, enter one exact path per line and choose **Check files**. Paths start at the archive root. Case matters.
3. Review missing paths and skipped rules. Save the JSON if you need a receipt of the observation. Stop the server with Ctrl+C.

The local server listens on a random 127.0.0.1 port. It reads an uploaded archive from a temporary file and removes that file after the check. No external upload, install, extraction or package execution occurs. The JSON includes internal paths and the SHA-256 of the archive bytes. Review it before sharing.

## Use an agent or CI job

For a standalone GitHub Action or project skills, see [preflight integrations](../integrations/README.md). The commands below use the full CLI and its original JSON schema.

```sh
node bin/proofship.mjs inspect release.tgz --json
node bin/proofship.mjs inspect site.zip --require index.html --require assets/main.js --json
node bin/proofship.mjs inspect library.whl --require library/py.typed --json
```

Read stdout as JSON. Check the process exit status. Require `schema` to equal `proofship.inspection.v1` on a completed inspection. Each target records its path, the fields that named it, and its presence. A missing target takes precedence over skipped entries.

| Exit | Verdict | Action |
|---|---|---|
| 0 | PRESENT | Continue to the release check. |
| 1 | MISSING | Hold. Report the missing paths and declarations. |
| 2 | ERROR | Hold. Fix the unreadable archive or command. |
| 3 | UNVERIFIED | Hold. No target was supplied or some declarations need review. |

For an npm .tgz or .tar.gz the reader checks literal `main`, `module`, `types`, `typings`, `bin` and `exports` targets under `package/`. Additional `--require` paths are relative to this directory. Unsupported patterns, alternatives and ambiguous legacy resolution stay in `skipped`. Null exports are blocked by the author. No import, executable bit, transitive dependency, content correctness or compatibility guarantee follows from a file's presence. An empty marker such as `py.typed` can be valid.

ZIP and wheel checks only cover requested files. An empty list yields UNVERIFIED on the CLI. The UI requires at least one path. Use up to 512 paths. Split long lists in the browser. The input limit is 32 MiB. The npm reader accepts portable regular files under `package/`, a manifest up to 1 MiB, up to 10,000 entries and a decompressed tar up to 128 MiB. [ZIP limits](payload.md) also apply.

## Gate ProofShip itself

Run the following after both installs. This runs trusted repository code. It never publishes a package.

```sh
npm --prefix knolo ci --ignore-scripts --no-audit --no-fund
npm run --silent gate
```

The [recipe](../package.recipe.json) runs core and Knolo tests, packs into a new directory with lifecycle scripts disabled, checks required entries in the actual TGZ and issues evidence. The final check compares that file against the recorded payload using the verified `release` policy. It compares the exact TGZ file as a single payload. Recompression changes that identity.

Require exit 0, `schema === "proofship.verdict.v1"`, `verdict === "PASS"`, `policy.profile === "release"`, `pinMatched === true` and both check flags equal to `"PASS"`. Stop on any other output, including absent or invalid JSON. Save the pin in an independent build log. The recipe checks entry presence in the TGZ. It cannot establish that every feature works after installation.

For a different release, use its own [trusted recipe and recorded build](usage.md). A standalone inspection cannot clear a release.
