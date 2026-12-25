import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

const $ = (id) => document.getElementById(id),
  clamp = (x) => Math.min(1, Math.max(0, x)),
  mix = (a, b, t) => a + (b - a) * t;
const smooth = (x) => {
    x = clamp(x);
    return x * x * (3 - 2 * x);
  },
  ease = (x) => smoother(clamp(x));
function smoother(x) {
  return x * x * x * (x * (x * 6 - 15) + 10);
}
const slides = [
  ["Infinite Hotel", "Infinite<br><i>Hotel</i>", "ทุกห้องเต็มแล้ว<br>ยังรับแขกเพิ่มได้อีกไหม?", "เริ่มชม"],
  [
    "โรงแรมที่ไม่มีห้องสุดท้าย",
    "ไม่มีห้องสุดท้าย",
    "ห้อง 1, 2, 3 เรียงไปไม่สิ้นสุด ไม่ว่าจะเดินไปไกลแค่ไหน ก็มีห้องถัดไปเสมอ",
    "กลับห้อง 1",
  ],
  [
    "แขกใหม่หนึ่งคน",
    "เต็มทุกห้องแล้ว",
    "แขกเสื้อฟ้าพักอยู่ห้องละคน เมื่อ<b>แขกเสื้อแดง</b>มาถึง เราจะให้เขาพักที่ไหน?",
    "ลองย้ายห้อง",
  ],
  [
    "เลื่อนไปคนละหนึ่งห้อง",
    "ขยับไปคนละหนึ่งห้อง",
    "ห้อง 1 ไป 2 ห้อง 2 ไป 3 ทุกคนมีที่ไป เพราะโรงแรมนี้ไม่มีห้องสุดท้าย",
    "ให้แขกเข้าพัก",
  ],
  ["ห้องแรกที่ว่างลง", "ห้อง 1 เป็นของคุณ", "ไม่มีใครต้องออกจากโรงแรม แค่เปลี่ยนวิธีจัดห้อง เราก็รับแขกเพิ่มได้หนึ่งคน", "โจทย์ต่อไป"],
  [
    "รถหนึ่งคัน ที่นั่งอนันต์",
    "รถคันนี้ไม่มีที่นั่งสุดท้าย",
    "โรงแรมเต็มอีกครั้ง คราวนี้มีรถบัสหนึ่งคัน ที่นั่ง 1, 2, 3, … มีคนนั่งครบทุกที่ เราจะรับทุกคนได้ไหม?",
    "จัดห้องใหม่",
  ],
  [
    "ย้ายไปห้องเลขคู่",
    "คูณเลขห้องเดิมด้วย 2",
    "แขกเดิมย้ายจาก 1 ไป 2 จาก 2 ไป 4 จาก 3 ไป 6 ทำแบบนี้ต่อไป <b>ห้องเลขคี่จะว่างทั้งหมด</b>",
    "เติมห้องเลขคี่",
  ],
  [
    "ให้แขกใหม่อยู่ห้องเลขคี่",
    "สลับกันคนละห้อง",
    "แขกใหม่คนที่ 1, 2, 3 เข้าห้อง 1, 3, 5 ตามลำดับ ทั้งสองกลุ่มจึงมีห้องครบโดยไม่มีใครอยู่ซ้ำกัน",
    "ดูข้อสรุป",
  ],
  [
    "อนันต์ที่นับได้",
    "อนันต์ที่นับได้",
    "ถ้าให้หมายเลข 1, 2, 3, … แก่ทุกคนได้พอดี เราเรียกว่าอนันต์ที่นับได้ แม้รวมแขกสองกลุ่มก็ยังนับแบบนี้ได้",
    "เพิ่มรถอีกคัน",
  ],
  [
    "รถสองคัน",
    "ถ้ามาสองคันล่ะ?",
    "ทั้งสองคันมีที่นั่งไม่สิ้นสุด คราวนี้แบ่งห้องเป็นชุดละ 3 ห้อง แล้วให้แต่ละกลุ่มใช้ตำแหน่งเดิมในทุกชุด",
    "เพิ่มรถอีก",
  ],
  [
    "รถบัสอนันต์คัน",
    "รถบัสมาไม่สิ้นสุด",
    "แต่ละคันมีที่นั่ง 1, 2, 3, … ถ้าแจกห้องให้หมดคันแรกก่อน คันที่ 2 จะไม่มีวันได้ห้อง",
    "จัดคิวแนวทแยง",
  ],
  [
    "จัดคิวตามแนวทแยง",
    "ไล่ทีละแนวทแยง",
    "แขกเดิมอยู่ห้องคู่ จัดคิวเข้าห้องคี่ตามผลบวกของเลขคันกับที่นั่ง ถ้าผลบวกเท่ากันให้คันเลขน้อยมาก่อน",
    "ลองเลือกที่นั่ง",
  ],
  [
    "ค้นหาห้องจากตั๋ว",
    "ไม่มีใครตกคิว",
    "แต่ละแนวมีคนจำนวนจำกัด ทุกที่นั่งจึงถึงคิวในที่สุด ลองเปลี่ยนเลขคันหรือที่นั่งเพื่อดูห้องเลขคี่ที่ได้",
    "ดูอีกวิธี",
  ],
  [
    "อีกวิธีด้วยจำนวนเฉพาะ",
    "ใช้จำนวนเฉพาะเป็นรหัส",
    "แขกเดิมใช้ฐาน 2 รถแต่ละคันใช้ฐาน 3, 5, 7, … ตามลำดับ ยกกำลังด้วยเลขห้องเดิมหรือเลขที่นั่ง",
    "ขีดจำกัดอยู่ไหน?",
  ],
  [
    "อนันต์ที่ใหญ่กว่า",
    "มีแขกที่รับไม่ไหวไหม?",
    "สมมติว่าแขกแต่ละคนมีรหัส 0 กับ 1 ยาวไม่สิ้นสุด และมีแขกครบทุกแบบ ลองเขียนรหัสตามเลขห้องที่จัดให้",
    "กลับเลขทแยง",
  ],
  [
    "วิธีทแยงของคันทอร์",
    "มีคนที่หลุดจากรายชื่อเสมอ",
    "กลับเลขตัวที่ 1 ของห้อง 1 ตัวที่ 2 ของห้อง 2 ไปเรื่อย ๆ รหัสใหม่ต่างจากทุกห้องอย่างน้อยหนึ่งตำแหน่ง",
    "เริ่มอีกครั้ง",
  ],
];
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const PI = Math.PI,
  S = 3.25,
  N = 22;
let scene,
  camera,
  renderer,
  sun,
  rooms = [],
  guests = [],
  arrivals = [],
  sign,
  ground,
  frame,
  wide,
  high,
  mobile,
  start = 0,
  slide = 0,
  from = 0,
  focus = 17,
  oldFocus = 17,
  failed = false;
const tints = {
  cream: 0xffe6bb,
  trim: 0xfff0cc,
  shade: 0xd2a571,
  wall: 0xf4c58f,
  gold: 0xe7a443,
  teal: 0x0c514f,
  red: 0xb52a20,
};
const white = 0xfff6e1,
  gold = tints.gold,
  dark = 0x382828;
const matte = new T.MeshPhongMaterial({ vertexColors: true, shininess: 15, specular: 0x101010 }),
  unitBox = new T.BoxGeometry().toNonIndexed(),
  unitBall = new T.SphereGeometry(1, 12, 9).toNonIndexed();
