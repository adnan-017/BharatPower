let safeStore;
try {
  safeStore = localStorage;
  safeStore.getItem("stars");
} catch {
  safeStore = { getItem: () => null, setItem: () => {} };
}
let overview = true,
  regions,
  points,
  mapMode = 0,
  mz = 1,
  dx = 0,
  dy = 0,
  playing = 0,
  pathsByState = {},
  stars = JSON.parse(safeStore.getItem("stars") || "[]"),
  compare = [];
const data = () => db[day].stations,
  stateOf = (k) => k.split("|")[0],
  typeOf = (k) => k.split("|")[2],
  sum = (list, i = 1, ds = data()) => list.reduce((s, k) => s + ds[k][i], 0),
  num = (n) => n.toLocaleString("en-US", { maximumFractionDigits: 2 }),
  perc = (a, b) => (b ? ((100 * a) / b).toFixed(1) + "%" : "—"),
  prevDay = () => dates[dates.indexOf(day) - 1],
  prior = () =>
    new Date(day) - new Date(prevDay()) === 86400000
      ? db[prevDay()]?.stations
      : null;
const colors = {
    Thermal: "#ff914d",
    Hydro: "#51d9ff",
    Nuclear: "#cb9aff",
    Gas: "#ffe178",
    Diesel: "#a7e99f",
  },
  pos = ([x, y]) => [
    Math.round((x - 68) * 21 + 62),
    Math.round((37.5 - y) * 20 + 30),
  ];
const dot = (c) => '<i class="dot" style="background:' + c + '"></i>',
  row = (s, v) =>
    '<div class="row between"><span>' + s + "</span><b>" + v + "</b></div>";
function home() {
  if (!dates.length || !db[day]) return;
  overview = true;
  document.body.classList.add("overview");
  modal.close();
  dateLabel.textContent = dateStr(day);
  setLink();
  renderPanel();
  scrub.max = dates.length - 1;
  scrub.value = dates.indexOf(day);
  first.textContent = dateStr(dates[0]);
  end.textContent = dateStr(dates.at(-1));
  current.textContent = dateStr(day);
  layer(mapMode);
}
function layer(mode) {
  mapMode = mode;
  Array.from(layers.children).forEach((b, i) =>
    b.classList.toggle("sel", i === mode),
  );
  let ds = data(),
    stateTotals = {},
    pins = keys.filter((k) => points[k]),
    labels = [],
    depth = "",
    surface = "",
    dots = "";
  keys.forEach(
    (k) =>
      (stateTotals[stateOf(k)] = (stateTotals[stateOf(k)] || 0) + ds[k][1]),
  );
  let high = Math.max(...Object.values(stateTotals));
  for (let [name, path] of Object.entries(pathsByState)) {
    let n = stateTotals[name] || 0,
      f = Math.sqrt(n / high);
    depth +=
      '<path d="' +
      path +
      '" fill="#0b2e46" stroke="#165069" stroke-width="2" transform="translate(0 8)"/>';
    surface +=
      '<path data-state="' +
      esc(name) +
      '" d="' +
      path +
      '" fill="hsl(' +
      (205 - f * 20) +
      " 58% " +
      (18 + f * 15) +
      '%)"/>';
  }
  for (let k of pins.slice().reverse()) {
    let [x, y] = pos(points[k]),
      [mw, g, c, t, o] = ds[k];
    if ((mode === 1 && c == null) || (mode === 2 && !o)) continue;
    let v = mode === 1 ? c : mode === 2 ? o : g,
      h = mode === 1 ? Math.min(c, 40) : Math.sqrt(v) * [4, 1, 0.91][mode],
      color =
        mode === 1
          ? c < 5
            ? "#ff5a47"
            : c < 10
              ? "#ffc55b"
              : "#62ebc4"
          : mode === 2
            ? "#ff6965"
            : g
              ? colors[typeOf(k)]
              : "#87a6b2";
    let rad = Math.min(6, 2.2 + h * 0.078);
    dots += `<g data-i="${keys.indexOf(k)}" style="cursor:pointer"><circle cx="${x}" cy="${y - h}" r="${Math.max(rad, 7)}" fill="transparent"/><path d="M${x} ${y}v-${h}" stroke="${color}" stroke-opacity=".72" stroke-width="2.2"/><circle cx="${x}" cy="${y - h}" r="${rad * 2.2}" fill="${color}" opacity=".14" pointer-events="none"/><circle data-i="${keys.indexOf(k)}" cx="${x}" cy="${y - h}" r="${rad}" fill="${color}" stroke="#102d37" stroke-width=".9"/></g>`;
  }
  for (let k of pins
    .filter((k) =>
      mode === 1 ? ds[k][2] != null : ds[k][mode === 2 ? 4 : 1] > 0,
    )
    .sort((a, b) =>
      mode === 1
        ? ds[a][2] - ds[b][2]
        : ds[b][mode === 2 ? 4 : 1] - ds[a][mode === 2 ? 4 : 1],
    )) {
    let [x, y] = pos(points[k]),
      [mw, g, c, t, o] = ds[k];
    if (labels.length >= 3) break;
    if (
      labels.some((p) => Math.hypot(p.x - x, p.y - y) < 162) ||
      y < 145 ||
      y > 525
    )
      continue;
    let dir = x < 310 ? -1 : 1,
      tx = dir < 0 ? Math.max(3, x - 181) : Math.min(596, x + 66),
      ty = y - 76;
    let val =
      mode === 1 ? c + " days" : mode === 2 ? num(o) + " MW" : num(g) + " GWh";
    labels.push({
      x,
      y,
      html: `<g data-i="${keys.indexOf(k)}" style="cursor:pointer"><path d="M${x} ${y - (mode === 1 ? Math.min(c, 40) : Math.sqrt(mode === 2 ? o : g) * (mode === 2 ? 0.91 : 4))}L${tx + 70} ${ty + 28}" stroke="#d1f2e9" opacity=".75"/><rect x="${tx}" y="${ty - 7}" width="158" height="46" rx="8" fill="#07192d" stroke="#346078"/><text x="${tx + 10}" y="${ty + 11}">${title(k).slice(0, 18)}</text><text x="${tx + 10}" y="${ty + 29}" style="fill:#4ff0d7">${val}</text></g>`,
    });
  }
  map.innerHTML =
    depth +
    surface +
    dots +
    (innerWidth > 800 && mz < 1.5 ? labels.map((l) => l.html).join("") : "");
  legend.innerHTML =
    mode === 0
      ? pins.length + " mapped · Select a pin for 3D or a state for stations"
      : mode === 1
        ? dot("#ff5a47") +
          "Under 5 " +
          dot("#ffc55b") +
          "5–9 " +
          dot("#62ebc4") +
          "10+ days · reported only"
        : "Height = capacity under outage (MW)";
}
function magnify(v) {
  mz = v ? Math.min(5, Math.max(1, mz * v)) : 1;
  if (mz === 1) dx = dy = 0;
  pan();
  layer(mapMode);
}
function pan() {
  world.classList.toggle("zoomed", mz > 1);
  map.style.transform =
    "translate(" + dx + "px," + dy + "px) scale(" + mz + ")";
}
let drag,
  travel = 0;
