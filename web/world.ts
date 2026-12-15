import * as T from "three";
const scene = new T.Scene(),
  cam = new T.PerspectiveCamera(53, 1, 0.06, 110),
  renderer = new T.WebGLRenderer({ antialias: false });
document.body.prepend(renderer.domElement);
function resize() {
  cam.aspect = innerWidth / innerHeight;
  cam.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
}
resize();
window.onresize = resize;
scene.background = new T.Color(0xffdfb6);
scene.fog = new T.FogExp2(0xffe4bf, 0.028);
const sun = new T.DirectionalLight(0xffe0aa, 2.2);
sun.position.set(-10, 15, 6);
scene.add(sun, new T.HemisphereLight(0xfffaff, 0x977493, 1.75));
const cube = new T.BoxGeometry(),
  leaf = new T.DodecahedronGeometry(),
  materials = new Map<number, T.Material>();
function box(
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  c: number,
  parent: T.Object3D = scene,
  geometry: T.BufferGeometry = cube,
) {
  if (!materials.has(c))
    materials.set(
      c,
      new T.MeshStandardMaterial({ color: c, flatShading: true }),
    );
  const m = new T.Mesh(geometry, materials.get(c));
  m.scale.set(w, h, d);
  m.position.set(x, y, z);
  parent.add(m);
  return m;
}
const cream = 0xffe4ad,
  slate = 0x343752,
  brick = 0xb75539,
  gold = 0xffbe37;
const palette = [0x257b89, 0xef893c, 0xa65573, 0x4e8466, 0x4651ab, 0x812131];
function person(i: number, x: number, z: number) {
  const g = new T.Group();
  scene.add(g);
  g.position.set(x, 0, z);
  const coat = box(0, 0.95, 0, 0.62, 0.72, 0.39, palette[i], g);
  const skin = [0xf6bf88, 0xce825c, 0xffcd92, 0xa65f42, 0xeaa671, 0xf1b28a][i];
  box(0, 1.56, 0, 0.59, 0.56, 0.54, skin, g);
  box(
    0,
    1.83,
    -0.035,
    0.65,
    0.25,
    0.63,
    [0x613124, 0x382337, 0xbd5827, 0x281e28, 0x553228, 0xeee4cc][i],
    g,
  );
  box(0, 1.61, -0.24, 0.61, 0.35, 0.14, 0x462d33, g);
  box(0, 1, -0.25, 0.49, 0.54, 0.23, 0x813e28, g);
  box(0, 1.08, -0.38, 0.46, 0.12, 0.04, gold, g);
  box(0, 1.27, 0, 0.68, 0.13, 0.49, gold, g);
  if (i === 5) box(0, 2, 0, 0.95, 0.12, 0.95, slate, g);
  const limbs: T.Mesh[] = [];
  for (const s of [-1, 1]) {
    box(0.14 * s, 1.57, 0.28, 0.07, 0.1, 0.04, slate, g);
    limbs.push(
      box(s * 0.16, 0.33, 0, 0.25, 0.65, 0.28, slate, g),
      box(s * 0.41, 0.96, 0, 0.19, 0.59, 0.29, palette[i], g),
    );
    box(0, -0.46, 0.09, 1, 0.28, 1.3, 0x402634, limbs.at(-2));
    box(0, -0.5, 0, 0.95, 0.3, 1, skin, limbs.at(-1));
  }
  box(0, 0.055, 0, 0.58, 0.012, 0.38, 0x64513e, g, leaf);
  return {
    g,
    animate(t: number, walk = false) {
      coat.position.y = 0.95 + 0.017 * Math.sin(t * 3 + x);
      limbs.forEach(
        (m, j) =>
          (m.rotation.x =
            (walk ? 0.75 : 0.05) *
            Math.sin(t * (walk ? 11 : 3) + x) *
            [1, -1, -1, 1][j]),
      );
    },
  };
}
function label(title: string, x: number, y: number, z: number, w: number) {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 96;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#20253c";
  ctx.fillRect(0, 0, 512, 96);
  ctx.strokeStyle = "#f6c56b";
  ctx.lineWidth = 6;
  ctx.strokeRect(5, 5, 502, 86);
  ctx.fillStyle = "#ffe7ac";
  ctx.textAlign = "center";
  ctx.font = "bold 54px Georgia";
  ctx.fillText(title, 256, 67);
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  const m = new T.Mesh(
    new T.PlaneGeometry(w, (w * 96) / 512),
    new T.MeshBasicMaterial({ map, side: T.DoubleSide }),
  );
  m.position.set(x, y, z);
  scene.add(m);
}
box(0, -0.2, 0, 110, 0.4, 110, 0x95b75b);
box(0, 0, 0, 5, 0.03, 40, 0xe3bb84);
box(0, 0.01, 0, 32, 0.03, 4, 0xe3bb84);
box(0, 0.02, -11, 19, 0.04, 10, 0xc46a54);
for (let i = -9; i <= 9; i++) box(i, 0.042, -11, 0.03, 0.005, 10, 0x994936);
for (let i = -16; i <= -6; i++) box(0, 0.042, i, 19, 0.005, 0.03, 0x994936);
function hall(x: number, z: number, width: number) {
  box(x, 4, z, width, 8, 6, brick);
  for (const y of [0.5, 4, 7.9]) box(x, y, z, width + 0.35, 0.32, 6.35, cream);
  for (let j = 1; j < width; j += 2)
    for (const y of [2.3, 6]) {
      box(x + j - width / 2, y, z + 3, 1.27, 2, 0.18, cream);
      box(x + j - width / 2, y, z + 3.1, 1, 1.7, 0.1, slate);
      box(x + j - width / 2, y, z + 3.16, 0.075, 1.7, 0.06, cream);
    }
  box(
    x,
    9,
    z,
    width * 0.76,
    2.4,
    4.8,
    slate,
    scene,
    new T.CylinderGeometry(0.45, 1, 1, 4),
  ).rotation.y = Math.PI / 4;
}
hall(0, -20, 38);
hall(-19, -10, 12);
hall(19, -10, 12);
box(0, 6, -18, 5, 12, 5, brick);
box(0, 12, -18, 5.6, 0.5, 5.6, cream);
box(0, 14, -18, 4, 4, 4, slate, scene, new T.ConeGeometry(1, 1, 4)).rotation.y =
  Math.PI / 4;
