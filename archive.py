"""Store validated reports by month and expand for the existing web viewer."""
import json, sys, time
from datetime import date, timedelta
from pathlib import Path
import refresh

root = Path('archive')
data = refresh.P

def unpack():
    if not list(root.glob('????-??.json')):
        raise ValueError('Missing monthly archive')
    for path in sorted(root.glob('????-??.json')):
        for day, report in json.loads(path.read_bytes()).items():
            assert date.fromisoformat(day).isoformat() == day and day[:7] == path.stem
            refresh.atomic_write(data / (day + '.json'), json.dumps(report, separators=(',', ':')))
    refresh.index()

def pack():
    root.mkdir(exist_ok=True)
    groups = {}
    for day in json.loads((data / 'dates.json').read_bytes()):
        groups.setdefault(day[:7], {})[day] = json.loads((data / (day + '.json')).read_bytes())
    for month, reports in groups.items():
        path = root / (month + '.json')
        if path.exists() and not json.loads(path.read_bytes()).keys() <= reports.keys():
            raise ValueError('Missing archived dates in ' + month)
        refresh.atomic_write(path, json.dumps(reports, separators=(',', ':')))

def history(limit):
    saved = set(json.loads((data / 'dates.json').read_bytes()))
    latest = date.fromisoformat(max(saved))
    missing = [latest-timedelta(days=i) for i in range(1,(latest-date(2024,1,1)).days+1)
               if str(latest-timedelta(days=i)) not in saved]
    # Rotate past unavailable workbooks so older gaps still get a turn.
    cursor = root / 'cursor.txt'
    if cursor.exists():
        after = date.fromisoformat(cursor.read_text().strip())
        missing = [d for d in missing if d < after] + [d for d in missing if d >= after]
    errors = 0
    for d in missing[:limit]:
        try:
            body = refresh.fetch(f'public-reports/cea/daily/dgr/{d:%d-%m-%Y}/dgr2-{d}.xls')
            report = refresh.parse(body, d)
        except Exception as exc:
            print('Skipped', d, exc)
            errors += 1
        else:
            refresh.atomic_write(data / f'{d}.json', json.dumps(report, separators=(',', ':')))
            errors = 0
        refresh.atomic_write(cursor, str(d))
        if errors >= 3:
            break
        time.sleep(1)
    refresh.index()

if __name__ == '__main__':
    if sys.argv[1] == 'history':
        history(int(sys.argv[2]))
    else:
        {'pack':pack, 'unpack':unpack}[sys.argv[1]]()
