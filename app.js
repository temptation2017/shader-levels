const LEVELS = [
  {
    n: 0, name: "线性", en: "Linear",
    blurb: "把颜色乘一个亮度系数。系数是 1 时颜色不变，小于 1 变暗，大于 1 变亮，超出 1 的部分会被截到白色。这是着色器里最基础的线性缩放。",
    formula: "color = base * brightness",
    controls: [{ id: "brightness", label: "亮度 brightness", min: 0, max: 2, step: 0.01, value: 1 }],
    mouse: ""
  },
  {
    n: 1, name: "阶梯", en: "Steps",
    blurb: "对坐标取 floor，连续的渐变会落进一格一格的色块。格子数越少，像素块越大。像素化滤镜就是这一步。",
    formula: "p = floor(uv * cells) / cells",
    controls: [{ id: "cells", label: "格子数 cells", min: 4, max: 80, step: 1, value: 18 }],
    mouse: ""
  },
  {
    n: 2, name: "向量", en: "Vectors",
    blurb: "把原点移到画面中心，再用宽高比缩放横坐标。关掉校正时，按原始 uv 量出来的圆会被拉成椭圆；打开后，两个方向上的半径一致。",
    formula: "p = (uv - 0.5) * vec2(width / height, 1.0)\ncircle = length(p) < radius",
    controls: [
      { id: "radius", label: "半径 radius", min: 0.08, max: 0.48, step: 0.01, value: 0.28 },
      { id: "correct", label: "宽高比校正（0 关 / 1 开）", min: 0, max: 1, step: 1, value: 1 }
    ],
    mouse: ""
  },
  {
    n: 3, name: "几何", en: "Dot product",
    blurb: "球面上每一点有法线 N，指向光源的方向是 L，两者点积表示它们有多同向：正面亮，侧面暗，背面截成 0。在画布上移动鼠标可以挪动光源。",
    formula: "diffuse = max(dot(N, L), 0.0)",
    controls: [{ id: "ambient", label: "环境光 ambient", min: 0, max: 0.6, step: 0.01, value: 0.08 }],
    mouse: "在画布上移动鼠标，改变光源方向。"
  },
  {
    n: 4, name: "指数", en: "Falloff",
    blurb: "俯视一盏点光源。衰减的分母里有距离的平方，离光源稍远，亮度就掉得比线性更快。k 越大，光斑收得越紧。",
    formula: "att = 1.0 / (1.0 + k * d * d)",
    controls: [{ id: "k", label: "衰减系数 k", min: 0.5, max: 40, step: 0.5, value: 8 }],
    mouse: "在画布上移动鼠标，移动点光源。"
  },
  {
    n: 5, name: "三角", en: "Trigonometry",
    blurb: "正弦和余弦相位差 90°，合在一起就是圆周运动。这里让光源绕着球转，球面上的明暗跟着转。转速调到 0 就停住。",
    formula: "L.xy = vec2(cos(t), sin(t)) * orbit",
    controls: [
      { id: "speed", label: "转速 speed", min: 0, max: 2.5, step: 0.05, value: 0.7 },
      { id: "orbit", label: "轨道半径 orbit", min: 0.15, max: 0.8, step: 0.01, value: 0.42 }
    ],
    mouse: ""
  },
  {
    n: 6, name: "矩阵", en: "Matrix",
    blurb: "二维旋转和缩放可以写成一个 2×2 矩阵，乘到坐标上。格子的方向和疏密跟着矩阵变。青色十字是变换后坐标系的两条轴。",
    formula: "p' = R(θ) * S * p\nR(θ) = | cosθ  -sinθ |\n       | sinθ   cosθ |",
    controls: [
      { id: "angle", label: "旋转角度 θ（度）", min: -180, max: 180, step: 1, value: 24 },
      { id: "scale", label: "缩放 scale", min: 0.4, max: 3, step: 0.05, value: 1 }
    ],
    mouse: ""
  },
  {
    n: 7, name: "位运算", en: "Bitwise",
    blurb: "两个 0 到 15 的整数各占 4 位，高位左移 4 位再按位或，就拼进同一个字节。左栏是高 4 位的横向阶梯，中栏是低 4 位的纵向阶梯，右栏是打包后的字节，呈 16×16 的色块。G-buffer 用同样的办法把多份数据塞进少量通道。",
    formula: "packed = (hi << 4) | lo\nhi = packed >> 4\nlo = packed & 15u",
    controls: [],
    mouse: "",
    tags: ["高 4 位 hi", "低 4 位 lo", "packed：红 = hi，绿 = lo"]
  },
  {
    n: 8, name: "导数", en: "Derivatives",
    blurb: "dFdx、dFdy 估计一个值在相邻像素之间变了多少。左半边是原图案，右半边是导数的大小：方块的边缘发亮，方块内部和平坦的底色接近黑。",
    formula: "g = length(vec2(dFdx(v), dFdy(v)))",
    controls: [{ id: "freq", label: "格子频率", min: 2, max: 16, step: 1, value: 6 }],
    mouse: "",
    tags: ["原图案 v", "导数大小 |∇v|"]
  },
  {
    n: 9, name: "积分", en: "Integration",
    blurb: "雾是沿视线把消光系数积起来的结果。密度沿途不变时，透过率是 exp(-σ·d)，越远的柱子越被雾吃掉。σ 是雾的密度。",
    formula: "transmittance = exp(-σ * d)\nfog = 1 - transmittance",
    controls: [
      { id: "sigma", label: "雾密度 σ", min: 0, max: 3, step: 0.05, value: 0.45 },
      { id: "far", label: "最远距离", min: 1, max: 8, step: 0.1, value: 4 }
    ],
    mouse: ""
  }
];

