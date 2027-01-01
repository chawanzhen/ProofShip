# Check a Python-built menu

Two inputs produce three files. A customer should see the same price on the HTML menu and in `素材/价格.json`. A stale HTML page can still show ¥10 after the source price changes to ¥12.

Use Node.js 22.2+ and Python 3.9+ on PATH as `node` and `python`. The site and its integration test use only the Python standard library. From the ProofShip root, install the two sets of Node dependencies once, then run the test.

```sh
npm ci --ignore-scripts --no-audit --no-fund
npm --prefix knolo ci --ignore-scripts --no-audit --no-fund
python -B examples/python-site/verify.py
```

The test copies the two inputs and recipe to a temporary directory with spaces and Chinese characters. It records a build and creates four ZIPs. It checks the correct archive, one missing file, one stale file, one extra file, absent and incorrect pins, two independent rebuilds and the Knolo release verdict. All ten CLI calls run offline. The temporary files are removed on exit.

## Try your own archive

From the repository root, record a trusted build into a fresh directory.

```sh
node bin/proofship.mjs record menu-run --recipe examples/python-site/proofship.json
```

Open `menu-run/payload/index.html` and save the printed pin separately. ZIP the contents of `payload` so `index.html` is at the archive root. Save the ZIP as `menu.zip` and replace `SAVED_PIN` below with the original pin.

```sh
node bin/proofship.mjs check menu.zip --recipe examples/python-site/proofship.json --evidence menu-run/evidence.json --pin SAVED_PIN
node bin/proofship.mjs rebuild menu.zip --recipe examples/python-site/proofship.json --policy release
```

The first command reads the package and trusted record. The second runs the recipe again in a fresh output directory. Both compare the paths and file contents in the candidate ZIP.
