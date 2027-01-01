"""Verify sampled npm downstreams. No package installations, extraction or script runs."""
import argparse
import base64
import concurrent.futures
import gzip
import hashlib
import io
import itertools
import json
from pathlib import Path
import re
import subprocess
import tarfile
from urllib.parse import quote

from discover import NAME, VERSION, fetch

LICENSES = {"MIT", "ISC", "Apache-2.0", "BSD-2-Clause", "BSD-3-Clause", "0BSD", "Unlicense"}
SEMVER = """
const semver = require(process.argv[1]);
const rows = JSON.parse(require('fs').readFileSync(0,'utf8'));
console.log(JSON.stringify(rows.filter(([n,v,r])=>semver.satisfies(v,r))));
"""


def repo(data):
    raw = data["repository"]
    url = raw.get("url", "") if isinstance(raw, dict) else raw
    match = re.fullmatch(r"(?:(?:(?:git\+)?(?:https?|ssh|git)://(?:git@)?|git@)github\.com[:/]|github:)?([\w.-]+/[\w.-]+?)(?:\.git)?/?", url, re.I | re.ASCII)
    if not match:
        raise ValueError("repository")
    return match.group(1)


def manifest(blob):
    with gzip.GzipFile(fileobj=io.BytesIO(blob)) as stream:
        raw = stream.read(32_000_001)
    if len(raw) > 32_000_000:
        raise ValueError("expanded size")
    with tarfile.open(fileobj=io.BytesIO(raw), mode="r:") as tar:
        files = [m for m in tar if m.name == "package/package.json"]
        if len(files) != 1 or not files[0].isfile() or files[0].size > 512000:
            raise ValueError("manifest")
        return json.load(tar.extractfile(files[0]))


def checked(item):
    n, v = item
    try:
        if not NAME.fullmatch(n) or not VERSION.fullmatch(v) or n in targets:
            raise ValueError("identity")
        url = f"https://registry.npmjs.org/{quote(n, safe='')}/{v}"
        data = json.loads(fetch(url))
        if (data["name"], data["version"]) != item or data["license"] not in LICENSES:
            raise ValueError("identity/license")
        repository = repo(data)
        if repository.lower() in excluded:
            raise ValueError("target repository")
        ranges = [[t, old, data["dependencies"][t]] for t, old in targets.items() if t in data.get("dependencies", {})]
        if not ranges:
            raise ValueError("no runtime dependency")
        hits = json.loads(subprocess.run(["node", "-e", SEMVER, str(args.semver.resolve())],
            input=json.dumps(ranges).encode(), capture_output=True, check=True).stdout)
        if not hits:
            raise ValueError("old version excluded")
        dist = data["dist"]
        tarurl = f"https://registry.npmjs.org/{n}/-/{n.split('/')[-1]}-{v}.tgz"
        if dist["tarball"] != tarurl or not dist.get("integrity", "").startswith("sha512-"):
            raise ValueError("dist")
        blob = fetch(tarurl)
        digest = "sha512-" + base64.b64encode(hashlib.sha512(blob).digest()).decode()
        if digest != dist["integrity"]:
            raise ValueError("integrity")
        pkg = manifest(blob)
        if (pkg["name"], pkg["version"], pkg["license"], repo(pkg).lower()) != (n, v, data["license"], repository.lower()):
            raise ValueError("manifest identity")
        if any(pkg["dependencies"][t] != r for t, old, r in hits):
            raise ValueError("manifest range")
        key = hashlib.sha256(blob).hexdigest()
        row = dict(file="npm-" + key[:24] + ".tgz", sha256=key, name=n, version=v,
                   url=tarurl, integrity=digest, license=data["license"], repo=repository)
        return row, blob, hits
    except (ValueError, KeyError, TypeError, OSError, EOFError, tarfile.TarError, subprocess.CalledProcessError) as exc:
        return None, None, str(exc)


def write(name, data):
    dest = args.out / name
    tmp = dest.with_suffix(".tmp")
    tmp.write_text(json.dumps(data, indent=2) + "\n", encoding="utf8")
    tmp.replace(dest)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("sample", type=Path)
    parser.add_argument("semver", type=Path)
    parser.add_argument("out", type=Path)
    parser.add_argument("sources", nargs="+", type=Path)
    parser.add_argument("--depth", type=int, default=5)
    args = parser.parse_args()
    rows = json.loads(args.sample.read_bytes())["rows"]
    targets = {r["name"]: r["old"]["version"] for r in rows}
    excluded = {r["repo"].lower() for r in rows}
    choices = {}
    for source in args.sources:
        groups = [r["candidates"][:args.depth] for r in json.loads(source.read_bytes())]
        for batch in itertools.zip_longest(*groups):
            for pair in batch:
                if pair:
                    choices.setdefault(tuple(pair), None)
    archive = args.out / "archives"
    archive.mkdir(exist_ok=True, parents=True)
    inventory, audit, names, repos, coverage = [], [], set(), set(), set()
    items = list(choices)
    print("Checking", len(items), flush=True)
    with concurrent.futures.ThreadPoolExecutor(4) as pool:
        for i, (item, result) in enumerate(zip(items, pool.map(checked, items)), 1):
            row, blob, detail = result
            if row and (row["name"] in names or row["repo"].lower() in repos):
                row, detail = None, "duplicate"
            if row:
                (archive / row["file"]).write_bytes(blob)
                names.add(row["name"])
                repos.add(row["repo"].lower())
                inventory.append(row)
                coverage.update(t for t, old, r in detail)
            audit.append([*item, detail])
            if i % 10 == 0 or i == len(items):
                write("inventory.json", inventory)
                write("audit.json", audit)
                print(i, "verified", len(inventory), "targets", len(coverage), flush=True)
