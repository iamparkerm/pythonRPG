import * as T from "three";
const scene = new T.Scene(),
  cam = new T.PerspectiveCamera(53, 1, 0.06, 110),
  renderer = new T.WebGLRenderer({ antialias: false });
document.body.prepend(renderer.domElement);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1) * 0.86);
renderer.outputColorSpace = T.SRGBColorSpace;
renderer.toneMapping = T.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;
function resize() {
  cam.aspect = innerWidth / innerHeight;
  cam.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
}
resize();
window.onresize = resize;
// October, late afternoon. Original procedural pixel artwork.
function hash(x: number, y: number) {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return n - Math.floor(n);
}
function tile(size: number, pixel: (x: number, y: number) => string) {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const ctx = c.getContext("2d")!;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    ctx.fillStyle = pixel(x, y);
    ctx.fillRect(x, y, 1, 1);
  }
  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.magFilter = T.NearestFilter;
  tex.minFilter = T.NearestMipmapLinearFilter;
  return tex;
}
function gray(v: number) {
  const n = Math.round(T.MathUtils.clamp(v, 0, 255));
  return "rgb("+n+","+n+","+n+")";
}
const brickTile = tile(32, (x,y) => {
  const row = Math.floor(y / 8), u = (x + (row % 2) * 8) % 16;
  if (y % 8 === 0 || u === 0) return gray(123 + 24 * hash(x,y));
  return gray(205 + 30 * hash(Math.floor((x+(row%2)*8)/16),row) + 20 * hash(x,y) - (y%8===7?28:0));
});
const stoneTile = tile(32, (x,y) => gray((x%16===0 || y%16===0 ? 150 : 223) + 26*hash(x,y)));
const grassTile = tile(32, (x,y) => gray(175 + 65*hash(x,y) + 13*Math.sin(x*0.9+y)));
const woodTile = tile(32, (x,y) => gray(195 + 33*Math.sin(x*1.8+Math.sin(y*0.25)) + 24*hash(x,y)));
const roofTile = tile(32, (x,y) => gray((y%8===0 || (x+(Math.floor(y/8)%2)*4)%8===0 ? 142 : 221) + 24*hash(x,y)));
const sky = document.createElement("canvas");
sky.width = 256; sky.height = 128;
const skyCtx = sky.getContext("2d")!;
const skyGradient = skyCtx.createLinearGradient(0,0,0,128);
skyGradient.addColorStop(0,"#536f91");
skyGradient.addColorStop(0.48,"#c6a7a2");
skyGradient.addColorStop(0.80,"#efbc88");
skyGradient.addColorStop(1,"#f4d5a5");
skyCtx.fillStyle = skyGradient; skyCtx.fillRect(0,0,256,128);
for(let i=0;i<34;i++) {
  const x=hash(i,8)*256, y=12+hash(i,9)*54, w=8+hash(i,10)*48;
  skyCtx.fillStyle = i%2 ? "#f4d3b436" : "#e6b7a344";
  skyCtx.fillRect(x,y,w,2+hash(i,11)*4);
}
const skyTexture = new T.CanvasTexture(sky);
skyTexture.colorSpace = T.SRGBColorSpace;
skyTexture.magFilter = T.NearestFilter;
scene.background = skyTexture;
scene.fog = new T.FogExp2(0xe2b990, 0.024);
const sun = new T.DirectionalLight(0xffcf90, 2.1);
sun.position.set(-14, 10, 7);
scene.add(sun, new T.HemisphereLight(0xbad5ef, 0x805447, 1.5));
const cube = new T.BoxGeometry(),
  leaf = new T.DodecahedronGeometry(),
  materials = new Map<number, T.Material>();