const shapes = new Map();
function part(g, geo, c, x, y, z, w, h, d, rx = 0, ry = 0, rz = 0) {
  let a = geo.clone();
  a.deleteAttribute("uv");
  a.scale(w, h, d);
  a.rotateX(rx);
  a.rotateY(ry);
  a.rotateZ(rz);
  a.translate(x, y, z);
  const rgb = new T.Color(c),
    r = new Float32Array(a.attributes.position.count * 3);
  for (let i = 0; i < r.length; i += 3) rgb.toArray(r, i);
  a.setAttribute("color", new T.BufferAttribute(r, 3));
  g.push(a);
}
function box(g, c, x, y, z, w, h, d, rad = 0, rz = 0) {
  if (!rad) return part(g, unitBox, c, x, y, z, w, h, d, 0, 0, rz);
  const key = [w, h, d, rad].join();
  if (!shapes.has(key)) shapes.set(key, new RoundedBoxGeometry(w, h, d, 1, rad));
  part(g, shapes.get(key), c, x, y, z, 1, 1, 1, 0, 0, rz);
}
function ball(g, c, x, y, z, w, h = w, d = w, rz = 0) {
  part(g, unitBall, c, x, y, z, w, h, d, 0, 0, rz);
}
function cyl(g, c, x, y, z, r, h, b = r, rx = 0, rz = 0) {
  part(g, new T.CylinderGeometry(r, b, h, 16).toNonIndexed(), c, x, y, z, 1, 1, 1, rx, 0, rz);
}
function solid(g) {
  let mesh = new T.Mesh(mergeGeometries(g), matte);
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}
function canvasMap(w, h, paint) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  paint(c.getContext("2d"), w, h);
  let tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}
