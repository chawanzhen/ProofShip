# Verify the complete project

Use Node.js 24.15.0, npm, and Python 3.12. The browser checks use Chrome. Set PROOFSHIP_BROWSER to msedge to use Edge.

Run the two reviewer commands first from the project root.

~~~sh
npm --prefix knolo ci --ignore-scripts --no-audit --no-fund
node scripts/judge.mjs
~~~

Install the application dependencies. Check the bundled CLI. Run the local packaging gate to execute the tests and inspect the archive that npm built.

~~~sh
npm ci --ignore-scripts --no-audit --no-fund
npm run check:bundle
npm run gate
~~~

The gate prints test output and a final JSON record. Check that the verdict is PASS and pinMatched is true. No publishing step runs.

To exercise the build rules, test a Python project and check the interactive ZIP report, run the following commands.

~~~sh
npm run demo -- --knolo
npm --prefix knolo run demo
python -B examples/python-site/verify.py
node scripts/showcase.mjs --verify
npm run selfcheck
~~~

Open [the subtitle example](../showcase/index.html) locally and select English. **Missing test** passes preview and stops at release. The same artifact passes both after the missing artifact test succeeds. A stale file yields MISMATCH for both policies.

The [entry page](../index.html) holds a compact copy of the recorded results. If you intentionally change the saved evidence, review its provenance first. Run `node scripts/entry-data.mjs --write` to update the page data and repeat `node scripts/judge.mjs`.
