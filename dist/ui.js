const paths = {
  search: "M17 17l5 5M19 11a8 8 0 1 1-16 0 8 8 0 1 1 16 0",
  calendar: "M3 5h18v16H3zM7 3v4m10-4v4M3 10h18",
  info: "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 11v6M12 7v.5",
  plus: "M5 12h14M12 5v14",
  minus: "M5 12h14",
  reset: "M3 11a9 9 0 1 1 2 7M3 4v7h7",
  tag: "M3 3h10l9 9-10 10-9-9zM8 8h.5",
  pause: "M9 5v14M15 5v14",
  play: "M6 4l13 8-13 8z",
  cube: "M12 2 2 7v10l10 5 10-5V7zM2 7l10 5 10-5M12 12v10",
  layers: "M2 8l10-5 10 5-10 5zM2 13l10 5 10-5M2 17l10 5 10-5",
  list: "M3 6h1m4 0h13M3 12h1m4 0h13M3 18h1m4 0h13",
  next: "M9 5l7 7-7 7",
  prev: "M15 5l-7 7 7 7",
  pin: "M20 10q0 5-8 12-8-7-8-12a8 8 0 1 1 16 0M15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0",
  zap: "M14 2 4 14h7l-1 8 10-12h-7z",
  coal: "M2 19l4-10 7-5 6 5 3 10zM6 9l7 3 6-3M13 12l-2 7",
  close: "M5 5l14 14M5 19 19 5",
};
const icon = (k) =>
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="' +
  paths[k] +
  '"/></svg>';
document
  .querySelectorAll("[data-i]")
  .forEach((i) => (i.outerHTML = icon(i.dataset.i)));
let dates = [],
  db = {},
  day,
  key = null,
  keys = [],
  fuel,
  output,
  cap,
  units;
const fmt = (n) => Number(n).toLocaleString("en-US"),
  dateStr = (d) =>
    new Date(d + "T12:00:00").toLocaleDateString("en-GB", {
      day: "numeric",
      month: "short",
      year: "numeric",
    }),
  esc = (s) => String(s).replaceAll("&", "&amp;").replaceAll("<", "&lt;"),
  title = (k) =>
    esc(
      k
        .split("|")[1]
        .split(" ")
        .map((v, i) =>
          i && v.length < 6 ? v : v[0] + v.slice(1).toLowerCase(),
        )
        .join(" "),
    );
