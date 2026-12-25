let section = 0,
  ranking = 0,
  alertType = 2,
  loadId = 0;
const get = (id) => document.getElementById(id);
function calendar(month = day.slice(0, 7)) {
  stopPlay();
  const months = [...new Set(dates.map((d) => d.slice(0, 7)))],
    index = months.indexOf(month);
  const [y, m] = month.split("-").map(Number),
    firstDay = new Date(y, m - 1, 1),
    count = new Date(y, m, 0).getDate();
  const arrow = (n, i) =>
    `<button class="round" aria-label="${n < 0 ? "Previous" : "Next"} available month" ${months[index + n] ? "onclick=\"calendar('" + months[index + n] + "')\"" : "disabled"}>${icon(i)}</button>`;
  let days = Array.from({ length: count }, (_, i) => {
    const d = month + "-" + String(i + 1).padStart(2, "0");
    return `<button aria-label="${dateStr(d)}" aria-pressed="${d === day}" ${dates.includes(d) ? "" : "disabled"} onclick="loadDay('${d}')">${i + 1}</button>`;
  }).join("");
  popup(
    "Choose report date",
    `<div class="cal"><div class="month">${arrow(-1, "prev")}<select aria-label="Month" onchange="calendar(this.value)">${months
      .filter((t) => t.startsWith(y + "-"))
      .map(
        (t) =>
          '<option value="' +
          t +
          '" ' +
          (t === month ? "selected" : "") +
          ">" +
          new Date(t + "-01T12:00:00").toLocaleString("en", { month: "long" }) +
          "</option>",
      )
      .join(
        "",
      )}</select><select aria-label="Year" onchange="changeYear(this.value,'${month}')">${[...new Set(months.map((t) => t.slice(0, 4)))].map((t) => "<option " + (+t === y ? "selected" : "") + ">" + t + "</option>").join("")}</select>${arrow(1, "next")}</div>
 <div class="daygrid">${"Mo Tu We Th Fr Sa Su"
   .split(" ")
   .map((w) => "<small>" + w + "</small>")
   .join(
     "",
   )}${"<span></span>".repeat((firstDay.getDay() + 6) % 7)}${days}</div><p>Only dates with saved reports are available.</p><button class="latest" onclick="loadDay(dates.at(-1))">Latest report · ${dateStr(dates.at(-1))}</button></div>`,
  );
}
function changeYear(y, m) {
  const all = dates
    .filter((t) => t.startsWith(y + "-"))
    .map((t) => t.slice(0, 7));
  calendar(all.includes(y + m.slice(4)) ? y + m.slice(4) : all.at(-1));
}
function switchPanel(i) {
  stopPlay();
  section = i;
  if (!overview || modal.open) {
    home();
    if (innerWidth <= 800) summary.scrollIntoView({ block: "start" });
  } else renderPanel();
  summary.scrollTop = 0;
}
function brief() {
  switchPanel(1);
}
function rank(i = 0) {
  if ([0, 1, 3].includes(i)) {
    ranking = i;
    switchPanel(2);
  } else {
    alertType = i;
    switchPanel(3);
  }
}
function renderPanel() {
  const ds = data(),
    old = prior(),
    total = sum(keys),
    mw = sum(keys, 0),
    past = old ? sum(Object.keys(old), 1, old) : null,
    change = total - past;
  const delta = past
    ? `<span class="trend ${change < 0 ? "negative" : ""}">${change > 0 ? "+" : ""}${num(change)} GWh</span> vs previous day`
    : "No previous day saved";
  const mix = Object.keys(colors)
    .map((t) => [t, sum(keys.filter((k) => typeOf(k) === t))])
    .sort((a, b) => b[1] - a[1]);
  const tabs = ["Overview", "Daily brief", "Rankings", "Alerts"]
    .map(
      (s, i) =>
        `<button aria-pressed="${section === i}" onclick="switchPanel(${i})">${s}</button>`,
    )
    .join("");
  const hero = `<small>India · ${keys.length} stations</small><div class="total">${num(total)} <span>GWh</span></div><div class="vs">${delta}</div>`;
  const stat = (n, v) => "<div><small>" + n + "</small><b>" + v + "</b></div>";
  let content = "";
  if (!section)
    content =
      hero +
      `<div class="stats">${stat("Capacity", num(mw / 1000) + " GW") + stat("Utilisation", perc(total, mw * 0.024)) + stat("Under outage", num(sum(keys, 4) / 1000) + " GW") + stat("Zero output", keys.filter((k) => ds[k][1] === 0).length + " stations")}</div>
 <div class="mixhead">Generation mix</div><div id="mix">${mix.map(([t, v]) => '<span style="background:' + colors[t] + ";width:" + (100 * v) / total + '%"></span>').join("")}</div>${mix.map(([t, v]) => ('<div class="source"><span>' + dot(colors[t]) + t + "</span><small>" + num(v) + " GWh</small><b>" + (v > 0 && v < total * 0.0005 ? "&lt;0.1%" : perc(v, total)) + "</b></div>")).join("")}`;
  if (section === 1) {
    const lead = sorted(keys, (k) => ds[k][1])[0],
      lowCount = keys.filter(low).length;
    const comparison = keys.filter((k) => old?.[k]),
      diff = (k) => ds[k][1] - old[k][1];
    const highlight = (name, k, v) =>
      `<button class="highlight" onclick="show(keys[${keys.indexOf(k)}])"><small>${name}</small><div><b>${title(k)}</b><span class="${name === "Largest drop" ? "loss" : ""}">${v}</span></div></button>`;
    const up = sorted(comparison, diff)[0],
      down = sorted(comparison, (k) => -diff(k))[0];
    content =
      hero +
      '<div class="notes">' +
      highlight("Highest output", lead, num(ds[lead][1]) + " GWh") +
      (up && diff(up) > 0
        ? highlight("Largest rise", up, "+" + num(diff(up)) + " GWh")
        : "") +
      (down && diff(down) < 0
        ? highlight("Largest drop", down, num(diff(down)) + " GWh")
        : "") +
      `<button class="highlight" onclick="rank(2)"><small>Coal watch</small><div><b>${lowCount} of ${keys.filter((k) => ds[k][2] != null).length} reporting stations</b></div>Below five days of stock</button></div>`;
  }
  if (section > 1) content = leaderboard(section === 3);
  summary.innerHTML = `<div class="tabbar">${tabs}</div><div class="bodyPanel">${content}</div>`;
  get("featured").innerHTML =
    `<span class="mini">${icon("cube")}</span><span><small>${keys.length} stations across India</small><b>Explore stations in 3D</b></span>${icon("next")}`;
  get("featured").onclick = () => browse("", "Choose a station for 3D");
}
function leaderboard(alerts) {
  let ds = data(),
    old = prior(),
    states = grouped(keys),
    i = alerts ? alertType : ranking;
  const choices = alerts
    ? [
        [2, "Coal under 5 days"],
        [4, "Daily output drops"],
        [5, "Capacity under outage"],
        [6, "Zero generation"],
        [7, "3 days at zero"],
      ]
    : [
        [0, "Station generation"],
        [1, "Capacity utilisation"],
        [3, "State generation"],
      ];
  let arr = keys,
    fn = (k) => ds[k][1],
    unit = " GWh",
    empty = "No matching stations.";
  if (i === 1) {
    arr = keys.filter((k) => ds[k][0]);
    fn = (k) => ds[k][1] / (0.00024 * ds[k][0]);
    unit = "%";
  }
  if (i === 2) {
    arr = keys.filter(low);
    fn = (k) => ds[k][2];
    unit = " days";
  }
  if (i === 3) {
    arr = Object.keys(states);
    fn = (k) => states[k];
  }
  if (i === 4) {
    arr = keys.filter((k) => old?.[k] && old[k][1] > ds[k][1]);
    fn = (k) => old[k][1] - ds[k][1];
    if (!old) empty = "The previous day is unavailable.";
  }
  if (i === 5) {
    arr = keys.filter((k) => ds[k][4] > 0);
    fn = (k) => ds[k][4];
    unit = " MW";
  }
  if (i === 6) arr = keys.filter((k) => !ds[k][1]);
  if (i === 7) {
    const days = [0, 1, 2].map(
      (j) =>
        db[new Date(+new Date(day) - 86400000 * j).toISOString().slice(0, 10)]
          ?.stations,
    );
    arr = keys.filter((k) => days.every((d) => d?.[k]?.[1] === 0));
    if (days.includes(undefined))
      empty = "Three consecutive reports are required.";
  }
  const order = sorted(arr, (k) => (i === 2 ? -fn(k) : fn(k))),
    max = Math.max(1, ...order.map(fn));
  const list = order
    .map(
      (k, j) =>
        `<button class="leader" onclick="${i === 3 ? "browse(Object.keys(grouped(keys))[" + arr.indexOf(k) + "])" : "show(keys[" + keys.indexOf(k) + "])"}"><small>${j + 1}</small><span><b>${i === 3 ? esc(k) : title(k)}</b><small>${i === 3 ? keys.filter((s) => stateOf(s) === k).length + " stations" : esc(stateOf(k))}</small></span><strong>${i === 4 ? "−" : ""}${num(fn(k))}${unit}</strong>${i < 6 ? '<i style="width:' + Math.min(100, (fn(k) * 100) / max) + '%"></i>' : ""}</button>`,
    )
    .join("");
  return `<select aria-label="Metric" onchange="rank(+this.value)">${choices.map(([n, s]) => '<option value="' + n + '" ' + (i === n ? "selected" : "") + ">" + s + "</option>").join("")}</select><div class="vs">${dateStr(day)} · ${order.length} ${i === 3 ? "states / UTs" : "stations"}</div><div class="leaders">${list || "<p>" + empty + "</p>"}</div>`;
}
function fly(k) {
  stopPlay();
  tip.hidden = true;
  const [x, y] = points[k] ? pos(points[k]) : [380, 350],
    report = day;
  if (motion)
    map.animate(
      [
        { opacity: 1 },
        {
          transform: "scale(3)",
          transformOrigin: x / 7.6 + "% " + y / 7 + "%",
          opacity: 0,
        },
      ],
      { duration: 360 },
    );
  setTimeout(
    () => {
      if (report === day && overview) show(k);
    },
    motion ? 320 : 0,
  );
}

// URL fragments keep deep links valid on GitHub project subpaths.
function stationSlug(k) {
  return k
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/-$/, "");
}
function setLink(k) {
  if (location.protocol === "file:") return;
  const hash = new URLSearchParams();
  if (k) hash.set("station", stationSlug(k));
  if (day !== dates.at(-1)) hash.set("date", day);
  history.replaceState(
    null,
    "",
    location.pathname + location.search + (hash.size ? "#" + hash : ""),
  );
}
async function copyStation(el) {
  try {
    await navigator.clipboard.writeText(location.href);
    el.textContent = "Link copied";
    setTimeout(() => (el.textContent = "Copy station link"), 2200);
  } catch {
    popup(
      "Station link",
      '<input readonly aria-label="Link to this station" id="sharelink">',
    );
    get("sharelink").value = location.href;
    get("sharelink").select();
  }
}