function plane(map, w, h, x, y, z, horizontal = false, opacity = 1) {
  const m = new T.Mesh(
    new T.PlaneGeometry(w, h),
    new T.MeshBasicMaterial({ map, transparent: true, opacity, depthWrite: false }),
  );
  m.position.set(x, y, z);
  if (horizontal) m.rotation.x = -PI / 2;
  return m;
}
const shadowTex = canvasMap(128, 128, (ctx) => {
  let gr = ctx.createRadialGradient(64, 64, 1, 64, 64, 64);
  gr.addColorStop(0, "#421c10cf");
  gr.addColorStop(0.5, "#5c281855");
  gr.addColorStop(1, "#6f361300");
  ctx.fillStyle = gr;
  ctx.fillRect(0, 0, 128, 128);
});
const shade = canvasMap(8, 256, (ctx) => {
  let g = ctx.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, "#59200799");
  g.addColorStop(0.15, "#57230438");
  g.addColorStop(1, "#5b230000");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 8, 256);
});
function roomModel() {
  let g = [];
  const group = new T.Group(),
    { cream, trim, wall, teal } = tints;
  // Floating limestone plinth, inlaid tile and woven runner
  for (const [y, h, w, d, c] of [
    [-0.44, 0.11, 1.39, 4.45, 0x9f5842],
    [-0.35, 0.11, 1.39, 4.58, 0xe2b073],
    [-0.23, 0.2, 1.4, 4.6, cream],
    [-0.1, 0.055, 1.43, 4.7, 0xb0784d],
    [-0.045, 0.09, 1.45, 4.8, trim],
  ])
    box(g, c, 0, y, w, S + 0.0001, h, d);
  for (let i = 0; i < 6; i++)
    for (let j = 0; j < 7; j++) {
      let x = ((i - 2.5) * S) / 6,
        z = 0.27 + (j * S) / 6;
      if (j < 2 || j > 5)
        box(g, (i + j) % 2 ? 0xf8e2c1 : 0xe5bfa0, x, 0.006, z, S / 6 - 0.008, 0.012, S / 6 - 0.008);
    }
  box(g, 0xa8241d, 0, 0.021, 2.15, S, 0.035, 2.14);
  for (let s of [-1, 1]) {
    box(g, 0xffbd63, 0, 0.042, 2.15 + s * 0.96, S, 0.006, 0.04);
    box(g, 0xffbd63, 0, 0.042, 2.15 + s * 0.88, S, 0.006, 0.016);
  }
  box(g, wall, 0, 2, -0.41, S, 4, 0.82);
  for (const [y, h, d, c] of [
    [0.1, 0.2, 0.19, 0x875239],
    [0.22, 0.06, 0.2, gold],
    [0.62, 0.75, 0.055, 0xca8960],
    [1, 0.06, 0.16, 0xb36c3b],
    [1.067, 0.075, 0.2, cream],
    [3.43, 0.055, 0.14, cream],
    [3.6, 0.2, 0.14, 0xe2aa67],
    [3.73, 0.055, 0.26, gold],
    [3.81, 0.12, 0.34, cream],
    [3.91, 0.09, 0.42, 0x8b4631],
    [4, 0.12, 0.56, trim],
    [4.1, 0.08, 0.42, 0xbf7449],
    [4.16, 0.06, 0.47, cream],
  ])
    box(g, c, 0, y, (d - 0.92) / 2, S, h, d + 0.92);
  // Door surround, inset panels, handle
  for (const [w, h, z, d, c] of [
    [2.04, 3.29, 0.055, 0.13, 0xab7047],
    [1.98, 3.26, 0.11, 0.14, cream],
    [1.8, 3.15, 0.17, 0.065, gold],
    [1.73, 3.105, 0.185, 0.06, 0x593b24],
  ])
    box(g, c, 0, h / 2, z, w, h, d);
  box(g, 0xffdb91, 0, 3.24, 0.215, 2.12, 0.105, 0.22);
  group.add(solid(g));
  g = [];
  box(g, teal, 0, 1.53, 0.21, 1.64, 3.06, 0.07);
  for (let [y, h] of [
    [0.52, 0.68],
    [1.39, 0.77],
    [2.41, 0.96],
  ]) {
    box(g, 0x093733, 0, y, 0.25, 1.32, h, 0.055);
    box(g, 0x26726a, 0, y, 0.28, 1.275, h - 0.045, 0.04);
    box(g, 0x0b4947, 0, y, 0.3, 1.19, h - 0.14, 0.03);
  }
  box(g, 0x663f2b, 0.635, 1.36, 0.333, 0.18, 0.42, 0.04, 0.018);
  box(g, gold, 0.635, 1.36, 0.36, 0.133, 0.36, 0.04, 0.018);
  ball(g, 0xffbc43, 0.635, 1.42, 0.46, 0.094);
  const door = solid(g);
  door.geometry.translate(0.82, 0, -0.21);
  door.position.set(-0.82, 0, 0.21);
  door.name = "door";
  group.add(door);
  g = [];
  box(g, 0xca8832, 0, 0.04, 0.28, 1.8, 0.075, 0.4);
  for (let s of [-1, 1]) {
    let x = s * (S / 2 - 0.095);
    for (const [y, w, h, z, c] of [
      [1.9, 0.19, 3.6, 0.21, cream],
      [0.21, 0.19, 0.42, 0.32, trim],
      [0.48, 0.19, 0.085, 0.35, gold],
      [3.29, 0.19, 0.17, 0.27, trim],
      [3.43, 0.19, 0.08, 0.32, 0xd89d55],
      [3.54, 0.19, 0.11, 0.37, cream],
    ])
      box(g, c, x, y, z / 2, w, h, z);
    box(g, 0xffefd0, x, 1.88, 0.224, 0.065, 2.66, 0.045);
    x = s * 1.265;
    box(g, 0x674028, x, 2.23, 0.05, 0.135, 0.36, 0.1);
    box(g, gold, x, 2.19, 0.19, 0.06, 0.065, 0.28);
    cyl(g, 0x906033, x, 2.245, 0.305, 0.132, 0.105, 0.06);
    cyl(g, 0xffb939, x, 2.32, 0.305, 0.085, 0.085);
    ball(g, 0xfff4b9, x, 2.49, 0.305, 0.139, 0.19, 0.139);
  }
  group.add(
    solid(g),
    plane(shade, S, 0.45, 0, 0.25, 0.5, true, 0.82),
    plane(shade, S, 0.72, 0, 3.365, 0.37, false, 0.52),
  );
  const glow = canvasMap(128, 128, (ctx) => {
    let gr = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, "#fffef3");
    gr.addColorStop(0.25, "#fff4b895");
    gr.addColorStop(1, "#ffb00000");
    ctx.fillStyle = gr;
    ctx.fillRect(0, 0, 128, 128);
  });
  for (let s of [-1, 1]) group.add(plane(glow, 1.04, 1.04, s * 1.265, 2.49, 0.48));
  return group;
}
const portalTex = canvasMap(256, 512, (c, w, h) => {
  const g = c.createRadialGradient(128, 345, 12, 128, 294, 309);
  g.addColorStop(0, "#ffffec");
  g.addColorStop(0.47, "#ffe6a0");
  g.addColorStop(1, "#f19334");
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
  c.fillStyle = "#8c3914";
  c.beginPath();
  c.arc(128, 108, 68, 0, PI * 2);
  c.fill();
  c.strokeStyle = "#ffe290";
  c.lineWidth = 3;
  c.beginPath();
  c.arc(128, 108, 61, 0, PI * 2);
  c.stroke();
});
const spillTex = canvasMap(256, 256, (c, w, h) => {
  const g = c.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, "#fff8c7ed");
  g.addColorStop(1, "#ffd35700");
  c.fillStyle = g;
  c.beginPath();
  c.moveTo(60, 0);
  c.lineTo(196, 0);
  c.lineTo(249, h);
  c.lineTo(7, h);
  c.fill();
});
function setOpen(r, p) {
  const on = p > 0.001;
  r.door.rotation.y = -1.77 * p;
  r.portal.visible = r.spill.visible = on;
  r.plaque.visible = on;
  r.spill.material.opacity = p;
  r.portal.material.opacity = Math.min(1, p * 4);
  r.number.position.z = on ? 0.361 : 0.336;
  r.number.material.opacity = 1 - smooth(p * 5) * (1 - smooth((p - 0.53) / 0.39));
}
function labelRoom(r, n) {
  if (r.no === n) return;
  r.no = n;
  const ctx = r.ctx;
  ctx.clearRect(0, 0, 384, 200);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = "bold " + Math.min(149, 570 / String(n).length) + "px Georgia,serif";
  ctx.fillStyle = "#382e22";
  ctx.fillText(n, 192, 113);
  ctx.fillStyle = "#ffe6a2";
  ctx.fillText(n, 191, 108);
  r.number.material.map.needsUpdate = true;
}
function marquee() {
  const g = [],
    a = new T.Group();
  // Enamel blade sign on brass brackets
  for (let y of [1.08, 3.16]) box(g, 0xab6c27, 0.54, y, 0, 0.78, 0.092, 0.095);
  box(g, 0x791d10, 0, 2.12, 0, 1.02, 3.95, 0.28, 0.135);
  box(g, gold, 0, 2.12, 0.126, 0.995, 3.93, 0.115, 0.057);
  box(g, 0xb0251d, 0, 2.12, 0.17, 0.927, 3.86, 0.112, 0.054);
  for (let i = 0; i < 16; i++)
    for (let s of [-1, 1]) ball(g, 0xffdf79, s * 0.392, 0.34 + i * 0.237, 0.23, 0.031);
  a.add(solid(g));
  let letters = canvasMap(256, 1024, (c, w, h) => {
    c.font = "bold 185px Georgia,serif";
    c.textAlign = "center";
    c.textBaseline = "middle";
    for (let i = 0; i < 5; i++) {
      let y = 123 + i * 197;
      c.fillStyle = "#7d2412";
      c.fillText("HOTEL"[i], w / 2, y + 6);
      c.fillStyle = "#fff1b7";
      c.fillText("HOTEL"[i], w / 2, y);
    }
  });
  a.add(plane(letters, 0.88, 3.67, 0, 2.12, 0.239));
  a.position.set(-2.28, 0.35, 0.2);
  a.rotation.y = -0.43;
  return a;
}
function person(red, kind) {
  const g = [],
    top = new T.Group(),
    body = new T.Group(),
    jacket = red ? 0xe03a22 : 0x176da6,
    skin = [0xffba80, 0xc98056, 0xffcc92, 0x9c5240][kind % 4],
    hair = [0x30212a, 0x502628, 0x291c19, 0x271924][kind % 4];
  cyl(g, jacket, 0, 0.686, 0, 0.205, 0.53, 0.26);
  ball(g, jacket, 0, 0.922, 0, 0.213, 0.097, 0.202);
  cyl(g, 0xece8cf, 0, 0.98, 0, 0.159, 0.065, 0.182);
  box(g, 0x1e3842, 0, 0.462, 0, 0.41, 0.155, 0.353, 0.06);
  for (let s of [-1, 1]) {
    ball(g, jacket, s * 0.24, 0.749, 0, 0.094, 0.221, 0.096, s * 0.21);
    ball(g, skin, s * 0.289, 0.535, 0.012, 0.081, 0.096, 0.084);
    ball(g, skin, s * 0.304, 1.267, 0, 0.08, 0.09, 0.061);
    ball(g, gold, s * 0.065, 0.87, 0.215, 0.051, 0.038, 0.025);
  }
  for (let y of [0.56, 0.68, 0.8]) ball(g, 0xffdd83, 0, y, 0.247 - (y - 0.56) * 0.11, 0.021);
  ball(g, skin, 0, 1.281, 0, 0.333, 0.331, 0.321);
  ball(g, hair, 0, 1.439, -0.062, 0.351, 0.272, 0.323);
  ball(g, hair, -0.145, 1.506, 0.149, 0.227, 0.132, 0.155, 0.34);
  ball(g, hair, 0.171, 1.48, 0.147, 0.181, 0.112, 0.126, -0.48);
  if (kind % 3 === 1) ball(g, hair, 0.042, 1.696, -0.159, 0.182);
  if (red || kind % 3 === 2) {
    cyl(g, jacket, 0, 1.683, -0.02, 0.324, 0.18, 0.302);
    cyl(g, gold, 0, 1.616, -0.02, 0.315, 0.041);
    ball(g, jacket, 0, 1.774, -0.02, 0.325, 0.062, 0.325);
    ball(g, 0xffd365, 0, 1.708, 0.308, 0.045);
  }
  for (let s of [-1, 1]) {
    ball(g, hair, 0.119 * s, 1.286, 0.293, 0.027, 0.044, 0.023);
    ball(g, 0xf78864, 0.207 * s, 1.211, 0.234, 0.047, 0.027, 0.016);
  }
  ball(g, skin, 0, 1.212, 0.313, 0.036, 0.032, 0.035);
  // Small leather case with two straps, clasps and a loop handle
  const l = red ? 0xf3a122 : 0x914424;
  box(g, l, 0.399, 0.299, 0.042, 0.215, 0.344, 0.452, 0.045);
  for (let s of [-1, 1]) {
    box(g, 0x602a1f, 0.399, 0.299, 0.042 + s * 0.137, 0.222, 0.358, 0.04, 0.008);
    box(g, 0xd89736, 0.399, 0.495, 0.042 + s * 0.074, 0.032, 0.085, 0.027);
  }
  box(g, 0x6d3b2b, 0.36, 0.532, 0.042, 0.097, 0.041, 0.187);
  body.add(solid(g));
  top.add(body);
  for (let s of [-1, 1]) {
    const leg = [];
    cyl(leg, 0x1c3541, 0, -0.18, 0, 0.093, 0.342, 0.083);
    box(leg, 0x442a23, 0, -0.343, 0.026, 0.196, 0.14, 0.3, 0.06);
    const m = solid(leg);
    m.position.set(s * 0.108, 0.416, 0);
    body.add(m);
  }
  top.add(plane(shadowTex, 1.45, 0.81, 0.09, 0.009, 0, true, 0.83));
  return top;
}
function setup() {
  scene = new T.Scene();
  camera = new T.PerspectiveCamera(43, 1, 0.1, 170);
  renderer = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  $("scene").appendChild(renderer.domElement);
  scene.add(new T.HemisphereLight(0xfff8ef, 0xffdbca, 1.73));
  sun = new T.DirectionalLight(0xfff4de, 2.15);
  Object.assign(sun.shadow.camera, { left: -12, right: 12, top: 8, bottom: -8, near: 0.5, far: 52 });
  sun.shadow.mapSize.set(2048, 1024);
  sun.shadow.bias = -0.00016;
  sun.shadow.normalBias = 0.018;
  sun.castShadow = true;
  scene.add(sun, sun.target);
  let fill = new T.DirectionalLight(0xd9ebff, 0.74);
  fill.position.set(3, 6, -6);
  scene.add(fill);
  scene.fog = new T.Fog(0xfaf6ec, 17, 51);
  const model = roomModel(),
    people = [0, 1, 2, 3].map((j) => person(false, j)),
    visitors = [2, 1, 0, 3].map((j) => person(true, j));
  for (let i = 0; i < N; i++) {
    const r = model.clone();
    r.door = r.getObjectByName("door");
    const plaque = plane(
      canvasMap(384, 200, (c) => (r.ctx = c)),
      1.22,
      0.66,
      0.82,
      2.4,
      0.126,
    );
    r.door.add(plaque);
    r.plaque = plaque;
    r.portal = plane(portalTex, 1.64, 3.045, 0, 1.53, 0.226);
    r.spill = plane(spillTex, 3.1, 2.7, 0, 0.089, 1.65, true);
    r.portal.renderOrder = 1;
    r.add(r.portal, r.spill);
    r.number = plane(plaque.material.map, 1.22, 0.66, 0, 2.4, 0.336);
    r.number.renderOrder = 2;
    r.add(r.number);
    const a = people[i % 4].clone(),
      b = visitors[i % 4].clone();
    rooms.push(r);
    guests.push(a);
    arrivals.push(b);
    scene.add(r, a, b);
  }
  sign = marquee();
  scene.add(sign);
  ground = plane(shadowTex, 43, 9, 8, -0.54, 1.8, true, 0.56);
  scene.add(ground);
}
// Each shot is framed around a real door. Camera offset keeps vertical text clear.
function shot(k) {
  const m = mobile,
    s = Math.min(high, wide / 0.98),
    unit = (h, w) => Math.min(high / h, wide / w);
  if (k === 0)
    return [m ? 0.476 : 0.653, m ? 0.586 : 0.477, m ? unit(9.55, 8.05) : unit(9.35, 14.85), 10.7, 53, 17, 0];
  if (k === 8)
    return [m ? 0.54 : 0.72, m ? 0.643 : 0.478, m ? unit(13, 8.2) : unit(10.7, 15.5), 12, 32, 12, focus - 1];
  const all = k >= 5;
  if (k === 1) return [m ? 0.27 : 0.419, m ? 0.565 : 0.608, m ? unit(10, 8.6) : unit(11, 14), 9, 55, 9, 14];
  if (k === 4)
    return [m ? 0.315 : 0.289, m ? 0.554 : 0.572, m ? unit(10, 6.9) : unit(10.6, 13.8), 9, 42, 8, 0];
  if (k === 2)
    return [m ? 0.267 : 0.265, m ? 0.55 : 0.564, m ? unit(10.3, 8.65) : unit(11.48, 16), 13, 12, 16, 0];
  return [
    m ? 0.21 : 0.143,
    m ? 0.55 : 0.58,
    m ? unit(12, all ? 11.82 : 10.9) : unit(12.3, all ? 20.6 : 18.5),
    all ? 34 : 22,
    all ? 3 : 10,
    all ? 26 : 17,
    0,
  ];
}
function move(actor, x, z, turn, walk, phase, scale = 1) {
  actor.position.set(x, 0.048, z);
  let body = actor.children[0];
  body.rotation.y = turn;
  body.position.y = 0.046 * walk * Math.abs(Math.sin(phase));
  body.rotation.z = 0.047 * walk * Math.sin(phase);
  body.children[1].rotation.x = Math.sin(phase) * 0.52 * walk;
  body.children[2].rotation.x = -body.children[1].rotation.x;
  actor.scale.setScalar(scale);
}
function render(t) {
  if (slide === 5 || slide === 10) {
    coaches(t);
    return;
  }
  if (slide > 8) return;
  let k = slide,
    back = from > k,
    sec = t / 1000;
  const travel = (k === 1 || from === 1) && from !== k && k !== 8 && from !== 8;
  const p = ease(sec / (travel ? 3.15 : k === 8 && from === 8 ? 0.68 : 1.55));
  const startShot = shot(from),
    endShot = shot(k);
  if (from === 8) startShot[6] = oldFocus - 1;
  if (from === 8 && k !== 8) startShot[6] = endShot[6];
  if (k === 8 && from !== 8 && focus > 31) startShot[6] = focus - 1;
  const v = startShot.map((x, i) => mix(x, endShot[i], p));
  let [fx, fy, scale, d, yaw, pitch, room] = v;
  if (k === 8 && from !== 8 && focus <= 31) {
    room = mix(startShot[6], endShot[6], ease(sec / 2.8));
  }
  if (travel) {
    let a = Math.sin(p * PI);
    yaw += 17 * a;
    pitch -= 8 * a;
    scale *= 1 + 0.14 * a;
    fx -= 0.12 * a;
  }
  if (k === 0 && from === 0) {
    let a = 1 - ease(sec / 3.35);
    yaw += a * 9;
    pitch += 5 * a;
    scale *= 1 - 0.09 * a;
  }
  if (k === 6 || k === 7) {
    const sweep = Math.sin(PI * ease(sec / 4.1));
    pitch += sweep * (k === 6 ? 24 : 13);
    yaw -= sweep * (k === 6 ? 4 : 13);
    scale *= 1 - 0.07 * sweep;
  }
  if (k === 3) pitch += Math.sin(PI * ease(sec / 3.7)) * 12;
  if (k === 5) {
    const sweep = Math.sin(PI * ease(sec / 3.3));
    yaw += sweep * 30;
    pitch -= sweep * 14;
    d -= sweep * 10;
  }
  if (k === 0 || k === 4 || k === 8) {
    yaw += pointer.x * 3;
    pitch += pointer.y * 1.9;
  }
  yaw *= PI / 180;
  pitch *= PI / 180;
  const origin = room * S;
  camera.position.set(
    origin - d * Math.sin(yaw) * Math.cos(pitch),
    1.65 + d * Math.sin(pitch),
    1.1 + d * Math.cos(yaw) * Math.cos(pitch),
  );
  camera.lookAt(origin, 1.65, 1.1);
  camera.fov = (2 * Math.atan(high / 2 / scale / d) * 180) / PI;
  camera.setViewOffset(wide, high, wide * (0.5 - fx), high * (0.5 - fy), wide, high);
  camera.updateProjectionMatrix();
  scene.fog.near = d + 3;
  scene.fog.far = d + 34;
  sun.target.position.set(origin + 4, 0, 0);
  sun.position.set(origin - 4, 12, 8);
  ground.position.x = origin + 8;
  const begin = Math.max(0, Math.floor(room) - 7);
  const signScale = (from === 0 ? 1 - p : 0) + (k === 0 ? p : 0);
  sign.visible = begin === 0 && signScale > 0.001;
  sign.scale.setScalar(smooth(signScale));
  let shift = k === 3 ? ease((sec - 0.82) / 2.07) : k === 4 ? 1 : 0;
  const amount = k === 6 ? ease((sec - 0.78) / 2.88) : k === 7 || k === 8 ? 1 : 0;
  const openOne = k === 3 ? ease((sec - 1.65) / 1.12) : k === 4 ? 1 - ease((sec - 0.28) / 0.94) : 0;

  const isLine = k === 5 || k === 6 || k === 7;

  let enter = k === 4 ? ease((sec - 0.28) / 1.69) : 0;

  for (let i = 0; i < N; i++) {
    const r = rooms[i],
      a = guests[i],
      b = arrivals[i],
      j = begin + i;
    const x = j * S,
      dx = x - origin;
    r.visible = dx > -24 && dx < 41;
    a.visible = r.visible;
    b.visible = false;
    if (!r.visible) continue;
    r.position.x = x;
    labelRoom(r, j + 1);
    const highlight = k === 8 && j === focus - 1;
    r.number.material.color.set(highlight ? 0xffffff : 0xfffdf3);
    r.number.scale.setScalar(highlight ? 1.15 : 1);
    let off = (shift + amount * (j + 1)) * S;
    let walk = Math.sin((k === 3 ? shift : amount) * PI);
    const closing = k === 7 && j % 2 === 0 ? 1 - ease((sec - 0.14 - j * 0.09) / 0.97) : 0;
    setOpen(
      r,
      j === 0 && openOne
        ? openOne
        : j % 2 === 0
          ? Math.max(k === 6 ? ease((sec - 2.46 - j * 0.114) / 0.86) : 0, closing)
          : 0,
    );
    if (k === 8) {
      const pick = 1 + 0.09 * ease((sec - (from === 8 ? 0.3 : 2.13)) / 0.65) * (j === focus - 1);
      if (j % 2 === 0) {
        a.visible = false;
        b.visible = true;
        move(b, x, 1.18, -0.18, 0, 0, pick);
      } else move(a, x, 1.18, -0.25, 0, 0, pick);
      continue;
    }
    a.visible = x + off - origin < 39;
    move(a, x + off, 1.13 + 0.58 * walk, -0.21 + 1.76 * smooth(walk * 2.4), walk ** 0.5, off * 4.7);
    if (k >= 2 && k <= 4 && j === 0) {
      const arrive = k === 2 ? ease((sec - (travel ? 2.14 : 0)) / 1.26) : 1;
      b.visible = arrive > 0.001;
      move(
        b,
        -1.26 * (1 - enter),
        2.79 + (1 - arrive) * 1.65 - enter * 1.62,
        0.36 + 2.5 * Math.sin(enter * PI) - 0.54 * enter,
        Math.sin((k === 2 ? arrive : enter) * PI),
        9 * (arrive + enter),
        arrive,
      );
    }
    if (isLine) {
      let q = k === 7 ? ease((sec - 0.2 - j * 0.19) / 2.31) : 0;
      let show = k === 5 ? ease((sec - 0.39 - j * 0.082) / 1.32) : 1;
      const xx = mix(j * S - 1.16, j * 2 * S, q);
      b.visible = show > 0 && xx < 41;
      move(
        b,
        xx,
        2.872 - 1.742 * q + (1 - show) * 1.58,
        -0.19 + 2.14 * Math.sin(q * PI),
        Math.sin((k === 5 ? show : q) * PI),
        xx * 4 + q * 8 + show * 6,
        show * 0.91 + 0.09 * q,
      );
    }
  }
  renderer.render(scene, camera);
}
const pointer = { x: 0, y: 0 },
  goal = { x: 0, y: 0 };
