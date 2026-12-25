const ctx = scene.getContext("2d"),
  pi = Math.PI,
  tau = pi * 2;
let horizon,
  angle = 0.52,
  tilt = 0.46,
  scale = 1,
  topMode = false,
  motion = !matchMedia("(prefers-reduced-motion: reduce)").matches,
  seed = 12,
  W,
  H,
  S,
  X,
  Y,
  A,
  B,
  C,
  D,
  objs = [],
  clouds = [],
  pins = [],
  clock = 0,
  last = 0,
  dirty = true,
  frame = document.createElement("canvas"),
  g;
function rand() {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
}
function proj(x, z, h = 0) {
  return [X + (x * A - z * B) * S, Y + ((x * B + z * A) * C - h * D) * S];
}
function poly(p, c, stroke, w = 1) {
  g.beginPath();
  p.forEach((v) => g.lineTo(...v));
  if (c) {
    g.closePath();
    g.fillStyle = c;
    g.fill();
  }
  if (stroke) {
    g.strokeStyle = stroke;
    g.lineWidth = w;
    g.stroke();
  }
}
function oval(x, y, w, h, c) {
  g.beginPath();
  g.ellipse(x, y, Math.abs(w), Math.abs(h), 0, 0, tau);
  g.fillStyle = c;
  g.fill();
}
function line(points, c, w) {
  poly(
    points.map((v) => proj(...v)),
    null,
    c,
    w * S,
  );
}
function rect(x, z, w, d, c, h = 0) {
  poly(
    [
      proj(x - w / 2, z - d / 2, h),
      proj(x + w / 2, z - d / 2, h),
      proj(x + w / 2, z + d / 2, h),
      proj(x - w / 2, z + d / 2, h),
    ],
    c,
  );
}
function obj(x, z, fn) {
  objs.push({ x, z, fn });
}
function box(x, z, w, d, h, colors, b = 0) {
  let [roof, side, end] = colors,
    i = B > 0 ? 1 : -1,
    j = A > 0 ? 1 : -1,
    a = x + (i * w) / 2,
    f = z + (j * d) / 2;
  function face(x1, z1, x2, z2, c) {
    poly(
      [proj(x1, z1, b), proj(x2, z2, b), proj(x2, z2, h), proj(x1, z1, h)],
      c,
    );
  }
  face(a, z - d / 2, a, z + d / 2, end);
  face(x - w / 2, f, x + w / 2, f, side);
  rect(x, z, w, d, roof, h);
}
let steel = ["#f5f3e9", "#b2c3c5", "#788f9a"],
  navy = ["#7d9eb3", "#416582", "#304a62"],
  rust = ["#ff9853", "#dd572b", "#a94222"];