const nav = document.getElementById("nav");
const canvas = document.getElementById("gl");
const err = document.getElementById("err");
let level = 0;
const params = {};
LEVELS.forEach(L => L.controls.forEach(c => { params[L.n + ":" + c.id] = c.value; }));

let mouse = { x: 0.68, y: 0.66 };
const start = performance.now();
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

LEVELS.forEach(L => {
  const b = document.createElement("button");
  b.type = "button";
  b.dataset.level = String(L.n);
  b.innerHTML = '<span class="num">' + L.n + '</span><span class="name">' + L.name + '<span class="en">' + L.en + '</span></span>';
  b.addEventListener("click", () => setLevel(L.n));
  nav.appendChild(b);
});

function setLevel(n) {
  level = n;
  try {
    if (location.hash !== "#" + n) history.replaceState(null, "", "#" + n);
  } catch (e) {
    // 某些浏览器在 file:// 下不允许改地址，忽略即可
  }
  const L = LEVELS[n];
  document.querySelectorAll("nav button").forEach(b => {
    b.setAttribute("aria-current", b.dataset.level === String(n) ? "true" : "false");
  });
  document.getElementById("eyebrow").textContent = "LEVEL " + n + "  ·  " + L.en.toUpperCase();
  document.getElementById("title").textContent = L.name;
  document.getElementById("blurb").textContent = L.blurb;
  document.getElementById("formula").textContent = L.formula;
  document.getElementById("badge").textContent = "第 " + n + " 级 · " + L.name;
  document.getElementById("mousehint").textContent = L.mouse || (L.controls.length ? "这一级用右侧滑杆调节。" : "");
  const tags = document.getElementById("tags");
  tags.innerHTML = (L.tags || []).map(t => '<span><b>' + t + '</b></span>').join("");
  tags.hidden = !(L.tags && L.tags.length);
  const box = document.getElementById("controls");
  box.innerHTML = "";
  if (!L.controls.length) {
    const p = document.createElement("p");
    p.className = "hint";
    p.textContent = "这一级没有滑杆，直接看三栏对比。";
    box.appendChild(p);
    return;
  }
  L.controls.forEach(c => {
    const lab = document.createElement("label");
    lab.className = "ctl";
    const key = n + ":" + c.id;
    lab.innerHTML = '<span>' + c.label + '</span><output></output><input type="range">';
    const input = lab.querySelector("input");
    const out = lab.querySelector("output");
    input.min = c.min; input.max = c.max; input.step = c.step; input.value = params[key];
    const show = () => { out.textContent = String(Number(input.value)); };
    show();
    input.addEventListener("input", () => { params[key] = Number(input.value); show(); });
    box.appendChild(lab);
  });
}

function pget(id) { return params[level + ":" + id]; }

const gl = canvas.getContext("webgl2", { antialias: false, alpha: false });
if (!gl) {
  err.style.display = "block";
  canvas.style.display = "none";
}

