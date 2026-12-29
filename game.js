// BAY DRIFT ｜夕凪市
// ゲーム本体の JavaScript。描画には同梱の Three.js を使用。
// HTML の末尾でこのコードが動く。単独の JS ファイルは閲覧・編集用。
// 読む順番の例：update → toggle → car → camera → hud
// 座標の単位はメートル。x は東西、y は高さ、z は南北。
const $ = (s) => document.getElementById(s),
  T = THREE,
  scene = new T.Scene(),
  cam = new T.PerspectiveCamera(65, 1, 0.075, 760),
  ren = new T.WebGLRenderer({
    canvas: $("world"),
    antialias: true,
    preserveDrawingBuffer: true,
    powerPreference: "high-performance",
  })
let seed = 745,
  r = () => (seed = (seed * 16807) % 2147483647) / 2147483647,
  pick = (a) => a[Math.floor(r() * a.length)],
  { sin, cos, abs, min, max, atan2, hypot, PI, round } = Math,
  cl = (x, a, b) => max(a, min(b, x)),
  V = T.Vector3
function resize() {
  ren.setPixelRatio(min(1.5, 1500 / innerWidth))
  ren.setSize(innerWidth, innerHeight, false)
  cam.aspect = innerWidth / innerHeight
  cam.updateProjectionMatrix()
}
onresize = resize
resize()
let hemi = new T.HemisphereLight(0xffe4ff, 0x998bbc, 1.85),
  sun = new T.DirectionalLight(0xffcea1, 2.2)