const length = [3.4, 3.4, 3.65, 4, 2.35, 3.6, 4.9, 4.6, 2.9, 0, 4, 0, 0, 0, 0, 0];
function tick(now) {
  let dt = Math.max(0, now - start);
  if (reduced.matches) dt = 60000;
  pointer.x = mix(pointer.x, goal.x, 0.12);
  pointer.y = mix(pointer.y, goal.y, 0.12);
  if (!failed) render(dt);
  else fallback(dt);
  frame = 0;
  if (dt < length[slide] * 1000 || Math.abs(goal.x - pointer.x) + Math.abs(goal.y - pointer.y) > 0.007)
    frame = requestAnimationFrame(tick);
}
function resize() {
  wide = $("deck").clientWidth;
  high = $("deck").clientHeight;
  mobile = wide / high <= 0.9;
  if (!failed) {
    renderer.setPixelRatio(Math.min(2, devicePixelRatio, 1900 / Math.max(wide, high)));
    renderer.setSize(wide, high, false);
    render(reduced.matches ? 60000 : performance.now() - start);
  }
}
function pad(n) {
  return String(n).padStart(2, "0");
}
function go(n, replay = false, initial = false) {
  if (n < 0 || n >= slides.length) return;
  if (!initial && !replay && n === slide) return;
  from = initial || replay ? Math.max(0, n - 1) : slide;
  slide = n;
  if (n === 6) from = 6;
  if (n === 8) oldFocus = focus;
  if (n === 0) from = 0;
  if (n === 8 && from !== 7) from = 7;
  if (n !== 0 && n !== 8 && Math.abs(from - n) > 1) from = n - 1;
  const a = slides[n];
  $("deck").className = n === 0 ? "" : n === 8 ? "end" : "story";
  $("heading").innerHTML = a[1];
  $("heading").lang = n ? "th" : "en";
  $("desc").innerHTML = a[2];
  $("counter").textContent = pad(n + 1);
  $("next").firstChild.textContent = a[3];
  $("back").hidden = $("repeat").hidden = n === 0;
  $("lab").hidden = n !== 8;
  for (let id of ["links", "dots"])
    Array.from($(id).children).forEach((b, i) => {
      if (i === n) b.setAttribute("aria-current", "step");
      else b.removeAttribute("aria-current");
      b.classList.toggle("done", i < n);
    });
  if (!reduced.matches && !initial) {
    for (let id of ["heading", "desc"])
      $(id).animate(
        [
          { opacity: 0, transform: "translateY(12px)" },
          { opacity: 1, transform: "none" },
        ],
        {
          duration: 570,
          easing: "cubic-bezier(.19,1,.22,1)",
          delay: id === "desc" ? 135 : 0,
          fill: "backwards",
        },
      );
  }
  $("deck").dataset.page = n;
  reveal(n);
  const groups = {
    3: ["1 → 2", "2 → 3", "3 → 4"],
    6: ["1 → 2", "2 → 4", "3 → 6"],
    7: ["1 → 1", "2 → 3", "3 → 5"],
  };
  $("legend").replaceChildren();
  if (groups[n]) {
    for (const [i, line] of groups[n].entries()) {
      const el = document.createElement("span");
      el.textContent = line;
      $("legend").append(el);
      if (!reduced.matches)
        el.animate(
          [
            { transform: "translateY(8px)", opacity: 0 },
            { transform: "translateY(0)", opacity: 1 },
          ],
          { duration: 440, delay: 650 + i * 550, fill: "backwards" },
        );
    }
  }
  if (
    !reduced.matches &&
    ((from === 4 && n === 5) || n === 0 || from === 8 || Math.abs(n - from) > 1) &&
    !initial
  ) {
    $("scene").animate(
      [
        { opacity: 0, filter: "blur(7px)" },
        { opacity: 1, filter: "blur(0px)" },
      ],
      { duration: 600 },
    );
  }

  if (!initial) history.replaceState(null, "", location.pathname + location.search + "#" + (n + 1));
  cancelAnimationFrame(frame);
  start = performance.now();
  frame = requestAnimationFrame(tick);
}
function inspect() {
  const v = $("room").value;
  let ok = /^\d+$/.test(v) && +v >= 1 && +v < 1000000;
  $("result").textContent = ok
    ? +v % 2
      ? "แขกใหม่คนที่ " + (+v + 1) / 2
      : "แขกเดิมจากห้อง " + +v / 2
    : "ใส่เลข 1 ถึง 999999";
  if (!ok) return;
  $("less").disabled = +v === 1;
  $("more").disabled = +v === 999999;
  if (focus === +v || slide !== 8) return;
  oldFocus = focus;
  focus = +v;
  from = 8;
  if (Math.abs(oldFocus - focus) > 4) oldFocus = focus;
  cancelAnimationFrame(frame);
  start = performance.now();
  frame = requestAnimationFrame(tick);
}
// Vector room assignments remain available on devices without WebGL 2.
let flat;
function fallback(ms = 10000) {
  if (slide >= 9 && slide !== 10) return;
  if (!flat) {
    flat = document.createElement("canvas");
    $("scene").replaceChildren(flat);
  }
  const w = wide,
    h = high,
    k = slide,
    t = ms / 1000,
    side = !mobile && (k === 0 || k === 8);
  flat.width = w * 2;
  flat.height = h * 2;
  const c = flat.getContext("2d");
  c.scale(2, 2);
  const size = Math.min(((side ? 0.54 : 1) * w) / (mobile ? 4.3 : side ? 4.5 : 7.35), h / 5);
  if (k === 5 || k === 10) {
    const bw = Math.min(w * 0.84, h * 0.8);
    c.translate(w * 0.5, h * 0.57);
    c.scale(bw, bw);
    for (let i = k === 5 ? 0 : 4; i >= 0; i--) {
      c.save();
      c.translate(-0.46 + i * 0.05 + (1 - ease((t - i * 0.16) / 1.7)), (k === 5 ? 0 : 0.18) - i * 0.106);
      c.scale(1 - i * 0.09, 1 - i * 0.09);
      rect(0, -0.17, 0.92, 0.27, i % 2 ? "#157565" : "#ac3022", 0.033);
      for (let j = 0; j < 7; j++) rect(0.139 + j * 0.108, -0.139, 0.088, 0.12, "#ffddb0", 0.012);
      for (let x of [0.16, 0.74]) rect(x, 0.055, 0.095, 0.095, "#263837", 0.048);
      c.fillStyle = "#fff3d7";
      c.font = "bold .062px Georgia";
      c.fillText(pad(i + 1), 0.026, -0.054);
      c.fillText("…", 0.827, 0.068);
      c.restore();
    }
    return;
  }
  c.translate(side ? w * 0.49 : 0, h * (k === 8 && mobile ? 0.65 : 0.55) - size * 0.91);
  c.scale(size, size);
  function rect(x, y, a, b, color, r = 0) {
    c.fillStyle = color;
    c.beginPath();
    c.roundRect(x, y, a, b, r);
    c.fill();
  }
  const head = k === 8 ? focus - 1 : 0;
  for (let i = 0; i < 10; i++) {
    let n = i + head + 1,
      empty = (k === 3 && i === 0) || (k === 6 && i % 2 === 0);
    rect(i, 0, 1.01, 1.63, "#ebc492");
    rect(i + 0.107, 0.104, 0.786, 1.55, "#fff0cb");
    rect(i + 0.157, 0.164, 0.686, 1.5, empty ? "#fff4bd" : "#104c46");
    rect(i, 1.6, 1.01, 0.66, "#9b241b");
    rect(i, 2.18, 1.01, 0.022, "#edbf78");
    c.fillStyle = empty ? "#8c3723" : "#fff4cb";
    c.font = "bold " + Math.min(0.27, 1 / String(n).length) + "px Georgia";
    c.textAlign = "center";
    c.fillText(n, i + 0.5, 0.58);
  }
  function guest(x, y, red) {
    rect(x - 0.14, y - 0.46, 0.28, 0.51, red ? "#eb4833" : "#2487b0", 0.08);
    rect(x - 0.178, y - 0.78, 0.356, 0.36, "#ffbf84", 0.16);
    rect(x - 0.186, y - 0.825, 0.372, 0.172, "#402623", 0.085);
    for (let j of [-1, 1]) rect(x + j * 0.065 - 0.018, y - 0.601, 0.035, 0.051, "#291909", 0.02);
  }
  for (let i = 0; i < 10; i++) {
    if (k === 8) guest(i + 0.5, 1.57, (i + head) % 2 === 0);
    else {
      const u = k === 3 ? ease(t / 2) : k === 4 ? 1 : k === 6 ? (i + 1) * ease(t / 2.7) : k === 7 ? i + 1 : 0;
      guest(i + 0.5 + u, 1.6, false);
      if (k >= 5 || (k >= 2 && k <= 4 && i === 0)) {
        const v = k === 4 || k === 7 ? ease(t / 2) : 0;
        guest(i + 0.22 + (i + 0.28) * v, 2.1 - 0.5 * v, true);
      }
    }
  }
}
function next() {
  go((slide + 1) % slides.length);
}
function prev() {
  go(slide - 1);
}
function replay() {
  go(slide, true);
}
function jump(i) {
  $("chapters").close();
  go(i);
}
function init() {
  $("total").textContent = pad(slides.length);
  for (let i = 0; i < slides.length; i++) {
    for (let id of ["links", "dots"]) {
      const b = document.createElement("button");
      b.setAttribute("aria-label", slides[i][0]);
      b.title = slides[i][0];
      if (id === "links") b.innerHTML = "<span>" + pad(i + 1) + "</span>" + slides[i][0];
      b.onclick = () => jump(i);
      $(id).append(b);
    }
  }
  $("menu").onclick = () => $("chapters").showModal();
  $("close").onclick = () => $("chapters").close();
  $("next").onclick = next;
  $("back").onclick = prev;
  $("repeat").onclick = replay;
  $("room").oninput = inspect;
  $("room").onfocus = () => $("room").select();
  for (let id of ["less", "more"])
    $(id).onclick = () => {
      $("room").value = Math.max(
        1,
        Math.min(999999, (Number($("room").value) || 0) + (id === "more" ? 1 : -1)),
      );
      inspect();
    };
  inspect();
  if (!document.fullscreenEnabled) $("full").hidden = true;
  $("full").onclick = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch {
      $("full").hidden = true;
    }
  };
  document.onfullscreenchange = () => {
    const fs = !!document.fullscreenElement;
    $("full").title = fs ? "ออกจากเต็มหน้าจอ" : "เต็มหน้าจอ";
    $("full").setAttribute("aria-label", $("full").title);
    $("full")
      .querySelector("path")
      .setAttribute("d", fs ? "M9 4v5H4m16 0h-5V4M4 15h5v5m6 0v-5h5" : "M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5");
  };
  addEventListener("keydown", (e) => {
    if (e.target.tagName === "INPUT" || $("chapters").open || e.altKey || e.metaKey || e.ctrlKey) return;
    let action = {
      ArrowRight: next,
      PageDown: next,
      ArrowLeft: prev,
      PageUp: prev,
      Home: () => go(0),
      End: () => go(slides.length - 1),
      r: replay,
      f: () => $("full").click(),
    }[e.key];
    if (e.key === " " && e.target.tagName !== "BUTTON") action = next;
    if (action) {
      e.preventDefault();
      action();
    }
  });
  let touch;
  $("deck").addEventListener(
    "touchstart",
    (e) => {
      touch = e.touches.length === 1 ? e.touches[0] : null;
    },
    { passive: true },
  );
  $("deck").addEventListener(
    "touchend",
    (e) => {
      if (!touch) return;
      const dx = e.changedTouches[0].clientX - touch.clientX,
        dy = e.changedTouches[0].clientY - touch.clientY;
      if (Math.abs(dx) > 50 && Math.abs(dx) > 1.6 * Math.abs(dy)) dx < 0 ? next() : prev();
      touch = null;
    },
    { passive: true },
  );
  addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse" || reduced.matches || mobile || failed || ![0, 4, 8].includes(slide))
      return;
    goal.x = e.clientX / wide - 0.5;
    goal.y = e.clientY / high - 0.5;
    if (!frame) frame = requestAnimationFrame(tick);
  });
  try {
    setup();
    renderer.domElement.addEventListener("webglcontextlost", () => {
      failed = true;
      fallback();
    });
  } catch (e) {
    console.warn(e);
    failed = true;
  }
  const hash = Number(location.hash.slice(1));
  start = performance.now();
  resize();
  go(Number.isInteger(hash) && hash > 0 && hash <= slides.length ? hash - 1 : 0, false, true);
  addEventListener("resize", () => {
    resize();
    if (failed) fallback();
  });
}
// The coach has no rear cap in the visible section. Its windows continue into the fog.
let depot,
  fleet = [];
