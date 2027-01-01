"""Generate four ProofShip suites. Usage: python examples/blind/generate_decimal.py examples/blind/pins.json output"""
import hashlib
import json
import sys
from decimal import Decimal as D, ROUND_CEILING, ROUND_DOWN, ROUND_FLOOR, ROUND_HALF_EVEN, ROUND_HALF_UP, ROUND_UP
from pathlib import Path

pins = {p["name"]: p for p in json.loads(Path(sys.argv[1]).read_text(encoding="utf8"))}
out = Path(sys.argv[2])
out.mkdir(parents=True)


def save(name, label, checks):
    assert len({(c["export"], str(c["args"])) for c in checks}) == len(checks) == 80
    suite = dict(schema="proofship.suite.v1", package=name,
                 baselineSha256=pins[name]["baseline"]["sha256"], checks=checks)
    path = out / f"{name}-{label}.json"
    raw = (json.dumps(suite, indent=2, allow_nan=False) + "\n").encode()
    path.write_bytes(raw)
    print(hashlib.sha256(raw).hexdigest(), path.name)


def check(mode, export, args, value):
    assert D(str(float(value))) == value
    return {"mode": mode, "export": export, "args": args, "equals": float(value),
            "source": "decimal:README+types#" + export}


def rounded(x, n, rule=ROUND_HALF_UP):
    return D(x).quantize(D(1).scaleb(-n), rounding=rule)


places = [
    ("0.07", 2), ("0.29", 2), ("0.105", 2), ("1.005", 2), ("2.675", 2),
    ("0.075", 2), ("0.285", 2), ("0.295", 2), ("9.995", 2), ("19.989", 2),
    ("19.991", 2), ("0.125", 2), ("4.5", 0), ("5.5", 0), ("1.2345", 3),
    ("0.00000015", 7), ("1.5e-7", 8), ("2.45e-7", 8), ("2.55E-7", 8), ("9.99e-7", 8),
]
regular = [("roundTo", None, ROUND_HALF_UP), ("roundToUp", None, ROUND_CEILING),
           ("roundToDown", None, ROUND_FLOOR), ("roundTo", "toNearestOrEven", ROUND_HALF_EVEN)]
directed = [("roundTo", r, m) for r, m in [("up", ROUND_CEILING), ("down", ROUND_FLOOR),
            ("towardZero", ROUND_DOWN), ("awayFromZero", ROUND_UP)]]
scales = [("1.234", 2), ("2.675", 2), ("0.07", 2), ("0.29", 2), ("1.55e-7", 8),
          ("1.5e-7", 7), ("0.00000015", 8), ("1234.56", -2), ("149.99", -1), ("1234.56789123", 8)]
signed = [(sign + x, n) for sign in ("", "-") for x, n in scales]
for label, points, rules in [("round", places, regular), ("direction", signed, directed)]:
    save("round-to", label, [
        check("import", f, [float(x), n] + ([{"roundingRule": r}] if r else []), rounded(x, n, m))
        for x, n in points for f, r, m in rules
    ])

fixed = "0.07 0.29 1.005 2.675 0.00000015 1.05e-7 2.9E-7 3.75E-8 1.234e-5 1.23E+1".split()
rounding = []
arithmetic = []
pairs = [("0.1", "0.2"), ("0.07", "0.10"), ("0.29", "0.05"), ("1.21", "1.1"),
         ("1.20", "0.03"), ("19.99", "0.25"), ("0.00000015", "0.0025"),
         ("2.9e-7", "0.05"), ("2.9E-7", "0.005"), ("0.07", "1.25E-5")]
for convert in (float, str):
    for x, n in places:
        rounding.append(check("require", "round", [convert(x), n], rounded(x, n)))
    for x in fixed:
        n = max(0, -D(x).normalize().as_tuple().exponent)
        rounding.append(check("require", "digitLength", [convert(x)], D(n)))
        rounding.append(check("require", "float2Fixed", [convert(x)], D(x).scaleb(n)))
    for x, y in pairs:
        a, b = D(x), D(y)
        for op, result in [("plus", a+b), ("minus", a-b), ("times", a*b), ("divide", a/b)]:
            arithmetic.append(check("require", op, [convert(x), convert(y)], result))
save("number-precision", "round", rounding)
save("number-precision", "arithmetic", arithmetic)
