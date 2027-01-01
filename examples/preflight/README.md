# Could a release job have stopped these packages?

We tested the local [Action and project skills](../../integrations/README.md) with three source revisions and six archived releases. This is a selected set of known packaging incidents and controls. It does not measure detection rates.

## Start with the original files

Run this from ProofShip with Node 24. The first command retrieves the 39 [pinned npm and PyPI files](../field/cases.json) and checks their hashes. The second works offline. Neither installs the packages.

```sh
node examples/field/replay.mjs --preflight --download
node examples/field/replay.mjs --preflight --json > preflight.json
```

For each pair below the first tarball stopped the local job before the handoff step. The next version reached it. The old files came directly from npm. Only declared paths were tested.

| Project | Historical tarball | Missing under dist/ | Next tarball |
|---|---|---|---|
| [React OneSignal](https://github.com/OneSignal/react-onesignal/issues/205) | 3.5.2 | index.cjs, index.d.ts, index.js | 3.5.3 |
| [Resumable Stream](https://github.com/vercel/resumable-stream/issues/36) | 2.2.7 | index.js, ioredis.js, redis.js | 2.2.8 |
| [Eleventy Vento](https://registry.npmjs.org/eleventy-plugin-vento/5.5.0) | 5.5.0 | plugin.d.mts, plugin.mjs | 5.5.1 |

## Pack before and after compiling the same source

Use clean local snapshots without previously generated files. Review each build before running it. Install the kit into each copy. Pack into separate empty directories with `npm pack --offline --ignore-scripts --pack-destination PATH`, once before and once after compiling. Compare each resulting archive with the installed checker. We used Windows x64, Node 24.15.0 and npm 11.12.1. The build tools lived in each snapshot's parent directory. No candidate code or publish command ran.

| Source snapshot | Compiler used with the upstream config | Before | After |
|---|---|---|---|
| [react-onesignal 3.5.2](https://github.com/OneSignal/react-onesignal/tree/3b7698e2d1311f836de6102c0ac43a25cac03e53) | Vite+ 0.1.21 pack, TypeScript 6.0.3 | 3 absent | 3 present |
| [resumable-stream 2.2.13](https://github.com/vercel/resumable-stream/tree/770cdeb4b6e4b3838b294b0565591f3d75930897) | TypeScript 5.9.3, `tsc -p tsconfig.build.json` | 4 absent | 4 present |
| [eleventy-plugin-vento 5.5.0](https://github.com/noelforte/eleventy-plugin-vento/tree/cb59d0fb7c37bd6f1c381de55e68fd8abfb39afe) | tsdown 0.22.4, TypeScript 6.0.3 | 2 absent | 2 present |

The unbuilt React OneSignal tarball exactly matched the published 3.5.2 bytes. The compiled Resumable Stream tarball matched the published 2.2.13 bytes. Version 2.2.13 already includes a prepublish check. Its before case deliberately bypassed that step and also lacked `dist/generic.js`. The Vento rebuild used npm in place of upstream pnpm. It reproduced the missing paths, with different archive bytes. These results cannot establish the exact historical build sequence.

## What ran in the workflow

We used [act](https://nektosact.com/usage/runners.html) 0.2.99 in local host mode, with isolated Windows copies and no remote writes. For the six source checks, the copies already contained either clean or compiled sources. The [workflow](../../integrations/npm-preflight.yml) used local checkout and Node in place of hosted setup and build. The runner executed `Pack once` and both Action steps on success. For the six registry checks we supplied the pinned tarball directly. On a thirteenth run we recompressed an otherwise identical compiled OneSignal tar after the first check. All three target paths still existed. The second check returned `MISMATCH` and stopped the job.

Two extra checks tested incomplete evidence. Axios 1.23.0 had 15 present targets but a wildcard export we could not cover. The job held it as `UNVERIFIED`. An explicitly empty digest on the second review of React OneSignal 3.5.3 produced `ERROR`.

We required a successful job with `HANDOFF_REACHED` for a complete unchanged tarball, or a failed job with the specific expected verdict and no handoff marker. All 15 runs behaved as expected. Six reached handoff. Nine stopped. No hosted GitHub run, upstream workflow change or publication was involved.