const textured = new Map<number, [T.Texture, number]>([
  [0xb75539, [brickTile, 2.1]],
  [0xffe4ad, [stoneTile, 2.7]],
  [0x343752, [roofTile, 2.0]],
  [0x95b75b, [grassTile, 2.0]],
  [0xe3bb84, [stoneTile, 2.4]],
  [0xc46a54, [brickTile, 2.1]],
  [0xb47c51, [woodTile, 1.8]],
  [0x61382b, [woodTile, 1.0]],
  [0x734134, [woodTile, 1.0]],
]);
const tiledGeometry = new Map<string, T.BufferGeometry>();
function surface(w:number,h:number,d:number, period:number) {
  const id = [w,h,d,period].join("/");
  let g = tiledGeometry.get(id);
  if (!g) {
    g = cube.clone();
    const uv=g.getAttribute("uv"), n=g.getAttribute("normal");
    for(let i=0;i<uv.count;i++){
      const x=Math.abs(n.getX(i)), y=Math.abs(n.getY(i));
      uv.setXY(i, uv.getX(i)*(x?d:w)/period, uv.getY(i)*(y?d:h)/period);
    }
    tiledGeometry.set(id,g);
  }
  return g;
}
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
  const tileInfo = textured.get(c);
  if (!materials.has(c))
    materials.set(
      c,
      new T.MeshStandardMaterial({ color: c, flatShading: true, roughness: 0.92, map: tileInfo?.[0] ?? null }),
    );
  const m = new T.Mesh(tileInfo && geometry === cube ? surface(w,h,d,tileInfo[1]) : geometry, materials.get(c));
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
// Individual outfits and articulated walk cycles.
const hairColors = [0x613124,0x382337,0xbd5827,0x281e28,0x553228,0xeee4cc];
const skins = [0xf6bf88,0xce825c,0xffcd92,0xa65f42,0xeaa671,0xf1b28a];
const hairShape = new T.IcosahedronGeometry(1,0);
const torsoShape = new T.CylinderGeometry(0.83, 1, 1, 6);
const headShape = new T.IcosahedronGeometry(1,1);
const shadowGeometry = new T.CircleGeometry(0.54,12);
const shadowMaterial = new T.MeshBasicMaterial({color:0x4b382d, transparent:true, opacity:0.24, depthWrite:false});
function person(i: number, x: number, z: number) {
  const g = new T.Group();
  scene.add(g); g.position.set(x,0,z);
  const body = new T.Group(); g.add(body);
  const coat = palette[i], skin=skins[i], dark=0x303141, trim=0xe8c27d;
  body.scale.set(1,[1.0,0.96,1.04,1.08,1,1.09][i],1);
  box(0,0.96,0,0.37,0.67,0.25,coat,body,torsoShape);
  box(0,1.24,0.035,0.25,0.14,0.36,trim,body);
  box(0,1.05,0.23,0.07,0.38,0.03,0xe7d2a9,body);
  box(0,0.63,0,0.58,0.09,0.4,dark,body);
  box(0,1.42,0,0.18,0.19,0.16,skin,body);
  box(0,1.65,0,0.29,0.31,0.27,skin,body,headShape);
  box(0,1.83,-0.035,0.31,0.15,0.29,hairColors[i],body,hairShape);
  box(0,1.67,-0.19,0.48,0.28,0.15,hairColors[i],body);
  for(const side of [-1,1]) {
    box(side*0.28,1.64,0,0.07,0.13,0.12,skin,body);
    box(side*0.105,1.68,0.237,0.065,0.035,0.023,dark,body);
    box(side*0.105,1.74,0.23,0.085,0.025,0.023,hairColors[i],body);
  }
  box(0,1.61,0.27,0.075,0.09,0.07,skin,body);
  box(0,1.53,0.226,0.1,0.022,0.025,0x895144,body);
  if(i===1) {
    box(0,1.32,0,0.54,0.15,0.43,0xe2a036,body);
    box(0.13,1.10,0.24,0.13,0.4,0.04,0xe2a036,body);
  }
  if(i===2 || i===4) {
    for(const side of [-1,1]) box(side*0.10,1.68,0.259,0.145,0.10,0.025,0x403d3d,body);
    box(0,1.68,0.267,0.09,0.025,0.02,dark,body);
    for(const side of [-1,1]) box(side*0.10,1.68,0.275,0.095,0.06,0.01,0xa5b5b5,body);
  }
  if(i===0 || i===3) {
    box(0,1.91,0,0.62,0.11,0.54,coat,body);
    box(0,1.875,0.27,0.43,0.055,0.26,coat,body);
  }
  if(i<5) {
    box(0,0.99,-0.245,0.44,0.52,0.22,0x6c493b,body);
    box(0,1.13,-0.375,0.43,0.07,0.03,trim,body);
    for(const side of [-1,1]) box(side*0.20,1.02,0.20,0.06,0.49,0.035,0x654232,body);
  } else {
    box(0,1.96,0,0.78,0.10,0.70,0x29293c,body);
    box(0,1.40,0,0.52,0.10,0.43,0xc99842,body);
    box(0.21,1.87,0.23,0.035,0.17,0.035,trim,body);
  }
  const arms:T.Group[]=[], legs:T.Group[]=[];
  for(const side of [-1,1]) {
    const arm=new T.Group(); body.add(arm); arm.position.set(side*0.36,1.19,0);
    box(0,-0.22,0,0.18,0.45,0.22,coat,arm);
    box(0,-0.44,0,0.19,0.09,0.22,trim,arm);
    box(0,-0.54,0,0.16,0.17,0.17,skin,arm);
    arms.push(arm);
    const leg=new T.Group(); body.add(leg); leg.position.set(side*0.16,0.64,0);
    box(0,-0.24,0,0.24,0.49,0.27,dark,leg);
    box(0,-0.55,0.075,0.25,0.14,0.40,0x382a2b,leg);
    legs.push(leg);
  }
  const shadow = new T.Mesh(shadowGeometry,shadowMaterial);
  shadow.rotation.x=-Math.PI/2; shadow.scale.y=0.68; shadow.position.y=0.065; g.add(shadow);
  return {g, animate(t:number, walk=false, debating=false) {
    const stride=walk?Math.sin(t*10.5+x):0;
    body.position.y=walk?Math.abs(stride)*0.045:0.012*Math.sin(t*2+x);
    body.rotation.z=walk?stride*0.035:0.008*Math.sin(t*2+x);
    arms.forEach((arm,j)=>{
      arm.rotation.x=debating && j===1 ? -0.48-0.22*Math.sin(t*3+x) : stride*(j?0.65:-0.65)+0.035*Math.sin(t*2+x+j);
      arm.rotation.z=debating && j===1 ? 0.15+0.12*Math.sin(t*2+x) : 0;
    });
    legs.forEach((leg,j)=>{leg.rotation.x=stride*(j?-0.64:0.64);});
  }};
}
function label(title: string, x: number, y: number, z: number, w: number) {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 96;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#252f39";
  ctx.fillRect(0, 0, 512, 96);
  ctx.strokeStyle = "#c9a36c";
  ctx.lineWidth = 6;
  ctx.strokeRect(5, 5, 502, 86);
  ctx.fillStyle = "#ffe7ac";
  ctx.textAlign = "center";
  ctx.font = "bold 49px Georgia";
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
  for(const side of [-1,1]) {
    box(x+side*(width/2-0.18),4,z+3.17,0.42,7.7,0.46,cream);
    box(x+side*(width/2-0.18),7.8,z+3.34,0.65,0.3,0.6,cream);
  }
  for(let j=4;j<width;j+=8) box(x+j-width/2,4,z+3.13,0.25,7.4,0.33,cream);
  for (let j = 1; j < width; j += 2)
    for (const y of [2.3, 6]) {
      box(x + j - width / 2, y, z + 3, 1.27, 2, 0.18, cream);
      const wx=x+j-width/2;
      box(wx,y,z+3.1,1,1.7,0.1,0x27343e);
      box(wx-0.24,y-0.04,z+3.17,0.40,1.39,0.025,(j+Math.round(y))%5===0?0xcb9561:0x657c86);
      box(wx+0.24,y-0.04,z+3.17,0.40,1.39,0.025,0x4e626c);
      box(wx,y,z+3.20,0.075,1.7,0.06,cream);
      box(wx,y-0.13,z+3.20,1.04,0.075,0.06,cream);
      box(wx,y-0.94,z+3.19,1.45,0.13,0.31,cream);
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
// The clock is hand-painted at 128px, like a late-90s texture atlas.
const clockArt=document.createElement("canvas");
clockArt.width=clockArt.height=128;
const face=clockArt.getContext("2d")!;
face.fillStyle="#d7bc82"; face.beginPath();face.arc(64,64,61,0,Math.PI*2);face.fill();
face.strokeStyle="#574231";face.lineWidth=5;face.stroke();
face.strokeStyle="#987348";face.lineWidth=1;face.beginPath();face.arc(64,64,51,0,Math.PI*2);face.stroke();
face.fillStyle="#443529"; face.font="bold 15px Georgia";face.textAlign="center";face.textBaseline="middle";
for(let i=0;i<12;i++){const a=i*Math.PI/6;face.fillText(["XII","I","II","III","IV","V","VI","VII","VIII","IX","X","XI"][i],64+43*Math.sin(a),64-43*Math.cos(a));}
face.lineWidth=4;face.strokeStyle="#49382d";face.lineCap="round";
face.beginPath();face.moveTo(64,64);face.lineTo(84,79);face.moveTo(64,64);face.lineTo(40,38);face.stroke();
face.fillStyle="#49382d";face.beginPath();face.arc(64,64,4,0,Math.PI*2);face.fill();
const clockTexture=new T.CanvasTexture(clockArt);clockTexture.colorSpace=T.SRGBColorSpace;clockTexture.magFilter=T.NearestFilter;
const clockFace=new T.Mesh(new T.CircleGeometry(0.91,24),new T.MeshBasicMaterial({map:clockTexture}));
clockFace.position.set(0,10,-15.36);scene.add(clockFace);
label("RED SQUARE", 0, 5, -15.3, 6);
box(0,2.15,-15.3,2.65,4.1,0.18,0x593b32);
box(0,2.14,-15.13,2.2,3.8,0.08,0x2c3136);
box(0,0.17,-14.85,3.4,0.30,0.70,cream);
box(0,0.06,-14.43,3.8,0.12,0.55,cream);
// The rally is visible before it begins.
box(0,0.23,-13.45,2.6,0.40,1.1,0x61382b);
box(0,0.89,-13.60,0.68,0.95,0.55,0x61382b);
box(0,1.38,-13.60,0.85,0.12,0.7,cream);
for (const s of [-1, 1]) {
  // Fabric pennants with an original heraldic owl, rather than plain blocks.
  const banner=document.createElement("canvas");banner.width=64;banner.height=192;
  const pen=banner.getContext("2d")!;
  pen.fillStyle="#7e293b";pen.beginPath();pen.moveTo(0,0);pen.lineTo(64,0);pen.lineTo(64,167);pen.lineTo(32,192);pen.lineTo(0,167);pen.closePath();pen.fill();
  pen.strokeStyle="#d1aa64";pen.lineWidth=2;pen.beginPath();pen.moveTo(4,4);pen.lineTo(60,4);pen.lineTo(60,165);pen.lineTo(32,186);pen.lineTo(4,165);pen.closePath();pen.stroke();
  pen.fillStyle="#d1aa64";pen.beginPath();pen.moveTo(15,48);pen.lineTo(25,56);pen.lineTo(39,56);pen.lineTo(49,48);pen.lineTo(48,92);pen.lineTo(32,108);pen.lineTo(16,92);pen.closePath();pen.fill();
  pen.fillStyle="#7e293b";for(const x of [24,40]){pen.beginPath();pen.arc(x,71,6,0,Math.PI*2);pen.fill();}
  pen.fillStyle="#f5dfab";pen.beginPath();pen.moveTo(29,80);pen.lineTo(35,80);pen.lineTo(32,88);pen.fill();
  pen.fillStyle="#dfc08a";pen.textAlign="center";pen.font="bold 8px Georgia";pen.fillText("SEEK",32,126);pen.fillText("THE TRUTH",32,138);
  const map=new T.CanvasTexture(banner);map.colorSpace=T.SRGBColorSpace;map.magFilter=T.NearestFilter;
  const flag=new T.Mesh(new T.PlaneGeometry(1.85,5.55),new T.MeshBasicMaterial({map,alphaTest:0.45,side:T.DoubleSide}));
  flag.position.set(4*s,4.3,-14.85);scene.add(flag);
  box(4*s,7.1,-14.85,2.1,0.09,0.12,gold);
  for (let i = 0; i < 5; i++) person(i, s * (3 + i * 1.5), -14 + Math.sin(i));
}
// Open reading room
box(-10, 0.015, 0, 9, 0.05, 9, 0xb47c51);
const libraryRoof: T.Mesh[] = [box(-10, 4.6, 0, 10, 0.5, 10, slate)];
for (const x of [-14, -6])
  for (const z of [-4, 4]) box(x, 2.3, z, 0.52, 4.6, 0.52, cream);
label("LIBRARY", -10, 4.5, 5.02, 5.5);
for (const x of [-14,-6]) for (const z of [-4,4]) {
  box(x,0.21,z,0.78,0.42,0.78,cream);
  box(x,4.28,z,0.76,0.32,0.76,cream);
}
libraryRoof.push(box(-10,4.8,0,10.4,0.25,10.4,cream));
const roofTop=box(-10,5.1,0,6.4,1.0,6.4,slate,scene,new T.CylinderGeometry(0.8,1,1,4));
roofTop.rotation.y=Math.PI/4; libraryRoof.push(roofTop);
label("READ · QUESTION · REPEAT", -10, 3.7,-3.1,6.1);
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
// Environmental storytelling along the edge of the walkable area.
function lamp(x:number,z:number){
  box(x,0.12,z,0.5,0.24,0.5,slate);
  box(x,1.42,z,0.09,2.7,0.09,0x353b39);
  box(x,2.67,z,0.25,0.11,0.25,slate);
  const lantern = box(x,2.84,z,0.25,0.30,0.25,0xffd999);
  lantern.material = new T.MeshBasicMaterial({color:0xffd999});
  box(x,3.07,z,0.21,0.19,0.21,slate,scene,new T.ConeGeometry(1,1,4)).rotation.y=Math.PI/4;
}
for(const [x,z] of [[-4.4,12.4],[4.4,12.4],[-14.2,-7.5],[14.2,-7.5],[-14.2,5.4],[14.2,5.4]])lamp(x,z);
function bench(x:number,z:number){
  for(const dx of [-0.8,0.8])box(x+dx,0.29,z,0.12,0.58,0.5,slate);
  for(const dz of [-0.17,0,0.17])box(x,0.59,z+dz,2.1,0.08,0.14,0x61382b);
  for(const y of [0.84,1.03])box(x,y,z-0.25,2.1,0.14,0.08,0x61382b);
}
bench(-6.7,12.45); bench(8.0,12.45);
function notice(title:string,subtitle:string,x:number,z:number) {
  box(x-0.8,1.22,z,0.12,2.44,0.12,0x61382b);
  box(x+0.8,1.22,z,0.12,2.44,0.12,0x61382b);
  box(x,1.85,z,2.0,1.12,0.12,0x61382b);
  const c=document.createElement("canvas"); c.width=256;c.height=128;
  const ctx=c.getContext("2d")!;ctx.fillStyle="#dfc895";ctx.fillRect(0,0,256,128);
  ctx.strokeStyle="#754c36";ctx.lineWidth=4;ctx.strokeRect(5,5,246,118);
  ctx.textAlign="center";ctx.fillStyle="#533832";ctx.font="bold 24px Georgia";ctx.fillText(title,128,42,236);
  ctx.font="16px Georgia";ctx.fillText(subtitle,128,72,236);
  ctx.font="italic 14px Georgia";ctx.fillText("Owl Town • Autumn term",128,103,236);
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.magFilter=T.NearestFilter;
  const m=new T.Mesh(new T.PlaneGeometry(1.83,0.96),new T.MeshBasicMaterial({map:tex,side:T.DoubleSide}));
  m.position.set(x,1.85,z+0.071);scene.add(m);
}
notice("FREE SPEECH RALLY","Today · Red Square",0,-13.8);
notice("THE READING ROOM","Books for curious minds",-10,-3.7);
notice("OWL TOWN","Library ←    Red Square ↑",12.2,-7.4);
const trees: number[][] = [];
const crowns: T.Mesh[] = [];
for (let i = 0; i < 69; i++) {
  const x =
      i < 9 ? [-5, 5, 9, 12, 7, -11, -7, 12, -11][i] : Math.sin(i * 3.7) * 24,
    z = i < 9 ? [6, 7, 4, -4, 11, 9, -6, 10, 12][i] : Math.cos(i * 3.7) * 21;
  trees.push([x, z]);
  box(x, 1.7, z, 0.30, 3.4, 0.30, 0x734134,scene,new T.CylinderGeometry(0.6,1,1,5));
  crowns.push(
    box(
      x,
      4 + (i % 3) * 0.4,
      z,
      2.2,
      2.6,
      2.1,
      [0xd68a32, 0xb64c31, 0xe0ad48, 0x758751][i % 4],
      scene,
      leaf,
    ),
  );
  if(i%3===0)crowns.push(box(x+0.65,3.65,z+0.45,1.35,1.55,1.35,0xc36a31,scene,leaf));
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
// Windborne leaves: a single instanced draw call.
const drift = new T.InstancedMesh(new T.PlaneGeometry(0.14,0.08),new T.MeshBasicMaterial({color:0xd99b41,side:T.DoubleSide}),44);
drift.frustumCulled=false;
const pose=new T.Object3D(); scene.add(drift);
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
// Batch repeated static props, windows and architectural details. Animated
// crowns, encounter markers and roof cutaways retain independent visibility.
const independent = new Set<T.Object3D>([...crowns,...markers,...libraryRoof,drift]);
const batches = new Map<string,T.Mesh[]>();
for(const obj of [...scene.children]){
  if(!(obj instanceof T.Mesh) || obj instanceof T.InstancedMesh || independent.has(obj) || Array.isArray(obj.material)) continue;
  const key=obj.geometry.uuid+"/"+obj.material.uuid;
  const group=batches.get(key) ?? [];
  group.push(obj); batches.set(key,group);
}
for(const group of batches.values()){
  if(group.length<3)continue;
  const batch=new T.InstancedMesh(group[0].geometry,group[0].material,group.length);
  group.forEach((mesh,i)=>{mesh.updateMatrix();batch.setMatrixAt(i,mesh.matrix);scene.remove(mesh);});
  batch.instanceMatrix.needsUpdate=true;
  batch.computeBoundingSphere();
  scene.add(batch);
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
    hero.animate(t, walking && !!move.length(), rival.g.visible);
    rival.animate(t, false, rival.g.visible);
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
    const insideLibrary=location().area==="Library" || (Math.abs(cam.position.x+10)<5.2 && Math.abs(cam.position.z)<5.2);
    libraryRoof.forEach(m=>m.visible=!insideLibrary);
    for(let i=0;i<drift.count;i++){
      const f=(t*0.13+hash(i,18))%1;
      pose.position.set((hash(i,19)-0.5)*28+Math.sin(t*0.55+i)*1.1,0.1+5.5*(1-f),(hash(i,20)-0.5)*25+Math.cos(t*0.4+i)*0.7);
      pose.rotation.set(t*0.6+i,t*0.9+i,t*0.4+i);
      pose.updateMatrix();drift.setMatrixAt(i,pose.matrix);
    }
    drift.instanceMatrix.needsUpdate=true;
    renderer.render(scene, cam);
  });
}
