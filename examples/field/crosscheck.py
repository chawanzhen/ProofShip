"""Independent check of the pinned samples using Python's archive readers and Node's resolver."""
import hashlib
import json
from pathlib import Path
import subprocess
import sys
import tarfile
import tempfile
import zipfile

if not __debug__:
    raise SystemExit("Run without Python optimization to enable assertions")
here = Path(__file__).resolve().parent
folder = Path(sys.argv[1] if len(sys.argv) > 1 else ".proofship/field")
reports = json.loads(Path(sys.argv[2]).read_text(encoding="utf-8-sig"))
cases = json.loads((here / "cases.json").read_text(encoding="utf-8"))


def literal_paths(value):
    if isinstance(value, str) and "*" not in value:
        yield value.removeprefix("./")
    elif isinstance(value, dict):
        for key, item in value.items():
            if "*" not in key:
                yield from literal_paths(item)


def resolve_sdk(archive, manifest, paths):
    # Only the manifest and these three explicit CommonJS paths affect this check.
    module = "@modelcontextprotocol/sdk"
    with tempfile.TemporaryDirectory() as work:
        root = Path(work, "node_modules", module)
        root.mkdir(parents=True)
        (root / "package.json").write_bytes(manifest)
        for suffix in ("", "client/", "server/"):
            name = "dist/cjs/" + suffix + "index.js"
            if name in paths:
                dest = root / name
                dest.parent.mkdir(parents=True, exist_ok=True)
                dest.write_bytes(archive.extractfile("package/" + name).read())
        code = """try {console.log(require.resolve(process.argv[1]))}
                  catch (e) {console.log(e.code)}"""
        for suffix in ("", "/client", "/server"):
            out = subprocess.check_output(
                ["node", "-e", code, module + suffix], cwd=work, text=True
            ).strip()
            expected = root / ("dist/cjs" + suffix + "/index.js")
            assert out == (str(expected) if suffix else "MODULE_NOT_FOUND"), out
            print(module + suffix, out if not suffix else expected.relative_to(root).as_posix())


assert len(cases) == len(reports)
count = 0
for case, report in zip(cases, reports):
    path = folder / case["url"].split("/")[-1]
    assert hashlib.sha256(path.read_bytes()).hexdigest() == case["sha256"] == report["sha256"]
    if path.suffix == ".whl":
        with zipfile.ZipFile(path) as wheel:
            names = {f.filename for f in wheel.infolist() if not f.is_dir()}
            targets = set(case["required"])
            if case["name"] == "aws-resource-inventory":
                entry = next(f for f in names if f.endswith(".dist-info/entry_points.txt"))
                for line in wheel.read(entry).decode().splitlines():
                    if "=" in line:
                        module = line.split("=")[1].split(":")[0].strip()
                        assert module.replace(".", "/") + ".py" in targets
                        assert module.replace(".", "/") + "/__init__.py" not in names
            patterns = set()
    else:
        with tarfile.open(path, "r:gz") as archive:
            names = {f.name.removeprefix("package/") for f in archive if f.isfile()}
            raw = archive.extractfile("package/package.json").read()
            pkg = json.loads(raw)
            assert (pkg["name"], pkg["version"]) == (case["name"], case["version"])
            targets = {p for key in ("main", "module", "types", "typings", "bin", "exports")
                       for p in literal_paths(pkg.get(key))}
            exports = pkg.get("exports")
            pairs = exports.items() if isinstance(exports, dict) else ()
            patterns = {f"exports[{k}]" for k, v in pairs if "*" in k and v is not None}
            if pkg["name"] == "@modelcontextprotocol/sdk" and pkg["version"] == "1.32.3":
                resolve_sdk(archive, raw, names)
    assert len(names) == report["fileCount"]
    assert set(report["skipped"]) == patterns, path
    assert {row["path"]: row["present"] for row in report["targets"]} == {
        p: p in names for p in targets
    }, path
    assert sorted(targets - names) == case["missing"]
    verdict = "MISSING" if targets - names else "UNVERIFIED" if patterns else "PRESENT"
    assert report["verdict"] == verdict, path
    count += len(targets)
print(f"Cross-checked {len(reports)} archives and {count} distinct archive/path pairs.")
