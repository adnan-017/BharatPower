# BharatPower

**India's Power Landscape, Visualised.**

![BharatPower — Indian power generation map](dist/brand/share.png)

Explore India's electricity generation one station at a time. Choose a report date, see which stations drove the daily change and open a 3D plant scene to inspect output, coal stocks and unit performance.

The 17 December 2026 snapshot covers **477 stations**. Together they reported **4,379.02 GWh** of generation. Approximate locations are available for 292 of them. Search and state totals include the rest.

## Try it

1. Select **Explore stations in 3D**, filter by state or generation type and choose a station. Drag to rotate, zoom in and select the turbine hall.
2. Open the calendar and choose 16 December 2026. Check **Daily brief** for the largest rise and drop.
3. Choose **Alerts** and select stations with three days of zero output. Check the unit records before drawing conclusions.
4. Ask BharatPower “Which states saw the largest drop?” or “Vindhyachal last 30 days”. Questions are matched against supported patterns and calculations run in the browser.

## Run locally

With Python 3.10 or newer, Node.js and curl installed, run these commands from the project folder.

```sh
python -m pip install -r requirements.txt
python archive.py unpack
python bundle.py
python -m http.server 8080 --bind 127.0.0.1 --directory dist
```

Open [the dashboard](http://127.0.0.1:8080/) or [the Vindhyachal 3D scene](http://127.0.0.1:8080/#station=madhya-pradesh-vindhyachal-stps-thermal&date=2026-12-17). The browser app uses standard JavaScript, SVG and Canvas. For a self-contained copy, extract `dist/local.zip` and open `BharatPower.html` directly.

## Refresh and verify

Use a virtual environment if desired. The updater needs curl and access to the National Power Portal. The dashboard tests use Node.js 20 or newer without npm dependencies.

```sh
python -m pip install -r requirements.txt
python archive.py unpack
python refresh.py
python -m unittest discover -s tests
node tests/dashboard.cjs
python archive.py pack
python bundle.py
```

The importer finds the date of CEA report 02, checks for missing reports in the most recent seven days and validates the latest sheet. It handles two workbook layouts. Station totals are reconciled against regional totals before writing. Unit rows are attached to their parent station and excluded from the aggregate. Older dates remain available. The calendar enables only saved dates. Earlier dates are incomplete. Each scheduled run also attempts up to 14 missing dates back to January 2024. Only validated reports are added.

## How it works

| Component | Purpose |
| --- | --- |
| refresh.py | Fetch XLS, parse report dates, reconcile totals and update JSON |
| dist/atlas.js | Interactive SVG map, selection and historical playback |
| dist/dashboard.js | Calendar, daily brief, rankings, alerts and link generation |
| dist/model.js | Project 3D coordinates onto Canvas and animate the plant |
| dist/insights.js | Comparisons, saved stations and local query rules |
| portable.py and bundle.py | Package a standalone copy with a local updater |

A station is identified by state, reported name and plant type. Name changes may interrupt a historical series. Monitored capacity is in MW. Generation in million units is equivalent to GWh. Utilisation divides daily MWh by capacity times 24 hours. The low-coal filter uses a five-day threshold chosen for this dashboard. Zero reported generation alone does not explain an outage.

## Data and attribution

Typography uses Manrope, distributed under the [SIL Open Font License](dist/brand/Manrope-LICENSE.txt).

- [Central Electricity Authority via National Power Portal](https://npp.gov.in/publishedReports) — daily generation report 02, for monitoring. Publication can lag. The dataset excludes Bhutan imports, entries with zero capacity and zero output, and generation types outside the report. Check [portal usage terms](https://npp.gov.in/help_policy) before redistribution. No official affiliation.
- [DataMeet India](https://github.com/datameet/maps/tree/master/States) — simplified state boundaries, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
- [WRI Global Power Plant Database](https://github.com/wri/global-power-plant-database) — station coordinates matched by name, fuel, location and selected aliases, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Coordinates are approximate. Scenes are illustrations, not surveyed layouts.
- [Open-Meteo](https://open-meteo.com/) — optional current weather estimates, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The free endpoint is for noncommercial use and subject to limits. Requests use the approximate plant location. Nearby search uses device location locally after permission. Saved stations use browser storage.
- [xlrd](https://github.com/python-excel/xlrd) — spreadsheet reader. The offline bundle includes the licence.

Start with [GitHub Pages setup](SETUP.md). The GitHub workflow expands the monthly archive into daily files and rebuilds the offline download before publishing.