const VS = `#version 300 es
void main() {
  vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

const FS = `#version 300 es
precision highp float;
uniform vec2 uRes;
uniform float uTime;
uniform int uLevel;
uniform vec2 uMouse;
uniform float uA;
uniform float uB;
out vec4 fragColor;

vec3 baseScene(vec2 uv) {
  float g = smoothstep(0.0, 1.0, uv.y);
  vec3 col = mix(vec3(0.16, 0.13, 0.11), vec3(0.55, 0.32, 0.20), g);
  float d1 = length(uv - vec2(0.32, 0.62));
  float d2 = length(uv - vec2(0.68, 0.38));
  float d3 = length(uv - vec2(0.52, 0.55));
  col = mix(col, vec3(0.90, 0.62, 0.32), smoothstep(0.28, 0.0, d1));
  col = mix(col, vec3(0.30, 0.62, 0.58), smoothstep(0.24, 0.0, d2));
  col = mix(col, vec3(0.78, 0.42, 0.36), smoothstep(0.16, 0.0, d3) * 0.85);
  return col;
}

vec2 centered(vec2 uv, bool correct) {
  vec2 p = uv - 0.5;
  if (correct) p.x *= uRes.x / max(uRes.y, 1.0);
  return p;
}

void sphere(vec2 p, vec2 lightXY, float ambient, inout vec3 col) {
  float R = 0.34;
  float r = length(p);
  if (r < R) {
    float z = sqrt(max(R * R - r * r, 0.0));
    vec3 N = normalize(vec3(p, z));
    vec3 L = normalize(vec3(lightXY, 0.55));
    float diff = max(dot(N, L), 0.0);
    vec3 albedo = vec3(0.86, 0.62, 0.40);
    col = albedo * (ambient + (1.0 - ambient) * diff);
  }
  float m = length(p - lightXY);
  col = mix(col, vec3(1.0, 0.92, 0.7), smoothstep(0.035, 0.012, m));
}

