"""Create a single file BharatPower snapshot plus an optional local refresh utility."""

import json, re, pathlib, zipfile, os, base64
from pathlib import Path

os.chdir(Path(__file__).resolve().parent)


def build():
    d = Path("dist")
    s = (d / "index.html").read_text(encoding="utf8")
    dates = json.loads((d / "data/dates.json").read_bytes())
    reports = {t: json.loads((d / "data" / (t + ".json")).read_bytes()) for t in dates}
    # Embed files in a single document. No server or file:// fetch is needed.
    s = re.sub(
        r'<link[^>]*href="atlas.css"[^>]*>',
        lambda _: "<style>" + (d / "atlas.css").read_text(encoding="utf8") + "</style>",
        s,
    )
    # Keep the mark, favicon and typography available without a connection.
    for name, mime in (("manrope.woff2", "font/woff2"), ("mark.svg", "image/svg+xml"),
                       ("icon.svg", "image/svg+xml"), ("apple.png", "image/png")):
        path = "brand/" + name
        uri = "data:" + mime + ";base64," + base64.b64encode((d / path).read_bytes()).decode()
        s = s.replace(path, uri)
    assets = [dates, json.loads((d / "geo.json").read_bytes()), reports]
    payload = json.dumps(assets, separators=(",", ":")).replace("<", r"\u003c")
    s = s.replace(
        "</head>", "<script>window.localReports=" + payload + "</script></head>"
    )

    def inline(m):
        code = (d / m[1]).read_text(encoding="utf8")
        return "<script>" + code + "</script>"

    s = re.sub(r'<script src="([a-z]+\.js)"></script>', inline, s)
    if "window.localReports=" not in s or "<script src=" in s:
        raise ValueError("Offline build still references external files")
    Path("BharatPower.tmp").write_text(s, encoding="utf8")
    Path("BharatPower.tmp").replace("BharatPower.html")


if __name__ == "__main__":
    import refresh

    refresh.run()
    build()
    print("BharatPower.html refreshed. Reload it in your browser.")
