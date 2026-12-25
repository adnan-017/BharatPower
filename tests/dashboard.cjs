// Exercise the presentation functions against the same JSON as the browser.
const fs = require("node:fs"),
  vm = require("node:vm"),
  assert = require("node:assert/strict");
const getText = (file) => fs.readFileSync("dist/" + file, "utf8");
const read = (file) => JSON.parse(getText(file));
const dates = read("data/dates.json"),
  db = Object.fromEntries(dates.map((d) => [d, read("data/" + d + ".json")]));
const summary = {},
  feature = {},
  modal = {};
const stub = {
  clearInterval, playback: {},
  feature,
  summary,
  modal, query: { value: "", focus() {} }, stateFilter: {}, typeFilter: { value: "" }, count: {}, results: {},
  document: { getElementById: () => feature, querySelectorAll: () => [] },
  scrub: {},
  world: {},
  assert,
  archive: db,
  days: dates,
  stopPlay: () => {},
  console,
};
vm.createContext(stub);
for (const f of ["ui", "insights", "dashboard", "atlas"]) {
  const src = getText(f + ".js");
  vm.runInContext(
    f === "atlas"
      ? src.split(
          'document.body.classList.add("overview");\nasync function init',
        )[0]
      : src,
    stub,
    { filename: f + ".js" },
  );
}
vm.runInContext(
  `
dates=days;db=archive
popup=(h,html)=>{modal.heading=h;modal.innerHTML=html}
for (day of dates) {
 keys=Object.keys(data())
 section=0;renderPanel()
 assert.equal((summary.innerHTML.match(/class="source"/g)||[]).length,5)
 assert.ok(summary.innerHTML.includes('Thermal') && summary.innerHTML.includes('Hydro'))
 assert.ok(feature.innerHTML.includes('Explore stations in 3D'))
 assert.ok(feature.innerHTML.includes(keys.length+' stations across India'))
 assert.equal(key,null)
 feature.onclick()
 assert.ok(modal.heading.includes('3D') && overview && key===null)
 assert.equal((results.innerHTML.match(/onclick="show/g)||[]).length,keys.length)
 assert.equal(stateFilter.value,'')
 for(section=1;section<4;section++){
   renderPanel()
   assert.ok(!/NaN|undefined|Infinity/.test(summary.innerHTML),day)
 }
 calendar()
 assert.ok(modal.innerHTML.includes('aria-label="'+dateStr(day)+'" aria-pressed="true"'))
}
assert.equal(stationSlug('Madhya Pradesh|VINDHYACHAL STPS|Thermal'),'madhya-pradesh-vindhyachal-stps-thermal')
console.log('Dashboard and calendar OK for '+dates.length+' reports.')
`,
  stub,
);
