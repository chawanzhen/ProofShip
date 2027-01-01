# Reproduce the public package checks

[The case list](cases.json) pins 35 npm tarballs and four Python wheels from 22 projects. It contains only public URLs, digests and expected observations. It includes deliberately selected problem reports, comparison versions and 17 npm latest-tag snapshots captured on 2026-12-31. The group is unsuitable for estimating how often releases fail.

Use Node 24 and npm from the repository root. The first replay downloads pinned public archives into `.proofship/field`. Later runs work offline.

```sh
npm ci --ignore-scripts --no-audit --no-fund
npm run field -- --download
npm run field -- --preflight
node examples/field/replay.mjs --json > results.json
python -B examples/field/crosscheck.py .proofship/field results.json
node examples/field/browser.mjs
```

The optional `--preflight` run exercises the bundled checker shipped with the Action and skills, passing the pinned digest for each archive. Use a UTF-8 shell for redirection, such as PowerShell 7. The cross-check uses Python 3.9+ with standard library archive readers. The browser check uses Chrome or the channel in `PROOFSHIP_BROWSER`. To use an existing archive directory pass `--dir DIRECTORY` to replay, and pass that directory as the first positional argument to the two other scripts.

The replay compares the SHA-256, counts, missing paths and process exits. An expected missing file makes the individual CLI exit 1. The replay exits successfully only if the observations agree with the pinned cases. Python independently enumerates all literal paths and checks every presence flag and skip for these specific packages. For the SDK it places the original manifest and the available declared CommonJS files in a temporary tree and calls `require.resolve`. No third-party package code is loaded. Browser checks use the same original archives.

| Sample | Missing | Present for checked scope | Incomplete |
|---|---:|---:|---:|
| Selected historical versions and controls | 13 | 9 | 0 |
| npm latest-tag snapshots | 1 | 10 | 6 |

The 39 archives cover 296 distinct archive and path pairs, with 35 absent pairs. A declaration repeated by several fields counts once. A path missing in two versions counts twice. The six incomplete checks have wildcard exports. An explicit missing target still counts when other targets use wildcards.

## Cases worth opening

- [Tiptap React](https://github.com/ueberdosis/tiptap/issues/7613) has eight missing entry paths in 3.20.3. Both 3.20.2 and 3.20.4 include them.
- [Resumable Stream](https://github.com/vercel/resumable-stream/issues/36) has three missing entry paths in 2.2.7. They are present in 2.2.8.
- [React OneSignal](https://github.com/OneSignal/react-onesignal/issues/205) lacks three entry files in 3.5.2. They appear in 3.5.3.
- [MCP TypeScript SDK](https://github.com/modelcontextprotocol/typescript-sdk/issues/2273) 1.32.3 declares three absent root files. The client and server CommonJS subpaths resolve. This limits the finding to the root entry.
- [pdfplumber](https://github.com/jsvine/pdfplumber/issues/698) 0.7.4 lacks the requested type marker, which appears in 0.7.5. [aws-resource-inventory](https://github.com/ishuar/aws-resource-inventory/pull/45) 0.1.0 lacks its command module. Version 0.1.1 changes the declared module and ships it. We supplied the expected wheel paths from the upstream records and entry metadata. The inspector does not infer them.

Original upstream reports preceded these checks. Presence checks do not substitute for a trusted build or a runtime test.