sun.position.set(50, 55, -95)
scene.add(hemi, sun)
scene.fog = new T.FogExp2(0xeea398, 0.0068)
let sky = new T.Mesh(
  new T.SphereGeometry(610, 32, 20),
  new T.ShaderMaterial({
    side: T.BackSide,
    depthWrite: false,
    uniforms: { night: { value: 0 } },
    vertexShader:
      "varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader: `varying vec3 v;uniform float night;
void main(){vec3 d=normalize(v);float h=max(0.,d.y);float u=distance(d,normalize(vec3(.28,.17,-1.)));
vec3 a=mix(vec3(1.,.6,.32),vec3(.97,.32,.45),smoothstep(.0,.25,h));a=mix(a,vec3(.18,.21,.6),smoothstep(.17,.57,h));a+=vec3(.4,.34,.14)*exp(-u*6.);
a=mix(a,vec3(1.,.97,.69),1.-smoothstep(.084,.086,u));vec3 n=mix(vec3(.35,.16,.4),vec3(.03,.04,.16),smoothstep(0.,.38,h));if(u<.045)n=vec3(.8,.95,1.);gl_FragColor=vec4(mix(a,n,night),1.);}`,
  }),
)
scene.add(sky)
// B(x, y, z, 幅, 高さ, 奥行き, 色) で動かない物体をまとめて配置。
const cube = new T.BoxGeometry(),
  temp = new T.Object3D(),
  pool = [[], []],
  mats = {},
  walls = [],
  parks = [],
  cars = [],
  traffic = [],
  cops = [],
  lamps = []
function box(g, x, y, z, w, h, d, k, lit = 0, rz = 0, ry = 0, rx = 0) {
  if (!g) {
    temp.position.set(x, y, z)
    temp.rotation.set(rx, ry, rz)
    temp.scale.set(w, h, d)
    temp.updateMatrix()
    pool[lit].push([temp.matrix.clone(), k])
    return
  }
  let id = k + "_" + lit,
    m = (mats[id] ??= lit
      ? new T.MeshBasicMaterial({ color: k })
      : new T.MeshLambertMaterial({ color: k })),
    o = new T.Mesh(cube, m)
  o.position.set(x, y, z)
  o.rotation.set(rx, ry, rz)
  o.scale.set(w, h, d)
  g.add(o)
  return o
}
const B = (...p) => box(null, ...p),
  group = () => {
    let g = new T.Group()
    scene.add(g)
    return g
  }
function sign(x, y, z, w, h, s, b, k, rot = 0) {
  let a = document.createElement("canvas")
  a.width = 512
  a.height = 128
  let ctx = a.getContext("2d")
  ctx.fillStyle = b
  ctx.fillRect(0, 0, 512, 128)
  ctx.font = "italic 900 81px sans-serif"
  ctx.textAlign = "center"
  ctx.fillStyle = k
  ctx.fillText(s, 256, 95, 485)
  let tex = new T.CanvasTexture(a)
  tex.colorSpace = T.SRGBColorSpace
  let o = new T.Mesh(
    new T.PlaneGeometry(w, h),
    new T.MeshBasicMaterial({ map: tex }),
  )
  o.position.set(x, y, z)
  o.rotation.y = rot
  scene.add(o)
}
// 道路を 48m 間隔で並べる。road は最寄りの道路の中心を返す。
const S = 48,
  L = 144,
  road = (v) => cl(round(v / S) * S, -L, L),
  off = (v) => abs(road(v) - v)
B(0, -1.2, 0, 1600, 1, 1600, 0x236690)
B(0, -0.43, 0, 320, 0.82, 320, 0x454359)
for (let i = 0; i < 700; i++) {
  let x = r() * 720 - 360,
    z = r() * 720 - 360
  if (max(abs(x), abs(z)) > 160)
    B(
      x,
      -0.68,
      z,
      1 + r() * 8,
      0.04,
      0.15,
      pick([0x83ceef, 0xffb196, 0x549fc4]),
      1,
    )
}
function palm(x, z) {
  let h = 4 + r() * 3
  B(x, h / 2, z, 0.29, h, 0.29, 0x674151)
  for (let j = 0; j < 8; j++) {
    let a = (j * PI) / 4
    B(
      x + 1.3 * sin(a),
      h + 0.32,
      z + 1.3 * cos(a),
      0.69,
      0.19,
      2.9,
      j % 2 ? 0x19645c : 0x275065,
      0,
      0,
      a,
      -0.23,
    )
    B(
      x + 3 * sin(a),
      h + 0.08,
      z + 3 * cos(a),
      0.46,
      0.16,
      1.35,
      0x184954,
      0,
      0,
      a,
      0.85,
    )
  }
}
for (let i = -L; i <= L; i += S) {
  for (let j = -150; j < 151; j += 6)
    if (off(j) > 7)
      for (let q of [-1, 1]) {
        B(i + q * 0.12, 0.012, j, 0.095, 0.014, 3.2, 0xffc579, 1)
        B(j, 0.013, i + q * 0.12, 3.2, 0.014, 0.095, 0xffc579, 1)
      }
  for (let j = -L; j <= L; j += S)
    for (let q of [-1, 1])
      for (let a = -5; a <= 5; a += 1.25) {
        B(i + a, 0.016, j + q * 6.8, 0.61, 0.02, 1.5, 0xccc1c3)
        B(i + q * 6.8, 0.016, j + a, 1.5, 0.02, 0.61, 0xccc1c3)
      }
  for (let q of [-1, 1]) {
    B(q * 156, 0.04, i, 8, 0.17, 48, 0xb49497)
    B(i, 0.04, q * 156, 48, 0.17, 8, 0xb49497)
    palm(q * 155, i)
    palm(i, q * 155)
    B(q * 159, 0.53, i, 0.24, 0.93, 48, 0x363246)
    B(i, 0.53, q * 159, 48, 0.93, 0.24, 0x363246)
  }
}
let names = [
  "港  MARKET",
  "SUM FM",
  "夕凪駅",
  "ARCADE",
  "HOTEL 77",
  "東通り",
  "BAY CLUB",
  "SODA",
  "KAI  江",
  "深夜食堂",
  "REI MOTORS",
]
// ビルの本体、窓、屋上、ネオン看板を順に作る。
function tower(x, z, w, d, h) {
  let col = pick([0x525378, 0x7b6178, 0x465174, 0x955e69, 0x536b86, 0x47496a]),
    neon = pick([0xff587e, 0x65e9ff, 0xffb254, 0xb69cff])
  walls.push([x, z, w / 2, d / 2, h])
  B(x, h / 2, z, w, h, d, col)
  B(x, h, z, w + 0.4, 0.46, d + 0.4, 0x37354d)
  B(x, h + 0.84, z, w * 0.4, 1.5, d * 0.4, 0x585772)
  for (let y = 2; y < h - 1; y += 3.3) {
    B(x, y, z, w + 0.1, 1.65, d + 0.1, 0x212d4b)
    for (let q of [-1, 1])
      for (let a = -2; a <= 2; a++) {
        let k = pick([0xffca8a, 0xff9974, 0x72c6e8, 0xf9a9ce])
        if (r() < 0.42)
          B(
            x + a * w * 0.18,
            y,
            z + q * (d / 2 + 0.07),
            w * 0.14,
            1.27,
            0.05,
            k,
            1,
          )
        if (r() < 0.34)
          B(
            x + q * (w / 2 + 0.07),
            y,
            z + a * d * 0.18,
            0.05,
            1.27,
            d * 0.14,
            k,
            1,
          )
      }
  }
  B(x, 3.35, z, w + 0.54, 0.2, d + 0.54, neon, 1)
  if (r() < 0.56)
    sign(
      x,
      4.6,
      z + d / 2 + 0.16,
      w * 0.87,
      2.2,
      pick(names),
      "#241d43",
      pick(["#ff937d", "#71ffeb", "#ff77c9"]),
    )
  if (r() < 0.35)
    sign(
      x - w / 2 - 0.16,
      4.7,
      z,
      d * 0.9,
      2.2,
      pick(names),
      "#262340",
      "#feefad",
      -PI / 2,
    )
}
for (let i = -120; i <= 120; i += 48)
  for (let j = -120; j <= 120; j += 48) {
    let park =
      (i == 24 && j == 72) || (i == -72 && j == -24) || (i == 120 && j == -120)
    B(i, 0.03, j, 32, 0.2, 32, park ? 0x327668 : 0x948393)
    for (let q of [-1, 1])
      for (let p of [-1, 1]) {
        let x = i + q * 7,
          z = j + p * 7
        if (park) {
          palm(x, z)
          palm(x + 3, z - 4)
          B(x, 0.36, z + 3, 3, 0.48, 0.72, 0xc47a57)
        } else tower(x, z, 12, 12, 6 + Math.floor(r() ** 2 * 13) * 3.3)
        let a = i + q * 14.7,
          b = j + p * 14.7
        if (p == q) palm(a, b)
        else {
          B(a, 2.75, b, 0.13, 5.5, 0.13, 0x302945)
          B(a - q * 0.9, 5.45, b, 2, 0.15, 0.26, 0x33304a)
          B(a - q * 1.6, 5.34, b, 1, 0.13, 0.24, 0xffdba3, 1)
        }
      }
  }
for (let i = 0; i < 110; i++) {
  let a = i * 2.4,
    h = 15 + r() * 94
  B(sin(a) * 330, h / 2, cos(a) * 330, 13 + r() * 17, h, 20, 0x67517a)
}
for (let i = 0; i < 42; i++) {
  let a = (i * PI) / 21
  B(
    30 + cos(a) * 24,
    27 + sin(a) * 24,
    -164,
    3.7,
    0.35,
    0.4,
    0xff88b1,
    1,
    a + PI / 2,
  )
  if (i % 2 == 0) {
    B(30 + cos(a) * 12, 27 + sin(a) * 12, -164, 24, 0.18, 0.2, 0x91f4ff, 1, a)
    B(30 + cos(a) * 24, 26 + sin(a) * 24, -164, 2.4, 2, 1.9, 0xfa566b)
  }
}
for (let q of [-1, 1]) B(30 + q * 5, 13, -164, 1, 31, 1, 0x463357, 0, q * 0.37)
// 遠くの建物の窓を個別に描く負荷を減らすため、地区ごとにグループ化する。
for (let [id, all] of pool.entries()) {
  const sections = new Map()
  for (let pair of all) {
    let pos = pair[0].elements
    let key = round(pos[12] / 72) + "," + round(pos[14] / 72)
    if (!sections.has(key)) sections.set(key, [])
    sections.get(key).push(pair)
  }
  all.length = 0
  for (let list of sections.values()) {
    let mesh = new T.InstancedMesh(
      cube,
      id ? new T.MeshBasicMaterial() : new T.MeshLambertMaterial(),
      list.length,
    )
    list.forEach(([m, k], i) => {
      mesh.setMatrixAt(i, m)
      mesh.setColorAt(i, new T.Color(k))
    })
    scene.add(mesh)
    list.length = 0
  }
}
// 車種ごとの最高速度（m/s）、加速度、旋回のしやすさ
const specs = [
  ["KITE GT", 34, 13, 1.65],
  ["MINI VAN", 22, 9, 2.1],
  ["RAY RS", 40, 15, 1.46],
  ["PATROL", 28, 11, 1.8],
]
// パーツを色付きの直方体で組み立て、動かすときは車体を丸ごと移動する。
function car(x, z, a, type, k) {
  let g = group(),
    van = type == 1,
    police = type == 3,
    h = van ? 1.66 : 1.29,
    black = 0x191927
  let part = (...p) => box(g, ...p)
  part(0, 0.57, 0, 2.02, 0.61, 4.26, k)
  part(0, 0.34, 0, 2.06, 0.17, 4.32, black)
  part(0, 0.76, -1.47, 1.95, 0.28, 1.31, k)
  part(
    0,
    (h + 0.83) / 2,
    van ? 0.31 : 0.1,
    1.78,
    h - 0.8,
    van ? 3.28 : 2.13,
    0x172640,
  )
  part(0, h, 0.12, 1.81, 0.12, van ? 3.07 : 1.98, k)
  for (let q of [-1, 1]) {
    part(0.9 * q, 1, 0.12, 0.074, (h - 0.8) * 1.36, 0.14, k)
    part(q * 1.03, 0.95, -0.7, 0.32, 0.12, 0.2, k)
    part(0.64 * q, 0.69, 2.14, 0.67, 0.16, 0.05, 0xff2245, 1)
    part(0.65 * q, 0.7, -2.14, 0.63, 0.16, 0.05, 0xfff4ab, 1)
    for (let p of [-1, 1]) {
      part(q * 0.94, 0.36, p * 1.38, 0.27, 0.72, 0.74, black)
      part(q * 1.085, 0.36, p * 1.38, 0.04, 0.41, 0.43, 0xa7a8bb)
    }
    if (!van && !police) part(0.65 * q, 0.99, 1.81, 0.09, 0.33, 0.15, black)
    if (police)
      lamps.push(
        part(
          q * 0.36,
          1.46,
          0,
          0.69,
          0.18,
          0.36,
          q > 0 ? 0xff163d : 0x318cff,
          1,
        ),
      )
  }
  if (!van && !police) part(0, 1.14, 1.81, 2.08, 0.09, 0.38, black)
  part(0, 0.54, 2.15, 0.49, 0.19, 0.04, 0xffeeb1, 1)
  part(0, 0.82, 2.14, 1.91, 0.06, 0.042, black)
  part(0, 0.055, 0, 2.2, 0.02, 4.42, 0x272439)
  g.position.set(x, 0, z)
  g.rotation.y = -a
  // 同じ材質のパーツをまとめ、描画回数を減らす
  for (let lit of [false, true]) {
    let parts = g.children.filter(
      (o) =>
        o.geometry === cube &&
        !!o.material.isMeshBasicMaterial === lit &&
        !lamps.includes(o),
    )
    let m = new T.InstancedMesh(
      cube,
      lit ? new T.MeshBasicMaterial() : new T.MeshLambertMaterial(),
      parts.length,
    )
    parts.forEach((o, i) => {
      o.updateMatrix()
      m.setMatrixAt(i, o.matrix)
      m.setColorAt(i, o.material.color)
      g.remove(o)
    })
    g.add(m)
  }
  return { g, x, z, a, type, v: 0, slip: 0 }
}
const colors = [0xffce53, 0x5ee3ca, 0xce355e, 0x7675ed, 0xe9dbe3, 0x2873c9]
cars.push(car(2.7, 113, 0, 0, 0xff4527))
for (let i = -144; i <= 144; i += 48)
  for (let j = -120; j <= 120; j += 48) {
    if (i || j != 120) cars.push(car(i + 6, j, 0, round(r() * 2), pick(colors)))
    if ((i + j) % 96 == 24)
      cars.push(car(j, i - 6, PI / 2, round(r() * 2), pick(colors)))
  }
for (let i = -144; i <= 144; i += 48)
  for (let q of [-1, 1]) {
    let o = car(
      i + 3 * q,
      r() * 275 - 138,
      q == 1 ? 0 : PI,
      round(r() * 2),
      pick(colors),
    )
    o.speed = 6 + r() * 5
    traffic.push(o)
    let f = car(
      r() * 270 - 135,
      i + 3 * q,
      (q * PI) / 2,
      round(r() * 2),
      pick(colors),
    )
    f.speed = 7 + r() * 6
    traffic.push(f)
  }
for (let i = 0; i < 3; i++) {
  let o = car(0, 0, 0, 3, 0xeeeeff)
  o.g.visible = false
  cops.push(o)
}
let player = group(),
  limbs = []
box(player, 0, 1.03, 0, 0.57, 0.71, 0.37, 0x177c88)
box(player, 0, 1.55, 0, 0.39, 0.41, 0.38, 0xcc825d)
box(player, 0, 1.72, 0, 0.42, 0.21, 0.42, 0x231929)
box(player, 0, 1.22, 0.18, 0.43, 0.25, 0.16, 0xffae42)
for (let q of [-1, 1]) {
  limbs.push(box(player, q * 0.145, 0.38, 0, 0.23, 0.76, 0.29, 0x1e233c))
  limbs.push(box(player, q * 0.36, 1, 0, 0.17, 0.64, 0.25, 0x16727a))
}
// 現在地、視点、車の状態。角度はラジアン。北が 0 で、東が π/2。
let x = 1,
  z = 117,
  a = 0,
  ride = null,
  yaw = 0,
  pitch = 0.18,
  view = 0,
  velY = 0,
  y = 0,
  keys = {},
  active = false,
  big = false,
  night = false,
  muted = false,
  t = 0,
  last = 0,
  boost = 100,
  heat = 0,
  stars = 0,
  hit = 0,
  note = 0,
  km = 0,
  drag = false,
  aim = 0,
  ac,
  osc,
  gain,
  zoom = 0
const delta = (b, a) => atan2(sin(b - a), cos(b - a)),
  D = (o) => hypot(x - o.x, z - o.z)
function say(s) {
  $("msg").textContent = s
  note = 3
}
function nearest() {
  let n = null
  for (let o of cars) if (D(o) < 4.9 && (!n || D(o) < D(n))) n = o
  return n
}
// 移動先が建物や外周の外に入るかを判定する
function blocked(u, v, w) {
  return (
    abs(u) > 158 - w ||
    abs(v) > 158 - w ||
    walls.some(([i, j, h, k]) => abs(i - u) < h + w && abs(j - v) < k + w)
  )
}
function toggle() {
  if (ride) {
    if (abs(ride.v) > 4) {
      say("ブレーキをかけてから降りよう")
      return
    }
    for (let q of [-1, 1]) {
      let u = x + q * 2 * cos(a),
        v = z + q * 2 * sin(a)
      if (!blocked(u, v, 0.35)) {
        x = u
        z = v
        ride.v = ride.slip = 0
        ride.g.rotation.set(0, -a, 0)
        ride = null
        player.visible = true
        yaw = a
        return
      }
    }
    say("左右に空きがありません")
  } else {
    ride = nearest()
    if (!ride) {
      say("地図の白い点は運転できる車")
      return
    }
    ride.wobble = 0
    x = ride.x
    z = ride.z
    a = yaw = ride.a
    y = velY = 0
    player.visible = false
    say(specs[ride.type][0] + "　／　乗車")
  }
}
function timeChange() {
  night = !night
  sky.material.uniforms.night.value = +night
  hemi.intensity = night ? 0.62 : 1.85
  sun.intensity = night ? 0.35 : 2.2
  scene.fog.color.set(night ? 0x342658 : 0xeea398)
}
// マウスをゲーム画面に固定。固定できない環境でも画面内で視点を動かせる。
const canvasAim = $("world")
let sensitivity = 1,
  precision = false,
  hadLock = false
function captureMouse() {
  if (
    document.pointerLockElement === canvasAim ||
    !canvasAim.requestPointerLock
  )
    return
  try {
    const result = canvasAim.requestPointerLock()
    result?.catch(() => {})
  } catch {}
}
document.addEventListener("pointerlockchange", () => {
  const locked = document.pointerLockElement === canvasAim
  if (locked && !active) document.exitPointerLock()
  if (!locked && hadLock && active) pause()
  hadLock = locked
})
document.addEventListener("pointerlockerror", () => {
  if (active) say("画面内でマウス照準　／　L で再固定")
})
function pause() {
  firing = false
  precision = false
  if (document.pointerLockElement === canvasAim) document.exitPointerLock()
  canvasAim.style.cursor = "default"
  active = false
  keys = {}
  drag = false
  $("menu").hidden = false
  $("hud").hidden = true
  $("start").textContent = "続ける　 ↗"
  if (gain) gain.gain.value = 0
}
$("start").onclick = () => {
  active = true
  canvasAim.style.cursor = "none"
  captureMouse()
  $("menu").hidden = true
  $("hud").hidden = false
  try {
    if (!ac) {
      ac = new AudioContext()
      osc = ac.createOscillator()
      osc.type = "triangle"
      gain = ac.createGain()
      gain.gain.value = 0
      osc.connect(gain)
      gain.connect(ac.destination)
      osc.start()
    }
    ac.resume()
  } catch {}
}
let resumeCode = false
$("source").onclose = () => {
  if (resumeCode) $("start").click()
}
onblur = () => {
  if (active) pause()
}
// 同時押し中も、離したキーだけを解除する。
window.addEventListener(
  "keyup",
  (e) => {
    delete keys[e.code]
  },
  true,
)
document.addEventListener("visibilitychange", () => {
  if (document.hidden && active) pause()
})
onkeydown = (e) => {
  if (e.repeat) return
  let k = e.code
  if ($("source").open) return
  if (k == "KeyC") {
    resumeCode = active
    if (active) pause()
    $("code").textContent = "ソースコードを読み込んでいます…"
    $("source").showModal()
    fetch("game.js").then((response) => {
      if (!response.ok) throw new Error("source unavailable")
      return response.text()
    }).then((source) => {
      $("code").textContent = source
    }).catch(() => {
      $("code").textContent = "game.js を直接開くとソースコードを確認できます。"
    })
    return
  }
  if (!active) {
    if (k == "Enter" || k == "KeyP") $("start").click()
    return
  }
  keys[k] = 1
  if (k === "KeyL") captureMouse()
  if (k === "Comma" || k === "Period") {
    sensitivity =
      cl(round(sensitivity * 10 + (k === "Comma" ? -1 : 1)), 2, 25) / 10
    say("マウス感度　" + round(sensitivity * 100) + " %")
  }
  if (k == "KeyE" && !stun) {
    firing = false
    toggle()
    drag = precision = false
    pitch = view ? 0.04 : 0.18
    pushX = pushZ = spin = 0
    attack = 0
  }
  if (!ride) {
    if (/^Digit[1-6]$/.test(k)) selectGun(Number(k.slice(-1)))
    if (k === "KeyF" && !attack) {
      selectGun(1)
      shoot()
    }
    if (k == "KeyJ") shoot()
    if (k == "KeyR" && gun) {
      loadGun()
      return
    }
  }
  if (k == "KeyP" || k == "Escape") pause()
  if (k == "KeyT") timeChange()
  if (k == "KeyM") big = !big
  if (k == "KeyN") {
    muted = !muted
    say(muted ? "消音" : "走行音 ON")
  }
  if (k == "KeyV") {
    view = 1 - view
    pitch = view ? 0.04 : 0.18
    aim = 0
    if (ride) yaw = a
  }
  if (k == "Space" && !ride && y == 0 && !stun) velY = 6
  if (k == "KeyR" || k == "KeyB") {
    x = road(x)
    z = road(z)
    a = yaw = 0
    if (ride) ride.v = ride.slip = ride.damage = 0
    pushX = pushZ = spin = 0
    say("交差点に復帰")
  }
}
onmousedown = (e) => {
  if (!active || e.target !== canvasAim) return
  if (e.button === 2) {
    drag = true
    precision = !ride
  } else if (!ride && e.button === 0) {
    firing = true
    shoot()
  }
}
canvasAim.oncontextmenu = (e) => e.preventDefault()
onmouseup = (e) => {
  if (e.button === 0) firing = false
  if (e.button === 2) drag = precision = false
}
onmousemove = (e) => {
  // 右ボタンを離したらその向きを保つ。左クリック単独では視点を動かさない。
  if (!active || !drag) return
  if (!(e.buttons & 2)) {
    drag = precision = false
    return
  }
  if (document.pointerLockElement !== canvasAim && e.target !== canvasAim)
    return
  const scale =
    0.003 * sensitivity * (precision && slot === 4 ? 0.25 : 1)
  yaw += e.movementX * scale
  pitch = cl(
    pitch + e.movementY * scale,
    view ? -1.42 : -0.85,
    view ? 1.42 : 1.12,
  )
  aim = 1
}
// 追跡車は道路の交差点を経由する。距離が開くと警戒が解ける。
function wanted() {
  if (hit > 0) return
  hit = 1.7
  heat = 13
  stars = min(3, stars + 1)
  say("接触事故！　追跡車から離れよう")
  for (let i = 0; i < stars; i++) {
    let p = cops[i]
    if (!p.g.visible) {
      p.x = road(x)
      p.z = road(z)
      if (D(p) < 28) p.z += p.z >= 0 ? -48 : 48
      p.x += i * 2
      p.g.visible = true
      p.target = null
    }
  }
}
function patrol(d) {
  if (!stars) return
  let close = false
  for (let p of cops)
    if (p.g.visible) {
      if (!p.target || hypot(p.x - p.target.x, p.z - p.target.z) < 1) {
        let u = road(p.x),
          v = road(p.z),
          dx = road(x) - u,
          dz = road(z) - v
        if (abs(dx) > abs(dz)) u += Math.sign(dx) * 48
        else v += Math.sign(dz) * 48
        p.target = { x: u, z: v }
      }
      let dest =
        !blocked((p.x + x) * 0.5, (p.z + z) * 0.5, 1) && D(p) < 24
          ? { x, z }
          : p.target
      let angle = atan2(dest.x - p.x, p.z - dest.z),
        s = min((ride ? 16 + stars : 5.7) * d, D(p))
      let u = p.x + sin(angle) * s,
        v = p.z - cos(angle) * s
      if (!blocked(u, v, 1)) {
        p.x = u
        p.z = v
      } else {
        p.target = { x: road(p.x), z: road(p.z) }
      }
      p.g.position.set(p.x, 0, p.z)
      p.a = angle
      p.g.rotation.y = -angle
      if (D(p) < 24) close = true
      if (D(p) < 3.4 && (!ride || abs(ride.v) < 7)) hold += d
    }
  for (let [i, l] of lamps.entries())
    l.visible = (Math.floor(t * 8) + i) % 2 == 0
  hold = max(0, hold - 0.33 * d)
  heat -= d * (close ? 0.14 : 1)
  if (hold > 1.55 || heat <= 0) {
    say(hold > 1.55 ? "停車で警告を受けた。再出発！" : "追跡を振り切った！")
    stars = heat = hold = 0
    for (let p of cops) p.g.visible = false
  }
}
let hold = 0
// 歩道を巡回する住人。遠くの人は描画だけ休止する。
const people = [],
  fleet = [...cars, ...traffic, ...cops]
for (let i = 0; i < 108; i++) {
  const g = group(),
    legs = [],
    shirt = pick([0xff4975, 0x496fbe, 0xfeb83b, 0x88eadf, 0x754990, 0x253755]),
    skin = pick([0x99573b, 0xebb48d, 0xbb7957])
  box(g, 0, 1.02, 0, 0.51, 0.7, 0.35, shirt)
  box(g, 0, 1.57, 0, 0.4, 0.42, 0.4, skin)
  box(g, 0, 1.76, 0.03, 0.44, 0.19, 0.43, 0x302131)
  for (let q of [-1, 1]) {
    legs.push(box(g, 0.14 * q, 0.37, 0, 0.21, 0.74, 0.28, 0x282839))
    legs.push(box(g, 0.33 * q, 1, 0, 0.15, 0.61, 0.24, shirt))
  }
  let cx = 48 * (i % 6) - 120,
    cz = 48 * (Math.floor(i / 6) % 6) - 120
  let path = [
      [cx - 15, cz - 15],
      [cx + 15, cz - 15],
      [cx + 15, cz + 15],
      [cx - 15, cz + 15],
    ],
    j = Math.floor(r() * 4),
    q = r(),
    p = path[j],
    n = path[(j + 1) % 4]
  people.push({
    g,
    legs,
    path,
    j: (j + 1) % 4,
    x: p[0] + (n[0] - p[0]) * q,
    z: p[1] + (n[1] - p[1]) * q,
    s: 1 + r(),
    panic: 0,
    down: 0,
    dx: 0,
    dz: 0,
  })
}
Object.assign(people[0], {
  x: 0.65,
  z: 113.6,
  path: [
    [-9, 111],
    [9, 111],
    [9, 129],
    [-9, 129],
  ],
  j: 0,
})
let gun = false,
  ammo = 12,
  reload = 0,
  attack = 0,
  marker = 0,
  hp = 100,
  stun = 0,
  shake = 0,
  inv = 0,
  pushX = 0,
  pushZ = 0,
  spin = 0,
  damage = 0
const pistol = group(),
  hands = group(),
  flash = group()
for (let o of [pistol, hands]) {
  box(o, 0, 0, 0, 0.12, 0.12, 0.21, 0xbd7356)
  box(o, 0, -0.035, 0.18, 0.15, 0.16, 0.26, 0x16727a)
}
box(pistol, 0, 0.085, -0.105, 0.105, 0.117, 0.39, 0x262a3e)
box(pistol, 0, 0.11, -0.12, 0.112, 0.038, 0.39, 0x57617b)
box(pistol, 0, 0.165, -0.26, 0.02, 0.023, 0.02, 0xff8855, 1)
box(flash, 0, 0, 0, 0.19, 0.19, 0.36, 0xffcb52, 1)
box(flash, 0, 0, 0, 0.29, 0.07, 0.16, 0xfff8df, 1)
let trace = new T.Line(
  new T.BufferGeometry().setFromPoints([new V(), new V()]),
  new T.LineBasicMaterial({ color: 0xffde9b }),
)
trace.frustumCulled = false
scene.add(trace)
for (let o of [pistol, hands, flash, trace]) o.visible = false
function soundFX(freq, seconds, volume, wave = "triangle") {
  if (!ac || muted) return
  let o = ac.createOscillator(),
    g = ac.createGain(),
    now = ac.currentTime
  o.type = wave
  o.frequency.setValueAtTime(freq, now)
  o.frequency.exponentialRampToValueAtTime(35, now + seconds)
  g.gain.value = volume
  g.gain.exponentialRampToValueAtTime(0.0001, now + seconds)
  o.connect(g)
  g.connect(ac.destination)
  o.start()
  o.stop(now + seconds)
}
function scare() {
  for (let p of people) if (D(p) < 24) p.panic = 4 + r() * 3
}
function knock(p, nx, nz, f) {
  p.down = f > 5 ? 3.6 : 1.35
  p.dx = nx * f
  p.dz = nz * f
  p.panic = 7
}
// 武器ごとに残弾を保存。1 は素手、2〜6 は各武器。
const arsenal = [
  null,
  null,
  {
    name: "PISTOL",
    cap: 12,
    delay: 0.29,
    load: 1.15,
    range: 70,
    tone: 310,
    len: 0.32,
  },
  {
    name: "ASSAULT",
    cap: 30,
    delay: 0.105,
    load: 1.55,
    range: 100,
    tone: 215,
    len: 0.82,
  },
  {
    name: "SNIPER",
    cap: 5,
    delay: 1.15,
    load: 2,
    range: 220,
    tone: 425,
    len: 1.16,
  },
  {
    name: "SHOTGUN",
    cap: 6,
    delay: 0.78,
    load: 1.75,
    range: 26,
    tone: 130,
    len: 0.79,
  },
  {
    name: "LAUNCHER",
    cap: 1,
    delay: 0.85,
    load: 1.9,
    range: 95,
    tone: 104,
    len: 0.87,
  },
]
let slot = 1,
  firing = false,
  blink = 0,
  burstCount = 0
const rounds = arsenal.map((w) => w?.cap || 0),
  extras = [],
  pellets = [trace],
  missiles = [],
  blasts = []
for (let i = 0; i < 8; i++) {
  let line = new T.Line(trace.geometry.clone(), trace.material)
  line.visible = false
  line.frustumCulled = false
  scene.add(line)
  pellets.push(line)
}
for (let i = 3; i <= 6; i++) {
  let g = new T.Group()
  pistol.add(g)
  extras[i] = g
  g.visible = false
  let k = [0, 0, 0, 0x399d94, 0x686381, 0xb9592b, 0x60764b][i]
  box(g, 0, 0.092, -0.28, 0.148, 0.143, 0.52, k)
  box(g, 0, 0.094, -0.49, 0.075, 0.067, (arsenal[i].len - 0.49) * 2, 0x252639)
  if (i == 3) box(g, 0, -0.05, -0.225, 0.083, 0.24, 0.13, 0x1e2431)
  if (i == 4) {
    box(g, 0, 0.21, -0.26, 0.11, 0.107, 0.37, 0x202034)
    box(g, 0, 0.21, -0.07, 0.079, 0.079, 0.01, 0x49cbe0, 1)
  }
  if (i == 5) box(g, 0, 0.022, -0.52, 0.096, 0.063, 0.48, 0x36232b)
  if (i == 6) {
    box(g, 0, 0.11, -0.32, 0.205, 0.21, 1.1, k)
    box(g, 0, 0.11, -0.79, 0.22, 0.23, 0.07, 0xfabc58)
  }
}
function selectGun(i) {
  if (slot === i) return
  if (gun) rounds[slot] = ammo
  slot = i
  gun = i > 1
  ammo = rounds[i]
  attack = reload = blink = 0
  firing = false
  extras.forEach((g, n) => (g.visible = n === i))
  say(gun ? arsenal[i].name : "素手")
}
function loadGun() {
  if (!ride && gun && !reload && ammo < arsenal[slot].cap) {
    reload = arsenal[slot].load
    soundFX(560, 0.12, 0.06)
  }
}
// 画面中央の視線と建物、車両、住人、地面のうち一番手前の交点を探す。
function cast(origin, dir, range) {
  let ray = new T.Ray(origin, dir),
    near = range,
    target = null
  if (dir.y < 0) near = min(near, -origin.y / dir.y)
  function test(u, v, w, dx, dy, dz, p) {
    let at = ray.intersectBox(
      new T.Box3(new V(u - dx, v - dy, w - dz), new V(u + dx, v + dy, w + dz)),
      new V(),
    )
    if (at && at.distanceTo(origin) < near) {
      near = at.distanceTo(origin)
      target = p
    }
  }
  for (let [u, v, h, k, H] of walls) test(u, H / 2, v, h, H / 2, k, null)
  for (let o of fleet)
    if (o.g.visible)
      test(
        o.x,
        0.78,
        o.z,
        abs(cos(o.a)) + 2 * abs(sin(o.a)),
        0.78,
        abs(sin(o.a)) + 2 * abs(cos(o.a)),
        o,
      )
  for (let p of people)
    if (p.down <= 0 && p.g.visible) test(p.x, 0.99, p.z, 0.42, 0.97, 0.42, p)
  return { target, end: ray.at(near, new V()) }
}
const orb = new T.SphereGeometry(1, 12, 9),
  ember = new T.MeshBasicMaterial({ color: 0xffc24a })
function explode(at) {
  const ball = new T.Mesh(
    orb,
    new T.MeshBasicMaterial({
      color: 0xffe78d,
      transparent: true,
      depthWrite: false,
    }),
  )
  ball.position.copy(at)
  scene.add(ball)
  blasts.push({ ball, age: 0 })
  soundFX(94, 0.84, 0.28, "sawtooth")
  shake = max(shake, 0.31 / (1 + at.distanceTo(cam.position) * 0.1))
  for (let p of [...people, ...fleet]) {
    let gap = hypot(p.x - at.x, p.z - at.z, at.y - 1)
    if (gap >= 6 || !p.g.visible) continue
    let b = atan2(p.x - at.x, p.z - at.z),
      force = (6 - gap) * 2.6
    if (p.legs) {
      knock(p, sin(b), cos(b), force + 3)
      marker = 0.22
    } else {
      p.kx = sin(b) * force
      p.kz = cos(b) * force
      p.wobble = 0.36
      p.brake = 1.6
      p.damage = min(100, (p.damage || 0) + force * 4)
    }
  }
}
function projectiles(d) {
  for (let i = missiles.length - 1; i >= 0; i--) {
    let { ball, end } = missiles[i],
      dist = ball.position.distanceTo(end)
    if (dist <= d * 42) {
      explode(end)
      scene.remove(ball)
      missiles.splice(i, 1)
    } else ball.position.lerp(end, (d * 42) / dist)
  }
  for (let i = blasts.length - 1; i >= 0; i--) {
    let e = blasts[i]
    e.age += d
    let u = min(1, e.age / 0.54)
    e.ball.scale.setScalar(0.2 + 5.6 * Math.sqrt(u))
    e.ball.material.opacity = (1 - u) ** 2
    e.ball.material.color.setRGB(1, 0.13 + 0.68 * (1 - u), 0.05)
    if (u === 1) {
      scene.remove(e.ball)
      e.ball.material.dispose()
      blasts.splice(i, 1)
    }
  }
}
function shoot() {
  if (ride || attack > 0 || stun > 0 || reload > 0) return
  if (!gun) {
    attack = 0.42
    soundFX(150, 0.15, 0.06)
    let p = people
      .filter(
        (o) =>
          o.down <= 0 &&
          D(o) < 2.25 &&
          abs(delta(atan2(o.x - x, z - o.z), yaw)) < 1.12,
      )
      .sort((a, b) => D(a) - D(b))[0]
    if (p) {
      marker = 0.18
      knock(p, sin(yaw), -cos(yaw), 4)
      wanted()
      say("騒ぎを聞いてパトカーが接近中")
      scare()
      soundFX(102, 0.26, 0.15)
    }
    return
  }
  if (!ammo) {
    loadGun()
    return
  }
  const spec = arsenal[slot]
  ammo--
  attack = spec.delay
  blink = 0.074
  shake = slot === 3 ? 0.019 : slot === 2 ? 0.039 : 0.078
  soundFX(spec.tone, min(0.52, spec.delay), 0.14, "sawtooth")
  camera()
  const origin = cam.position.clone(),
    dir = cam.getWorldDirection(new V()),
    start = pistol.localToWorld(new V(0, 0.09, -spec.len))
  if (start.distanceTo(origin) > 9 || (precision && slot === 4))
    start.copy(origin).addScaledVector(dir, 0.55)
  flash.position.copy(start)
  flash.quaternion.copy(cam.quaternion)
  burstCount = slot === 5 ? 9 : slot === 6 ? 0 : 1
  let seen = new Set()
  for (let i = 0; i < max(1, burstCount); i++) {
    const spread = precision ? 0.059 : 0.104,
      b = (i * PI) / 4
    const heading = i
      ? new V(cos(b) * spread, sin(b) * spread, -1)
          .normalize()
          .applyQuaternion(cam.quaternion)
      : dir
    const { target, end } = cast(origin, heading, spec.range)
    if (slot === 6) {
      let ball = new T.Mesh(orb, ember)
      ball.scale.setScalar(0.18)
      ball.position.copy(start)
      scene.add(ball)
      missiles.push({ ball, end })
      break
    }
    let pos = pellets[i].geometry.attributes.position
    pos.setXYZ(0, start.x, start.y, start.z)
    pos.setXYZ(1, end.x, end.y, end.z)
    pos.needsUpdate = true
    if (target && !seen.has(target)) {
      seen.add(target)
      marker = 0.18
      if (target.legs) knock(target, heading.x, heading.z, slot === 5 ? 10 : 6)
      else {
        target.damage = min(100, (target.damage || 0) + (slot === 4 ? 25 : 8))
        target.brake = 0.6
      }
    }
  }
  if (hit <= 0) {
    wanted()
    say("発砲を目撃された")
    scare()
  }
}
function actors(d) {
  for (let p of people) {
    p.down = max(0, p.down - d)
    p.panic = max(0, p.panic - d)
    let [u, v] = p.path[p.j],
      b = atan2(u - p.x, p.z - v),
      s = p.s
    if (hypot(u - p.x, v - p.z) < 0.28) p.j = (p.j + 1) % 4
    if (p.panic && D(p) < 18) {
      b = atan2(p.x - x, z - p.z)
      s = 4.6
    }
    if (p.down) s = 0
    let nx = p.x + (p.dx + sin(b) * s) * d,
      nz = p.z + (p.dz - cos(b) * s) * d
    if (!blocked(nx, p.z, 0.31)) p.x = nx
    if (!blocked(p.x, nz, 0.31)) p.z = nz
    p.dx *= Math.exp(-4 * d)
    p.dz *= Math.exp(-4 * d)
    p.g.visible = D(p) < (precision && slot === 4 ? 170 : 55)
    if (!p.g.visible) continue
    if (!p.down)
      for (let f of traffic) {
        if (abs(f.x - p.x) > 7 || abs(f.z - p.z) > 7) continue
        let ahead = (p.x - f.x) * sin(f.a) - (p.z - f.z) * cos(f.a),
          side = (p.x - f.x) * cos(f.a) + (p.z - f.z) * sin(f.a)
        if (ahead > 0 && ahead < 6 && abs(side) < 1.48)
          f.brake = max(f.brake || 0, 0.6)
      }
    if (ride && !p.down && D(p) < 2.7 && abs(ride.v) > 4) {
      let ux = p.x - x,
        uz = p.z - z
      if (
        abs(ux * cos(a) + uz * sin(a)) < 1.32 &&
        abs(ux * sin(a) - uz * cos(a)) < 2.4
      ) {
        knock(p, sin(a) * Math.sign(ride.v), -cos(a) * Math.sign(ride.v), 8)
        ride.v *= 0.83
        wanted()
        scare()
        soundFX(110, 0.26, 0.13)
        shake = 0.11
      }
    }
    p.g.position.set(p.x, p.down ? 0.37 : 0.12, p.z)
    p.g.rotation.order = "YXZ"
    p.g.rotation.y = -b
    p.g.rotation.x = cl(p.down * 4, 0, 1) * 1.5
    p.legs.forEach(
      (o, i) =>
        (o.rotation.x = s
          ? sin(t * 5 * s + p.s) * 0.59 * [1, -1, -1, 1][i]
          : 0),
    )
  }
}
// 車体の長方形を前後・左右の軸に投影し、重なりの浅い方向へ押し出す
function contact(o) {
  let dx = x - o.x,
    dz = z - o.z,
    minDepth = 99,
    nx = 0,
    nz = 0
  if (hypot(dx, dz) > 5) return
  let axes = (b) => [
      [cos(b), sin(b)],
      [sin(b), -cos(b)],
    ],
    A = axes(a),
    B = axes(o.a)
  for (let [u, v] of ride ? [...A, ...B] : B) {
    let span = (arr) =>
      abs(arr[0][0] * u + arr[0][1] * v) * 1.04 +
      abs(arr[1][0] * u + arr[1][1] * v) * 2.15
    let proj = dx * u + dz * v,
      depth = span(B) + (ride ? span(A) : 0.34) - abs(proj)
    if (depth <= 0) return
    if (depth < minDepth) {
      minDepth = depth
      nx = u * (proj < 0 ? -1 : 1)
      nz = v * (proj < 0 ? -1 : 1)
    }
  }
  return [nx, nz, minDepth]
}
function impact(strength, nx, nz) {
  if (strength < 2 || inv > 0) return
  inv = 0.36
  shake = min(0.42, strength * 0.015)
  soundFX(140, 0.37, min(0.29, strength * 0.016), "sawtooth")
  if (ride) {
    let side = nx * cos(a) + nz * sin(a)
    spin = cl(side * strength * 0.21, -4, 4)
    ride.damage = min(100, (ride.damage || 0) + max(0, strength - 3) * 1.65)
    damage = 0.22
  } else {
    hp = max(0, hp - round(strength * 2.3))
    stun = 0.95
    damage = 0.52
    velY = min(4, strength * 0.36)
    pushX = nx * strength
    pushZ = nz * strength
    say("接触！　HP " + hp)
  }
}
function collide(o, ux, uz, d) {
  if (o === ride || !o.g.visible || (!ride && y > 1.45)) return
  const c = contact(o)
  if (!c) return
  let [nx, nz, depth] = c,
    pace = o.type == 3 ? 5.7 : o.speed * max(0, 1 - (o.brake || 0) * 2) || 0
  let closing = (sin(o.a) * pace - ux) * nx + (-cos(o.a) * pace - uz) * nz
  if (!blocked(x + nx * depth, z + nz * depth, ride ? 1.55 : 0.32)) {
    x += nx * depth
    z += nz * depth
  }
  if (closing <= 0) return
  if (ride) {
    // 反対向きの衝撃を相手の車にも伝える。バンは重く、動きにくい。
    let mass = o.type === 1 ? 1.55 : 1,
      own = ride.type === 1 ? 1.55 : 1
    if (o.type !== 3 && closing > 1.6) {
      let recoil = min(10, (closing * 0.68 * own) / (mass + own))
      o.kx = -nx * recoil
      o.kz = -nz * recoil
      o.wobble = 0.25
    }
    let force = (closing * (o.speed ? 0.75 : 1.08) * 2 * mass) / (mass + own),
      along = sin(a) * nx - cos(a) * nz
    ride.v += force * along
    pushX += force * (nx - along * sin(a))
    pushZ += force * (nz + along * cos(a))
    if (closing > 5 && o.type != 3) {
      wanted()
      scare()
    }
  } else if (!pace || o.type == 3) return
  if (o.speed && closing > 2) o.brake = 1.4
  impact(closing, nx, nz)
}
function effects(d) {
  for (let id of [pistol, hands]) id.visible = false
  const scoped = precision && slot === 4 && !ride
  $("scope").hidden = !scoped
  flash.visible = gun && blink > 0 && !ride && !scoped
  pellets.forEach(
    (p, i) => (p.visible = blink > 0 && i < burstCount && !ride && !scoped),
  )
  let punch = sin((PI * attack) / 0.42)
  if (!ride) {
    if (gun || attack > 0) player.rotation.y = -yaw
    if (gun || attack > 0) {
      limbs[3].rotation.x = 1.45
      limbs[3].position.z = -0.29
    } else limbs[3].position.z = 0
    let held = gun ? pistol : hands
    held.visible = true
    if (view) {
      held.position
        .set(
          0.23,
          -0.19 - (reload ? 0.2 : 0),
          -0.48 + (gun ? blink * 0.95 : -punch * 0.32),
        )
        .applyQuaternion(cam.quaternion)
        .add(cam.position)
      held.quaternion.copy(cam.quaternion)
    } else {
      let dist = gun ? 0.68 : 0.57 + punch * 0.63
      held.position.set(
        x + cos(yaw) * 0.36 + sin(yaw) * dist,
        y + 1.1,
        z + sin(yaw) * 0.36 - cos(yaw) * dist,
      )
      held.rotation.set(-pitch, -yaw, 0, "YXZ")
      if (!gun && !attack) held.visible = false
    }
    if (stun > 0 || scoped) held.visible = false
  }
  $("sight").textContent = ride ? "" : marker ? "×" : gun ? "+" : ""
  $("sight").style.color = marker ? "#ff674b" : "white"
  $("hud").style.boxShadow = damage > 0 ? "inset 0 0 90px #ff36257a" : "none"
}

function update(d, renderFrame = true) {
  attack = max(0, attack - d)
  marker = max(0, marker - d)
  stun = max(0, stun - d)
  inv = max(0, inv - d)
  damage = max(0, damage - d)
  shake *= Math.exp(-9 * d)
  if (reload) {
    reload = max(0, reload - d)
    if (!reload) {
      ammo = arsenal[slot].cap
      soundFX(380, 0.13, 0.055)
    }
  }
  blink = max(0, blink - d)
  projectiles(d)
  if (slot === 3 && (firing || keys.KeyJ)) shoot()
  if (hp <= 0 && !stun) {
    x = 1
    z = 117
    y = velY = pushX = pushZ = 0
    hp = 100
    inv = 3
    stars = heat = hold = 0
    for (let p of cops) p.g.visible = false
    say("救護を受けて南公園に復帰")
  }

  t += d
  note -= d
  hit -= d
  aim -= d
  if (note <= 0) $("msg").textContent = ""
  let turn = (keys.KeyD || 0) - (keys.KeyA || 0),
    drive = (keys.KeyW || 0) - (keys.KeyS || 0),
    fast = keys.ShiftLeft || keys.ShiftRight
  yaw += ((keys.ArrowRight || 0) - (keys.ArrowLeft || 0)) * d * 2.6
  if (keys.ArrowRight || keys.ArrowLeft) aim = 0.7
  let u, v
  if (ride) {
    // 加速、後退、ニトロ。Space を押すと進行方向が少し遅れて変わる。
    let [, limit, acc, rate] = specs[ride.type],
      nitro = fast && drive > 0 && boost > 1,
      drift = keys.Space
    boost = cl(boost + d * (nitro ? -32 : 8), 0, 100)
    let speed = ride.v
    if (drive)
      speed += drive * d * (speed * drive < 0 ? 27 : acc + (nitro ? 16 : 0))
    // アクセルを離したら速度に応じて減速し、逆走せずに完全停止。
    else
      speed = Math.sign(speed) * max(0, (abs(speed) + 4) * Math.exp(-4 * d) - 4)
    speed = cl(
      speed,
      -11,
      limit * (1 - (ride.damage || 0) * 0.004) + (nitro ? 13 : 0),
    )
    if (drift) speed *= Math.exp(-d * 1.2)
    let da = turn * rate * cl(speed / 6, -1, 1) * d * (drift ? 1.65 : 1)
    a += da + spin * d
    spin *= Math.exp(-4 * d)
    ride.slip = cl((ride.slip - da) * Math.exp(-d * (drift ? 1.4 : 9)), -1, 1)
    ride.v = speed
    u = sin(a + ride.slip) * speed * d
    v = -cos(a + ride.slip) * speed * d
    if (!drag && aim <= 0)
      yaw += delta(a, yaw) * (1 - Math.exp(-d * (view ? 25 : 6)))
  } else {
    let s = ((fast ? 8.8 : 5) * d) / max(1, hypot(turn, drive))
    if (stun) s = 0
    u = (drive * sin(yaw) + turn * cos(yaw)) * s
    v = (-drive * cos(yaw) + turn * sin(yaw)) * s
    if (u || v) a = atan2(u, -v)
    velY -= d * 16
    y = max(0, y + velY * d)
    if (!y) velY = 0
    limbs.forEach(
      (o, i) =>
        (o.rotation.x =
          (u || v ? sin(t * (fast ? 15 : 10)) * 0.67 : 0) * [1, -1, -1, 1][i]),
    )
  }

  u += pushX * d
  v += pushZ * d
  pushX *= Math.exp(-3.5 * d)
  pushZ *= Math.exp(-3.5 * d)
  let w = ride ? 1.62 : 0.34,
    oldX = x,
    oldZ = z
  if (!blocked(x + u, z, w)) x += u
  else if (ride) {
    impact(abs(u / d), -Math.sign(u), 0)
    ride.v *= 1 - 1.2 * sin(a) ** 2
  }
  if (!blocked(x, z + v, w)) z += v
  else if (ride) {
    impact(abs(v / d), 0, -Math.sign(v))
    ride.v *= 1 - 1.2 * cos(a) ** 2
  }
  for (let f of traffic) {
    f.brake = max(0, (f.brake || 0) - d)
    let pace = f.speed * max(0, 1 - f.brake * 2)
    if (f.lane === undefined) f.lane = abs(sin(f.a)) > 0.5 ? f.z : f.x
    if (!f.wobble && !f.brake) {
      if (abs(sin(f.a)) > 0.5) f.z += (f.lane - f.z) * d
      else f.x += (f.lane - f.x) * d
    }
    f.x += sin(f.a) * pace * d
    f.z -= cos(f.a) * pace * d
    if (abs(f.x) > 156) f.x *= -0.994
    if (abs(f.z) > 156) f.z *= -0.994
    f.g.position.set(f.x, 0, f.z)
  }
  for (let o of fleet)
    if (o.wobble > 0 && o !== ride) {
      o.wobble = max(0, o.wobble - d)
      let tx = o.x + o.kx * d,
        tz = o.z + o.kz * d
      if (!blocked(tx, tz, 1.6)) {
        o.x = tx
        o.z = tz
      }
      o.kx *= Math.exp(-5 * d)
      o.kz *= Math.exp(-5 * d)
      o.g.position.set(o.x, 0, o.z)
      o.g.rotation.z = 0.52 * o.wobble * sin(o.wobble * 29)
    }
  patrol(d)
  for (let o of fleet) collide(o, u / d, v / d, d)
  if (ride) {
    km += hypot(x - oldX, z - oldZ) / 1000
    ride.x = x
    ride.z = z
    ride.a = a
    ride.g.position.set(x, 0, z)
    ride.g.rotation.set(shake * 0.22 * sin(45 * t), -a, spin * 0.027, "YXZ")
  }
  actors(d)
  if (gain) {
    gain.gain.value = ride && !muted ? 0.043 : 0
    osc.frequency.value = 44 + abs(ride?.v || 0) * 3.1
  }
  player.position.set(x, y, z)
  player.rotation.y = -a
  player.visible = !view && !ride
  player.rotation.x = stun ? min(1, stun * 3) * 1.35 : 0
  if (stun) player.position.y += 0.34
  camera()
  cam.rotation.z = shake * sin(t * 63) * 0.33
  cam.position.y += shake * sin(t * 47) * 0.46
  effects(d)
  hud()
}
// 壁にカメラが入ったら、手前まで引き寄せる
function camera() {
  const fov = precision && !ride && gun ? (slot === 4 ? 17 : 49) : 65
  if (cam.fov !== fov) {
    cam.fov = fov
    cam.updateProjectionMatrix()
  }
  let h = ride ? 1.42 : y + 1.5,
    l = view ? 0 : ride ? 7.8 : 5
  for (let i = 0.25; i < l; i += 0.25)
    if (blocked(x - sin(yaw) * i, z + cos(yaw) * i, 0.13)) {
      l = max(0.25, i - 0.3)
      break
    }
  cam.position.set(
    x - sin(yaw) * l,
    h +
      (view && ride ? 0.48 : 0) +
      l * (ride ? max(0.02, pitch + 0.14) : 0.23 + pitch * 0.28),
    z + cos(yaw) * l,
  )
  if (!ride && gun && !view) {
    let tx = cam.position.x + cos(yaw) * 0.71,
      tz = cam.position.z + sin(yaw) * 0.71
    if (!blocked(tx, tz, 0.1)) {
      cam.position.x = tx
      cam.position.z = tz
    }
  }
  cam.rotation.order = "YXZ"
  cam.rotation.set(-pitch, -yaw, 0)
  sky.position.copy(cam.position)
}
// ミニマップは北が上。白は駐車車両、赤は追跡車、黄色の矢印は自分。
const map = $("map"),
  ctx = map.getContext("2d")
function hud() {
  let n = nearest(),
    speed = abs(ride?.v || 0),
    area =
      max(abs(x), abs(z)) > 135
        ? "湾岸道路"
        : z < -65
          ? "観覧車通り"
          : x > 55
            ? "東商店街"
            : x < -62
              ? "西新町"
              : z > 63
                ? "南公園"
                : "中央区"
  $("status").innerHTML =
    area +
    "<br><small>夕凪市　 /　 " +
    (night ? "NIGHT" : "SUNSET") +
    "</small>"
  $("radio").innerHTML = stars
    ? "★ ".repeat(stars) +
      "　追跡中　" +
      Math.ceil(heat) +
      "<br>" +
      (hold > 0 ? "停車注意！" : "距離を取れ")
    : "FREE ROAM　 /　 " + km.toFixed(2) + " km"
  $("prompt").textContent = ride
    ? speed < 3
      ? "E　降りる"
      : ""
    : n
      ? "E　乗る　 /　" + specs[n.type][0]
      : ""
  $("meter").innerHTML = ride
    ? specs[ride.type][0] +
      "　車体 " +
      round(100 - (ride.damage || 0)) +
      "%" +
      "<br><strong>" +
      round(speed * 3.6) +
      '</strong> km/h<div id="boost"><div id="bar" style="width:' +
      boost +
      '%"></div></div>'
    : "HP " +
      hp +
      "　" +
      (gun
        ? reload
          ? "装填中…"
          : arsenal[slot].name + " " + ammo + " / " + arsenal[slot].cap
        : "FISTS")
  $("help").textContent = ride
    ? "W 加速　S ブレーキ・後退　A D 操舵　Shift ニトロ　Space ドリフト　P 休憩　C コード"
    : "1〜6 武器　左 射撃　右ドラッグ 視点　R 装填　E 乗車　Esc 休憩"
  map.style.cssText = big
    ? "width:min(74vh,80vw);top:50%;left:50%;transform:translate(-50%,-50%);border-radius:8px"
    : ""
  ctx.fillStyle = "#183a59"
  ctx.fillRect(0, 0, 360, 360)
  ctx.save()
  ctx.translate(180, 180)
  if (!big) {
    ctx.scale(2.3, 2.3)
    ctx.translate(-x, -z)
  }
  ctx.fillStyle = "#25243f"
  ctx.fillRect(-160, -160, 320, 320)
  ctx.fillStyle = "#796e87"
  for (let i = -144; i <= 144; i += 48) {
    ctx.fillRect(i - 7, -152, 14, 304)
    ctx.fillRect(-152, i - 7, 304, 14)
  }
  for (let o of [...cars, ...cops])
    if (o.g.visible && o !== ride) {
      ctx.fillStyle = o.type == 3 ? "#ff3255" : "#fff"
      ctx.beginPath()
      ctx.arc(o.x, o.z, o.type == 3 ? 4 : 1.9, 0, 7)
      ctx.fill()
    }
  if (big) {
    ctx.font = "bold 12px sans-serif"
    ctx.fillStyle = "#83ffec"
    ctx.fillText("観覧車", 15, -157)
    ctx.fillText("南公園", 7, 74)
    ctx.fillText("白い点　乗車可　 /　 M で閉じる", -91, 173)
  }
  ctx.translate(x, z)
  ctx.rotate(ride ? a : yaw)
  ctx.beginPath()
  ctx.moveTo(0, -8)
  ctx.lineTo(6, 6)
  ctx.lineTo(0, 3)
  ctx.lineTo(-6, 6)
  ctx.closePath()
  ctx.fillStyle = "#ffda4a"
  ctx.strokeStyle = "#211529"
  ctx.lineWidth = 1.4
  ctx.fill()
  ctx.stroke()
  ctx.restore()
}
player.position.set(x, 0, z)
cam.position.set(7, 2.1, 118)
cam.lookAt(0.2, 1.4, 111)
sky.position.copy(cam.position)
let lastRender = false
window.addEventListener("resize", () => (lastRender = false))
function frame(ms) {
  let d = min(0.08, (ms - last) / 1000)
  last = ms
  if (active && d > 0) {
    let steps = Math.ceil(d * 60)
    for (let i = 0; i < steps; i++) update(d / steps, i === steps - 1)
  }
  if (active || !lastRender) ren.render(scene, cam)
  lastRender = true
  requestAnimationFrame(frame)
}
frame(0)
