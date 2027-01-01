"""Capture the direct downstream sample for each exact old release in sample order."""
import argparse
import concurrent.futures
import json
import pathlib
import re
import shutil
import subprocess
from urllib.parse import quote

CURL = shutil.which("curl.exe") or shutil.which("curl")
NAME = re.compile(r"(?:@[a-z0-9_.-]+/)?[a-z0-9_.-]+")
VERSION = re.compile(r"[0-9]+\.[0-9]+\.[0-9]+")


def fetch(url, limit=4000000):
    result = subprocess.run([CURL, "-q", "-fsS", "--proto", "=https", "--compressed",
        "--connect-timeout", "4", "--max-time", "10", "--max-filesize", str(limit),
        "--url", url], capture_output=True, check=True)
    if len(result.stdout) > limit:
        raise ValueError("size")
    return result.stdout


def direct(item):
    name, version, use_default = item
    default_url = f"https://deps.dev/_/s/npm/p/{quote(name, safe='')}"
    if use_default:
        try:
            info = json.loads(fetch(default_url))
            default = info["version"]["version"]
            if info["package"]["name"] != name or not VERSION.fullmatch(default):
                raise ValueError("index identity")
            version = default
        except (ValueError, KeyError, TypeError, subprocess.CalledProcessError) as exc:
            return dict(name=name, url=default_url, candidates=[], error=str(exc))
    url = f"https://deps.dev/_/s/npm/p/{quote(name, safe='')}/v/{quote(version, safe='')}/dependents"
    row = dict(name=name, version=version, url=url, candidates=[])
    try:
        data = json.loads(fetch(url))
        if data["package"] != {"system": "NPM", "name": name} or data["version"] != version:
            raise ValueError("index identity")
        row["count"] = data["directCount"]
        row["candidates"] = [[p["package"]["name"], p["version"]] for p in data["directSample"]
            if p["package"]["system"] == "NPM" and NAME.fullmatch(p["package"]["name"])
            and VERSION.fullmatch(p["version"])]
    except (ValueError, KeyError, TypeError, subprocess.CalledProcessError) as exc:
        row["error"] = str(exc)
    print(name, len(row["candidates"]), row.get("error", ""), flush=True)
    return row


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("sample", type=pathlib.Path)
    parser.add_argument("output", type=pathlib.Path)
    parser.add_argument("--default-names", action="store_true", help="Use the public default release for discovery only")
    args = parser.parse_args()
    pairs = [(x["name"], x["old"]["version"], args.default_names) for x in json.loads(args.sample.read_bytes())["rows"]]
    with concurrent.futures.ThreadPoolExecutor(4) as pool:
        rows = list(pool.map(direct, pairs))
    args.output.write_text(json.dumps(rows, indent=2) + "\n", encoding="utf8")

