"""Rebuild two local examples from pinned npm archives without running their code."""

import argparse
import difflib
import gzip
import hashlib
import io
import json
import tarfile
from pathlib import Path


# SHA-256 pins from release/0.7.0/checks/fifty/new.json.
REPAIRS = {
    "strip-comments": (
        "2.0.1",
        "829d9c9be62ea298d1811c2bd9a4897f03b9b2bc413cdd924390b90c0f41ad17",
        "  const opts = { ...options, block: true, line: true };",
        "  const opts = { ...options };\n"
        "  opts.block = opts.block !== false;\n"
        "  opts.line = opts.line !== false;",
    ),
    "strip-indent": (
        "4.1.1",
        "d497fcbb11bb4a3f07b4e74d5de4ef2ed7deef7402e6fd740ed9895536d1a026",
        r"const trimmed = string.replace(/^(?:",
        r"const trimmed = string.replace(/^\s+$|^(?:",
    ),
}


def repair(raw, old, new):
    output = io.BytesIO()
    target = "package/index.js"
    with tarfile.open(fileobj=io.BytesIO(raw), mode="r:gz") as source:
        before = source.extractfile(target).read().decode()
        if before.count(old) != 1:
            raise ValueError(f"Expected one edit site in {target}")
        after = before.replace(old, new)
        with gzip.GzipFile(fileobj=output, mode="wb", mtime=0, compresslevel=9) as stream:
            with tarfile.open(fileobj=stream, mode="w", format=tarfile.USTAR_FORMAT) as dest:
                for member in source:
                    data = after.encode() if member.name == target else source.extractfile(member).read()
                    member.size = len(data)
                    dest.addfile(member, io.BytesIO(data))
    diff = difflib.unified_diff(before.splitlines(True), after.splitlines(True),
                                fromfile=f"a/{target}", tofile=f"b/{target}")
    return output.getvalue(), "".join(diff).encode()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("input", type=Path, help="directory with both original .tgz files")
    parser.add_argument("output", type=Path, help="new directory for local archives and patches")
    args = parser.parse_args()
    files = {}
    summary = {}
    for name, (version, pin, old, new) in REPAIRS.items():
        path = args.input / f"{name}.tgz"
        raw = path.read_bytes()
        if hashlib.sha256(raw).hexdigest() != pin:
            parser.error(f"{path} does not match the SHA-256 pin for {name}@{version}")
        fixed, patch = repair(raw, old, new)
        files[path.name] = fixed
        files[f"{name}.patch"] = patch
        summary[name] = {"version": version, "originalSha256": pin,
                         "repairedSha256": hashlib.sha256(fixed).hexdigest()}
    files["summary.json"] = (json.dumps(summary, indent=2) + "\n").encode()
    args.output.mkdir(parents=True)
    for filename, data in files.items():
        (args.output / filename).write_bytes(data)


if __name__ == "__main__":
    main()