world.onpointerdown = (e) => {
  drag = [e.clientX, e.clientY, dx, dy];
  travel = 0;
};
world.onpointerup =
  world.onpointercancel =
  world.onpointerleave =
    () => {
      drag = null;
      tip.hidden = true;
    };
world.onpointermove = (e) => {
  if (drag && mz > 1) {
    let a = e.clientX - drag[0],
      b = e.clientY - drag[1];
    travel = Math.hypot(a, b);
    dx = Math.max(
      (-world.clientWidth * (mz - 1)) / 2,
      Math.min((world.clientWidth * (mz - 1)) / 2, drag[2] + a),
    );
    dy = Math.max(
      (-world.clientHeight * (mz - 1)) / 2,
      Math.min((world.clientHeight * (mz - 1)) / 2, drag[3] + b),
    );
    pan();
    return;
  }
  let k = keys[e.target.closest("[data-i]")?.dataset.i],
    st = e.target.dataset.state;
  tip.hidden = (!k && !st) || innerWidth <= 800;
  if (!tip.hidden) {
    tip.style.left = Math.min(e.clientX + 12, innerWidth - 260) + "px";
    tip.style.top = e.clientY + 15 + "px";
    tip.innerHTML = k
      ? title(k) +
        "<br>" +
        num(data()[k][1]) +
        " GWh · " +
        num(data()[k][0]) +
        " MW<br>Coal days " +
        (data()[k][2] ?? "—") +
        " · Outage " +
        num(data()[k][4]) +
        " MW"
      : esc(st) +
        " · " +
        num(sum(keys.filter((k) => stateOf(k) === st))) +
        " GWh";
  }
};
world.onclick = (e) => {
  if (travel > 6) return;
  let k = keys[e.target.closest("[data-i]")?.dataset.i],
    st = e.target.dataset.state;
  tip.hidden = true;
  if (k) fly(k);
  else if (st) {
    if (keys.some((k) => stateOf(k) === st)) browse(st);
    else popup(esc(st), "<p>No covered stations in this report.</p>");
  }
};
scrub.oninput = () => {
  stopPlay();
  loadDay(dates[+scrub.value]);
};
function stopPlay() {
  clearInterval(playing);
  playing = 0;
  playback.textContent = "▶";
}
function playbackToggle() {
  if (playing) return stopPlay();
  if (day === dates.at(-1)) loadDay(dates[Math.max(0, dates.length - 30)]);
  playback.textContent = "Ⅱ";
  playing = setInterval(() => {
    let d = dates[dates.indexOf(day) + 1];
    if (d) loadDay(d);
    else stopPlay();
  }, 1350);
}
document.body.classList.add("overview");
async function init() {
  if (window.localReports) {
    [dates, [regions, points], db] = window.localReports;
  } else
    [dates, [regions, points]] = await Promise.all(
      ["data/dates.json", "geo.json"].map((p) =>
        fetch(p).then((r) => r.json()),
      ),
    );
  for (let [n, ps] of Object.entries(regions))
    pathsByState[n] = ps.map((p) => "M" + p.map(pos).join("L") + "Z").join("");
  const url = new URLSearchParams(location.hash.slice(1));
  const wanted = url.get("date"),
    station = url.get("station");
  await loadDay(dates.includes(wanted) ? wanted : dates.at(-1));
  const selected = keys.find((k) => stationSlug(k) === station);
  if (selected) show(selected);
  else if (station)
    popup(
      "Station unavailable",
      "<p>Choose another report date or find the station in search.</p>",
    );
  requestAnimationFrame(render);
}
init().catch((e) => {
  summary.textContent = "Unable to load BharatPower. Refresh to retry.";
  console.error(e);
});
