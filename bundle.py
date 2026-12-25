import portable, xlrd, zipfile, shutil
from pathlib import Path

portable.build()
base = Path(xlrd.__file__).parent
with zipfile.ZipFile("dist/local.zip", "w", zipfile.ZIP_DEFLATED) as z:
    for p in [
        Path("BharatPower.html"),
        Path("refresh.py"),
        Path("portable.py"),
        *Path("dist").rglob("*"),
    ]:
        if p.is_file() and p.suffix != ".zip":
            z.write(p)
    for p in base.glob("*.py"):
        z.write(p, "xlrd/" + p.name)
    z.write(next(base.parent.glob("xlrd-*.dist-info/LICENSE")), "xlrd/LICENSE")
    z.writestr(
        "Refresh.cmd",
        '@echo off\r\ncd /d "%~dp0"\r\npython portable.py\r\nif errorlevel 1 pause\r\n',
    )
    z.writestr(
        "Daily.cmd",
        '@echo off\r\ncd /d "%~dp0"\r\npython portable.py >> refresh.log 2>&1\r\n',
    )
    z.writestr(
        "README.txt",
        """BharatPower   /   LOCAL EDITION

Extract the whole ZIP and open BharatPower.html in Edge or Chrome. The map, station views, rankings and Ask BharatPower work offline. The optional current weather lookup contacts Open-Meteo with approximate plant coordinates. Nearby uses browser location permission. Watchlists live in browser storage.

Optional updates on Windows 11
Use Python 3.10 or later and the built-in curl. The xlrd reader is bundled with its licence. Run Refresh.cmd and reopen BharatPower.html. Only the National Power Portal is needed to update the data. Other systems can use python3 portable.py.

To update automatically on your PC, open Task Scheduler and choose Create Basic Task. Choose Daily at 6 PM local time, Start a program, then browse to Daily.cmd in this extracted folder. Keep the folder in place. The computer needs to be on and online. Check refresh.log for the date and totals. To stop, disable the task. The script checks the latest seven dates, keeps earlier snapshots and does not publish anything.

Coverage
The report date can lag. Older dates are selected monthly samples. Coal stock is reported, not estimated. Generation is gross and omits sources outside CEA report 02. Use for monitoring only. Source links and map attribution are in Explore > Sources & coverage. Mapping is approximate. Weather is for personal noncommercial use. No paid API or account is required. Changes to the source file or service can require maintenance.
""",
    )
Path("BharatPower.html").unlink()

# Public hosts require an absolute social preview image URL.
import os
from html import escape

origin = os.getenv("URL") if os.getenv("NETLIFY") else None
if os.getenv("GITHUB_ACTIONS") == "true" and os.getenv("GITHUB_REPOSITORY"):
    owner, repo = os.environ["GITHUB_REPOSITORY"].split("/")
    domain = owner.lower() + ".github.io"
    origin = "https://" + domain + ("" if repo.lower() == domain else "/" + repo)
if origin:
    page = Path("dist/index.html")
    image = escape(origin.rstrip("/") + "/brand/share.png")
    page.write_text(page.read_text(encoding="utf8").replace(
        'content="brand/share.png"', f'content="{image}"'), encoding="utf8")