function building(x, z, w, d, h, col = steel, trim = navy) {
  obj(x, z, () => {
    box(x, z, w, d, h, col);
    box(x, z, w + 1, d + 1, h * 0.83, trim, h * 0.7);
    box(x, z, w + 3, d + 3, h + 2, col, h);
    for (let i = -w / 2 + 5; i < w / 2; i += 7)
      line(
        [
          [x + i, z - d / 2, h + 2],
          [x + i, z + d / 2, h + 2],
        ],
        "#637e8f45",
        1,
      );
    for (let i = -w / 2 + 7; i < w / 2 - 4; i += 12)
      box(x + i, z, 6, d * 0.48, h + 4, steel, h + 2);
    for (let i = -w / 2 + 4; i < w / 2 - 2; i += 7)
      line(
        [
          [x + i, z + (Math.sign(A) * d) / 2, 3],
          [x + i, z + (Math.sign(A) * d) / 2, h * 0.67],
        ],
        "#21384242",
        1.5,
      );
  });
}
function vessel(x, z, rings, open = false) {
  let [u, v] = proj(x, z);
  for (let i = 1; i < rings.length; i++) {
    let [h, r, color] = rings[i],
      [ph, pr] = rings[i - 1],
      y = v - h * S * D,
      py = v - ph * S * D;
    let grad = g.createLinearGradient(u - r * S, 0, u + r * S, 0);
    let colors =
      color === "red"
        ? ["#af3723", "#f66840", "#dc482c", "#992f26"]
        : color === "dark"
          ? ["#617074", "#8a9998", "#455568", "#293e50"]
          : ["#bfc8c9", "#fffbee", "#dadad2", "#86949d"];
    colors.forEach((c, j) => grad.addColorStop([0, 0.28, 0.62, 1][j], c));
    g.beginPath();
    g.ellipse(u, py, pr * S, pr * S * C, 0, 0, pi);
    g.ellipse(u, y, r * S, r * S * C, 0, pi, 0, true);
    g.closePath();
    g.fillStyle = grad;
    g.fill();
    oval(u, y, r * S, r * S * C, grad);
    if (i === rings.length - 1 && open) {
      oval(u, y, r * S, r * S * C, "#f7f1e0");
      oval(u, y, r * S * 0.91, r * S * C * 0.91, "#56606a");
      oval(u, y, r * S * 0.78, r * S * C * 0.78, "#374653");
    }
  }
}
function tower(x, z) {
  obj(x, z, () => {
    let rings = [
      [0, 51],
      [11, 49, "dark"],
    ];
    for (let i = 0; i <= 18; i++)
      rings.push([12 + i * 7, 31 + 18 * ((i - 13) / 13) ** 2]);
    rings.push([141, 35, "dark"], [144, 35]);
    vessel(x, z, rings, true);
    if (C < 0.9)
      for (let j = -6; j <= 6; j++) {
        let a = j * 0.23;
        line(
          [
            [
              x + Math.sin(a) * 50 * A + Math.cos(a) * 50 * B,
              z - Math.sin(a) * 50 * B + Math.cos(a) * 50 * A,
              0,
            ],
            [
              x + Math.sin(a + 0.09) * 49 * A + Math.cos(a + 0.09) * 49 * B,
              z - Math.sin(a + 0.09) * 49 * B + Math.cos(a + 0.09) * 49 * A,
              12,
            ],
          ],
          "#e2e3da",
          2,
        );
      }
  });
  clouds.push([x, z, 144, 29]);
}
function stack(x, z) {
  obj(x, z, () => {
    let rings = [
      [0, 16],
      [35, 14, "dark"],
      [110, 10],
    ];
    for (let i = 1; i <= 7; i++)
      rings.push([110 + i * 17, 10 - i * 0.39, i % 2 ? "red" : "white"]);
    vessel(x, z, rings, true);
    for (let h of [70, 110, 177, 221]) {
      let [u, v] = proj(x, z, h);
      g.beginPath();
      g.ellipse(u, v, (16 - h * 0.032) * S, (16 - h * 0.032) * C * S, 0, 0, pi);
      g.lineWidth = 2 * S;
      g.strokeStyle = "#4d5962";
      g.stroke();
    }
  });
}
function pylon(x, z, h) {
  obj(x, z, () => {
    let c = "#3c535a";
    for (let i of [-1, 1]) {
      let a = x + i * 15;
      line(
        [
          [a, z, 0],
          [x + i * 4, z, h * 0.7],
          [x, z, h],
        ],
        c,
        2,
      );
      for (let k = 0; k < 6; k++)
        line(
          [
            [x + i * (15 - 1.8 * k), z, k * h * 0.115],
            [x - i * (13.2 - 1.8 * k), z, (k + 1) * h * 0.115],
          ],
          c,
          1.1,
        );
      for (let k of [0.7, 0.84, 0.97])
        line(
          [
            [x, z, h * k - 7],
            [x + i * 23, z, h * k],
            [x, z, h * k],
            [x + i * 23, z, h * k],
            [x + i * 23, z, h * k - 5],
          ],
          c,
          1.6,
        );
    }
  });
}
function build() {
  usage = Math.min(1, output / (cap * 0.024) || 0);
  coalHeight = Math.min(35, (db[day].stations[key][2] ?? 0) * 2);
  seed = 23;
  objs = [];
  pins = [];
  clouds = [];
  for (let i = 0; i < 3300; i++) {
    let x = rand() * 2200 - 1100,
      z = rand() * 1700 - 1000;
    if (
      (Math.abs(x) < 331 && Math.abs(z) < 212) ||
      Math.abs(z - 275 - 38 * Math.sin(x / 147)) < 88 ||
      Math.abs(x - 122) < 25 ||
      Math.abs(z - 62) < 17
    )
      continue;
    let h = 10 + rand() * 28,
      c = ["#35745a", "#5d914f", "#407e52", "#79a249", "#285f50", "#679c67"][
        i % 6
      ];
    obj(x, z, () => {
      let [u, v] = proj(x, z);
      if (
        (!topMode && v < horizon + H * 0.18) ||
        u < -20 ||
        u > W + 20 ||
        v < -30 ||
        v > H + 50
      )
        return;
      oval(u + h * S * 0.2, v, h * S * 0.44, h * S * C * 0.27, "#16483645");
      let t = v - h * S * D * 0.62,
        r = h * S * 0.36;
      oval(u, t, r, r * 1.1, c);
      oval(u - r * 0.19, t - r * 0.3, r * 0.77, r * 0.69, "#eaff9233");
    });
  }
  if (fuel === "Thermal" || fuel === "Nuclear") {
    tower(-227, -91);
    tower(-111, -91);
    pins.push([-178, -90, 155, "Cooling towers"]);
    if (fuel === "Thermal") {
      stack(22, -143);
      stack(119, -143);
      for (let i = 0; i < 3; i++)
        building(2 + i * 75, -65, 68, 69, 96, steel, rust);
      pins.push([153, -65, 102, "Boiler house"]);
      if (coalHeight)
        for (let i = 0; i < 3; i++) {
          let x = -248 + i * 62;
          obj(x, 133, () => {
            let p = [];
            for (let j = 0; j < 10; j++)
              p.push(
                proj(
                  x + 27 * Math.cos((j * tau) / 10),
                  133 + 40 * Math.sin((j * tau) / 10),
                ),
              );
            for (let j = 0; j < 10; j++)
              poly(
                [p[j], p[(j + 1) % 10], proj(x, 133, coalHeight)],
                ["#36424b", "#4a5358", "#273945"][j % 3],
              );
          });
        }
    } else
      for (let x of [36, 154])
        obj(x, -84, () =>
          vessel(x, -84, [
            [0, 48],
            [72, 48],
            [88, 45],
            [101, 37],
            [111, 25],
            [117, 9],
            [118, 1],
          ]),
        );
  } else if (fuel === "Hydro") {
    for (let j = -5; j <= 5; j++) {
      let x = j * 44;
      obj(x, -90, () => {
        box(x, -90, 43, 70, 68, steel);
        box(x, -90, 32, 72, 59, navy, 4);
        box(x, -90, 46, 76, 73, steel, 68);
      });
    }
    pins.push([0, -90, 74, "Dam"]);
  } else {
    for (let x of [-190, -60, 70, 200]) {
      building(x, -84, 95, 88, 54, steel, rust);
      stack(x, -152);
    }
  }
  building(65, 12, 248, 64, 52, navy, steel);
  building(-184, 9, 138, 70, 35, steel, navy);
  building(251, -46, 62, 130, 36, steel, rust);
  building(226, 139, 115, 58, 23, steel, navy);
  pins.push([52, 21, 56, "Turbine hall"]);
  for (let x of [-58, -10, 38, 86, 134])
    for (let z of [102, 149])
      obj(x, z, () => {
        box(x, z, 32, 24, 14, navy);
        for (let dx of [-11, 0, 11])
          vessel(x + dx, z, [
            [14, 3],
            [27, 2, "dark"],
            [29, 3],
          ]);
      });
  for (let x of [-308, -75, 158, 384, 610]) pylon(x, 196, 94);
  resetView();
}
function land() {
  seed = 87;
  let gr = g.createLinearGradient(0, 0, 0, H * 0.38);
  gr.addColorStop(0, "#95cce9");
  gr.addColorStop(0.65, "#fff5d9");
  gr.addColorStop(1, "#a0bd7c");
  g.fillStyle = gr;
  g.fillRect(0, 0, W, H);
  horizon = topMode ? -H : Math.min(H * 0.12, Y - 490 * S * C);
  for (let j = 0; j < 6; j++) {
    let path = [[0, H]];
    for (let x = 0; x < W + 12; x += 9) {
      let t = (x / W) * 12 + angle + j * 2;
      path.push([
        x,
        horizon +
          H *
            (0.06 * j -
              0.09 +
              0.042 * Math.sin(t) +
              0.018 * Math.cos(2.4 * t) +
              rand() * 0.013),
      ]);
    }
    poly(
      [...path, [W, H]],
      ["#adcbd0", "#93b8b9", "#80aba5", "#719c86", "#77a467", "#92b96c"][j],
    );
  }
  for (let i = 0; i < 450; i++) {
    let x = rand() * 2100 - 1050,
      z = rand() * 1600 - 800;
    if (x * B + z * A > -440 && (topMode || proj(x, z)[1] > horizon + H * 0.19))
      rect(
        x,
        z,
        50 + rand() * 80,
        60,
        ["#91ae5555", "#c8ce6d66", "#558d5144"][i % 3],
      );
  }
  let path = [];
  for (let x = -2000; x <= 2000; x += 30)
    path.push([x, 275 + 38 * Math.sin(x / 147)]);
  g.lineJoin = "round";
  line(path, "#e1cf9a", 165);
  line(path, "#83d6cf", 149);
  line(path, "#47b5c1", 136);
  line(path, "#369fbb", 95);
  for (let i = 0; i < 260; i++) {
    let x = rand() * 1850 - 925,
      z = 275 + 38 * Math.sin(x / 147) + rand() * 126 - 63;
    line(
      [
        [x, z],
        [x + rand() * 24, z],
      ],
      "#dcffff70",
      1.4,
    );
  }
  if (fuel === "Hydro") rect(0, -228, 520, 210, "#4bb6c7");
  rect(0, 0, 652, 405, "#e5ddc5");
  rect(0, 0, 643, 398, "#a6b0a8");
  for (let x of [-291, -77, 207, 301]) rect(x, 0, 13, 390, "#647578");
  for (let z of [-180, -27, 62, 184]) {
    rect(0, z, z === 62 ? 2700 : 623, 14, "#69777a");
    for (let i = -600; i < 600; i += 18) rect(i, z, 10, 0.8, "#fcf6df");
  }
  rect(0, 126, 290, 96, "#839690");
  rect(-184, 124, 167, 89, "#747d77");
  for (let i = 0; i < 5; i++) {
    rect(257, 90 + i * 17, 69, 5, "#e0e1da");
  }
  for (let x of [-227, -111, 22, 119, 62, 152, -179]) {
    let [u, v] = proj(x + 27, -76);
    oval(u, v, 75 * S, 41 * S * C, "#233d4a38");
  }
  objs.sort((a, b) => (a.x - b.x) * B + (a.z - b.z) * A).forEach((o) => o.fn());
  for (let x of [-308, -75, 158, 384])
    for (let i of [-1, 1])
      for (let k of [0.7, 0.97]) {
        let p = [];
        for (let j = 0; j <= 20; j++)
          p.push([
            x + i * 23 + (j * (x < 0 ? 233 : 226)) / 20,
            196,
            94 * k - 5 - Math.sin((j * pi) / 20) * 19,
          ]);
        line(p, "#263c46b0", 0.95);
      }
  let mist = g.createLinearGradient(0, 0, 0, H * 0.57);
  mist.addColorStop(0, topMode ? "#fff0" : "#ecf9ff80");
  mist.addColorStop(1, "#ffffff00");
  g.fillStyle = mist;
  g.fillRect(0, 0, W, H);
}
let usage = 0,
  coalHeight = 0;
