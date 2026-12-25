const chip = (s, fn) =>
  '<button class="chip" onclick="' + fn + '">' + s + "</button>";
function menu() {
  popup(
    "Explore BharatPower",
    `<p>${dateStr(day)} · ${dates.length} saved reports</p>` +
      [
        ["India map", "home()"],
        ["All stations", "browse()"],
        ["Daily brief", "brief()"],
        ["Rankings", "rank()"],
        ["Alerts", "rank(2)"],
        ["Compare stations", "comparison()"],
        ["Watchlist", "watch()"],
        ["Nearby stations", "nearby()"],
        ["Ask BharatPower", "ask()"],
        ["Report archive", "calendar()"],
        ["Sources & coverage", "about()"],
      ]
        .map((a) => chip(...a))
        .join("") +
      (window.localReports
        ? "<p>Local edition · Run Refresh to update reports.</p>"
        : '<p><a href="local.zip" download="BharatPower.zip">Download the self-hosted edition</a></p><small>Open BharatPower.html offline. Python is needed only for updates.</small>'),
  );
}
function resultsList(
  list,
  label = (k) => num(data()[k][1]) + " GWh",
  fn = "show",
) {
  return (
    '<div class="list">' +
    (list
      .map(
        (k) =>
          `<button class="item" onclick="${fn}(keys[${keys.indexOf(k)}])"><b>${title(k)}<small>${esc(stateOf(k))} · ${typeOf(k)}</small></b><b>${label(k)}</b></button>`,
      )
      .join("") || "<p>No matching stations for this report.</p>") +
    "</div>"
  );
}
function sorted(list, fn) {
  return list.slice().sort((a, b) => fn(b) - fn(a));
}
const low = (k) => data()[k][2] != null && data()[k][2] < 5;
function grouped(list, ds = data()) {
  let a = {};
  list.forEach((k) => (a[stateOf(k)] = (a[stateOf(k)] || 0) + ds[k][1]));
  return a;
}
function saveStar(el) {
  stars = stars.includes(key)
    ? stars.filter((k) => k !== key)
    : stars.concat(key);
  safeStore.setItem("stars", JSON.stringify(stars));
  el.textContent = stars.includes(key) ? "★ Saved" : "☆ Save";
}
function watch() {
  popup(
    "Watchlist",
    "<p>Use ☆ Save in a station view to bookmark it on this device.</p>" +
      resultsList(keys.filter((k) => stars.includes(k))) +
      chip("Find stations", "browse()"),
  );
}
function addCompare(k) {
  if (!compare.includes(k) && compare.length < 4) compare.push(k);
  comparison();
}
function comparison() {
  compare = compare.filter((k) => data()[k]);
  popup(
    "Compare stations",
    "<p>" +
      dateStr(day) +
      " · Select up to four stations</p>" +
      compare
        .map((k, i) => {
          let [m, g, c, t, o] = data()[k];
          return (
            '<div class="stat"><b>' +
            title(k) +
            "</b> " +
            chip("Remove", "compare.splice(" + i + ",1);comparison()") +
            "<p>" +
            num(g) +
            " GWh · " +
            num(m) +
            " MW · " +
            perc(g, m * 0.024) +
            " used<br>Coal days " +
            (c ?? "—") +
            " · Outage " +
            num(o) +
            ' MW</p><div class="bar"><div style="width:' +
            Math.min(100, (g / (m * 0.024)) * 100) +
            '%"></div></div></div>'
          );
        })
        .join("") +
      (compare.length < 4
        ? '<input id="findStation" placeholder="Add a station"><div id="suggest"></div>'
        : ""),
  );
  if (compare.length < 4) {
    findStation.oninput = () =>
      (suggest.innerHTML = resultsList(
        keys
          .filter(
            (k) =>
              !compare.includes(k) &&
              k.toLowerCase().includes(findStation.value.toLowerCase()),
          )
          .slice(0, 8),
        undefined,
        "addCompare",
      ));
    findStation.oninput();
  }
}
function nearby() {
  popup(
    "Nearby stations",
    "<p>Uses your location once, in this browser only. Distances are approximate and limited to mapped stations.</p>" +
      chip("Use my location", "locate()") +
      '<p id="near"></p>',
  );
}
function locate() {
  const fail = () => {
    if (document.getElementById("near"))
      near.textContent = "Location unavailable. Search by state instead.";
  };
  if (!navigator.geolocation) return fail();
  navigator.geolocation.getCurrentPosition(
    ({ coords: { latitude: y, longitude: x } }) => {
      if (!document.getElementById("near")) return;
      function km(k) {
        let [a, b] = points[k],
          r = Math.PI / 180;
        return (
          12742 *
          Math.asin(
            Math.sqrt(
              Math.sin(((b - y) * r) / 2) ** 2 +
                Math.cos(y * r) *
                  Math.cos(b * r) *
                  Math.sin(((a - x) * r) / 2) ** 2,
            ),
          )
        );
      }
      near.innerHTML = resultsList(
        sorted(
          keys.filter((k) => points[k]),
          (k) => -km(k),
        ).slice(0, 12),
        (k) => Math.round(km(k)) + " km",
      );
    },
    fail,
    { timeout: 12000 },
  );
}
function card() {
  let c = document.createElement("canvas");
  c.width = 1200;
  c.height = 780;
  let a = c.getContext("2d");
  a.drawImage(scene, 0, 0, 1200, 780);
  a.fillStyle = "#071528f5";
  a.fillRect(0, 486, 1200, 294);
  a.drawImage(document.querySelector(".brand img"), 40, 509, 36, 36);
  a.fillStyle = "#44f4d6";
  a.font = "bold 26px Manrope, Arial";
  a.fillText(
    "BharatPower   /   " + dateStr(day) + "   /   " + stateOf(key),
    87,
    539,
  );
  a.fillStyle = "#fff";
  a.font = "bold 52px Manrope, Arial";
  a.fillText(key.split("|")[1], 42, 611, 1100);
  a.font = "32px Manrope, Arial";
  a.fillText(
    output +
      " GWh   ·   " +
      num(cap) +
      " MW   ·   Coal days " +
      (data()[key][2] ?? "—"),
    42,
    673,
  );
  a.font = "23px Manrope, Arial";
  a.fillText(
    "Source: CEA daily generation report 02    •    Illustrative scene    •    Monitoring only",
    42,
    741,
  );
  let link = document.createElement("a");
  link.href = c.toDataURL();
  link.download = "BharatPower-" + day + ".png";
  link.click();
}
function ambience() {
  let h = +new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kolkata",
    hour: "2-digit",
    hourCycle: "h23",
  }).format(new Date());
  popup(
    "Scene & units",
    "<p>Illustrative lighting and weather</p>" +
      ["Day", "Dusk", "Night", "Rain", "Fog", "India time"]
        .map((v, i) =>
          chip(
            v,
            "setSky('" +
              [
                "",
                "dusk",
                "night",
                "rain",
                "fog",
                h < 6 || h >= 19 ? "night" : h >= 17 ? "dusk" : "",
              ][i] +
              "')",
          ),
        )
        .join("") +
      (points[key]
        ? '<p id="weather">' +
          chip("Check current weather", "weatherNow()") +
          ' <small>Approximate station location · <a href="https://open-meteo.com/" target="_blank">Open-Meteo</a></small></p>'
        : "") +
      "<p>Reported unit generation · " +
      dateStr(day) +
      "</p>" +
      units
        .map(([n, m, g]) =>
          row(dot(g ? "#168675" : "#aaa") + "Unit " + esc(n), num(g) + " GWh"),
        )
        .join("") +
      (!units.length ? "No unit breakdown available." : ""),
  );
}
function setSky(v) {
  scene.className = v;
  modal.close();
  draw();
}
let chat = [];
const samples = [
  "Top 5 stations by generation",
  "Which states saw the largest drop?",
  "Coal below 5 days",
  "How much capacity is under outage?",
  "Vindhyachal last 30 days",
];
function ask() {
  popup(
    "Ask BharatPower",
    "<p>Local report search · " +
      dateStr(day) +
      ". Ask about output, capacity, outages, coal or trends.</p>" +
      samples.map((s, i) => chip(s, "answer(samples[" + i + "])")).join("") +
      '<div id="answers"></div><form class="row" id="askForm"><input style="flex:1" id="question" placeholder="Ask about a station or state" required><button class="ask">Ask</button></form>',
  );
  askForm.onsubmit = (e) => {
    e.preventDefault();
    answer(question.value);
    question.value = "";
  };
  answers.innerHTML = chat.join("");
  answers.scrollTop = answers.scrollHeight;
  question.focus();
}
function clean(s) {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}
async function answer(raw) {
  let result = await solve(raw);
  chat.push("<p><b>" + esc(raw) + "</b><br>" + esc(result) + "</p>");
  chat = chat.slice(-10);
  if (document.getElementById("answers")) {
    answers.innerHTML = chat.join("");
    answers.scrollTop = answers.scrollHeight;
  }
}
async function solve(raw) {
  let q = " " + clean(raw) + " ",
    d = day,
    ds = data(),
    list = keys,
    old = prior();
  if (/today|yesterday|20[12][0-9]|tomorrow/.test(q)) {
    let dt = new Date(
      Date.now() + 19800000 - (/yesterday/.test(q) ? 86400000 : 0),
    )
      .toISOString()
      .slice(0, 10);
    if (!/today|yesterday/.test(q) || !dates.includes(dt))
      return (
        "Please choose a saved date in the calendar. Latest report " +
        dateStr(dates.at(-1)) +
        "."
      );
    d = dt;
    ds = (db[d] ??= await (await fetch("data/" + d + ".json")).json()).stations;
    list = Object.keys(ds);
    old =
      db[new Date(+new Date(d) - 86400000).toISOString().slice(0, 10)]
        ?.stations;
  }
  if (/ prior day /.test(q)) {
    if (!old) return "No previous calendar day is saved.";
    d = prevDay();
    ds = old;
    old = null;
    list = Object.keys(ds);
  }
  let stamp = dateStr(d) + " · ",
    state = [...new Set(list.map(stateOf))]
      .sort((a, b) => b.length - a.length)
      .find((n) => q.includes(" " + clean(n) + " ")),
    type = Object.keys(colors).find((t) =>
      q.includes(" " + t.toLowerCase() + " "),
    );
  if (state) list = list.filter((k) => stateOf(k) === state);
  if (type) list = list.filter((k) => typeOf(k) === type);
  let names = list.filter((k) => {
    let n = clean(k.split("|")[1]).replace(
      / (hps|stps|tps|stpp|tpp|ccpp|nps|gt)$/,
      "",
    );
    return n.length > 2 && q.includes(" " + n + " ");
  });
  if (names.length) list = names;
  if (
    !names.length &&
    !state &&
    !type &&
    !/india|national|all |which|total|top |states|stations|plants|highest|lowest|coal|outage|grid/.test(
      q,
    )
  )
    return "Please use the station name shown in search, or specify India for a national total.";
  if (
    /price|tariff|forecast|predict|emission|solar|wind|why |cost|revenue/.test(
      q,
    )
  )
    return "That is outside this generation report. Try a suggested question.";
  const limit = Math.min(20, +(q.match(/top (\d+)/)?.[1] || 5)),
    byState = / states? /.test(q) && !state,
    ranked =
      /highest|lowest|least|most|top |largest|which|rank|compare|list/.test(q);
  let metric = /coal/.test(q)
    ? 2
    : /outage|offline/.test(q)
      ? 4
      : /utili[sz]/.test(q)
        ? 6
        : /capacity/.test(q)
          ? 0
          : 1;
  let unit = [" MW", " GWh", " days", "", " MW", "", "%"][metric],
    value = (k) =>
      metric === 6 ? (100 * ds[k][1]) / (ds[k][0] * 0.024) : ds[k][metric];
  if (
    !names.length &&
    !state &&
    !type &&
    !/india|national|total|stations?|plants?|states?|outage|coal|generat|output|capacity|utilis|utiliz|power/.test(
      q,
    )
  )
    return "Try one of the suggested questions or use the station name from the report.";
  if (/last|trend|month|week/.test(q) && !/coal/.test(q)) {
    let count = Math.min(
        31,
        +(q.match(/(\d+) days/)?.[1] || (/week/.test(q) ? 7 : 30)),
      ),
      period = dates.filter(
        (t) => t <= d && new Date(d) - new Date(t) < 86400000 * count,
      );
    if (metric !== 1) return "Trends currently cover generation only.";
    let vals = [];
    for (let t of period) {
      db[t] ??= await (await fetch("data/" + t + ".json")).json();
      let a = db[t].stations,
        ks = Object.keys(a).filter(
          (k) =>
            (!state || stateOf(k) === state) &&
            (!type || typeOf(k) === type) &&
            (!names.length || names.includes(k)),
        );
      if (ks.length) vals.push(sum(ks, 1, a));
    }
    return (
      stamp +
      (names.length
        ? names.map((k) => k.split("|")[1]).join(", ")
        : state || type || "Covered stations") +
      " · " +
      vals.length +
      " of " +
      count +
      " days available. Average " +
      num(vals.reduce((a, b) => a + b, 0) / vals.length) +
      " GWh per day. Range " +
      num(Math.min(...vals)) +
      "–" +
      num(Math.max(...vals)) +
      " GWh."
    );
  }
  if (metric === 2) {
    q = q.replace("below five", "below 5");
    let m = q.match(
        /(?:under|less than|below|fewer than) (\d+|five|ten|three|seven)/,
      ),
      n = m
        ? Number(m[1]) || { five: 5, ten: 10, three: 3, seven: 7 }[m[1]]
        : Infinity;
    list = list.filter((k) => value(k) != null && value(k) < n);
    list = sorted(list, (k) => -value(k));
  }
  if (/zero|no generation/.test(q)) list = list.filter((k) => ds[k][1] === 0);
  if (!list.length) return stamp + "No matching reported values.";
  let drops = /drop|fall|declin|decreas/.test(q);
  if (drops && !old) return stamp + "Prior day unavailable.";
  let vals = Object.fromEntries(list.map((k) => [k, value(k)]));
  if (byState && metric !== 2) {
    vals = {};
    for (let k of list) {
      let s = stateOf(k);
      vals[s] = (vals[s] || 0) + (metric === 6 ? ds[k][1] : value(k));
    }
    if (metric === 6)
      for (let s in vals)
        vals[s] /=
          sum(
            list.filter((k) => stateOf(k) === s),
            0,
            ds,
          ) * 0.00024;
  }
  if (drops) {
    if (metric !== 1)
      return "Day-on-day declines are available for generation.";
    let base = byState
      ? grouped(
          Object.keys(old).filter((k) => !type || typeOf(k) === type),
          old,
        )
      : Object.fromEntries(Object.keys(old).map((k) => [k, old[k][1]]));
    for (let k in vals) {
      vals[k] = base[k] - vals[k];
      if (!(vals[k] > 0)) delete vals[k];
    }
  }
  if (
    ranked ||
    names.length ||
    byState ||
    metric === 2 ||
    drops ||
    /zero/.test(q)
  ) {
    let ordered = sorted(Object.keys(vals), (k) =>
      (metric === 2 && !/highest|most/.test(q)) || /lowest|least/.test(q)
        ? -vals[k]
        : vals[k],
    );
    return (
      stamp +
      ordered.length +
      " matches. " +
      ordered
        .slice(0, limit)
        .map(
          (k) =>
            (k.split("|")[1] || k) +
            " " +
            (drops ? "down " : "") +
            num(vals[k]) +
            unit,
        )
        .join(" · ")
    );
  }
  return (
    stamp +
    (state || "India") +
    " · " +
    (type || "all types") +
    " · " +
    list.length +
    " stations · " +
    (metric === 6
      ? perc(sum(list, 1, ds), sum(list, 0, ds) * 0.024)
      : num(sum(list, metric, ds)) + unit)
  );
}
function component(s) {
  popup(
    s,
    "<p>" +
      ({
        "Cooling towers":
          "Cooling towers release excess heat from the circulating water. The visible plume represents water vapour.",
        "Boiler house": "Heat converts water to steam that drives the turbine.",
        "Turbine hall":
          "Turbines drive electrical generators. Where unit figures exist, green roof lights mean positive reported generation and red means zero.",
        Dam: "Water passing through turbines generates electricity.",
      }[s] || "") +
      "</p>" +
      chip("See reported units", "ambience()") +
      chip("Station details", "details()"),
  );
}
async function weatherNow() {
  let [lon, lat] = points[key],
    target = document.getElementById("weather");
  target.textContent = "Checking current conditions…";
  try {
    let url =
      "https://api.open-meteo.com/v1/forecast?latitude=" +
      lat.toFixed(2) +
      "&longitude=" +
      lon.toFixed(2) +
      "&current=temperature_2m,weather_code,is_day&timezone=Asia%2FKolkata";
    let { current: w } = await (
      await fetch(url, { signal: AbortSignal.timeout(9000) })
    ).json();
    if (!target.isConnected) return;
    let c = w.weather_code;
    scene.className =
      (c >= 51 && c <= 67) || (c >= 80 && c <= 82) || c >= 95
        ? "rain"
        : c === 45 || c === 48
          ? "fog"
          : !w.is_day
            ? "night"
            : c > 1
              ? "fog"
              : "";
    draw();
    target.innerHTML =
      '<a target="_blank" href="https://open-meteo.com/">Open-Meteo</a> · ' +
      Number(w.temperature_2m) +
      " °C · " +
      esc(w.time) +
      " IST · Current model estimate";
  } catch {
    target.textContent = "Weather unavailable. Scene controls still work.";
  }
}