box(0, 10, -15.45, 1.25, 1.25, 0.15, cream, scene, leaf);
box(0, 10.4, -15.25, 0.12, 0.8, 0.1, slate);
box(0.28, 10, -15.25, 0.6, 0.12, 0.1, slate);
label("RED SQUARE", 0, 5, -15.3, 6);
for (const s of [-1, 1]) {
  box(4 * s, 4, -15, 1.7, 6, 0.2, 0x9c2037);
  box(4 * s, 5, -14.87, 0.93, 0.93, 0.1, gold).rotation.z = 0.785;
  for (let i = 0; i < 5; i++) person(i, s * (3 + i * 1.5), -14 + Math.sin(i));
}
// Open reading room
box(-10, 0.015, 0, 9, 0.05, 9, 0xb47c51);
box(-10, 4.6, 0, 10, 0.5, 10, slate);
for (const x of [-14, -6])
  for (const z of [-4, 4]) box(x, 2.3, z, 0.52, 4.6, 0.52, cream);
label("LIBRARY", -10, 4.5, 5.02, 5.5);
for (const x of [-12, -8]) {
  box(x, 1.65, -3.6, 3.8, 3.3, 0.6, 0x61382b);
  for (let j = 0; j < 4; j++)
    for (let i = 0; i < 12; i++)
      box(
        x - 1.65 + i * 0.3,
        0.44 + j * 0.77,
        -3.22,
        0.26,
        0.5 + (i % 3) * 0.08,
        0.25,
        palette[(i + j) % 6],
      );
}
const trees: number[][] = [];
const crowns: T.Mesh[] = [];
for (let i = 0; i < 69; i++) {
  const x =
      i < 9 ? [-5, 5, 9, 12, 7, -11, -7, 12, -11][i] : Math.sin(i * 3.7) * 24,
    z = i < 9 ? [6, 7, 4, -4, 11, 9, -6, 10, 12][i] : Math.cos(i * 3.7) * 21;
  trees.push([x, z]);
  box(x, 1.7, z, 0.55, 3.4, 0.55, 0x734134);
  crowns.push(
    box(
      x,
      4 + (i % 3) * 0.4,
      z,
      2.2,
      2.6,
      2.1,
      [0xe58e29, 0xc44d29, 0xfabe3e, 0x779544][i % 4],
      scene,
      leaf,
    ),
  );
  box(x + 0.6, 0.012, z, 2, 0.01, 1.45, 0x7c9c4e, scene, leaf);
}
for (let i = 0; i < 240; i++)
  box(
    Math.sin(i * 7) * 14,
    0.053,
    Math.cos(i * 31) * 13,
    0.15,
    0.01,
    0.09,
    i % 2 ? gold : brick,
  ).rotation.y = i;
const students = [
  [1, 4],
  [-3, -3],
  [5, 0],
  [0, -10],
].map(([x, z], i) => person(i, x, z));
const markers = students.map(({ g }) =>
  box(
    g.position.x,
    2.5,
    g.position.z,
    0.22,
    0.34,
    0.22,
    gold,
    scene,
    new T.OctahedronGeometry(),
  ),
);
let hero = person(4, 0, 9),
  yaw = 0,
  pitch = 0.35;
const professor = person(5, 0, 0),
  student = person(2, 0, 0);