void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  vec3 col = vec3(0.08);

  if (uLevel == 0) {
    col = baseScene(uv) * uA;
  } else if (uLevel == 1) {
    float cells = max(uA, 1.0);
    vec2 cell = (floor(uv * cells) + 0.5) / cells;
    col = baseScene(cell);
  } else if (uLevel == 2) {
    bool correct = uA > 0.5;
    vec2 p = centered(uv, correct);
    float radius = uB;
    float d = length(p);
    col = vec3(0.11, 0.10, 0.09);
    float ax = 1.0 - smoothstep(0.0, 0.004, abs(p.y));
    float ay = 1.0 - smoothstep(0.0, 0.004, abs(p.x));
    col = mix(col, vec3(0.45, 0.38, 0.30), max(ax, ay));
    float ring = 1.0 - smoothstep(0.0, 0.012, abs(d - radius));
    float fill = 1.0 - smoothstep(radius - 0.01, radius, d);
    col = mix(col, vec3(0.86, 0.55, 0.30), fill * 0.85);
    col = mix(col, vec3(0.98, 0.90, 0.75), ring);
  } else if (uLevel == 3) {
    vec2 p = centered(uv, true);
    col = vec3(0.10, 0.09, 0.08);
    sphere(p, centered(uMouse, true), uA, col);
  } else if (uLevel == 5) {
    vec2 p = centered(uv, true);
    col = vec3(0.10, 0.09, 0.08);
    float t = uTime * uA;
    vec2 lightXY = vec2(cos(t), sin(t)) * uB;
    sphere(p, lightXY, 0.08, col);
  } else if (uLevel == 4) {
    vec2 p = centered(uv, true);
    vec2 lp = centered(uMouse, true);
    float d = length(p - lp);
    float att = 1.0 / (1.0 + uA * d * d);
    vec3 ground = vec3(0.13, 0.12, 0.11);
    vec2 g = abs(fract(p * 6.0) - 0.5);
    float line = 1.0 - smoothstep(0.0, 0.02, min(g.x, g.y));
    ground += line * 0.04;
    col = ground + vec3(1.0, 0.78, 0.48) * att;
    col = mix(col, vec3(1.0, 0.95, 0.8), smoothstep(0.03, 0.0, d));
  } else if (uLevel == 6) {
    vec2 p = centered(uv, true);
    float ang = radians(uA);
    float s = max(uB, 0.05);
    float c = cos(ang);
    float sn = sin(ang);
    mat2 rot = mat2(c, sn, -sn, c);
    vec2 q = (rot * p) * s;
    vec2 cell = abs(fract(q * 4.0) - 0.5);
    float line = 1.0 - smoothstep(0.0, 0.03, min(cell.x, cell.y));
    float checker = mod(floor(q.x * 4.0) + floor(q.y * 4.0), 2.0);
    col = mix(vec3(0.16, 0.13, 0.11), vec3(0.30, 0.24, 0.18), checker);
    col = mix(col, vec3(0.90, 0.66, 0.38), line * 0.9);
    float axis = 1.0 - smoothstep(0.0, 0.008, min(abs(q.x), abs(q.y)));
    col = mix(col, vec3(0.45, 0.75, 0.68), axis * 0.85);
  } else if (uLevel == 7) {
    float panel = floor(uv.x * 3.0);
    vec2 local = vec2(fract(uv.x * 3.0), uv.y);
    uint hi = uint(clamp(local.x, 0.0, 0.999) * 16.0);
    uint lo = uint(clamp(local.y, 0.0, 0.999) * 16.0);
    if (panel < 0.5) {
      float v = float(hi) / 15.0;
      col = mix(vec3(0.15, 0.12, 0.10), vec3(0.93, 0.62, 0.32), v);
    } else if (panel < 1.5) {
      float v = float(lo) / 15.0;
      col = mix(vec3(0.12, 0.14, 0.14), vec3(0.45, 0.78, 0.70), v);
    } else {
      uint packed = (hi << 4) | lo;
      col = vec3(float(hi) / 15.0 * 0.9 + 0.08, float(lo) / 15.0 * 0.85 + 0.08, float(packed) / 255.0 * 0.35 + 0.12);
    }
    float fx = fract(uv.x * 3.0);
    float sep = step(0.99, fx) + step(fx, 0.01);
    if (uv.x > 0.01 && uv.x < 0.99) col = mix(col, vec3(0.05), clamp(sep, 0.0, 1.0));
  } else if (uLevel == 8) {
    float cells = uA;
    vec2 p = centered(uv, true) * cells;
    vec2 f = abs(fract(p) - 0.5);
    float v = 1.0 - smoothstep(0.30, 0.33, max(f.x, f.y));
    float g = length(vec2(dFdx(v), dFdy(v)));
    g = clamp(g * 2.2, 0.0, 1.0);
    vec3 left = mix(vec3(0.12, 0.10, 0.09), vec3(0.93, 0.70, 0.42), v);
    vec3 right = mix(vec3(0.05, 0.06, 0.06), vec3(0.55, 0.95, 0.86), g);
    col = uv.x < 0.5 ? left : right;
    float split = 1.0 - smoothstep(0.0, 0.003, abs(uv.x - 0.5));
    col = mix(col, vec3(0.9, 0.8, 0.6), split);
  } else {
    // 视线沿地面走得越远，路上积累的雾越多：d 在画面底部（近处）接近 0，到地平线趋于最大
    float horizon = 0.62;
    float t = clamp(uv.y / horizon, 0.0, 1.0);
    float dist = uB * t * t;
    if (uv.y >= horizon) dist = uB;
    float fog = 1.0 - exp(-uA * dist);

    vec3 sky = mix(vec3(0.58, 0.66, 0.76), vec3(0.34, 0.44, 0.60), smoothstep(horizon, 1.0, uv.y));
    vec3 ground = mix(vec3(0.30, 0.25, 0.16), vec3(0.42, 0.37, 0.26), t);
    col = uv.y >= horizon ? sky : ground;

    // 一条向地平线收窄的路
    if (uv.y < horizon) {
      float roadHalf = mix(0.16, 0.012, t);
      float road = 1.0 - smoothstep(roadHalf * 0.92, roadHalf, abs(uv.x - 0.5));
      col = mix(col, vec3(0.52, 0.47, 0.38), road);
    }

    // 路两侧的柱子，近大远小
    for (int i = 0; i < 5; i++) {
      float fi = float(i);
      float ti = 0.08 + fi * 0.19;
      float by = ti * horizon;
      float sc = 1.0 - ti * 0.82;
      float off = 0.20 * sc + 0.02;
      float h = 0.46 * sc;
      float halfw = 0.040 * sc;
      for (int side = 0; side < 2; side++) {
        float px = 0.5 + (side == 0 ? -off : off);
        float inside = step(abs(uv.x - px), halfw) * step(by, uv.y) * step(uv.y, by + h);
        float shade = smoothstep(-halfw, halfw, uv.x - px);
        vec3 pillar = mix(vec3(0.66, 0.40, 0.23), vec3(0.32, 0.19, 0.12), shade);
        float pd = uB * ti * ti;
        float pfog = 1.0 - exp(-uA * pd);
        pillar = mix(pillar, vec3(0.78, 0.79, 0.76), clamp(pfog, 0.0, 1.0));
        col = mix(col, pillar, inside);
      }
    }

    vec3 fogColor = vec3(0.78, 0.79, 0.76);
    float skyMix = uv.y >= horizon ? 0.35 : 1.0;
    col = mix(col, fogColor, clamp(fog, 0.0, 1.0) * skyMix);
  }

  fragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}`;

function compile(type, src) {
  const sh = gl.createShader(type);
  gl.shaderSource(sh, src);
  gl.compileShader(sh);
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
    throw new Error(gl.getShaderInfoLog(sh) || "shader compile failed");
  }
  return sh;
}

let prog = null;
const uni = {};
if (gl) {
  try {
    prog = gl.createProgram();
    gl.attachShader(prog, compile(gl.VERTEX_SHADER, VS));
    gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, FS));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      throw new Error(gl.getProgramInfoLog(prog) || "link failed");
    }
    gl.useProgram(prog);
    ["uRes", "uTime", "uLevel", "uMouse", "uA", "uB"].forEach(n => { uni[n] = gl.getUniformLocation(prog, n); });
  } catch (e) {
    err.style.display = "block";
    err.textContent = "着色器编译失败：" + e.message;
    canvas.style.display = "none";
    prog = null;
  }
}

function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = Math.max(1, Math.floor(canvas.clientWidth * dpr));
  const h = Math.max(1, Math.floor(canvas.clientHeight * dpr));
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }
}

function uniformsForLevel() {
  switch (level) {
    case 0: return [pget("brightness"), 0];
    case 1: return [pget("cells"), 0];
    case 2: return [pget("correct"), pget("radius")];
    case 3: return [pget("ambient"), 0];
    case 4: return [pget("k"), 0];
    case 5: return [reduceMotion ? 0 : pget("speed"), pget("orbit")];
    case 6: return [pget("angle"), pget("scale")];
    case 8: return [pget("freq"), 0];
    case 9: return [pget("sigma"), pget("far")];
    default: return [0, 0];
  }
}

function frame(now) {
  if (!gl || !prog) return;
  resize();
  gl.viewport(0, 0, canvas.width, canvas.height);
  const t = (now - start) / 1000;
  const ab = uniformsForLevel();
  gl.uniform2f(uni.uRes, canvas.width, canvas.height);
  gl.uniform1f(uni.uTime, t);
  gl.uniform1i(uni.uLevel, level);
  gl.uniform2f(uni.uMouse, mouse.x, mouse.y);
  gl.uniform1f(uni.uA, ab[0]);
  gl.uniform1f(uni.uB, ab[1]);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  requestAnimationFrame(frame);
}

function setMouse(ev) {
  const r = canvas.getBoundingClientRect();
  mouse.x = (ev.clientX - r.left) / r.width;
  mouse.y = 1 - (ev.clientY - r.top) / r.height;
}
canvas.addEventListener("pointermove", setMouse);
canvas.addEventListener("pointerdown", setMouse);

window.addEventListener("keydown", (ev) => {
  if (ev.target && (ev.target.tagName === "INPUT")) return;
  if (ev.key === "ArrowRight") { setLevel((level + 1) % 10); ev.preventDefault(); }
  else if (ev.key === "ArrowLeft") { setLevel((level + 9) % 10); ev.preventDefault(); }
  else if (/^[0-9]$/.test(ev.key)) { setLevel(Number(ev.key)); }
});

const fromHash = parseInt(location.hash.slice(1), 10);
setLevel(fromHash >= 0 && fromHash <= 9 ? fromHash : 0);
window.addEventListener("hashchange", () => {
  const h = parseInt(location.hash.slice(1), 10);
  if (h >= 0 && h <= 9 && h !== level) setLevel(h);
});
if (gl && prog) requestAnimationFrame(frame);