const paint = [0xb82f22, 0x13766b, 0xde8622, 0x32568a, 0x974757];
function coach(color) {
  const g = [],
    bus = new T.Group(),
    ivory = 0xffe0a0,
    ink = 0x123336;
  box(g, color, 12, 1.18, 0, 24, 1.83, 2.04, 0.18);
  box(g, ivory, 12, 1.76, 0, 24, 1.01, 2.08, 0.17);
  box(g, color, 12, 2.27, 0, 24, 0.17, 2.01, 0.08);
  box(g, 0xffdf92, 12, 0.96, 1.025, 23.95, 0.076, 0.032);
  box(g, 0x71271d, 12, 0.4, 1.025, 23.96, 0.055, 0.038);
  for (let j = 0; j < 20; j++) {
    const x = 0.76 + 1.17 * j;
    box(g, ink, x, 1.75, 1.03, 1.015, 0.78, 0.11, 0.06);
    box(g, 0x245463, x, 1.75, 1.087, 0.96, 0.714, 0.015);
    const skin = [0xffb678, 0xae5d32, 0xfcc486][j % 3];
    box(g, color, x, 1.46, 1.105, 0.44, 0.15, 0.12, 0.05);
    ball(g, skin, x, 1.705, 1.12, 0.214, 0.212, 0.121);
    ball(g, 0x39232a, x, 1.85, 1.105, 0.226, 0.157, 0.154);
    for (let s of [-1, 1]) ball(g, ink, x + s * 0.079, 1.707, 1.24, 0.019, 0.03, 0.017);
    if (j % 4 === 0 || j % 4 === 3) {
      cyl(g, 0x222328, x + 0.25, 0.421, 0.92, 0.405, 0.4, 0.405, PI / 2);
      cyl(g, ivory, x + 0.25, 0.421, 1.135, 0.265, 0.045, 0.265, PI / 2);
      cyl(g, color, x + 0.25, 0.421, 1.17, 0.16, 0.06, 0.16, PI / 2);
      cyl(g, gold, x + 0.25, 0.421, 1.21, 0.067, 0.04, 0.067, PI / 2);
    }
  }
  for (let s of [-1, 1]) {
    box(g, ink, -0.02, 1.649, 0.43 * s, 0.118, 0.794, 0.82, 0.052);
    box(g, 0x285566, -0.084, 1.649, 0.43 * s, 0.017, 0.68, 0.72);
    box(g, 0x332324, -0.08, 1.414, 0.43 * s, 0.04, 0.028, 0.5, 0);
    ball(g, gold, -0.065, 0.822, s * 0.73, 0.119, 0.185, 0.185);
    ball(g, 0xfff9c6, -0.141, 0.822, s * 0.73, 0.087, 0.132, 0.132);
  }
  box(g, 0xffcc73, -0.053, 0.436, 0, 0.22, 0.145, 2.08, 0.052);
  box(g, 0x173338, -0.079, 0.853, 0, 0.06, 0.652, 0.973, 0.03);
  box(g, ivory, -0.12, 2.166, 0, 0.157, 0.413, 1.25, 0.066);
  const mesh = solid(g);
  mesh.receiveShadow = false;
  mesh.castShadow = false;
  bus.add(mesh);
  bus.add(
    plane(shadowTex, 29, 3.55, 9.5, -0.014, 0, true, 0.68),
    plane(shadowTex, 10, 3.3, 3, -0.011, 0, true, 0.73),
  );
  return bus;
}
function buildDepot() {
  depot = new T.Scene();
  depot.fog = new T.Fog(0xfaf6ec, 14, 26);
  depot.add(new T.HemisphereLight(0xfff6e8, 0xffe4ce, 2));
  const lamp = new T.DirectionalLight(0xfff3dd, 2.12);
  lamp.position.set(-7, 10, 6);
  depot.add(lamp);
  const models = paint.map(coach);
  for (let i = 0; i < 12; i++) {
    const bus = models[i % 5].clone();
    const sign = plane(
      canvasMap(256, 96, (c) => {
        c.fillStyle = "#ffe1a0";
        c.font = "bold 88px Georgia";
        c.textAlign = "center";
        c.fillText(pad(i + 1), 128, 76);
      }),
      0.87,
      0.33,
      -0.115,
      0.856,
      0,
    );
    sign.rotation.y = -PI / 2;
    const dest = plane(
      canvasMap(256, 96, (c) => {
        c.fillStyle = "#9b2517";
        c.font = "bold 104px Georgia";
        c.textAlign = "center";
        c.fillText("∞", 128, 80);
      }),
      1,
      0.36,
      -0.204,
      2.17,
      0,
    );
    dest.rotation.y = -PI / 2;
    bus.add(sign, dest);
    depot.add(bus);
    fleet.push(bus);
  }
}
function coaches(ms) {
  if (!depot) buildDepot();
  const t = ms / 1000,
    single = slide === 5,
    count = single ? 1 : 12;
  const rise = ease(t / 3.5),
    distance = single ? 10 : 13;
  const yaw = ((single ? 35 + 12 * rise : 56 - 13 * rise) * PI) / 180;
  const pitch = ((single ? 11 : 14 + 11 * rise) * PI) / 180;
  const scale = single ? Math.min(high / 6.8, wide / 7.1) : Math.min(high / 12.4, wide / 11);
  const ax = single ? 0.8 : 1,
    az = single ? 0 : -2.2;
  camera.position.set(
    ax - distance * Math.cos(pitch) * Math.sin(yaw),
    1.1 + distance * Math.sin(pitch),
    az + distance * Math.cos(pitch) * Math.cos(yaw),
  );
  camera.lookAt(ax, 1.1, az);
  camera.fov = (360 / PI) * Math.atan(high / (2 * scale * distance));
  camera.setViewOffset(
    wide,
    high,
    wide * (single ? 0.244 : 0.102),
    high * (single ? -0.078 : -0.054),
    wide,
    high,
  );
  for (let i = 0; i < fleet.length; i++) {
    const bus = fleet[i];
    bus.visible = i < count;
    bus.position.set((1 - ease((t - i * 0.154) / 1.72)) * 13, 0, -i * 3.22);
  }
  renderer.render(depot, camera);
}
const chart = $("chart");

