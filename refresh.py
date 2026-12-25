"""Run python refresh.py with xlrd 2 installed. Keep the entire dist/data directory."""

from datetime import date, timedelta
import json, re, xlrd, subprocess, sys, pathlib

P = pathlib.Path("dist/data")
P.mkdir(exist_ok=True)


def fetch(path):
    return subprocess.check_output(
        [
            "curl",
            "-fsSL",
            "--max-time",
            "50",
            "--retry",
            "2",
            "https://npp.gov.in/" + path,
        ]
    )


def parse(b, d):
    if not __debug__:
        raise RuntimeError("Run without -O so workbook validation stays enabled")
    book = xlrd.open_workbook(file_contents=b)
    s = book.sheet_by_index(0)
    offset = (
        s.row_values(2).index(next(v for v in s.row_values(2) if "MONITORED" in str(v)))
        - 7
    )
    assert offset in (-2, 0)
    assert (
        d.strftime("%d/%m/%Y") in s.cell_value(1, 0)
        and "ACTUAL" in s.cell_value(3, 9 + offset)
        and "COAL" in s.cell_value(2, 12 + offset)
    )
    coal = xlrd.xldate_as_datetime(s.cell_value(4, 12 + offset), book.datemode).date()
    rows = [s.row_values(i) for i in range(s.nrows)]
    if offset:
        rows = [[r[0], "", r[1], "", *r[2:]] for r in rows]
    out = {}
    cap = gen = 0
    for i, r in enumerate(rows[5:-1], 5):
        name = r[0].strip()
        r = [round(v, 6) if isinstance(v, float) else v for v in r]
        if name == "BHUTAN IMP.":
            break
        if rows[i + 1][0] == "STATE TOTAL":
            state = (
                name.title()
                .replace(" And ", " and ")
                .replace("Chhatisgarh", "Chhattisgarh")
            )
        if name == "REGION TOTAL":
            cap += r[7]
            gen += r[9]
        if name == "TYPE:":
            fuel = {
                "THERMAL": "Thermal",
                "THER (GT)": "Gas",
                "THER (DG)": "Diesel",
                "NUCLEAR": "Nuclear",
                "HYDRO": "Hydro",
            }[r[4]]
        if name == "Unit":
            if active:
                active[-1].append([r[2], r[7], r[9]])
        elif isinstance(r[7], float) and name not in [
            "STATE TOTAL",
            "REGION TOTAL",
            "SECTOR:",
            "TYPE:",
        ]:
            active = None
            if not r[7] and not r[9]:
                continue
            key = state + "|" + name + "|" + fuel
            assert key not in out, key
            active = out[key] = [
                r[7],
                r[9],
                r[12] if isinstance(r[12], float) else None,
                r[8],
                r[13],
                [],
            ]
    assert (
        len(out) > 350
        and abs(sum(a[0] for a in out.values()) - cap) < 0.01
        and abs(sum(a[1] for a in out.values()) - gen) < 0.1
    ), (len(out), cap, gen, sum(a[1] for a in out.values()))
    print(d, len(out), round(cap, 3), round(gen, 2))
    return dict(coal=str(coal), stations=out)


def run():
    page = fetch("publishedReports").decode()
    latest = date.fromisoformat(re.search(r"/dgr2-(\d{4}-\d\d-\d\d)\.xls", page)[1])
    staged = {}
    for n in reversed(range(7)):
        d = latest - timedelta(days=n)
        p = P / (str(d) + ".json")
        if p.exists() and n:
            continue
        try:
            b = fetch(f"public-reports/cea/daily/dgr/{d:%d-%m-%Y}/dgr2-{d}.xls")
            data = parse(b, d)
        except Exception as e:
            if not n:
                raise
            print(d, e)
            continue
        staged[p] = json.dumps(data, separators=(",", ":"))
    for p, body in staged.items():
        atomic_write(p, body)
    index()


def atomic_write(p, body):
    temp = p.with_suffix(".tmp")
    temp.write_text(body, encoding="utf8")
    temp.replace(p)


def index():
    atomic_write(
        P / "dates.json", json.dumps(sorted(p.stem for p in P.glob("20*.json")))
    )


if __name__ == "__main__":
    run()
