"""Build an offline menu with nested UTF-8 paths. Uses the Python standard library."""
import json
import sys
from html import escape
from pathlib import Path


def build(root, menu):
    assets = root / "素材"
    assets.mkdir()
    page = (
        '<!doctype html><meta charset="utf-8"><title>Menu</title>'
        '<link rel="stylesheet" href="素材/style.css">'
        f'<h1>{escape(menu["title"])}</h1><p>¥{menu["price"]}</p>'
    )
    (root / "index.html").write_text(page, encoding="utf-8")
    (assets / "style.css").write_text("h1 { color: teal; }", encoding="utf-8")
    (assets / "价格.json").write_text(json.dumps(menu, ensure_ascii=False), encoding="utf-8")


def smoke(root, menu):
    page = (root / "index.html").read_text(encoding="utf-8")
    prices = json.loads((root / "素材/价格.json").read_text(encoding="utf-8"))
    if prices != menu or f'¥{prices["price"]}</p>' not in page:
        raise SystemExit("Published price differs from menu")
    if escape(menu["title"]) not in page:
        raise SystemExit("Menu title missing")
    if 'href="素材/style.css"' not in page or not (root / "素材/style.css").is_file():
        raise SystemExit("Stylesheet missing")


if __name__ == "__main__":
    menu = json.loads(Path("data.json").read_text(encoding="utf-8"))
    if not menu["title"].strip() or type(menu["price"]) is not int or menu["price"] <= 0:
        raise SystemExit("Expected a title and a positive whole price")
    command = sys.argv[1]
    if command == "build":
        build(Path(sys.argv[2]), menu)
    elif command == "smoke":
        smoke(Path(sys.argv[2]), menu)
    elif command != "test":
        raise SystemExit("Expected test, build or smoke")