async function loadDay(d) {
  modal.close();
  const token = ++loadId,
    n = dates.indexOf(d),
    week = dates.slice(Math.max(0, n - 6), n + 1);
  try {
    await Promise.all(
      week.map(
        async (t) =>
          (db[t] ??= await (await fetch("data/" + t + ".json")).json()),
      ),
    );
  } catch (e) {
    if (token === loadId) {
      stopPlay();
      popup(
        "Report unavailable",
        "<p>Check your connection and try again.</p>",
      );
    }
    return;
  }
  if (token !== loadId) return;
  day = d;
  keys = Object.keys(db[d].stations).sort(
    (a, b) => db[d].stations[b][0] - db[d].stations[a][0],
  );
  if (overview) {
    home();
    return;
  }
  if (!keys.includes(key)) {
    home();
    popup(
      "Station unavailable",
      "<p>No entry for this station on the selected date.</p>",
    );
    return;
  }
  show(key);
}
function show(k) {
  ++loadId;
  stopPlay();
  overview = false;
  document.body.classList.remove("overview");
  key = k;
  scene.className = "";
  modal.close();
  let [state, name, type] = key.split("|"),
    [mw, g, c, target, out, u] = db[day].stations[key];
  fuel = type;
  output = g;
  cap = mw;
  units = u;
  setLink(k);
  dateLabel.textContent = dateStr(day);
  let n = dates.indexOf(day),
    days = dates
      .slice(Math.max(0, n - 6), n + 1)
      .filter((t) => new Date(day) - new Date(t) <= 518400000),
    v = days.map((t) => db[t].stations[k]?.[1]),
    prev = v.at(-2),
    delta =
      prev > 0 && new Date(day) - new Date(days.at(-2)) === 86400000
        ? (g / prev - 1) * 100
        : null;
  let lo = Math.min(...v.filter(Number.isFinite)),
    hi = Math.max(...v.filter(Number.isFinite)),
    xy = v.map((a, i) => [
      v.length === 1 ? 0 : (i * 290) / (v.length - 1),
      hi === lo ? 40 : 67 - (55 * (a - lo)) / (hi - lo),
    ]);
  let line = xy
    .map(([x, y], i) =>
      v[i] == null ? "" : (v[i - 1] == null ? "M" : "L") + x + " " + y,
    )
    .join(" ");
  let pct = mw ? (g * 100) / (mw * 0.024) : null;
  panel.innerHTML = `<div class="row between"><span class="badge">${type} power</span><div class="row"><button class="round" title="Previous station" onclick="step(-1)">${icon("prev")}</button><button class="round" title="Next station" onclick="step(1)">${icon("next")}</button></div></div>
 <h1>${title(k)}</h1><div class="row loc">${icon("pin")}${esc(state)}, India</div>
 <div class="block"><div class="row between"><b>Daily generation</b><small>${dateStr(day)}</small></div><div class="big">${delta == null ? "" : '<small style="color:' + (delta >= 0 ? "#087d61" : "#b34c2d") + '">' + (delta > 0 ? "↗ +" : delta < 0 ? "↘ " : "") + delta.toFixed(1) + "% vs prior day</small>"}${g.toFixed(2)} <span>GWh</span></div>
 <svg class="chart" viewBox="0 0 290 80" preserveAspectRatio="none"><defs><linearGradient id="shade" x2="0" y2="1"><stop stop-color="#ff762d" stop-opacity=".32"/><stop offset="1" stop-color="#ff762d" stop-opacity=".02"/></linearGradient></defs><path stroke="#dae1e1" stroke-dasharray="3 4" d="M0 12H290M0 40H290M0 68H290"/>${v.length > 1 && v.every(Number.isFinite) ? '<path fill="url(#shade)" d="' + line + 'L290 80H0Z"/>' : ""}<path d="${line}" stroke="#fa6826" stroke-width="2.6" fill="none" stroke-linejoin="round"/>${xy.map(([x, y], i) => (v[i] == null ? "" : `<g style="cursor:pointer" onclick="loadDay('${days[i]}')"><circle cx="${x}" cy="${y}" r="${i === v.length - 1 ? 5 : 3.5}" fill="#fa6826" stroke="white" stroke-width="1.5"/><circle cx="${x}" cy="${y}" r="11" fill="transparent"><title>${dateStr(days[i])} · ${v[i]} GWh</title></circle></g>`)).join("")}</svg>
 <div class="ticks">${days.map((t) => "<span>" + dateStr(t).split(" ").slice(0, 2).join(" ") + "</span>").join("")}</div></div>
 <div class="block"><div class="metric">${icon("zap")}Monitored capacity<strong>${fmt(mw)} <small>MW</small></strong></div><div class="metric">${icon("coal")}Coal stock${db[day].coal !== day ? " (" + dateStr(db[day].coal).slice(0, 6) + ")" : ""}<strong>${c == null ? "<small>" + (type === "Thermal" ? "Unreported" : "N/A") + "</small>" : c + " <small>days</small>"}</strong></div>
 <div class="row between">Capacity utilisation<b>${pct == null ? "—" : pct.toFixed(1) + "%"}</b></div><div class="bar"><div style="width:${Math.max(0, Math.min(100, pct))}%"></div></div></div>
 <button class="full row" onclick="details()">Station details ${icon("next")}</button>`;
  panel.insertAdjacentHTML(
    "beforeend",
    '<div class="row between extras"><button onclick="saveStar(this)">' +
      (stars.includes(key) ? "★ Saved" : "☆ Save") +
      '</button><button onclick="addCompare(key)">Compare</button><button onclick="card()">Save PNG</button></div><button class="full" onclick="ambience()">Scene &amp; units</button>',
  );
  if (location.protocol !== "file:" && !window.localReports)
    panel.insertAdjacentHTML(
      "beforeend",
      '<button class="full" onclick="copyStation(this)">Copy station link</button>',
    );
  panel.scrollTop = 0;
  build();
  scene.animate(
    [
      { opacity: 0.1, transform: "scale(.8)" },
      { opacity: 1, transform: "scale(1)" },
    ],
    { duration: motion ? 520 : 0 },
  );
}
function step(n) {
  show(keys[(keys.indexOf(key) + n + keys.length) % keys.length]);
}
function popup(h, html) {
  stopPlay();
  modal.scrollTop = 0;
  modal.innerHTML =
    '<div class="row between"><h2>' +
    h +
    '</h2><button aria-label="Close" class="round" onclick="modal.close()">' +
    icon("close") +
    "</button></div>" +
    html;
  modal.showModal();
}
function browse(st = "", heading = "Power stations") {
  if (!keys.length) return;
  let options = (i) =>
    [...new Set(keys.map((k) => k.split("|")[i]))]
      .sort()
      .map((s) => "<option>" + esc(s) + "</option>")
      .join("");
  popup(
    heading,
    `<input id="query" placeholder="Search stations or states" type="search"><div class="row"><select id="stateFilter"><option value="">All states</option>${options(0)}</select><select id="typeFilter"><option value="">All types</option>${options(2)}</select></div><p id="count"></p><div class="list" id="results"></div>`,
  );
  function filter() {
    let matches = keys.filter(
      (k) =>
        k.toLowerCase().includes(query.value.trim().toLowerCase()) &&
        (!stateFilter.value || k.split("|")[0] === stateFilter.value) &&
        (!typeFilter.value || k.split("|")[2] === typeFilter.value),
    );
    count.textContent =
      matches.length +
      (matches.length === 1 ? " station" : " stations") +
      " · Highest capacity first";
    results.innerHTML = matches
      .map(
        (k) =>
          `<button class="item" onclick="show(keys[${keys.indexOf(k)}])"><b>${title(k)}<small>${esc(k.split("|")[0])} · ${k.split("|")[2]}</small></b><b>${fmt(db[day].stations[k][0])} MW<small>${db[day].stations[k][1]} GWh</small></b></button>`,
      )
      .join("");
    results.scrollTop = 0;
  }
  stateFilter.value = st;
  query.oninput = stateFilter.onchange = typeFilter.onchange = filter;
  filter();
  query.focus();
}
function details() {
  let [mw, g, c, target, out, u] = db[day].stations[key];
  popup(
    title(key),
    `<p>${dateStr(day)} · ${fuel} · ${esc(key.split("|")[0])}</p><div class="item">Planned generation<b>${target} GWh</b></div><div class="item">Actual generation<b>${g} GWh</b></div><div class="item">Capacity under outage<b>${fmt(out)} MW</b></div><p>${u.length ? "Reported units · MW and daily GWh" : "Unit breakdown unavailable."}</p>${u.map(([id, m, g]) => '<div class="item">Unit ' + esc(id) + "<span>" + fmt(m) + " MW</span><b>" + g + " GWh</b></div>").join("")}<button class="full" onclick="about()">About the data and model</button>`,
  );
}
function about() {
  popup(
    "About BharatPower",
    `<p><b>India's Power Landscape, Visualised.</b></p><p>Explore Indian power stations in the <a href="https://npp.gov.in/publishedReports" target="_blank" rel="noopener">CEA daily generation report 02 ↗</a>. The date shown is the reporting day. Publication can take several days.</p><p>Capacity is the monitored MW reported by CEA. Gross generation in million units equals GWh. Utilisation divides generation by monitored capacity × 24 hours, after converting GWh to MWh.</p><p>Coal days come directly from the generation sheet. Missing entries remain unreported. Coverage excludes Bhutan imports, rows with zero capacity and zero output, and renewables outside this report.</p><p>Drag to rotate and pinch or scroll to zoom. These stylised models illustrate plant types. Buildings and terrain are fictional. Animation does not measure plant activity.</p><p><a target="_blank" href="https://github.com/datameet/maps">DataMeet India</a> boundaries simplified for display. Approximate station matches from <a href="https://github.com/wri/global-power-plant-database" target="_blank">WRI Global Power Plant Database</a>. Both adapted under <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank">CC BY 4.0</a>. Unmatched stations count toward totals. Select a state for the full list.</p><p>Earlier history is sampled on available dates. Low stock means under 5 days here, not an official classification. Zero output does not establish a shutdown. Lighting and weather are illustrative.</p><p>For monitoring only. Do not use for commercial or legal claims.</p>`,
  );
}
onkeydown = (e) => {
  if (!modal.open && e.key === "/") {
    e.preventDefault();
    browse();
  }
};
modal.onclick = (e) => {
  if (e.target === modal && e.clientX < modal.getBoundingClientRect().left)
    modal.close();
};