let rival = student;
professor.g.visible = student.g.visible = false;
const keys = new Set<string>();
window.addEventListener("keydown", (e) => keys.add(e.code));
window.addEventListener("keyup", (e) => keys.delete(e.code));
window.onblur = () => keys.clear();
renderer.domElement.onpointermove = (e) => {
  if (e.buttons && !rival.g.visible) {
    yaw -= e.movementX * 0.006;
    pitch = T.MathUtils.clamp(pitch + e.movementY * 0.005, 0.08, 0.86);
  }
};
export function select(i: number) {
  scene.remove(hero.g);
  hero = person(i, 0, 9);
  yaw = 0;
  pitch = 0.35;
  hero.g.rotation.y = Math.PI;
}
export function location() {
  const { x, z } = hero.g.position;
  return {
    area:
      x < -5.5 && Math.abs(z) < 4.6
        ? "Library"
        : z <= -6 && Math.abs(x) < 10
          ? "Red Square"
          : "Campus Green",
    target:
      x < -5.5 && Math.abs(z) < 4.6
        ? "shelf"
        : students.some((s) => s.g.position.distanceTo(hero.g.position) < 2.9)
          ? "student"
          : "",
  };
}
export function battle(active: boolean, boss: boolean) {
  const p = hero.g.position;
  if (boss) {
    p.set(0, 0, -8);
    yaw = 0;
    pitch = 0.28;
  }
  rival.g.visible = false;
  rival = boss ? professor : student;
  rival.g.visible = active;
  if (active) {
    const near = students.find((s) => s.g.position.distanceTo(p) < 2.9);
    if (near && !boss)
      yaw = Math.atan2(p.x - near.g.position.x, p.z - near.g.position.z);
    rival.g.position
      .copy(p)
      .add(new T.Vector3(-Math.sin(yaw) * 3, 0, -Math.cos(yaw) * 3));
    rival.g.rotation.y = yaw;
    hero.g.rotation.y = yaw + Math.PI;
    rival.g.scale.setScalar(boss ? 1.45 : 1);
    students.forEach((s) => (s.g.visible = false));
  } else students.forEach((s) => (s.g.visible = true));
}
const clock = new T.Clock();
export function run(canWalk: () => boolean) {
  renderer.setAnimationLoop(() => {
    const dt = Math.min(clock.getDelta(), 0.05),
      t = clock.elapsedTime,
      p = hero.g.position;
    const key = (code: string) => Number(keys.has(code));
    const walking = canWalk();
    if (walking) yaw += (key("ArrowLeft") - key("ArrowRight")) * dt * 2;
    const move = new T.Vector3(
      key("KeyD") - key("KeyA"),
      0,
      key("KeyS") - key("KeyW") + key("ArrowDown") - key("ArrowUp"),
    )
      .normalize()
      .applyAxisAngle(new T.Vector3(0, 1, 0), yaw);
    if (walking && move.length()) {
      hero.g.rotation.y = Math.atan2(move.x, move.z);
      for (const axis of ["x", "z"] as const) {
        const next = p.clone();
        next[axis] += move[axis] * dt * 5;
        if (
          Math.abs(next.x) < 13.4 &&
          next.z < 12 &&
          next.z > -13 &&
          !(next.x < -5.5 && next.z < -2.5) &&
          !(next.x > 12 && next.z < -6) &&
          !trees.some(([x, z]) => Math.hypot(next.x - x, next.z - z) < 0.65) &&
          !students.some((s) => s.g.position.distanceTo(next) < 0.7)
        )
          p.copy(next);
      }
    }
    hero.animate(t, walking && !!move.length());
    rival.animate(t);
    students.forEach((s, i) => {
      s.animate(t);
      markers[i].visible = s.g.visible;
      markers[i].rotation.y = t * 2;
      markers[i].position.y = 2.5 + Math.sin(t * 3 + i) * 0.15;
    });
    const dist = location().area === "Library" ? 3.6 : 6;
    cam.position.set(
      p.x + Math.sin(yaw) * dist * Math.cos(pitch),
      1.35 + dist * Math.sin(pitch),
      p.z + Math.cos(yaw) * dist * Math.cos(pitch),
    );
    if (rival.g.visible) {
      const bossView = rival === professor;
      const center = p.clone().lerp(rival.g.position, 0.5);
      cam.position.set(
        center.x + Math.sin(yaw + 1.12) * 5.6,
        2.8,
        center.z + Math.cos(yaw + 1.12) * 5.6,
      );
      cam.lookAt(center.x, bossView ? 1.05 : 0.64, center.z);
    } else cam.lookAt(p.x, 1.05, p.z);
    crowns.forEach(
      (m) => (m.visible = m.position.distanceTo(cam.position) > 4.6),
    );
    renderer.render(scene, cam);
  });
}