function draw() {
  dirty = true;
}
function render(t) {
  requestAnimationFrame(render);
  if (overview || !key || cap == null) return;
  if (!dirty && (!motion || t - last < 40)) return;
  if (motion) clock += Math.min(70, t - last);
  last = t;
  if (dirty) {
    let m = innerWidth <= 800,
      r = Math.min(devicePixelRatio, 2);
    W = scene.clientWidth;
    H = scene.clientHeight;
    scene.width = frame.width = W * r;
    scene.height = frame.height = H * r;
    X = m ? W * 0.5 : W / 2 + 165;
    Y = H * (m ? 0.52 : 0.59);
    S = Math.min((W - (m ? 14 : 380)) / 790, H / (topMode ? 680 : 625)) * scale;
    A = Math.cos(angle);
    B = Math.sin(angle);
    C = Math.sin(tilt);
    D = Math.cos(tilt);
    g = frame.getContext("2d");
    g.scale(r, r);
    land();
    tags.innerHTML = topMode
      ? ""
      : pins
          .map(([x, z, h, n]) => {
            let [u, v] = proj(x, z, h);
            return u < 423 || u > W - 106 || v < 100 || v > H - 70
              ? ""
              : '<button class="tag" onclick="component(this.textContent)" style="left:' +
                  u +
                  "px;top:" +
                  (v + scene.offsetTop - 34) +
                  'px">' +
                  n +
                  "</button>";
          })
          .join("");
    dirty = false;
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.drawImage(frame, 0, 0);
  ctx.scale(scene.width / W, scene.height / H);
  g = ctx;
  if (scene.classList.contains("rain")) {
    for (let j = 0; j < 150; j++) {
      let x = (j * 137) % W,
        y = (j * 51 + clock * 0.43) % H;
      poly(
        [
          [x, y],
          [x - 5, y + 14],
        ],
        null,
        "#d9f4ff88",
        1,
      );
    }
  }
  if (units.length && S > 0.3)
    units.forEach(([id, m, v], i) => {
      let [u, y] = proj(-49 + (228 * (i + 0.5)) / units.length, 12, 59);
      oval(u, y, 5 * S, 5 * S, "#173443");
      oval(u, y, 3.5 * S, 3.5 * S, v > 0 ? "#74ffb4" : "#ff745d");
    });
  if (output > 0) {
    for (let j = 0; j < 4; j++) {
      let [x, y] = proj(
        -308 + ((clock * (0.04 + usage * 0.13) + j * 230) % 918),
        196,
        61,
      );
      oval(x, y, 3 * S, 3 * S, "#fff4a0");
    }
  }
  if (output > 0 && !topMode)
    for (let [x, z, h, r] of clouds)
      for (let j = 0; j < 20; j++) {
        let a = ((clock * (0.35 + usage)) / 8500 + j * 0.05) % 1,
          [u, v] = proj(x, z, h),
          size = r * S * (0.5 + a * 1.1);
        u += S * (a * a * 97 + Math.sin(j * 8) * 13);
        v -= a * 134 * S;
        let gr = g.createRadialGradient(u, v, 0, u, v, size);
        gr.addColorStop(0, "rgba(255,255,255," + 0.4 * (1 - a) + ")");
        gr.addColorStop(1, "rgba(255,255,255,0)");
        oval(u, v, size, size, gr);
      }
}
function resetView() {
  angle = 0.52;
  scale = 1;
  setMode(false);
}
function setMode(b) {
  topMode = b;
  tilt = b ? pi / 2 : 0.46;
  pers.classList.toggle("active", !b);
  plan.classList.toggle("active", b);
  draw();
}
function zoom(k) {
  scale = Math.min(2.4, Math.max(0.65, scale * k));
  draw();
}
function toggleMotion() {
  motion = !motion;
  pauseBtn.innerHTML = icon(motion ? "pause" : "play");
  draw();
}
if (!motion) pauseBtn.innerHTML = icon("play");
let touches = new Map(),
  distance = () =>
    Math.hypot(
      ...["clientX", "clientY"].map(
        (k) => [...touches.values()][0][k] - [...touches.values()][1][k],
      ),
    );
scene.onpointerdown = (e) => {
  scene.setPointerCapture(e.pointerId);
  touches.set(e.pointerId, e);
};
scene.onpointermove = (e) => {
  let p = touches.get(e.pointerId);
  if (!p) return;
  let dist = touches.size === 2 && distance();
  touches.set(e.pointerId, e);
  if (dist) zoom(distance() / dist);
  else {
    angle += (e.clientX - p.clientX) * 0.007;
    if (!topMode)
      tilt = Math.max(
        0.33,
        Math.min(1.25, tilt + (e.clientY - p.clientY) * 0.006),
      );
    draw();
  }
};
scene.onpointerup = scene.onpointercancel = (e) => touches.delete(e.pointerId);
scene.onwheel = (e) => {
  e.preventDefault();
  zoom(Math.exp(-e.deltaY * 0.001));
};
onresize = draw;