const pairs = [];
for (let sum = 2; sum <= 6; sum++) for (let b = 1; b < sum; b++) pairs.push([b, sum - b]);
function matchSeat(b, s) {
  const d = b + s - 2,
    rank = (d * (d + 1)) / 2 + b;
  return { rank, room: rank * 2 - 1, d };
}
let timers = [];
function after(ms, fn) {
  if (reduced.matches) fn();
  else timers.push(setTimeout(fn, ms));
}
function reveal(k) {
  timers.forEach(clearTimeout);
  timers = [];
  chart.replaceChildren();
  const diagram = k >= 9 && k !== 10;
  chart.hidden = !diagram;
  $("scene").hidden = diagram;
  if (!diagram) return;
  if (k === 9 || k === 13) {
    const prime = k === 13,
      values = prime ? [2, 3, 5, 7] : [3, 1, 2];
    const fmt = (v, j) => (prime ? v ** (j + 1) : v + j * 3);
    chart.innerHTML =
      '<div class="alloc">' +
      values
        .map(
          (v, i) =>
            '<div class="lane lane' +
            i +
            '"><strong>' +
            (i ? "รถคันที่ " + i : "แขกเดิม") +
            "</strong>" +
            Array.from(
              { length: 4 },
              (_, j) =>
                '<span style="--i:' +
                (j * 3 + i) +
                '">' +
                (prime ? "<small>" + v + "<sup>" + (j + 1) + "</sup></small>" : "") +
                fmt(v, j) +
                "</span>",
            ).join("") +
            "<em>…</em></div>",
        )
        .join("") +
      '</div><div class="explain">' +
      (prime
        ? "ฐานต่างกันจึงไม่ชนกัน เพราะทุกฐานเป็นจำนวนเฉพาะ ห้อง 1, 6 และ 10 ยังว่าง"
        : "ถ้ามีรถ 3 คัน ก็แบ่งชุดละ 4 ห้อง เพราะต้องนับแขกเดิมอีกหนึ่งกลุ่ม") +
      "</div>";
  }
  if (k === 11) {
    let body = '<div class="grid"><small>คัน / ที่นั่ง</small>';
    for (let s = 1; s <= 5; s++) body += "<strong>" + s + "</strong>";
    for (let b = 1; b <= 5; b++) {
      body += "<strong>รถ " + b + "</strong>";
      for (let s = 1; s <= 5; s++) {
        const { rank, room, d } = matchSeat(b, s);
        body +=
          '<button aria-label="รถ ' +
          b +
          " ที่นั่ง " +
          s +
          " ห้อง " +
          room +
          '" data-diag="' +
          d +
          '" data-b="' +
          b +
          '" data-s="' +
          s +
          '" data-r="' +
          rank +
          '">' +
          room +
          "</button>";
      }
    }
    chart.innerHTML =
      body +
      '</div><output id="reading"></output><div class="explain">ตัวเลขในตารางคือเลขห้อง · แตะช่องเพื่อดูคิว</div>';
    const cells = Array.from(chart.querySelectorAll("button"));
    function select(b, s) {
      const { rank, room, d } = matchSeat(b, s);
      for (let el of cells) {
        el.classList.toggle("visited", +el.dataset.r < rank);
        el.classList.toggle("on", +el.dataset.diag === d);
        el.setAttribute("aria-pressed", String(+el.dataset.r === rank));
      }
      $("reading").textContent = "รถ " + b + " · ที่นั่ง " + s + "  →  คิว " + rank + "  →  ห้อง " + room;
    }
    cells.forEach(
      (el) =>
        (el.onclick = () => {
          timers.forEach(clearTimeout);
          select(+el.dataset.b, +el.dataset.s);
        }),
    );
    if (reduced.matches) select(2, 2);
    else select(1, 1);
    if (!reduced.matches) pairs.forEach(([b, s], i) => after(i * 730, () => select(b, s)));
  }
  if (k === 12) {
    chart.innerHTML =
      '<div class="ticket"><div class="ticketBody"><strong>Hilbert’s Express</strong><div class="fields"><label>รถคันที่<input id="coach" inputmode="numeric" maxlength="6" value="3"></label><label>ที่นั่ง<input id="seat" inputmode="numeric" maxlength="6" value="2"></label></div></div><div class="stub">ห้องพัก<output id="assigned" aria-live="polite"></output></div></div><div id="proof" class="explain"></div>';
    function assign() {
      let [b, s] = [$("coach").value, $("seat").value];
      if ([b, s].some((x) => !/^\d{1,6}$/.test(x) || +x === 0)) {
        $("assigned").textContent = "—";
        $("proof").textContent = "กรอกตัวเลข 1 ถึง 999,999 ทั้งสองช่อง";
        return;
      }
      b = +b;
      s = +s;
      let { rank, room, d } = matchSeat(b, s);
      let num = (x) => x.toLocaleString("en-US");
      $("assigned").textContent = num(room);
      $("assigned").style.fontSize = room >= 1000000 ? "1.15em" : room >= 1000 ? "1.8em" : "3.4em";
      $("proof").textContent =
        "ก่อนแนวนี้มี " +
        num(rank - b) +
        " คน คุณอยู่ลำดับที่ " +
        num(b) +
        " ในแนวนี้ จึงได้คิว " +
        num(rank) +
        " และห้องเลขคี่ลำดับที่ " +
        num(rank);
    }
    for (const id of ["coach", "seat"]) {
      $(id).oninput = assign;
      $(id).onfocus = () => $(id).select();
    }
    assign();
  }
  if (k === 14 || k === 15) {
    const flip = k === 15,
      bitRows = ["01101", "10011", "00100", "01011", "11000"];
    let html = '<div class="bits">';
    bitRows.forEach((row, i) => {
      html +=
        "<div><strong>ห้อง " +
        (i + 1) +
        "</strong>" +
        [...row]
          .map(
            (val, j) =>
              '<span class="' + (i === j ? "chosen" : "") + '" style="--i:' + i + '">' + val + "</span>",
          )
          .join("") +
        "…</div>";
    });
    html += '<div class="continued">⋮</div>';
    if (flip)
      html +=
        '<div class="missing"><strong>รหัสใหม่</strong>' +
        bitRows.map((r, i) => '<span style="--i:' + i + '">' + (1 - Number(r[i])) + "</span>").join("") +
        "…</div>";
    chart.innerHTML =
      html +
      '</div><div class="explain">' +
      (flip
        ? "ไม่ว่าจะจัดรายชื่ออย่างไร ก็สร้างรหัสที่ขาดไปได้เสมอ นี่คืออนันต์ที่นับไม่ได้"
        : "ตารางนี้แสดงแค่ 5 ตำแหน่งแรกของ 5 ห้องแรก ลองมองตามจุดสีแดง") +
      "</div>";
  }
}

init();
