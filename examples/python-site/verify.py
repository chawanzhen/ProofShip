"""Exercise the CLI from an isolated Python project with four different ZIPs."""
import hashlib
import json
import shutil
import subprocess
import tempfile
import zipfile
from pathlib import Path

HERE = Path(__file__).resolve().parent
CLI = HERE.parents[1] / "bin/proofship.mjs"


def exercise(work):
    for name in ("site.py", "data.json", "proofship.json"):
        shutil.copyfile(HERE / name, work / name)

    def run(code, *args):
        result = subprocess.run(
            ["node", str(CLI), *args, "--json"], cwd=work,
            capture_output=True, encoding="utf-8", timeout=60,
        )
        if result.returncode != code:
            raise RuntimeError(f"{args} returned {result.returncode}\n{result.stdout}\n{result.stderr}")
        report = json.loads(result.stdout)
        policy = report.get("policy", {}).get("profile", "")
        print(*args[:2], report.get("verdict", "RECORDED"), policy, *report.get("reasons", []))
        return report

    record = run(0, "record", "reference")
    evidence = "reference/evidence.json"
    pin = hashlib.sha256((work / evidence).read_bytes()).hexdigest()
    assert record["pin"] == pin and record["checks"] == ["source", "build", "artifact"]

    root = work / "reference/payload"
    files = {p.relative_to(root).as_posix(): p.read_bytes() for p in root.rglob("*") if p.is_file()}
    assert set(files) == {"index.html", "素材/style.css", "素材/价格.json"}
    price = json.loads(files["素材/价格.json"])["price"]
    stale = files["index.html"].replace(f"¥{price}".encode(), f"¥{price - 2}".encode())
    variants = {
        "valid": files,
        "missing": {k: v for k, v in files.items() if k != "素材/价格.json"},
        "stale": {**files, "index.html": stale},
        "added": {**files, "素材/多余.txt": b"forgotten draft"},
    }
    for name, contents in variants.items():
        with zipfile.ZipFile(work / (name + ".zip"), "x", compression=zipfile.ZIP_DEFLATED) as archive:
            for path, content in contents.items():
                archive.writestr(path, content)

    def check(code, name, expected_pin=pin, policy="local"):
        args = ["check", name + ".zip", "--evidence", evidence, "--policy", policy]
        if expected_pin is not None:
            args.extend(["--pin", expected_pin])
        return run(code, *args)

    assert check(0, "valid")["verdict"] == "PASS"
    for name, kind, path in [
        ("missing", "missing", "素材/价格.json"),
        ("stale", "changed", "index.html"),
        ("added", "added", "素材/多余.txt"),
    ]:
        result = check(1, name)
        assert result["verdict"] == "MISMATCH"
        assert [(c["type"], c["path"]) for c in result["changes"]] == [(kind, path)]
    for supplied, reason in [(None, "NO_PIN"), ("0" * 64, "PIN_MISMATCH")]:
        result = check(3, "valid", supplied)
        assert result["verdict"] == "UNVERIFIED" and result["reasons"] == [reason]
    assert run(0, "rebuild", "valid.zip")["verdict"] == "PASS"
    assert run(1, "rebuild", "stale.zip")["verdict"] == "MISMATCH"
    release = check(0, "valid", policy="release")
    assert release["verdict"] == "PASS" and release["policy"]["receiptId"]


if __name__ == "__main__":
    if not __debug__:
        raise SystemExit("Run without Python optimization to enable assertions")
    with tempfile.TemporaryDirectory(prefix="ProofShip 站点 ") as directory:
        exercise(Path(directory))
    print("All 10 CLI checks passed.")
