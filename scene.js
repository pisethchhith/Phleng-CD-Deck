// The 3D hi-fi: CD player, equalizer, amplifier, CD storage box, jewel case and disc. 1 unit = 10 cm.
import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {Reflector} from 'three/addons/objects/Reflector.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';

export const KH = '"Kantumruy Pro",system-ui,sans-serif';
const LAB = '"Archivo Narrow","Arial Narrow",sans-serif', MARK = 'Michroma,"Arial Black",sans-serif';
export const BANDS = [31, 63, 87, 125, 175, 250, 350, 500, 700, 1000, 1400, 2000, 2800, 4000, 5600, 8000, 11200, 16000], RANGE = 15; // equalizer: hertz, and dB either way
export const hz = f => f < 1000 ? String(f) : f / 1000 + 'k';
const W = 4.3, F = 1.8, AMP = [.15, 1.6], EQ = [1.9, 1.3], CD = [3.35, 1.1];
const RX = 3.52, RTOP = 2.98, PER = 12, BOX = PER * 2, CELL = 15, CELLS = [-4.94, -2.897, 2.954, 4.997]; // storage box: centre x, top surface, discs per tier

export function canvas(w, h, live) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c.getContext('2d', {willReadFrequently: !!live}); } // live: redrawn often, so kept in memory for a cheap upload
function tex(g, srgb = true) { const t = new THREE.CanvasTexture(g.canvas); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16; return t; } // 16: a floor or a panel seen at a slant stays sharp far away
function brushed() {
  const g = canvas(1024, 1024); g.fillStyle = '#c4c4c4'; g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 8000; i++) { const v = 150 + Math.random() * 105 | 0; g.fillStyle = `rgba(${v},${v},${v},.2)`; g.fillRect(Math.random() * 1200 - 200, Math.random() * 1024, 100 + Math.random() * 700, 1); }
  return g;
}
function spun() {
  const g = canvas(512, 512), c = g.createConicGradient(0, 256, 256);
  for (let i = 0; i <= 24; i++) { const v = 150 + 100 * Math.abs(Math.sin(i / 24 * Math.PI * 2 + .6)) | 0; c.addColorStop(i / 24, `rgb(${v},${v},${v})`); }
  g.fillStyle = c; g.fillRect(0, 0, 512, 512);
  for (let r = 4; r < 256; r += 2) { g.strokeStyle = `rgba(0,0,0,${Math.random() * .14})`; g.beginPath(); g.arc(256, 256, r, 0, 7); g.stroke(); }
  return g;
}
function grain(base, darkC, lightC) { // long fibres of many widths, then the short dark pores that make it wood and not stripes
  const g = canvas(2048, 1024), R = Math.random; g.fillStyle = base; g.fillRect(0, 0, 2048, 1024);
  for (let i = 0; i < 620; i++) {
    const y = R() * 1024, a = 6 + R() * 22, p = R() * 6; g.globalAlpha = .05 + R() * .24;
    g.strokeStyle = R() < .55 ? darkC : lightC; g.lineWidth = .6 + R() ** 3 * 9; g.beginPath();
    for (let x = 0; x <= 2048; x += 32) g.lineTo(x, y + a * Math.sin(x / 520 + p) + 4 * Math.sin(x / 114 + p));
    g.stroke();
  }
  g.fillStyle = darkC; for (let i = 0; i < 5200; i++) { g.globalAlpha = .1 + R() * .3; g.fillRect(R() * 2048, R() * 1024, 6 + R() * 34, 1 + R()); }
  g.globalAlpha = 1; return g;
}
/* Height maps, grey = level: the small unevenness that lets light show what a thing is made of */
function relief(kind) {
  const g = canvas(512, 512), R = Math.random; g.fillStyle = '#808080'; g.fillRect(0, 0, 512, 512); const each = (x, y, r, f) => { for (const u of [x, x - 512, x + 512]) for (const v of [y, y - 512, y + 512]) if (u > -r && u < 512 + r && v > -r && v < 512 + r) f(u, v); }; // runs on over the edges, so no seam shows when it repeats
  if (kind === 'plaster') for (let i = 0; i < 3200; i++) { const r = 3 + R() ** 3 * 46; g.fillStyle = R() < .5 ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.05)'; const q = R() * 3, k = .4 + R() * .6; each(R() * 512, R() * 512, r, (x, y) => { g.beginPath(); g.ellipse(x, y, r, r * k, q, 0, 7); g.fill(); }); }
  if (kind === 'weave') for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) { const over = (x + y) % 2, v = 150 + R() * 70 | 0, l = over ? g.createLinearGradient(0, y * 8, 0, y * 8 + 8) : g.createLinearGradient(x * 8, 0, x * 8 + 8, 0); l.addColorStop(0, '#303030'); l.addColorStop(.5, `rgb(${v},${v},${v})`); l.addColorStop(1, '#303030'); g.fillStyle = l; g.fillRect(x * 8, y * 8, 8, 8); }
  if (kind === 'hide') { g.fillStyle = '#505050'; g.fillRect(0, 0, 512, 512); for (let i = 0; i < 5200; i++) { const r = 4 + R() * 6, v = 110 + R() * 90 | 0; each(R() * 512, R() * 512, r, (x, y) => { const c = g.createRadialGradient(x, y, 0, x, y, r); c.addColorStop(0, `rgba(${v + 30},${v + 30},${v + 30},.9)`); c.addColorStop(.75, `rgba(${v},${v},${v},.7)`); c.addColorStop(1, 'rgba(40,40,40,.25)'); g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }); } }
  return g;
}
function cherry() { // cherry veneer, its grain standing upright: long soft streaks, a few cathedral arches and small dark flecks
  const g = canvas(512, 1536), R = Math.random; g.fillStyle = '#b56a30'; g.fillRect(0, 0, 512, 1536);
  for (let i = 0; i < 520; i++) { const x = R() * 512, w = R() * 10 - 5; g.strokeStyle = R() < .5 ? `rgba(120,58,20,${.03 + R() * .09})` : `rgba(232,160,92,${.03 + R() * .09})`; g.lineWidth = .6 + R() * 3; g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + w, 500, x - w, 1000, x + w * .6, 1536); g.stroke(); }
  for (const [x, y] of [[170, 300], [350, 900], [210, 1350]]) for (let i = 1; i < 15; i++) { g.strokeStyle = 'rgba(122,60,22,.1)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x - i * 9, y + 330); g.quadraticCurveTo(x - i * 5, y - i * 26, x, y - i * 30); g.quadraticCurveTo(x + i * 5, y - i * 26, x + i * 9, y + 330); g.stroke(); }
  for (let i = 0; i < 46; i++) { g.fillStyle = `rgba(58,24,10,${.25 + R() * .4})`; g.beginPath(); g.ellipse(R() * 512, R() * 1536, .8 + R(), 3 + R() * 9, 0, 0, 7); g.fill(); } return g;
}
/* Modern: oak floorboards, a striped rug and the veins of a leaf */
function boardsArt() { const g = canvas(2048, 1024), R = Math.random; for (let row = 0; row < 8; row++) { let x = -R() * 500; while (x < 2048) { const w = 420 + R() * 520, y = row * 128, l = 27 + R() * 9; g.fillStyle = `hsl(${20 + R() * 5} ${44 + R() * 10}% ${l}%)`; g.fillRect(x, y, w, 128); g.save(); g.beginPath(); g.rect(x, y, w, 128); g.clip(); for (let i = 0; i < 34; i++) { g.strokeStyle = R() < .6 ? `rgba(48,20,8,${.05 + R() * .14})` : `rgba(230,160,100,${.03 + R() * .08})`; g.lineWidth = .6 + R() * 2.4; const a = y + R() * 128; g.beginPath(); g.moveTo(x, a); g.bezierCurveTo(x + w * .3, a + R() * 10 - 5, x + w * .6, a + R() * 12 - 6, x + w, a + R() * 8 - 4); g.stroke(); } g.restore(); g.fillStyle = 'rgba(20,8,3,.75)'; g.fillRect(x, y, 3, 128); g.fillRect(x, y, w, 3); x += w; } } return g; }
function rugArt() { const g = canvas(2048, 768), R = Math.random; fill(g, '#d9cdb4', 0, 0, 2048, 768); for (const [x, w] of [[0, 90], [150, 40], [235, 90], [430, 60], [560, 250], [900, 250], [1240, 60], [1400, 250], [1720, 60], [1830, 100], [1985, 63]]) fill(g, '#1b1a19', x, 0, w, 768); for (let i = 0; i < 26000; i++) { g.fillStyle = R() < .5 ? 'rgba(255,245,225,.07)' : 'rgba(0,0,0,.09)'; g.fillRect(R() * 2048, R() * 768, 2, 6); } return g; }
function leafArt() { // midrib, side veins and the fine net between them
  const g = canvas(512, 512), R = Math.random, l = g.createLinearGradient(0, 512, 0, 0); l.addColorStop(0, '#1f4a27'); l.addColorStop(.6, '#2b5e30'); l.addColorStop(1, '#3d7238'); fill(g, l, 0, 0, 512, 512); g.lineCap = 'round';
  for (let i = 0; i < 900; i++) { g.fillStyle = R() < .5 ? 'rgba(12,40,16,.10)' : 'rgba(150,190,110,.07)'; g.beginPath(); g.ellipse(R() * 512, R() * 512, 3 + R() * 16, 2 + R() * 7, R() * 3, 0, 7); g.fill(); }
  g.strokeStyle = 'rgba(160,200,130,.13)'; g.lineWidth = 1; for (let i = 0; i < 420; i++) { const x = R() * 512, y = R() * 512; g.beginPath(); g.moveTo(x, y); g.lineTo(x + R() * 26 - 13, y - 8 - R() * 16); g.stroke(); }
  g.strokeStyle = 'rgba(165,205,135,.6)'; g.lineWidth = 7; g.beginPath(); g.moveTo(256, 512); g.lineTo(256, 10); g.stroke(); g.lineWidth = 2.4; g.strokeStyle = 'rgba(160,200,130,.42)';
  for (let i = 0; i < 11; i++) for (const d of [-1, 1]) { const y = 470 - i * 42; g.beginPath(); g.moveTo(256, y); g.quadraticCurveTo(256 + d * 120, y - 30, 256 + d * 250, y - 120); g.stroke(); } return g;
}

// The playing side of a CD. Its tracks split light, so the glare and rainbow move as you look around it,
// while only the markings near the hub turn with the disc.
function mirrorDisc() {
  return new THREE.ShaderMaterial({
    vertexShader: `varying vec3 P, T, R, N, W;
      void main() { P = position; vec2 d = normalize(position.xy); mat3 m = mat3(modelMatrix);
        T = m * vec3(-d.y, d.x, 0.); R = m * vec3(d, 0.); N = m * normal; vec4 w = modelMatrix * vec4(position, 1.); W = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `varying vec3 P, T, R, N, W;
      vec3 spectrum(float t) { vec3 x = 3.6 * (t - vec3(.74, .5, .27)); return clamp(1. - x * x, 0., 1.); }
      vec3 shine(vec3 L, vec3 V, vec3 tint, float wide) {
        vec3 H = L + V; float u = abs(dot(H, normalize(T))) / wide, v = abs(dot(H, normalize(R)));
        float t = u * .8 + v * .12; return tint * exp(-u * u * 14.) * .95 + spectrum(t) * smoothstep(.12, .3, u) * smoothstep(1.25, .45, u) * .62; }
      void main() {
        float r = length(P.xy), a = atan(P.y, P.x); vec3 V = normalize(cameraPosition - W), n = normalize(N), c;
        vec3 sky = mix(vec3(.018, .008, .02), vec3(.07, .035, .06), clamp(reflect(-V, n).y * .5 + .5, 0., 1.));
        vec3 light = shine(normalize(vec3(-.75, .5, .45)), V, vec3(1., .97, .95), .36) + shine(normalize(vec3(.8, .3, .5)), V, vec3(.95, .7, .72), .2) * .45;
        if (r > .245) { c = sky + light; c *= .94 + .06 * sin(r * 900.); c += vec3(.8, .85, .95) * smoothstep(.586, .594, r) * .7; }
        else if (r > .205) { float arc = step(.35, abs(sin(a + .5))) * step(.212, r) * step(r, .238), bar = step(.45, fract(sin(floor(a * 58.) * 12.99) * 43758.5)); c = vec3(.03, .025, .035) + light * .3 + arc * bar * vec3(.55, .56, .62); }
        else { float g = .5 + .5 * sin(r * 330.); c = mix(vec3(.2, .24, .33), vec3(.86, .9, .98), g * g) * (.35 + .75 * clamp(light.g + .25, 0., 1.)); c *= smoothstep(.075, .082, r); }
        gl_FragColor = vec4(c, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
}

/* Rooms: each is built around the same cabinet. The hi-fi itself never changes. */
const fill = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
/* Vintage: red cement tiles laid on the diagonal */
function terracotta() { const g = canvas(1024, 1024), R = Math.random, N = 4, q = 1024 / N; fill(g, '#94695c', 0, 0, 1024, 1024); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = i * q + 5, y = j * q + 5, w = q - 10; g.save(); g.beginPath(); g.roundRect(x, y, w, w, 7); g.clip(); g.fillStyle = `hsl(${7 + R() * 5} ${36 + R() * 8}% ${22 + R() * 6}%)`; g.fillRect(x, y, w, w); for (let k = 0; k < 40; k++) { g.fillStyle = R() < .5 ? 'rgba(230,150,120,.04)' : 'rgba(30,4,2,.07)'; g.beginPath(); g.ellipse(x + R() * w, y + R() * w, 10 + R() * 60, 8 + R() * 34, R() * 3, 0, 7); g.fill(); } g.restore(); } return g; }
export const ROOMS = {
  modern: {name: 'Modern', bg: '#4a2411', key: ['#ffe6cb', 1.35], lamp: ['#ffb57a', 13], wash: .3, view: [13.6, 12.6, 2.5, 1.2], sides: [1, 1]},
  vintage: {name: 'Vintage', bg: '#b9b0a2', key: ['#fff0de', 1.05], lamp: ['#ffe9cf', 6], wash: .22, view: [13.6, 13.8, 1.75, 1.2], sides: [1.32, .86], inside: [-9.9, 10.9]}
};

/* Cameras, as in a driving game: how much of the scene is in the picture (width, height, the height it looks at), how far you may zoom out, and the lens. Each starts from its own side (x, y, z towards the camera) and you look around freely from there; Normal is the view of the room itself */
export const SHOTS = {close: {name: 'Close-up', view: [11, 7, 1.75, 2.2, 25], from: [0, .071, 1]}, normal: {name: 'Normal', from: [-.2, .27, 1]}, wide: {name: 'Wide', view: [27, 19, 3.4, 1.15, 42], from: [-.2, .27, 1]}};

/* Room for a CD at place `to`: its row moves up towards the nearest gap; in a full row it changes places with the CD that stands there */
export const rowOf = i => i < 24 ? i / 12 | 0 : 2 + ((i - 24) / 15 | 0);
export function makeRoom(all, me, to) {
  const from = me.at, there = new Map(all.filter(x => x !== me).map(x => [x.at, x])); me.at = to; if (!there.has(to)) return; let gap = -1; for (let i = 0; i < 144; i++) if (rowOf(i) === rowOf(to) && !there.has(i) && (gap < 0 || Math.abs(i - to) < Math.abs(gap - to) || (i === from && Math.abs(i - to) === Math.abs(gap - to)))) gap = i;
  if (gap < 0) { there.get(to).at = from; return; } const d = gap < to ? 1 : -1; for (let i = gap + d; i !== to + d; i += d) there.get(i).at = i - d;
}
export function createScene(stage, on) {
  const renderer = new THREE.WebGLRenderer({antialias: true});
  let high = matchMedia('(pointer:fine)').matches && renderer.capabilities.maxTextureSize >= 8192; // the finest picture on a computer; phones, and computers that can't keep up, get the plain one
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.debug.checkShaderErrors = !!window.PHLENG_DEBUG; /* asking after each one makes the first picture wait for the graphics card */ renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.12;
  const dom = renderer.domElement; dom.tabIndex = 0; dom.setAttribute('role', 'img');
  dom.setAttribute('aria-label', '3D CD player, equalizer, amplifier and CD storage box. Every control is also available as a button on the page.'); stage.prepend(dom);

  const calm2 = matchMedia('(prefers-reduced-motion:reduce)').matches; let still = '', settle = 0, awake = 0, ready = false; const wakeUp = (n = 40) => { awake = Math.max(awake, n); };
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#2a180e');
  const cam = new THREE.PerspectiveCamera(25, 1, .1, 700), orbit = new OrbitControls(cam, dom);
  Object.assign(orbit, {enableDamping: true, enablePan: false, minPolarAngle: 1.2, maxPolarAngle: 1.5, rotateSpeed: .55, dampingFactor: .06});
  orbit.target.set(.98, 2.02, .1);
  {
    const env = new THREE.Scene(); env.background = new THREE.Color('#1d1510');
    const box = (w, h, x, y, z, c, k) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide})); m.position.set(x, y, z); m.lookAt(0, 0, 0); env.add(m); };
    box(9, 3, 1, 8, 3, '#ffe9cf', 5); box(3, 6, -8, 2, 2, '#ffb566', 7); box(2, 7, 8, 3, 4, '#ffe3c4', 3); box(18, 1, 0, 2.4, 10, '#fff1de', 2.2); box(22, 9, 0, -5, 8, '#8d6b4c', .9);
    scene.environment = new THREE.PMREMGenerator(renderer).fromScene(env, .03).texture; scene.environmentIntensity = .8;
  }
  const key = new THREE.DirectionalLight('#ffe6c6', 2.1); key.position.set(4.5, 9, 7); key.castShadow = true; const shadows = () => { key.shadow.mapSize.setScalar(high ? 6144 : 2048); key.shadow.radius = high ? 10 : 5; key.shadow.map?.dispose(); key.shadow.map = null; }; shadows(); key.shadow.bias = -.0004; key.shadow.normalBias = .02;
  Object.assign(key.shadow.camera, {left: -16, right: 16, top: 9, bottom: -9, near: 1, far: 30});
  const lampL = new THREE.PointLight('#ffa24a', 60, 0, 1.8); lampL.position.set(-5, 4, -1.5); scene.add(key, lampL);
  const wash = new THREE.DirectionalLight('#ffffff', 0); wash.position.set(0, 3, 9); scene.add(wash);

  /* ---------- materials ---------- */
  const metalG = brushed(), br = tex(metalG), brR = tex(metalG, false), white = (() => { const g = canvas(2, 2); g.fillStyle = '#fff'; g.fillRect(0, 0, 2, 2); return tex(g); })();
  const M = o => { if (o.iridescence || o.clearcoat >= .8) return new THREE.MeshPhysicalMaterial(o); const {clearcoat, clearcoatRoughness, iridescenceIOR, ...p} = o; return new THREE.MeshStandardMaterial(p); }; // the costly material only where its gloss shows; every extra kind takes the graphics card time to prepare
  const face = M({color: '#3d3936', metalness: .72, roughness: .56, map: br, roughnessMap: brR}), trim = M({color: '#5a5450', metalness: .75, roughness: .36});
  const cap = M({color: '#4a4745', metalness: 1, roughness: .32, map: tex(spun())}), shell = M({color: '#34302d', metalness: .5, roughness: .55}), dark = M({color: '#070707', roughness: .5});
  const foot = M({color: '#d2ad79', metalness: 1, roughness: .24}), silver = M({color: '#c9c5bf', metalness: 1, roughness: .3});
  const rose = M({map: tex(grain('#6d2a18', '#260a05', '#b05a33')), roughness: .38, clearcoat: .9, clearcoatRoughness: .12}), oak = M({map: tex(grain('#a8713f', '#6b3f1d', '#d9a56a')), roughness: .55, clearcoat: .2});
  const acrylic = M({color: '#dfe9ea', roughness: .04, transparent: true, opacity: .13, clearcoat: 1, depthWrite: false, side: THREE.DoubleSide});

  const hits = [], pressers = [], lamps = {}, caps = [];
  const mesh = (g, m, x, y, z, p) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; p.add(o); return o; };
  const rb = (w, h, d, r = .015) => new RoundedBoxGeometry(w, h, d, 3, r), quiet = o => { o.castShadow = false; return o; };
  const act = (o, name, tip) => { Object.assign(o.userData, {act: name, tip}); hits.push(o); return o; };

  /* ---------- building blocks for a component ---------- */
  function unit([y, h], wood) {
    const u = new THREE.Group(); u.position.y = y; scene.add(u);
    mesh(rb(W, h, .14, .012), face, 0, h / 2, F - .07, u);
    mesh(new THREE.BoxGeometry(W - .02, h - .04, .05), shell, 0, h / 2, F - 3.4, u);
    if (wood) for (const s of [-1, 1]) mesh(rb(.16, h + .02, 3.5, .02), rose, s * (W / 2 + .082), h / 2, F - 1.72, u);
    else for (const s of [-1, 1]) mesh(new THREE.BoxGeometry(.04, h - .03, 3.4), shell, s * (W / 2 - .03), h / 2, F - 1.75, u);
    for (const x of [-1.72, 1.72]) for (const z of [1.4, -1.3]) { mesh(new THREE.CylinderGeometry(.23, .23, .1, 48), foot, x, -.06, z, u); mesh(new THREE.CylinderGeometry(.2, .2, .15, 48), foot, x, -.075, z, u); }
    const g = canvas(2580, Math.round(h * 600)), t = tex(g), sheet = quiet(mesh(new THREE.PlaneGeometry(W, h), new THREE.MeshBasicMaterial({map: t, transparent: true, depthWrite: false, toneMapped: false}), 0, h / 2, F + .003, u)); sheet.receiveShadow = false;
    const items = [], label = (s, x, y, size = .045, o = {}) => items.push({s, x, y, size: size < .06 ? size * 1.45 : size * 1.15, ...o}); // printed larger than on a real machine, so that it can be read from the room
    return {u, h, label, line: (x1, y1, x2, y2) => items.push({l: [x1, y1, x2, y2]}), paint() {
      const X = x => (x + W / 2) * 600, Y = y => (h - y) * 600; g.clearRect(0, 0, 2580, h * 600); g.textBaseline = 'middle';
      for (const i of items) {
        if (i.l) { g.strokeStyle = '#000'; g.lineWidth = 9; g.beginPath(); g.moveTo(X(i.l[0]), Y(i.l[1])); g.lineTo(X(i.l[2]), Y(i.l[3])); g.stroke(); g.strokeStyle = '#ffffff30'; g.lineWidth = 2; g.translate(0, 6); g.stroke(); g.translate(0, -6); continue; }
        g.save(); g.translate(X(i.x), Y(i.y)); if (i.wide) g.scale(i.wide, 1); g.textAlign = i.align || 'center'; g.fillStyle = i.c || '#fbf6ee'; g.font = `${i.w || 700} ${i.size * 600}px ${i.f || LAB}`; g.fillText(i.s, 0, 0); g.restore();
      }
      t.needsUpdate = true;
    }};
  }
  const badge = (p, x, y) => { quiet(mesh(new THREE.RingGeometry(.018, .052, 40), foot, x, y, F + .006, p.u)); quiet(mesh(new THREE.CircleGeometry(.009, 20), foot, x, y, F + .006, p.u)); };
  const GOLD = '#d3a45c', brand = (p) => { const y = p.h - (p.h < 1.2 ? .085 : .13); p.label('PHLENG', -1.88, y, p.h < 1.2 ? .074 : .092, {f: MARK, w: 400, align: 'left', c: '#f2eee8'}); badge(p, -1.96, y); };
  const btn = (p, name, tip, x, y, w, h, m = trim) => {
    quiet(mesh(rb(w + .024, h + .024, .016, .006), dark, x, y, F, p.u));
    const b = act(mesh(rb(w, h, .06, .01), m, x, y, F + .022, p.u), name, tip); b.userData.z = b.position.z; pressers.push(b); return b;
  };
  const lamp = (p, id, x, y, c = '#ff3a1c', r = .016) => { const m = new THREE.MeshStandardMaterial({color: '#1c0906', emissive: c, emissiveIntensity: 0}); quiet(mesh(new THREE.SphereGeometry(r, 12, 10), m, x, y, F + .006, p.u)); lamps[id] = m; };
  function knob(p, name, tip, x, y, r, d) {
    quiet(mesh(new THREE.CylinderGeometry(r * 1.14, r * 1.14, .016, 64).rotateX(Math.PI / 2), dark, x, y, F, p.u));
    const k = new THREE.Group(); k.position.set(x, y, F); p.u.add(k);
    const n = Math.max(24, Math.round(r * 240)), s = new THREE.Shape(); for (let i = 0; i < n * 2; i++) { const a = i / n * Math.PI, q = r - (i % 2 ? .007 : 0); s.lineTo(Math.cos(a) * q, Math.sin(a) * q); }
    const b = mesh(new THREE.ExtrudeGeometry(s, {depth: d, bevelSize: .008, bevelThickness: .01, bevelSegments: 2}), trim, 0, 0, 0, k);
    quiet(mesh(new THREE.CircleGeometry(r * .93, 64), cap, 0, 0, d + .012, k)); quiet(mesh(new THREE.BoxGeometry(Math.max(.012, r * .06), r * .42, .008), new THREE.MeshBasicMaterial({color: '#f4eee4'}), 0, r * .68, d + .014, k));
    act(b, name, tip); b.userData.knob = name; return k;
  }
  function screen(p, w, h, x, y, pw, ph, name, tip) {
    quiet(mesh(rb(w + .07, h + .07, .02, .008), dark, x, y, F, p.u));
    const g = canvas(pw, ph, true), t = tex(g), o = quiet(mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({map: t, toneMapped: false}), x, y, F + .013, p.u)); o.receiveShadow = false; if (name) act(o, name, tip);
    quiet(mesh(new THREE.PlaneGeometry(w + .04, h + .04), M({color: '#000', transparent: true, opacity: .06, roughness: .06, clearcoat: 1, depthWrite: false}), x, y, F + .018, p.u)); return {g, t};
  }
  const jack = (p, x, y) => { const o = quiet(mesh(new THREE.TorusGeometry(.05, .014, 12, 32), foot, x, y, F + .01, p.u)); quiet(mesh(new THREE.CircleGeometry(.045, 24), dark, x, y, F + .008, p.u)); return o; };
  const K = {};

  /* ---------- integrated amplifier, in the manner of the big black Japanese amplifiers ---------- */
  const A = unit(AMP, true); brand(A);
  mesh(new THREE.BoxGeometry(W, .04, 3.4), shell, 0, A.h - .03, -.02, A.u); for (let i = 0; i < 24; i++) quiet(mesh(new THREE.BoxGeometry(3.2, .01, .04), dark, 0, A.h - .008, -1.2 + i * .1, A.u));
  btn(A, 'power', 'Power', -1.85, 1.12, .28, .15); A.label('POWER', -1.85, .985, .04); lamp(A, 'power', -1.85, 1.25, '#3dff6a', .02);
  quiet(mesh(rb(.28, .09, .012, .004), M({color: '#2b1410', roughness: .1, clearcoat: 1}), -1.85, .82, F, A.u));
  A.label('SOURCE AND PROCESSING', -1.2, 1.285, .038, {align: 'left'});
  [['input', 'INSERT CD', 'Insert a CD'], ['direct', 'DIRECT', 'Source direct: bypass all processing'], ['mono', 'MONO', 'Mono'], ['sub', 'SUBSONIC', 'Subsonic filter, 20 Hz'], ['loud', 'LOUDNESS', 'Loudness at low volume'], ['lim', 'LIMITER', 'Limiter']].forEach(([n, l, t], i) => {
    const x = -1.05 + i * .31; btn(A, n, t, x, 1.09, .295, .13); A.label(l, x, .985, .036); lamp(A, n, x, 1.21);
  });
  btn(A, 'mute', 'Muting, -20 dB', .88, 1.09, .2, .13); A.label('MUTING', .88, .985, .036); lamp(A, 'mute', .88, 1.21);
  A.label('MASTERING AMPLIFIER', .98, 1.44, .04, {c: GOLD, align: 'right'}); A.label('A-333', 1.03, 1.44, .085, {c: GOLD, align: 'left', w: 700});
  K.vol = knob(A, 'vol', 'Volume', 1.63, 1.05, .32, .26); A.label('VOLUME', 1.63, 1.52, .04);
  for (let i = 0; i <= 30; i++) { const a = (225 - i * 9) * Math.PI / 180; A.label('•', 1.63 + Math.cos(a) * .4, 1.05 + Math.sin(a) * .4, .04); }
  A.line(-2, .68, 2, .68); jack(A, -1.85, .42); A.label('PHONES', -1.85, .55, .036);
  [['bass', 'BASS', 'Bass', -1.38], ['treb', 'TREBLE', 'Treble', -.86], ['bal', 'BALANCE', 'Balance', -.34], ['width', 'STEREO WIDTH', 'Stereo width', .4], ['comp', 'COMPRESSOR', 'Compressor', .95], ['drive', 'DRIVE', 'Drive into the limiter', 1.5]].forEach(([n, l, t, x]) => {
    K[n] = knob(A, n, t, x, .42, .105, .12); A.label(l, x, .215, .038); A.label(n === 'bal' ? 'L' : n === 'width' ? 'MONO' : n === 'comp' || n === 'drive' ? '0' : '-', x - .17, .3, .034); A.label(n === 'bal' ? 'R' : n === 'width' ? 'WIDE' : n === 'comp' || n === 'drive' ? 'MAX' : '+', x + .17, .3, .034);
  });
  A.label('INTEGRATED STEREO AMPLIFIER  PHLENG A-333', 2.02, .08, .044, {align: 'right'}); A.label('ANGKOR SERIES', -2.02, .08, .036, {align: 'left'});

  /* ---------- equalizer, on the twin-door chassis from the photo ---------- */
  const E = unit(EQ, true); brand(E); mesh(new THREE.BoxGeometry(W, .04, 3.4), shell, 0, E.h - .03, -.02, E.u);
  E.line(-.68, 0, -.68, E.h); E.line(.84, 0, .84, E.h); E.label('GRAPHIC EQUALIZER', -.95, 1.17, .042, {c: GOLD}); E.label('DIGITAL SIGNAL PROCESSOR', 1.5, 1.17, .042, {c: GOLD});
  const EY = .6, ET = .29; // slider centre and half travel
  BANDS.forEach((f, i) => {
    const x = i < 9 ? -1.96 + i * .147 : .965 + (i - 9) * .138; quiet(mesh(rb(.035, ET * 2 + .1, .012, .005), dark, x, EY, F, E.u));
    const c = act(mesh(rb(.098, .058, .1, .012), trim, x, EY, F + .06, E.u), 'eq' + i, `${hz(f)} Hz`.replace('k Hz', ' kHz')); c.userData.knob = 'eq' + i; caps.push(c);
    quiet(mesh(new THREE.BoxGeometry(.098, .01, .004), new THREE.MeshBasicMaterial({color: '#f4eee4'}), 0, 0, .051, c));
    const grab = quiet(act(mesh(new THREE.PlaneGeometry(.137, ET * 2 + .2), new THREE.MeshBasicMaterial({transparent: true, opacity: 0, depthWrite: false}), x, EY, F + .12, E.u), 'eq' + i, c.userData.tip)); grab.receiveShadow = false; grab.userData.knob = 'eq' + i; // wide enough for a finger
    E.label(hz(f), x, .16, .04);
    for (const [v, s] of [[1, '+15'], [0, '0'], [-1, '-15']]) { E.label('–', x - .055, EY + v * ET, .034, {c: '#8f8780'}); if (i === 0 || i === 9) E.label(s, x - .078, EY + v * ET, .03, {align: 'right'}); }
  });
  const spec = screen(E, 1.4, .66, .08, .925, 1400, 660);
  [['eqon', 'EQ', 'Equalizer on or off', -.47], ['eqprev', '◀ PRESET', 'Previous preset', -.2], ['eqnext', 'PRESET ▶', 'Next preset', .07], ['eqflat', 'FLAT', 'Set all bands flat', .34]].forEach(([n, l, t, x]) => { btn(E, n, t, x, .5, .23, .09); E.label(l, x, .405, .036); });
  lamp(E, 'eqon', -.625, .5, '#ff3a1c', .012); K.pre = knob(E, 'pre', 'Input level', .64, .4, .095, .12); E.label('INPUT LEVEL', .64, .235, .036); E.label('EQUALIZER  PHLENG EQ-18', .78, .08, .044, {align: 'right'});

  /* ---------- CD player, tray on the left, display on the right ---------- */
  const TX = -.98, TY = .7, C = unit(CD, false), cd = C.u; brand(C);
  mesh(new THREE.BoxGeometry(W - .06, .5, 3.3), shell, 0, .27, -.08, cd); quiet(mesh(new THREE.BoxGeometry(W - .1, .02, 3.2), dark, 0, .53, 0, cd));
  { // a plain steel lid, as on a real player: cooling slots at the back and a screw in each corner
    mesh(new THREE.BoxGeometry(W, .04, 3.32), shell, 0, C.h - .03, .06, cd); for (let r = 0; r < 2; r++) for (let i = 0; i < 22; i++) quiet(mesh(new THREE.BoxGeometry(.035, .006, .3), dark, -1.05 + i * .1, C.h - .0085, -1.1 + r * .42, cd));
    for (const x of [-1.98, 1.98]) for (const z of [-1.42, 1.5]) { quiet(mesh(new THREE.CylinderGeometry(.04, .045, .014, 24), trim, x, C.h - .005, z, cd)); quiet(mesh(new THREE.BoxGeometry(.055, .003, .009), dark, x, C.h + .003, z, cd)).rotation.y = x + z; }
  }
  C.line(-2.15, .36, .2, .36); C.line(.2, .36, .2, 0);
  quiet(mesh(rb(1.66, .48, .012, .004), dark, TX, TY, F, cd));
  btn(C, 'power', 'Power', -1.85, .2, .26, .12); C.label('POWER', -1.85, .09, .036);
  C.label('4 TIMES OVERSAMPLING', -.62, .25, .042, {c: GOLD}); C.label('CD-257', -.62, .15, .085, {c: GOLD, w: 700});
  if (window.CDLOGO) { // what it plays: the disc logo, printed on the front the way disc players do it
    const m = new THREE.MeshBasicMaterial({transparent: true, depthWrite: false, toneMapped: false, opacity: 0}), pic = quiet(mesh(new THREE.PlaneGeometry(.164, .1), m, -1.5, .185, F + .004, cd)); pic.receiveShadow = false;
    new THREE.TextureLoader().load(window.CDLOGO, t => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; m.map = t; m.opacity = 1; m.needsUpdate = true; pic.scale.x = t.image.width / t.image.height / 1.64; });
  }
  C.label(window.CDLOGO ? '' : 'CD   MP3   FLAC   YOUTUBE', -1.4, .185, .045);
  C.label('COMPATIBLE WITH', window.CDLOGO ? -1.5 : -1.4, .27, .024);
  const vfd = screen(C, 1.24, .46, .72, .74, 1488, 552, 'time', 'Elapsed or remaining time');
  C.label('CUSTOM FILE', .12, 1.03, .042, {align: 'left'}); C.label('COMPACT DISC PLAYER  PHLENG CD-257', 2.02, 1.04, .042, {align: 'right'});
  for (let i = 0; i < 20; i++) { const x = 1.47 + i % 5 * .098, y = .91 - (i / 5 | 0) * .115; btn(C, 't' + (i + 1), `Track ${i + 1}`, x, y, .07, .045); C.label(i + 1, x, y + .05, .034); }
  [['rep', 'REPEAT', 'Repeat', .91], ['time', 'TIME', 'Elapsed or remaining time', .74], ['info', 'INFO', 'Show or hide the disc panel', .57], ['rand', 'SHUFFLE', 'Shuffle', .4]].forEach(([n, l, t, y]) => { btn(C, n, t, 2.04, y, .1, .05); C.label(l, 2.04, y + .062, .034); });
  [['open', '⏏', 'Open or close the tray', .37, .24], ['play', '▶', 'Play', .7, .36], ['pause', '❚❚', 'Pause', 1.0, .19], ['stop', '■', 'Stop', 1.22, .19], ['prev', '◀◀', 'Previous track', 1.5, .2], ['next', '▶▶', 'Next track', 1.73, .2]].forEach(([n, l, t, x, w]) => { btn(C, n, t, x, .16, w, .14); C.label(l, x, .285, .05, {f: 'system-ui,sans-serif'}); });
  jack(C, 2.03, .17); C.label('PHONES', 2.03, .27, .034);

  const tray = new THREE.Group(); cd.add(tray);
  {
    act(mesh(rb(1.58, .4, .05, .01), face, TX, TY + .015, F + .012, tray), 'open', 'Open or close the tray');
    const g = canvas(1000, 250), t = tex(g); tray.userData.paint = () => { g.clearRect(0, 0, 1000, 250); g.textAlign = 'center'; g.fillStyle = '#c9c2ba'; g.font = `700 64px ${LAB}`; g.lineWidth = 7; g.strokeStyle = '#c9c2ba'; for (const r of [34, 11]) { g.beginPath(); g.arc(342, 84, r, 0, 7); g.stroke(); } g.lineWidth = 4; g.beginPath(); g.arc(342, 84, 23, -1.3, .2); g.stroke(); g.font = `400 34px ${MARK}`; g.textAlign = 'left'; g.fillText('PHLENG', 396, 86); g.textAlign = 'center'; g.font = `600 27px ${LAB}`; g.fillText('DIGITAL DISC', 482, 119); g.fillText('DISC DRIVE WITH SYNCHRONOUS CLOCK', 500, 172); g.fillStyle = GOLD; g.font = `600 40px ${LAB}`; g.fillText('◇', 90, 110); g.fillText('◇', 910, 110); t.needsUpdate = true; };
    quiet(mesh(new THREE.PlaneGeometry(1.5, .375), new THREE.MeshBasicMaterial({map: t, transparent: true, depthWrite: false, toneMapped: false}), TX, TY + .015, F + .039, tray));
    const s = new THREE.Shape([[-.7, -.8], [.7, -.8], [.7, .76], [-.7, .76]].map(p => new THREE.Vector2(...p))), h = new THREE.Path(); h.absarc(0, -.02, .1, 0, Math.PI * 2, true); s.holes.push(h);
    act(mesh(new THREE.ExtrudeGeometry(s, {depth: .03, bevelEnabled: false}), shell, TX, TY + .145, 1, tray), 'open', 'Close the tray').rotation.x = -Math.PI / 2; mesh(new THREE.TorusGeometry(.625, .012, 8, 80), dark, TX, TY + .18, 1.02, tray).rotation.x = Math.PI / 2;
  }
  const traySock = new THREE.Object3D(); traySock.position.set(TX, TY + .2, 1.02); traySock.rotation.x = -Math.PI / 2; tray.add(traySock);

  /* ---------- CD storage box: two wooden tiers with clear sides ---------- */
  /* ---------- a pair of loudspeakers, after a Spendor Classic 200: 1117 x 368 x 510 mm, closed box, 180 mm mid-range on top, 22 mm dome, two 300 mm bass units. Drawn small enough for the table ---------- */
  const SH = 3.75, SW = SH * 368 / 1117, SD = SH * 510 / 1117, BLUR = 5, spk = [];
  {
    const veneer = tex(cherry()), wood = M({map: veneer, roughness: .42, clearcoat: .5}), bt = tex(cherry()); bt.wrapS = bt.wrapT = THREE.RepeatWrapping; bt.repeat.set(1 / SW, 1 / SH); bt.offset.set(.5, .5); const front = M({map: bt, roughness: .45, clearcoat: .5});
    const rubber = M({color: '#0d0e0f', roughness: .62}), rim = M({color: '#17181a', roughness: .5, metalness: .25}), poly = M({color: '#1b1d20', roughness: .34, side: THREE.DoubleSide}), cup = M({color: '#101114', roughness: .5}), bolt = M({color: '#2c2e31', metalness: .9, roughness: .35}), base = M({color: '#0c0c0d', roughness: .55});
    const lathe = (p, n = 72) => new THREE.LatheGeometry(p.map(q => new THREE.Vector2(...q)), n).rotateX(Math.PI / 2), PL = .2, B = SH - PL, C = B / 2 + PL, up = f => B / 2 - f * B;
    const plate = (() => { const g = canvas(512, 320), l = g.createLinearGradient(0, 0, 512, 320); l.addColorStop(0, '#a9a49b'); l.addColorStop(.5, '#cfcac1'); l.addColorStop(1, '#98938b'); g.fillStyle = l; g.fillRect(0, 0, 512, 320); g.fillStyle = '#17150f'; g.textAlign = 'center'; g.font = `62px ${MARK}`; g.fillText('PHLENG', 256, 105); g.font = '700 78px Georgia,serif'; g.fillText('SP200', 256, 200); g.font = 'italic 44px Georgia,serif'; g.fillText('Classic', 256, 268); return tex(g); })();
    const ghosts = Array.from({length: BLUR - 1}, (_, i) => new THREE.MeshStandardMaterial({vertexColors: true, roughness: .4, side: THREE.DoubleSide, transparent: true, opacity: 1 / (i + 2)})); let blurred;
    const whole = m => { // cone, cap and rubber edge as one shape, so that a layer of blur costs one drawing
      const P = [], N = [], K = [], G = []; for (const o of [...m.c.children, m.edge]) { const g = o.geometry.toNonIndexed(), c = o.material.color, v = g.morphAttributes.position?.[0].array; P.push(...g.attributes.position.array); N.push(...g.attributes.normal.array); for (let i = 0; i < g.attributes.position.count; i++) { K.push(c.r, c.g, c.b); G.push(0, 0, v ? v[i * 3 + 2] : 1); } }
      const g = new THREE.BufferGeometry(); for (const [k, a] of [['position', P], ['normal', N], ['color', K]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, 3)); g.morphAttributes.position = [new THREE.Float32BufferAttribute(G, 3)]; g.morphTargetsRelative = true; return g;
    };
    for (const side of [-1, 1]) {
      const u = new THREE.Group(), cab = new THREE.Group(); u.position.set(side < 0 ? -3.42 : 5.42, 0, .55); u.rotation.y = -side * .16; scene.add(u); cab.position.y = C; u.add(cab);
      const z = SD / 2, e = .05; for (const x of [-1, 1]) mesh(new THREE.BoxGeometry(e, B, SD), wood, x * (SW - e) / 2, 0, 0, cab); for (const y of [-1, 1]) mesh(new THREE.BoxGeometry(SW - e * 2, e, SD), wood, 0, y * (B - e) / 2, 0, cab); mesh(new THREE.BoxGeometry(SW - e, B - e, .04), base, 0, 0, -z + .03, cab);
      mesh(rb(SW - .06, PL - .05, SD - .06, .015), base, 0, .05 + (PL - .05) / 2, 0, u); for (const x of [-.42, .42]) for (const w of [-.6, .6]) mesh(new THREE.CylinderGeometry(.06, .06, .05, 20), base, x, .025, w, u);
      const bz = z - .07, units = [[.112, .31, 'mid'], [.262, .165, 'top'], [.475, .53, 'low'], [.787, .53, 'low']], face2 = new THREE.Shape([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => new THREE.Vector2(x * (SW / 2 - e), y * (B / 2 - e)))), moving = [];
      for (const [f, R] of units) { const h = new THREE.Path(); h.absarc(0, up(f), R * .9, 0, Math.PI * 2, true); face2.holes.push(h); } mesh(new THREE.ShapeGeometry(face2, 48), front, 0, 0, bz, cab);
      for (const [f, R, band] of units) {
        const d = new THREE.Group(); d.position.set(0, up(f), bz); cab.add(d); const ring = band === 'top' ? [[R, 0], [R, .02], [R * .97, .028], [R * .42, .028], [R * .36, .012]] : [[R, 0], [R, .022], [R * .975, .034], [R * .86, .034], [R * .84, .012], [R * .84, -.03]]; mesh(lathe(ring), rim, 0, 0, 0, d); const n = band === 'low' ? 8 : band === 'mid' ? 6 : 4; const heads = new THREE.InstancedMesh(new THREE.CylinderGeometry(.016, .016, .014, 12).rotateX(Math.PI / 2), bolt, n), at = R * (band === 'top' ? .78 : .92); for (let i = 0; i < n; i++) { const a = (i + .5) / n * Math.PI * 2; heads.setMatrixAt(i, new THREE.Matrix4().makeTranslation(Math.cos(a) * at, Math.sin(a) * at, .036)); } heads.receiveShadow = true; d.add(heads);
        const c = new THREE.Group(); d.add(c); moving.push({c, band}); if (band === 'top') { mesh(lathe([[R * .36, .012], [R * .3, .03], [R * .24, .014]], 48), rubber, 0, 0, 0, d); mesh(new THREE.SphereGeometry(R * .27, 28, 14, 0, Math.PI * 2, 0, 1.25).rotateX(Math.PI / 2).translate(0, 0, -.035), cup, 0, 0, .02, c); continue; }
        const roll = []; for (let i = 0; i <= 10; i++) { const a = i / 10 * Math.PI; roll.push([R * (.84 - .06 + .06 * Math.cos(a)), .004 + Math.sin(a) * R * .06]); } const rg = lathe(roll), P = rg.attributes.position, give = new Float32Array(P.count * 3); for (let i = 0; i < P.count; i++) give[i * 3 + 2] = Math.min(1, Math.max(0, (R * .84 - Math.hypot(P.getX(i), P.getY(i))) / (R * .12)));
        rg.morphAttributes.position = [new THREE.BufferAttribute(give, 3)]; rg.morphTargetsRelative = true; const edge = mesh(rg, rubber, 0, 0, 0, d); moving.at(-1).edge = edge; // the rubber edge is held by the frame outside and goes along with the cone inside
        mesh(lathe([[R * .735, .004], [R * .7, -.012], [R * .52, -R * .13], [R * .33, -R * .235], [R * .12, -R * .27], [.001, -R * .27]]), poly, 0, 0, 0, c);
        if (band === 'low') mesh(lathe([[R * .34, -R * .225], [R * .325, -R * .2], [R * .2, -R * .235], [.001, -R * .25]]), cup, 0, 0, 0, c); else mesh(lathe([[R * .17, -R * .28], [R * .165, -R * .08], [R * .12, R * .02], [R * .05, R * .07], [.001, R * .08]], 40), cup, 0, 0, 0, d); // the bullet in the middle stands still
      }
      quiet(mesh(new THREE.BoxGeometry(.27, .17, .012), [bolt, bolt, bolt, bolt, M({map: plate, metalness: .55, roughness: .38}), bolt], -SW / 2 + .23, up(.225), bz + .007, cab));
      const w = new THREE.CatmullRomCurve3([[side < 0 ? -1.6 : 1.6, .5, -1.75], [side < 0 ? -2.1 : 2.2, .06, -1.95], [side < 0 ? -2.7 : 4.4, .04, -1.7], [side < 0 ? -3.3 : 5.2, .3, -.62]].map(p => new THREE.Vector3(...p))); mesh(new THREE.TubeGeometry(w, 40, .032, 8), rubber, 0, 0, 0, scene);
      for (const m of moving) if (m.band === 'low') m.layers = [m, ...ghosts.map((q, i) => { const o = mesh(blurred ??= whole(m), q, 0, 0, 0, m.c.parent); o.castShadow = false; o.renderOrder = .1 + i / 100; return {edge: o}; })];
      spk.push({moving, u});
    }
  }
  /* Measured from film of a bass unit playing 15 to 95 Hz: the cone swings equally far in and out, about 0.07 of its radius at full drive, and from some 30 Hz on the eye sees it at both ends of its
     travel at once. So a bass cone is drawn in five places it had during the last moment, the deepest solid and each nearer one thinner, which adds up to an even blur. Travel is doubled to show at this size. */
  const TRAVEL = {low: .08, mid: .012, top: .004}; const place = (m, z) => { if (Math.abs(z - (m.z || 0)) < .0003) return; m.z = z; if (m.c) m.c.position.z = z; if (m.edge) m.edge.morphTargetInfluences[0] = z; wakeUp(1); };
  function cones(l) { // per side: low, five places from deep to near; mid and top, one. All -1 (in) to 1 (out)
    spk.forEach((k, i) => k.moving.forEach(m => { const v = l[i][m.band]; if (!m.layers) return place(m, v * TRAVEL[m.band]); const still = v[BLUR - 1] - v[0] < .04; m.layers.forEach((y, n) => { if (n) y.edge.visible = !still; place(y, (still ? v[2] : v[n]) * TRAVEL.low); }); }));
  }

  const rack = new THREE.Group(); scene.add(rack);
  for (const y of [.05, 1.49, 2.93]) mesh(rb(1.68, .1, 1.6, .03), oak, RX, y, .72, rack);
  const panes = []; for (const y of [.77, 2.21]) { for (const s of [-1, 1]) panes.push(quiet(mesh(new THREE.BoxGeometry(.025, 1.34, 1.5), acrylic, RX + s * .8, y, .72, rack))); panes.push(quiet(mesh(new THREE.BoxGeometry(1.6, 1.34, .025), acrylic, RX, y, -.03, rack))); }
  /* Places 0 to 23 are the storage box; 120 more follow in the cabinet under it: two rows of four compartments, 15 CDs in each */
  const slotPos = i => { if (i < BOX) return new THREE.Vector3(RX - .69 + (i % PER) * .125, (i / PER | 0) % 2 ? .73 : 2.17, .74); const k = i - BOX, c = k / CELL | 0; return new THREE.Vector3(CELLS[c % 4] + .06 + k % CELL * .125, c < 4 ? -.9 : -2.365, 1.5); };
  let slots = [];

  /* ---------- the jewel case in your hands ---------- */
  const CW = 1.42, CH = 1.25;
  const clear = M({color: '#8fa3a6', roughness: .06, transparent: true, opacity: .05, clearcoat: .6, depthWrite: false, side: THREE.DoubleSide}), rim = M({color: '#8fa6aa', roughness: .12, transparent: true, opacity: .62, clearcoat: 1});
  const glassM = M({color: '#dfeaec', roughness: .08, transparent: true, opacity: .13, clearcoat: .6, depthWrite: false}), strip = M({color: '#dde6e6', roughness: .25, clearcoat: 1}), paper = (own = .8, t = white) => new THREE.MeshStandardMaterial({color: new THREE.Color().setScalar(1 - own), emissive: new THREE.Color().setScalar(own), roughness: .85, envMapIntensity: .4, map: t, emissiveMap: t, toneMapped: false}); // print keeps its own colours: only a little of the room's light and shadow falls on it. It starts with a blank picture, so real ones need no new preparation
  const box = new THREE.Group(); scene.add(box); box.visible = false;
  const frame = (p, z, d) => { for (const s of [-1, 1]) { mesh(rb(CW, .028, d, .008), rim, 0, s * (CH / 2 - .014), z, p); mesh(rb(.028, CH, d, .008), rim, s * (CW / 2 - .014), 0, z, p); } for (const x of [-.36, .05, .46]) for (const s of [-1, 1]) mesh(new THREE.BoxGeometry(.1, .022, d + .004), strip, x, s * (CH / 2 - .012), z, p); };
  frame(box, .025, .05); const backM = paper(), frontM = paper(), spineM = paper(), inlayM = paper(), insideM = paper(); // a real case is 142 x 125 mm: tray card 138 x 118, booklet 120 x 119, disc 120
  mesh(new THREE.PlaneGeometry(1.38, 1.18), backM, 0, 0, -.002, box).rotation.y = Math.PI; mesh(new THREE.PlaneGeometry(.09, 1.2), spineM, -CW / 2 - .002, 0, .05, box).rotation.y = -Math.PI / 2;
  mesh(new THREE.PlaneGeometry(1.38, 1.18), inlayM, 0, 0, .006, box); // the inside of the tray card, seen through the clear tray and through the hinge strip
  quiet(mesh(new THREE.PlaneGeometry(1.24, 1.19), glassM, .075, 0, .04, box)); for (const x of [-.688, -.566]) mesh(new THREE.BoxGeometry(.012, 1.19, .036), rim, x, 0, .026, box);
  mesh(new THREE.TorusGeometry(.612, .009, 8, 96), rim, .055, 0, .042, box); mesh(new THREE.CylinderGeometry(.07, .07, .04, 32).rotateX(Math.PI / 2), rim, .055, 0, .055, box);
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; mesh(new THREE.BoxGeometry(.012, .055, .012), strip, .055 + Math.cos(a) * .035, Math.sin(a) * .035, .078, box).rotation.z = a - Math.PI / 2; }
  const boxSock = new THREE.Object3D(); boxSock.position.set(.055, 0, .054); box.add(boxSock);
  const lid = new THREE.Group(), inn = new THREE.Group(); lid.position.set(-CW / 2, 0, .055); inn.position.x = CW / 2; box.add(lid); lid.add(inn); frame(inn, .025, .05);
  mesh(new THREE.PlaneGeometry(1.205, 1.19), frontM, .035, 0, .042, inn); mesh(new THREE.PlaneGeometry(1.205, 1.19), insideM, .035, 0, .04, inn).rotation.y = Math.PI; quiet(mesh(new THREE.PlaneGeometry(CW - .02, CH - .02), clear, 0, 0, .051, inn));
  box.traverse(o => o.isMesh && act(o, 'case', 'Pick it up and look around'));

  /* ---------- disc ---------- */
  const disc = new THREE.Group(); scene.add(disc); disc.visible = false; const discM = mirrorDisc(), plainM = M({color: '#d2d2d2', roughness: .5, clearcoat: .3}); let discFace, shinyM; const hubM = M({color: '#cfdadd', roughness: .1, transparent: true, opacity: .5, side: THREE.DoubleSide}); const labelM = M({map: white, roughness: .34, clearcoat: 1, clearcoatRoughness: .08, iridescence: .25, iridescenceIOR: 1.5});
  {
    const g = canvas(512, 512), c = g.createConicGradient(.5, 256, 256); ['#d5dadd', '#eef1f2', '#b7d6ef', '#bfe8c9', '#f0e6a8', '#f3bcae', '#d9c3e6', '#dfe4e6', '#c3cacd', '#d5dadd'].flatMap((q, i) => [[i / 18, q], [.5 + i / 18, q]]).sort((p, q) => p[0] - q[0]).forEach(([t, q]) => c.addColorStop(Math.min(1, t), q)); g.fillStyle = c; g.fillRect(0, 0, 512, 512);
    const ring = new THREE.RingGeometry(.112, .592, 96); mesh(new THREE.RingGeometry(.075, .6, 96), hubM, 0, 0, .003, disc); discFace = mesh(ring, discM, 0, 0, .008, disc); mesh(ring, shinyM = M({map: tex(g), metalness: 1, roughness: .16}), 0, 0, -.002, disc).rotation.y = Math.PI; mesh(new THREE.CylinderGeometry(.6, .6, .01, 96, 1, true).rotateX(Math.PI / 2), rim, 0, 0, .003, disc);
    quiet(mesh(new THREE.CircleGeometry(.6, 48), new THREE.MeshBasicMaterial({colorWrite: false, depthWrite: false}), 0, 0, .05, disc)); // the hole can be held too
    disc.traverse(o => o.isMesh && act(o, 'disc', 'Drag the disc, or click it'));
  }

  /* ---------- the CDs on the shelf: the same case, closed. Its many small parts are joined into one shape per material and shared by every CD ---------- */
  const shelfParts = (() => {
    const by = new Map(), inv = new THREE.Matrix4(); box.updateMatrixWorld(true); inv.copy(box.matrixWorld).invert();
    box.traverse(o => { if (!o.isMesh || [frontM, backM, spineM, inlayM, insideM].includes(o.material)) return; const g = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld)); by.has(o.material) ? by.get(o.material).push(g) : by.set(o.material, [g]); });
    const parts = [...by].map(([m, l]) => { const g = new THREE.BufferGeometry(); for (const [k, n] of [['position', 3], ['normal', 3], ['uv', 2]]) { const a = new Float32Array(l.reduce((t, x) => t + x.attributes[k].array.length, 0)); let at = 0; for (const x of l) { a.set(x.attributes[k].array, at); at += x.attributes[k].array.length; } g.setAttribute(k, new THREE.BufferAttribute(a, n)); } l.forEach(x => x.dispose()); return [g, m]; });
    return parts.concat([[new THREE.RingGeometry(.075, .6, 64).translate(.055, 0, .062), plainM]]);
  })();
  const frontG = new THREE.PlaneGeometry(1.205, 1.19).translate(.035, 0, .097), inlayG = new THREE.PlaneGeometry(1.38, 1.18).translate(0, 0, .006), backG = new THREE.PlaneGeometry(1.38, 1.18).rotateY(Math.PI).translate(0, 0, -.002), spineG = new THREE.PlaneGeometry(.09, 1.2).rotateY(-Math.PI / 2).translate(-CW / 2 - .002, 0, .05), touchG = new THREE.BoxGeometry(.11, CH, CW).translate(.052, 0, 0), touchM = new THREE.MeshBasicMaterial({colorWrite: false, depthWrite: false});
  function shelfCase(d, p) { // a see-through block takes the clicks, the case is what you see
    const o = quiet(mesh(touchG, touchM, p.x, p.y, p.z, rack)), c = new THREE.Group(); c.rotation.y = Math.PI / 2; o.add(c);
    for (const [g, m] of shelfParts) { if (d.lite && m !== rim) continue; const q = mesh(g, m, 0, 0, 0, c); if (m === clear || m === glassM) quiet(q); }
    o.userData.papers = [[frontG, d.front], [backG, d.back], [spineG, d.spine], [inlayG, d.inlay]].filter(x => x[1]).map(([g, pic]) => { const m = paper(.45, tex(pic)); mesh(g, m, 0, 0, 0, c); return m; });
    o.userData.at = d.at; o.userData.row = rowOf(d.at); return act(o, 'slot:' + d.id, d.tip);
  }

  /* ---------- pose: everything the app animates ---------- */
  const S = {side: 0, aside: null, near: 0, grip: 0, tray: 0, lid: 0, flip: 0, fly: 0, pull: 0, spin: 0, power: 1, slot: 0, out: false, eq: BANDS.map(() => 0), led: {}};
  const v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), qs = new THREE.Quaternion(), Z = new THREE.Vector3(0, 0, 1), UP = new THREE.Vector3(0, 1, 0), REST = new THREE.Vector3(RX - .02, RTOP + .625, .62);
  const PAIR = {empty: [-.35, .335, -.75], other: [.011, .972, -.75]}; // two cases on top of the box: where each stands, and how far it is turned. Side by side they are .7 apart, and one behind the other .22, twice a case's thickness: nearer and they cut into each other
  /* the disc goes over in one sweep, leaving the case a little forward first so that it clears the open lid */
  const hand = {p: new THREE.Vector3(), q: new THREE.Quaternion(), way: 0}, look = new THREE.Vector3(), flat = v => { const p = v.clone().project(cam); return new THREE.Vector2(p.x * cam.aspect, p.y); };
  function reach() { // where the held disc is: under the pointer, at a depth between the case and the tray, tilting from one to the other on the way
    boxSock.getWorldPosition(v1); traySock.getWorldPosition(v2); boxSock.getWorldQuaternion(q1); traySock.getWorldQuaternion(q2); const a = flat(v1), b = flat(v2), p = new THREE.Vector2(P.x * cam.aspect, P.y), ab = b.clone().sub(a), t = Math.min(1, Math.max(0, p.clone().sub(a).dot(ab) / ab.lengthSq()));
    cam.getWorldDirection(look); const near = v => v.clone().sub(cam.position).dot(look), depth = near(v1) + (near(v2) - near(v1)) * t - .15 - .55 * Math.sin(Math.PI * t); ray.setFromCamera(P, cam); hand.p.copy(ray.ray.direction).multiplyScalar(depth / ray.ray.direction.dot(look)).add(cam.position); hand.q.slerpQuaternions(q1, q2, ease(t)).multiply(qs.setFromAxisAngle(Z, S.spin)); hand.way = p.distanceTo(b) < p.distanceTo(a) ? 1 : 0; hand.at = P.x + ',' + P.y;
  }
  const ease = t => t * t * t * (t * (t * 6 - 15) + 10); /* a soft start and end, no rush in between */ let hover = null, carried = null, rise = 0, soft = 1, stepT = 0; const slide = new THREE.Vector3();
  /* The case in your hands, moving like the item inspection of the Resident Evil remakes: it spins about its own upright and tips up and down, never leaning sideways,
     and follows the hand a little behind it. `now` is where it is, `goal` where the hand wants it. */
  const now = {yaw: 0, tip: 0, x: 0, y: 0, z: 1}, goal = {...now}, LEAN = {yaw: -.3, tip: .1}, RIGHT = new THREE.Vector3(1, 0, 0), arm = () => { const t = Math.tan(cam.fov * Math.PI / 360); return Math.max(CH / 2 / t / .7, CW / 2 / t / cam.aspect / .9); }; let stamp = 0;
  const veil = quiet(new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({color: '#050708', transparent: true, opacity: 0, depthFunc: THREE.AlwaysDepth, toneMapped: false}))); veil.renderOrder = 5; veil.frustumCulled = veil.visible = false; scene.add(veil); // drawn over the whole room, however near, and then the case over that: so its solid parts have to wait their turn with the clear ones
  /* The clear parts are drawn tray, disc, lid, or the other way round when seen from behind: the lid is always on the tray's front side, so the nearest layer comes last. Within a layer the
     order never changes; sorted by distance, parts swapped places while turning and the side strip flickered. */
  const edge = rim.clone(); edge.depthWrite = false; const parts = []; for (const g of [box, disc]) g.traverse(o => { if (!o.isMesh) return; if (o.material === rim) o.material = edge; let layer = g === disc ? 1 : 0; for (let p = o; p; p = p.parent) if (p === lid) layer = 2; parts.push({o, layer, clear: o.material.transparent, n: parts.length / 1000}); });
  let drawn = ''; function layers() { const front = v1.setFromMatrixColumn(box.matrixWorld, 2).dot(v2.copy(cam.position).sub(box.position)) > 0, inCase = S.fly < .5, held = S.near > 0, key = [front, inCase, held].join(); if (key === drawn) return; drawn = key; for (const o of panes) o.renderOrder = held ? 0 : 20; // the storage box's glass goes over a case behind it, but stays in the dark room when one is in your hand
    // a disc left in the player stays in the room, and in the dark with it
    for (const {o, layer, clear, n} of parts) o.renderOrder = layer === 1 && !inCase ? 0 : clear ? 7 + (front ? layer : 2 - layer) + n : 6; } for (const m of [backM, frontM, spineM, inlayM, insideM, strip, discM, plainM, labelM, shinyM]) m.transparent = true;
  let lit = true; const roomLight = on => { if (on !== lit) { lit = on; for (const g of [box, disc]) g.traverse(o => { o.receiveShadow = on; }); } }; // in the hand no shadow of the room falls on it
  const near2 = (a, b) => a + Math.round((b - a) / (Math.PI * 2)) * Math.PI * 2; // the same direction, the short way round
  function turn(x, y) { goal.yaw += x; goal.tip = Math.min(1.35, Math.max(-1.35, goal.tip + y)); wakeUp(90); }
  const near1 = () => { const side = Math.cos(goal.yaw) < 0 ? -1 : 1, open = 1.35 * S.lid; goal.x = Math.min(.7 + (side > 0 ? open : 0), Math.max(-.7 - (side < 0 ? open : 0), goal.x)); goal.y = Math.min(.6, Math.max(-.6, goal.y)); wakeUp(90); }; // some of the case, or of its open lid, always stays in the middle of the view
  function move(x, y) { const k = 2 * Math.tan(cam.fov * Math.PI / 360) * arm() / goal.z / dom.clientHeight; goal.x += x * k; goal.y -= y * k; near1(); }
  function zoom(k) { const z = Math.min(5, Math.max(.74, goal.z * k)); goal.x *= goal.z / z; goal.y *= goal.z / z; goal.z = z; near1(); } // grows and shrinks where it is, wherever the pointer is. Out to arm's length, where an open case just fits, and in to a hand's width from the eye
  function show(back, wide, fresh) { // front or back, nearly straight; wide leaves room for the open lid. Fresh: it arrives turning
    goal.yaw = (back ? Math.PI : 0) + LEAN.yaw; goal.yaw = near2(goal.yaw, now.yaw); goal.tip = LEAN.tip; goal.x = wide ? .42 : 0; goal.y = 0; goal.z = wide ? .74 : 1; if (fresh) Object.assign(now, goal, {yaw: goal.yaw - 2.2, tip: .35, z: .55}); wakeUp(90);
  }
  function pose() {
    if (!down) orbit.enabled = !S.near; if (!S.out) veil.visible = false;
    tray.position.z = 1.46 * S.tray; box.visible = disc.visible = S.out; discFace.material = S.plain ? plainM : S.label ? labelM : discM; // plain grey for the blank CD, printed when there is a picture, otherwise mirror-bright
    if (S.out) {
      const a = slotPos(S.slot), p = S.pull, k = Math.min(1, p / .42), m = ease(Math.max(0, (p - .42) / .58));
      v1.copy(a).setZ(a.z + 1.62 * ease(k)); box.position.lerpVectors(v1, REST, m); const late = m ** 6; box.position.z = v1.z + (REST.z - v1.z) * late; /* stays in front until it is past the corner of the hi-fi */ box.position.y = v1.y + (REST.y - v1.y) * ease(Math.min(1, Math.max(0, (p - .42) / .58) * 1.5)); box.position.z += Math.sin(Math.PI * m); /* rises a little ahead, so it goes over the shelf and not through it */ box.position.x += .16 * S.lid + PAIR.other[0] * S.side * m; box.position.z += (PAIR.other[1] - REST.z) * S.side * late; box.position.z += .1 * S.lid + 1.1 * Math.sin(Math.PI * S.flip) * S.side; /* turned round in front of the other case */ // an open case stands clear of the player
      box.rotation.set(-.12 * m * Math.cos(Math.PI * S.flip), Math.PI / 2 * (1 - m) + (S.side ? PAIR.other[2] : -.1) * m + Math.PI * S.flip, 0, 'YXZ'); lid.rotation.y = (-1.8 + .5 * S.side * (1 - S.near)) * S.lid; // the lid stops before it would touch the player, sooner where the case stands turned
      if (S.near) { // held up in front of you to read
        const t0 = performance.now(), f = 1 - Math.exp(-Math.min(.05, (t0 - stamp) / 1000) * 10); stamp = t0; let still2 = true; for (const k in now) { const e = goal[k] - now[k]; now[k] += e * f; if (Math.abs(e) > .0008) still2 = false; } if (!still2) wakeUp(4);
        const n = ease(S.near), t = Math.tan(cam.fov * Math.PI / 360), d = arm() / now.z; cam.updateMatrixWorld(); box.position.lerp(v2.set(now.x, now.y + d * t * .1, -d).applyMatrix4(cam.matrixWorld), n); box.quaternion.slerp(q2.copy(cam.quaternion).multiply(qs.setFromAxisAngle(RIGHT, now.tip)).multiply(q1.setFromAxisAngle(UP, now.yaw)), n);
        const far = 60; veil.position.set(0, 0, -far).applyMatrix4(cam.matrixWorld); veil.quaternion.copy(cam.quaternion); veil.scale.set(far * t * cam.aspect * 2.1, far * t * 2.1, 1); veil.material.opacity = .5 * n;
      }
      veil.visible = S.near > 0; roomLight(!S.near);
      box.updateMatrixWorld(true); tray.updateWorldMatrix(true, true); layers();
      boxSock.getWorldPosition(v1); boxSock.getWorldQuaternion(q1); traySock.getWorldPosition(v2); traySock.getWorldQuaternion(q2);
      const e = ease(S.fly), h = Math.sin(Math.PI * e); disc.position.lerpVectors(v1, v2, e); disc.position.x = v1.x + (v2.x - v1.x) * e ** 1.4; disc.position.y += h * .7; disc.position.z += h * 1.5; disc.quaternion.slerpQuaternions(q1, q2, e).multiply(qs.setFromAxisAngle(Z, S.spin));
      if (S.grip) { disc.position.lerp(hand.p, S.grip); disc.quaternion.slerp(hand.q, S.grip); } // held between the fingers
    }
    slots.forEach(s => { s.visible = !(S.out && S.slot === s.userData.at); }); const at = performance.now(); soft = 1 - Math.exp(-Math.min(.05, (at - stepT) / 1000) * 9); stepT = at; /* the same speed on every screen, however many pictures a second it shows */ besides(); tidy();
    caps.forEach((c, i) => { c.position.y = EY + S.eq[i] / RANGE * ET; });
    for (const n in lamps) lamps[n].emissiveIntensity = S.power && S.led[n] ? 3 : 0;
    for (const b of pressers) b.position.z += ((b.userData.z - (b.userData.t > performance.now() ? .03 : 0)) - b.position.z) * .35;
  }

  /* Real cases can't pass through each other. One on its way to another place comes right out of the row, goes along in front of the shelf and slides in where there is room;
     a step that would touch another case waits, and one that meets the case in your hand goes round in front of it. */
  const FRONT = 3.22, CLEAR = 3.08, THICK = .112, TALL = 1.26, DEEP = 1.43;
  const free = (s, x, y, z) => !slots.some(o => { if (o === s || !o.visible) return false; const q = o.position, p = s.position, in3 = (x, y, z) => Math.abs(x - q.x) < THICK && Math.abs(y - q.y) < TALL && Math.abs(z - q.z) < DEEP; return in3(x, y, z) && !in3(p.x, p.y, p.z); });
  const lone = new THREE.Quaternion().setFromEuler(new THREE.Euler(-.12, -.1, 0, 'YXZ')), turned = new THREE.Quaternion().setFromAxisAngle(UP, -Math.PI / 2); let guest = null;
  function besides() { // the empty case of the playing CD makes room for another one: its shelf case stands in for it, in the same colours as when it is in use
    const o = slots.find(s => s.userData.act === 'slot:' + S.aside) || null; if (guest !== o) { for (const [g, k] of [[guest, .45], [o, .8]]) g?.userData.papers.forEach(m => { m.color.setScalar(1 - k); m.emissive.setScalar(k); if (k === .8) m.map.needsUpdate = true; }); guest?.quaternion.identity(); guest?.position.copy(slotPos(guest.userData.at)); guest = o; } if (!o) return;
    const e = ease(S.side), [x, z, yaw] = PAIR.empty, up = hover === o && S.side === 1 ? 1 : 0; rise += (up - rise) * soft; if (Math.abs(up - rise) > .01) wakeUp(2); o.position.set(REST.x + x * e, REST.y + Math.sin(Math.PI * e) * .05 + rise * .09, REST.z + (z - REST.z) * e); o.quaternion.copy(lone).slerp(q2.setFromEuler(new THREE.Euler(-.12, yaw, 0, 'YXZ')), e).multiply(turned);
  }
  function step(s) {
    if (s === guest) return; const to = slotPos(s.userData.at), q = s.position, held = carried === s; if (!s.visible) return q.copy(to); if (held) to.copy(slide); const dx = to.x - q.x, dy = to.y - q.y; if (held) s.userData.row = -1; else if (Math.abs(dx) + Math.abs(dy) < .012) s.userData.row = rowOf(s.userData.at); const floor = Math.abs(dy) > .03 || s.userData.row !== rowOf(s.userData.at), out = q.z > to.z + .3;
    let z = held ? FRONT : to.z + (s.userData.act === 'slot:blank' && S.blank ? .95 : hover === s && !carried ? .2 : 0); if (!held && (floor || (out && Math.abs(dx) > .012))) z = FRONT;
    const k = held ? Math.min(1, soft * 4) : soft, go = (x, y, z) => free(s, x, y, z) && (q.set(x, y, z), true); let stuck = false;
    if (q.z > CLEAR || !(held || floor || out)) { stuck = !go(q.x + dx * k, q.y, q.z) | (!floor && !held ? !go(q.x, q.y + dy, q.z) : !go(q.x, q.y + dy * k, q.z)); }
    if (!held && out && (s.userData.round = stuck || (s.userData.round && !free(s, q.x, q.y, FRONT)))) z = FRONT + DEEP + .1; go(q.x, q.y, q.z + (z - q.z) * k);
    if (Math.abs(dx) + Math.abs(dy) + Math.abs(z - q.z) > .004) { wakeUp(2); settle = Math.max(settle, 2); }
  }
  function tidy() { const left = s => slotPos(s.userData.at).x <= s.position.x, l = [...slots].sort((a, b) => a.position.x - b.position.x); l.forEach(s => left(s) && step(s)); l.reverse().forEach(s => left(s) || step(s)); } // the front one of a row that moves goes first

  let before = null; // the places as they were when the CD was taken, so that a row it only passed closes up again
  function shelve() { // the carried case follows the pointer, and the others make room for it
    ray.setFromCamera(P, cam); const d = ray.ray, on = z => d.direction.clone().multiplyScalar((z - d.origin.z) / d.direction.z).add(d.origin), at = on(1.45), low = on(2.21), near = (v, a, b) => Math.min(b, Math.max(a, v)); slide.copy(on(FRONT + .71)).setZ(FRONT); /* pointed at where the spines stand, held in front of them */ slide.x = near(slide.x, -5.1, 7.1); slide.y = near(slide.y, -2.5, 2.6);
    let to = carried.userData.at; if (at.y > 0 && Math.abs(at.x - RX) < 1.1) to = (at.y > 1.49 ? 0 : PER) + near(Math.round((at.x - (RX - .69)) / .125), 0, PER - 1); else if (low.y < .1) { const c = CELLS.reduce((b, x, i) => Math.abs(low.x - x - .97) < Math.abs(low.x - CELLS[b] - .97) ? i : b, 0); to = BOX + (low.y > -1.6 ? 0 : CELL * 4) + c * CELL + near(Math.round((low.x - CELLS[c] - .11) / .125), 0, CELL - 1); }
    before ??= {at: new Map(slots.map(s => [s, s.userData.at])), slot: S.slot}; if (to === carried.userData.at) return; const out = S.out && slots.find(s => before.at.get(s) === before.slot); before.at.forEach((a, s) => { s.userData.at = a; }); makeRoom(slots.map(s => s.userData), carried.userData, to); if (out) S.slot = out.userData.at;
  }

  /* Hundreds of small parts never move by themselves: feet, panels, screws, tiles. Those of one material are joined into one shape, so a picture takes far fewer drawings. */
  function still2one(root) {
    const moves = new Set([...hits, ...pressers, ...caps, ...Object.values(K), tray, ...panes, ...spk.flatMap(k => k.moving.flatMap(m => [m.c, ...(m.layers || [m]).map(l => l.edge)])).filter(Boolean)]), by = new Map(), inv = new THREE.Matrix4(); root.updateMatrixWorld(true); inv.copy(root.matrixWorld).invert();
    const walk = o => { if (moves.has(o)) return; if (o.isMesh && !o.isInstancedMesh && !Array.isArray(o.material) && !o.material.transparent && o.visible && !o.userData.pic && o.geometry.attributes.uv && !o.geometry.morphAttributes.position) { const k = [o.material.uuid, o.castShadow, o.receiveShadow, o.renderOrder].join(); by.has(k) ? by.get(k).push(o) : by.set(k, [o]); } o.children.forEach(walk); }; walk(root);
    for (const l of by.values()) { if (l.length < 2 || l.includes(root) || l.some(o => o.children.length)) continue; const g = new THREE.BufferGeometry(), shapes = l.map(o => (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld)));
      for (const [k, n] of [['position', 3], ['normal', 3], ['uv', 2]]) { const a = new Float32Array(shapes.reduce((t, x) => t + x.attributes[k].array.length, 0)); let at = 0; for (const x of shapes) { a.set(x.attributes[k].array, at); at += x.attributes[k].array.length; } g.setAttribute(k, new THREE.BufferAttribute(a, n)); }
      const m = new THREE.Mesh(g, l[0].material); Object.assign(m, {castShadow: l[0].castShadow, receiveShadow: l[0].receiveShadow, renderOrder: l[0].renderOrder}); root.add(m); l.forEach(o => o.removeFromParent()); shapes.forEach(x => x.dispose()); }
    return root;
  }
  for (const g of [A.u, E.u, C.u, rack, ...spk.map(k => k.u)]) still2one(g);

  /* ---------- pointer ---------- */
  const ray = new THREE.Raycaster(), P = new THREE.Vector2(); let down = null, picked = null; // the wheel turns only the control that was clicked last
  const shown = o => { for (; o; o = o.parent) if (!o.visible) return false; return true; };
  const pick = e => { const r = dom.getBoundingClientRect(); P.set((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2); ray.setFromCamera(P, cam); return ray.intersectObjects(hits.filter(shown), false)[0]?.object; };
  const fingers = new Map();
  dom.addEventListener('pointerdown', e => { if (!S.near) return; e.stopImmediatePropagation(); dom.setPointerCapture(e.pointerId); fingers.set(e.pointerId, e); down = {o: fingers.size === 1 ? pick(e) : null, moved: 0, shift: e.button === 2 || e.shiftKey}; }, true);
  dom.addEventListener('pointermove', e => { if (!S.near) return; e.stopImmediatePropagation(); const a = fingers.get(e.pointerId); if (!a || !down) { hover = null; on.tip(''); dom.style.cursor = 'grab'; return; }
    const x = e.clientX - a.clientX, y = e.clientY - a.clientY, other = [...fingers.values()].find(f => f !== a); down.moved += Math.abs(x) + Math.abs(y); fingers.set(e.pointerId, e); if (down.moved < 7) return; dom.style.cursor = 'grabbing';
    if (other) { const far = f => Math.hypot(f.clientX - other.clientX, f.clientY - other.clientY); zoom(far(e) / Math.max(1, far(a))); move(x / 2, y / 2); } else if (down.shift) move(x, y); else turn(x * .0075, y * .0075); }, true);
  for (const t of ['pointerup', 'pointercancel']) dom.addEventListener(t, e => { if (!fingers.delete(e.pointerId)) return; e.stopImmediatePropagation(); const d = down; if (fingers.size) return; down = null; dom.style.cursor = 'grab'; if (t === 'pointerup' && d?.moved < 7 && !d.shift && /^(case|disc)$/.test(d.o?.userData.act)) on.act(S.lid > .5 ? d.o.userData.act : 'case'); }, true);
  dom.addEventListener('wheel', e => { if (!S.near) return; e.preventDefault(); e.stopImmediatePropagation(); zoom(Math.exp(-e.deltaY * (e.deltaMode ? .05 : .0015))); }, {capture: true, passive: false}); dom.addEventListener('contextmenu', e => { if (S.near) e.preventDefault(); }); dom.addEventListener('dblclick', e => { if (S.near) { e.stopImmediatePropagation(); } }, true);
  dom.addEventListener('pointerdown', e => { const o = pick(e); picked = o?.userData.knob || null; down = {o, x: e.clientX, y: e.clientY, moved: 0, can: movable(o)}; if (o && !o.userData.knob && !down.can && !/^(case|slot:.*|frame:.)$/.test(o.userData.act)) { o.userData.t = performance.now() + 130; on.press(o.userData.act); } if (o?.userData.knob || down.can) { orbit.enabled = false; dom.setPointerCapture(e.pointerId); } }, true);
  const movable = o => { const a = o?.userData.act || ''; return a === 'disc' ? 'disc' : a.startsWith('slot:') && a !== 'slot:blank' && o !== guest ? 'slot' : null; }; // what can be picked up
  dom.addEventListener('touchstart', e => { if (S.near || down?.o?.userData.knob || down?.can === 'disc') e.preventDefault(); }, {passive: false});
  dom.addEventListener('pointermove', e => {
    if (down) { const dx = e.clientX - down.x, dy = e.clientY - down.y, k = down.o?.userData.knob; down.moved += Math.abs(dx) + Math.abs(dy); down.x = e.clientX; down.y = e.clientY; if (k) on.knob(k, (k.startsWith('eq') ? -dy : dx - dy) / 260);
      else if (down.can && down.moved >= 7) { const r = dom.getBoundingClientRect(); P.set((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2); if (!down.hold) { down.hold = down.can === 'slot' || on.hold() ? down.can : 'no'; on.tip(''); if (down.hold === 'slot') { carried = down.o; hover = null; on.slide(); } dom.style.cursor = 'grabbing'; } if (down.hold === 'disc') reach(); if (down.hold === 'slot' && carried) shelve(); }
      return; }
    const o = pick(e), was = hover; hover = o && slots.includes(o) ? o : null; if (hover && hover !== was) on.touch(); dom.style.cursor = o ? (o.userData.knob ? 'ns-resize' : 'pointer') : 'grab'; on.tip(o && o === guest ? 'Back to this CD. The other one returns to its place' : o?.userData.tip || '', e);
  });
  dom.addEventListener('pointerleave', () => { if (!down) picked = null; hover = null; on.tip(''); });
  const up = e => { if (!down) return; const d = down; down = null; orbit.enabled = !S.near; dom.style.cursor = 'grab'; if (d.hold === 'disc') return on.drop(e.type === 'pointerup' && hand.way);
    if (d.hold === 'slot') { if (carried) { carried = before = null; wakeUp(60); on.arrange(Object.fromEntries(slots.map(s => [s.userData.act.slice(5), s.userData.at]).filter(x => x[0] !== 'blank'))); } return; } if (e.type === 'pointerup' && d.moved < 7 && d.o && !d.o.userData.knob) { d.o.userData.t = performance.now() + 130; on.tip(''); on.act(d.o.userData.act); } };
  dom.addEventListener('pointerup', up); dom.addEventListener('pointercancel', up);
  dom.addEventListener('dblclick', e => { const k = pick(e)?.userData.knob; if (k && k !== 'vol') on.knob(k, null); });
  dom.addEventListener('wheel', e => { const k = pick(e)?.userData.knob; if (k && k === picked) { e.preventDefault(); e.stopImmediatePropagation(); on.knob(k, -Math.sign(e.deltaY), true); } }, {capture: true, passive: false});

  const app = stage.parentElement; let sliding = false; for (const [t, v] of [['transitionrun', true], ['transitionend', false], ['transitioncancel', false]]) app.addEventListener(t, e => { if (e.target === app && e.propertyName === 'grid-template-columns') { sliding = v; size(); if (ready) renderer.render(scene, cam); } });
  function size() {
    const w = stage.clientWidth, h = stage.clientHeight; if (!w || !h) return; wakeUp(); const full = sliding ? app.clientWidth : w; // while the panel slides the picture keeps one size and is only moved along
    if (full !== size.w || h !== size.h) { renderer.setPixelRatio(high ? Math.max(1, Math.min(2, Math.sqrt(4.7e6 / (full * h)))) : Math.min(devicePixelRatio, 2)); /* drawn finer than the screen and averaged: small print and thin lines stay clear. 4.7 million points is one and a half times a full HD screen each way; twice as fine took double the time */ renderer.setSize(size.w = full, size.h = h, false); } dom.style.width = sliding ? full + 'px' : ''; dom.style.left = sliding ? (w - full) / 2 + 'px' : ''; cam.aspect = full / h;
    if (!glide) aim(1); const free = innerWidth > 860 || stage.parentElement.classList.contains('closed'); orbit.enableZoom = free || navigator.maxTouchPoints > 0; /* two fingers never scroll the page */ dom.style.touchAction = free ? 'none' : 'pan-y'; // leave swipes to the page when it scrolls
  }
  let shot = 'normal', glide = null;
  function aim(k) { // puts the camera where its preset wants it, or k of the way there from where it was; once there, the direction you look from is yours
    const r = size.room || ROOMS.modern, [wide, high, look, away, fov = 25] = SHOTS[shot].view || r.view, from = glide || {fov, look, dist: 0}, mix = (a, b) => a + (b - a) * k, t = Math.tan(fov * Math.PI / 360), dist = Math.max(high / 2 / t, wide / 2 / t / cam.aspect) + 1.8, start = new THREE.Vector3(...SHOTS[shot].from).normalize(), dir = !size.done ? start : glide ? glide.dir.clone().lerp(start, k) : cam.position.clone().sub(orbit.target); size.done = true; cam.fov = mix(from.fov, fov); orbit.target.y = mix(from.look, look); cam.position.copy(orbit.target).addScaledVector(dir.normalize(), mix(from.dist, dist)); cam.updateProjectionMatrix();
    const half = Math.atan(Math.tan(cam.fov * Math.PI / 360) * cam.aspect), [l, right] = r.sides; orbit.maxAzimuthAngle = Math.min(.92, Math.max(.12, l - half)); size.right = -Math.max(.12, right - half); // to the left the camera itself goes right; a wide window sees more at once, so it turns less
    orbit.minDistance = k < 1 ? 0 : dist * .35; orbit.maxDistance = k < 1 ? Infinity : dist * away;
  }
  function setShot(id, now) { shot = id in SHOTS ? id : 'normal'; if (now || calm2) size.done = false; glide = now || calm2 ? null : {dir: cam.position.clone().sub(orbit.target).normalize(), at: performance.now(), fov: cam.fov, look: orbit.target.y, dist: cam.position.distanceTo(orbit.target)}; if (!glide) aim(1); wakeUp(); }
  const stageSize = new ResizeObserver(() => { size(); if (ready) renderer.render(scene, cam); }); stageSize.observe(stage); size(); // drawn at once, as resizing empties the picture

  const setMap = (m, t) => { const old = m.map; if (old && old !== white) old.dispose(); if (!old !== !t) m.needsUpdate = true; m.map = t; if (m.emissiveMap) m.emissiveMap = t; };

  /* ---------- rooms ---------- */
  function indoors() { // a room with a glass wall and a ceiling keeps the camera on this side of both, at any zoom
    const [left, top] = size.room?.inside || [-1e9, 1e9], d = Math.max(1, cam.position.distanceTo(orbit.target)); orbit.minPolarAngle = Math.max(1.2, Math.acos(Math.min(1, (top - orbit.target.y) / d))); orbit.minAzimuthAngle = Math.max(size.right ?? -.4, -Math.asin(Math.min(1, (orbit.target.x - left) / d)));
  }
  const reliefs = {}, wrapT = (t, x, y) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(x, y); return t; }, BACK = -3.1, FL = -4.75, MID = 1, R = Math.random, tint = new THREE.Color(), rough = (kind, x, y, k) => ({bumpMap: wrapT(tex(reliefs[kind] ??= relief(kind), false), x, y), bumpScale: k}), lathe = (pts, n = 72) => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), n); // back wall, floor, middle of the cabinet
  const shell3 = () => { const H = new THREE.Group(); scene.add(H); return {H, put: (g, m, x, y, z, p = H) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; p.add(o); return o; }}; };
  const wall = [], frames = [], matM = M({color: '#efe8da', roughness: .95});
  function hang(i, g) { // a picture of your own, fitted into its mat whole, nothing cut off
    wall[i] = g; const p = frames[i]; if (!p) return; const k = Math.min(2.2 / g.canvas.width, 2.55 / g.canvas.height); setMap(p.material, tex(g)); p.scale.set(g.canvas.width * k, g.canvas.height * k, 1); p.visible = true; still = ''; wakeUp();
  }
  function framed(H, put, i, lath, x, y, z) { // until a picture is hung, only the mat is in it
    const f = new THREE.Group(), w = 2.95, h = 3.3; f.position.set(x, y, z); H.add(f); for (const s of [-1, 1]) { put(new THREE.BoxGeometry(.09, h, .14), lath, s * (w - .09) / 2, 0, .07, f); put(new THREE.BoxGeometry(w - .18, .09, .14), lath, 0, s * (h - .09) / 2, .07, f); }
    act(put(new THREE.PlaneGeometry(w - .16, h - .16), matM, 0, 0, .04, f), 'frame:' + i, 'Click to hang your own picture'); const p = frames[i] = put(new THREE.PlaneGeometry(1, 1), M({map: white, roughness: .9}), 0, 0, .055, f); p.castShadow = p.visible = false; if (wall[i]) hang(i, wall[i]); return f;
  }
  /* The cabinet: 12 wide, open at both sides for CDs, an amplifier shelf in the middle over three drawers or two doors */
  function credenza(put, wood, inner, black, doors) {
    const CWD = 12.2, CHT = 3.15, D0 = -2.35, D1 = 2.35, DP = D1 - D0, ZC = (D0 + D1) / 2, t = .16, bay = 4.05, plank = (w, h, d, x, y, z, m = wood) => put(rb(w, h, d, .025), m, x, y, z);
    plank(CWD, t, DP, MID, -t / 2, ZC); plank(CWD, t, DP, MID, -CHT + t / 2, ZC); for (const s of [-1, 1]) { plank(t, CHT - t * 2, DP, MID + s * (CWD - t) / 2, -CHT / 2, ZC); plank(t * .8, CHT - t * 2, DP - .1, MID + s * (CWD / 2 - bay - t), -CHT / 2, ZC - .05); } put(new THREE.BoxGeometry(CWD - .2, CHT - .2, .06), inner, MID, -CHT / 2, D0 + .06);
    const DW = CWD - bay * 2 - t * 3; plank(DW, t * .7, DP - .1, MID, -.82, ZC - .05); put(rb(DW - .35, .42, 2.6, .03), black, MID, -.52, .55); if (doors) { for (const s of [-1, 1]) { plank(DW / 2 - .05, CHT - t * 2 - .72, .12, MID + s * DW / 4, -(CHT - t + .88) / 2 + .02, D1 - .1); put(new THREE.CylinderGeometry(.075, .075, .08, 24).rotateX(Math.PI / 2), M({color: '#b98a4a', metalness: .9, roughness: .3}), MID + s * .16, -1.85, D1 - .02); } } else for (let i = 0; i < 3; i++) { const h = (CHT - t * 2 - .74) / 3, y = -.88 - h * (i + .5); plank(DW - .05, h - .04, .12, MID, y, D1 - .1); put(rb(.62, .1, .05, .02), M({color: '#2a1508', roughness: .5}), MID, y, D1 - .02); }
    for (const s of [-1, 1]) { for (const z of [D0 + .5, D1 - .5]) { const l = put(new THREE.CylinderGeometry(.17, .095, -FL - CHT + .06, 20), wood, MID + s * (CWD / 2 - 1.15), (FL - CHT) / 2, z); l.rotation.z = s * .13; } } plank(CWD - 1.9, .2, .16, MID, -CHT - .1, D1 - .5); plank(CWD - 1.9, .2, .16, MID, -CHT - .1, D0 + .5);
    // compartments for CDs on both sides: a shelf, a divider and a back just behind the cases
    for (const s of [0, 2]) { const x = CELLS[s]; plank(3.99, .1, DP - .12, x + 1.993, -1.575, ZC - .06); plank(.1, CHT - t * 2, DP - .12, CELLS[s + 1] - .05, -CHT / 2, ZC - .06); put(new THREE.BoxGeometry(3.99, CHT - t * 2, .05), inner, x + 1.993, -CHT / 2, .72); }
  }
  /* Leaves are cut from an outline and bent a little; `points` are bezier pieces from the stalk round to it again. The surface runs along the veins, from the midrib out to the edge, so it bends smoothly */
  function leaf(points, bend = .3, fine = 8, K = 4) {
    const o = new THREE.Shape(); points.forEach((p, i) => i ? o.bezierCurveTo(...p) : o.moveTo(...p)); const ring = o.getPoints(fine), n = ring.length, top = Math.max(...ring.map(p => p.y)), low = Math.min(...ring.map(p => p.y)), wide = Math.max(...ring.map(p => p.x)), P = [], U = [], I = [];
    for (let k = K; k >= 0; k--) for (const p of ring) { const m = Math.min(top, Math.max(0, p.y - Math.abs(p.x) * .45)), x = p.x * k / K, y = m + (p.y - m) * k / K, ax = Math.abs(x); P.push(x, y, ax * .3 - ax * ax * .22 - y * y * bend + Math.sin(y * 11) * ax * .06); U.push((x / wide + 1) / 2, (y - low) / (top - low)); } // the outer edge comes first: `edge` points of it are tested against the furniture
    for (let k = 0; k < K; k++) for (let i = 0; i < n - 1; i++) { const a = k * n + i, c = a + n; I.push(a, a + 1, c, a + 1, c + 1, c); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); if (g.attributes.normal.array.reduce((t, v, i) => i % 3 === 2 ? t + v : t, 0) < 0) { g.setIndex(I.reverse()); g.computeVertexNormals(); } g.userData.edge = n; return g;
  }
  /* Upholstery: a block with round edges whose sides swell like filled cushions, with a few soft creases */
  function cushion(w, h, d, r, puff = .1) {
    const N = 28, g = new THREE.BoxGeometry(w, h, d, N, N, N), P = g.attributes.position, half = [w / 2, h / 2, d / 2], p = new THREE.Vector3(), c = new THREE.Vector3(), seed = R() * 9;
    for (let i = 0; i < P.count; i++) { p.fromBufferAttribute(P, i); const u = p.toArray().map((v, a) => v / half[a]), at = u.map(v => 1 - Math.abs(v) ** 2.5); c.set(...p.toArray().map((v, a) => Math.max(r - half[a], Math.min(half[a] - r, v)))); p.sub(c); if (p.lengthSq()) p.normalize(); const n = p.clone(); p.multiplyScalar(r).add(c); const swell = Math.abs(n.x) * at[1] * at[2] + Math.abs(n.y) * at[0] * at[2] + Math.abs(n.z) * at[0] * at[1]; p.addScaledVector(n, swell * (puff + .012 * Math.sin(p.x * 5 + p.z * 3 + seed) + .008 * Math.sin(p.z * 9 - p.y * 7 + seed))); P.setXYZ(i, p.x, p.y, p.z); }
    g.computeVertexNormals(); const at = new Map(), Nn = g.attributes.normal, key3 = i => [P.getX(i), P.getY(i), P.getZ(i)].map(v => Math.round(v * 1e3)).join(); for (let i = 0; i < P.count; i++) { const k = key3(i); at.has(k) || at.set(k, new THREE.Vector3()); at.get(k).add(p.fromBufferAttribute(Nn, i)); } for (let i = 0; i < P.count; i++) { p.copy(at.get(key3(i))).normalize(); Nn.setXYZ(i, p.x, p.y, p.z); } return g; // the six sides share their edges, so no line shows between them
  }
  /* The dark where a thing stands on another: light from the room does not reach in there */
  const nearT = (() => { const g = canvas(128, 128), I = g.createImageData(128, 128), e = v => { const q = Math.min(1, (1 - Math.abs(v / 63.5 - 1)) * 2.2); return q * q * (3 - 2 * q); }; for (let i = 0; i < 128 * 128; i++) I.data[i * 4 + 3] = 255 * e(i % 128) * e(i / 128 | 0); g.putImageData(I, 0, 0); return tex(g); })();
  function under(p, x, y, z, w, d, k = .6, stand) { const o = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({map: nearT, transparent: true, opacity: k, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2})); o.position.set(x, y, z); if (!stand) o.rotation.x = -Math.PI / 2; p.add(o); return o; }
  under(scene, 0, .006, .05, 5.3, 4.5, .7); under(scene, RX, .006, .72, 2.1, 2.1, .4); for (const k of spk) under(scene, k.u.position.x, .006, k.u.position.z, SW * 1.6, SD * 1.5, .6).rotation.z = k.u.rotation.y;
  /* A polished floor: the room is drawn once more from below it, and its material shows that picture blurred, stronger the flatter you look at it */
  const floors = {}; function polish(floor, id, k, blur) {
    if (!high) return; const mirror = new Reflector(floor.geometry, {textureWidth: 1024, textureHeight: 512, multisample: 0}), T = mirror.getRenderTarget().texture; T.generateMipmaps = true; T.minFilter = THREE.LinearMipmapLinearFilter; floors[id] = {floor, mirror};
    floor.material.onBeforeCompile = s => { s.uniforms.mir = {value: T}; s.uniforms.mirM = mirror.material.uniforms.textureMatrix; s.uniforms.mirK = floors[id].k = {value: k};
      s.vertexShader = s.vertexShader.replace('void main() {', 'uniform mat4 mirM; varying vec4 vMir; void main() { vMir = mirM * vec4(position, 1.);');
      s.fragmentShader = s.fragmentShader.replace('void main() {', 'uniform sampler2D mir; uniform float mirK; varying vec4 vMir; void main() {').replace('#include <opaque_fragment>', `{ vec2 q = vMir.xy / vMir.w + normal.xz * .012; vec3 m = vec3(0.); for (int i = 0; i < 12; i++) { float a = float(i) * 2.4, r = sqrt((float(i) + .5) / 12.); m += min(texture2D(mir, q + vec2(cos(a), sin(a) * 2.) * r * ${blur.toFixed(4)}, 1.5).rgb, vec3(3.)); } float f = pow(1. - abs(dot(normal, normalize(vViewPosition))), 2.5); outgoingLight += m / 12. * mirK * (.12 + .88 * f) * (1.15 - roughnessFactor); }\n#include <opaque_fragment>`); };
  }
  let mirrored = ''; function reflectRoom() { const f = high && built[size.id] && floors[size.id]; if (!f) return; cam.updateMatrixWorld(); const now = size.id + cam.matrixWorld.elements.join() + cam.fov + cam.aspect; if (now === mirrored && settle !== 1) return; mirrored = now; f.floor.updateMatrixWorld(); f.mirror.matrixWorld.copy(f.floor.matrixWorld); f.floor.visible = false; f.mirror.onBeforeRender(renderer, scene, cam); f.floor.visible = true; } // only when the view has moved, and once after things in it have come to rest
  /* A sky at the horizon: layered noise drifting slowly, brighter towards the sun. It is redrawn only while some of it is in view */
  const sky = (() => {
    const m = new THREE.ShaderMaterial({side: THREE.BackSide, depthWrite: false, toneMapped: false, uniforms: {t: {value: 40}}, vertexShader: 'varying vec3 d; void main() { d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: `uniform float t; varying vec3 d;
      float h(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
      float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
      float fbm(vec2 p) { float a = .5, s = 0.; for (int i = 0; i < 6; i++) { s += a * n(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 7.1; a *= .5; } return s; }
      float puffs(vec2 p) { return fbm(p + .55 * fbm(p * 1.9 + 3.)); }
      void main() { vec3 v = normalize(d); float e = v.y + .34, a = atan(v.x, -v.z); vec3 c = mix(vec3(.42, .68, .87), vec3(.07, .31, .68), smoothstep(.2, .62, e)); vec2 p = vec2(a * 4.2 + t * .03, e * 9. - t * .002);
        float w = puffs(p), bank = .45 + .07 * smoothstep(.3, .6, e), k = smoothstep(bank, bank + .10, w), lit = smoothstep(-.05, .13, w - puffs(p + vec2(-.10, .24))); // light from above, shade on the underside
        vec3 cloud = mix(vec3(.70, .76, .83), vec3(1., .99, .965), lit); c = mix(c, cloud, k * .96); c = mix(vec3(.80, .89, .94), c, smoothstep(.14, .30, e));
        // the country under it: blue hills far away, two lines of trees, and rice fields that grow smaller with the distance; the air between makes each one paler
        float px = fwidth(e) + 1e-4, hill = .205 + .055 * n(vec2(a * 3.1 + 2., 1.)) + .012 * n(vec2(a * 17., 4.)), wood = .165 + .018 * n(vec2(a * 13., 7.)) + .010 * n(vec2(a * 70., 2.)) + .004 * n(vec2(a * 260., 3.)), near = .135 + .016 * n(vec2(a * 21., 9.)) + .012 * n(vec2(a * 95., 5.)) + .005 * n(vec2(a * 380., 6.));
        c = mix(c, mix(vec3(.50, .64, .76), vec3(.68, .79, .86), smoothstep(.25, .15, e)), smoothstep(hill + px, hill - px, e));
        c = mix(c, mix(vec3(.40, .54, .47), vec3(.55, .66, .56), n(vec2(a * 160., e * 300.))), smoothstep(wood + px, wood - px, e));
        float far = 1. / max(.02, .175 - e), row = floor(far * .9), plot = h(vec2(row, floor(a * (9. + row * .8) + h(vec2(row, 3.)) * 5.))); vec3 rice = mix(vec3(.42, .56, .22), vec3(.66, .68, .32), plot); rice *= .93 + .14 * n(vec2(a * 420., e * 900.)); rice = mix(rice, vec3(.60, .69, .52), smoothstep(8., 40., far));
        c = mix(c, rice, smoothstep(.150 + px, .150 - px, e)); if (e > .118) c = mix(c, mix(vec3(.17, .30, .14), vec3(.31, .44, .20), n(vec2(a * 240., e * 420.))), smoothstep(near + px, near - px, e) * smoothstep(.118, .124, e)); gl_FragColor = vec4(c, 1.);
        #include <colorspace_fragment>
      }`}), mesh = new THREE.Mesh(new THREE.SphereGeometry(600, 32, 20), m); mesh.renderOrder = 50; /* last, so that only the part you can see is worked out */ mesh.frustumCulled = false; mesh.castShadow = mesh.receiveShadow = false; let last = 0, cost = 0;
    return {mesh, drawn(ms) { cost = ms; }, drift(now) { // the camera is always in its middle, so it is endlessly far away
      if (size.room !== ROOMS.vintage) return; mesh.position.copy(cam.position); const a = orbit.getAzimuthalAngle() + Math.atan(Math.tan(cam.fov * Math.PI / 360) * cam.aspect), open = cam.position.x - (cam.position.z - BACK) * Math.tan(Math.min(1.5, a)) < -15; if (calm2 || S.near || !open || now - last < Math.min(400, Math.max(50, cost * 7))) return; m.uniforms.t.value += last ? Math.min(.5, (now - last) / 1000) : 0; last = now; wakeUp(1); // a slow machine gets fewer pictures, never a hot one
    }};
  })();
  const POT = p => [[.001, 0], [p * .74, 0], [p * .8, .06], [p, p * 1.75], [p * 1.03, p * 1.82], [p * .94, p * 1.82], [p * .92, p * 1.6], [.001, p * 1.6]], stemM = M({color: '#3d5a2c', roughness: .7});
  const KEEP = [-5.35, -9, -3.2, 7.35, 7, 12]; // the cabinet with the hi-fi on it, and the space in front
  function plant(H, put, x, z, {keep = [], pot, tall, n, size, leaf: leafG, leafM, potM, hue: [h0, dh, s0, l0], shape = POT, wide = 1, droop = 1, wood = stemM, from = .16, thick = .022}) {
    const g = new THREE.Group(); g.position.set(x, FL, z); H.add(g); put(lathe(shape(pot)), potM, 0, 0, 0, g); put(new THREE.CylinderGeometry(pot * .9, pot * .9, .05, 32), M({color: '#2a1a10', roughness: 1}), 0, pot * 1.62, 0, g);
    const leaves = new THREE.InstancedMesh(leafG, leafM, n), a = new THREE.Object3D(), out = new THREE.Vector3(), v = new THREE.Vector3(), shape2 = leafG.attributes.position, taken = [KEEP, ...keep], inside = q => q.z + z < BACK + .06 || taken.some(b => q.x + x > b[0] && q.y + FL > b[1] && q.z + z > b[2] && q.x + x < b[3] && q.y + FL < b[4] && q.z + z < b[5]);
    for (let i = 0; i < n; i++) { // every leaf looks for a place where neither it nor its stalk goes through the furniture; one that finds none is left out
      const u = (i + .5) / n; let c, free = false; for (let go = 0; go < 80 && !free; go++) {
        const ang = i * 2.39996 + R() * .5 + (go ? (R() - .5) * Math.min(6.28, go * .35) : 0), up = pot * 1.6 + tall * (from + (1 - from) * u) + R() * .25, reach = wide * pot * (1.5 + 1.15 * Math.sin(Math.PI * Math.min(1, u * 1.05 + .1))) * (.55 + R() * .55) * (go > 40 ? .6 : 1), e = new THREE.Vector3(Math.cos(ang) * reach, up, Math.sin(ang) * reach * .75);
        c = new THREE.CatmullRomCurve3([new THREE.Vector3(Math.cos(ang) * pot * .2, pot * 1.55, Math.sin(ang) * pot * .2), new THREE.Vector3(e.x * .35, pot * 1.6 + (up - pot * 1.6) * .72, e.z * .35), e]);
        out.set(Math.cos(ang), droop * (-.35 - R() * .7), Math.sin(ang) * .75 + .25).normalize(); a.position.copy(e); const f = new THREE.Vector3(out.x * .35 + (R() - .5) * .3, .75, 1).normalize(), side = new THREE.Vector3().crossVectors(out, f).normalize(); a.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(side, out, new THREE.Vector3().crossVectors(side, out))); a.scale.setScalar(size * (.7 + R() * .55)); a.updateMatrix();
        free = true; for (let k = 0; k < leafG.userData.edge && free; k++) free = !inside(v.fromBufferAttribute(shape2, k).applyMatrix4(a.matrix)); for (let k = 4; k <= 10 && free; k++) free = !inside(c.getPoint(k / 10, v));
      }
      if (!free) a.scale.setScalar(0), a.updateMatrix(); else if (wood === stemM || i % 4 === 0) put(new THREE.TubeGeometry(c, 10, thick, 5), wood, 0, 0, 0, g); leaves.setMatrixAt(i, a.matrix); leaves.setColorAt(i, tint.setHSL(h0 + (R() - .5) * dh, s0 * (.7 + R() * .6), l0 * (.75 + R() * .5)));
    }
    leaves.castShadow = leaves.receiveShadow = true; g.add(leaves); return g;
  }
  /* The town outside the Modern room at dusk, seen from a high floor: real blocks with lit windows, paler the further away they stand */
  const HAZE = 'const vec3 haze = vec3(.075, .058, .105); float h(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }';
  function town(H) {
    const n = 640, blocks = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.ShaderMaterial({toneMapped: false, vertexShader: `varying vec3 q; flat varying vec3 N; flat varying float id; varying float far;
      void main() { q = position * vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz)); N = normal; id = fract(sin(dot(instanceMatrix[3].xz, vec2(12.9, 78.2))) * 43758.5); vec4 v = modelViewMatrix * instanceMatrix * vec4(position, 1.); far = -v.z; gl_Position = projectionMatrix * v; }`, fragmentShader: `varying vec3 q; flat varying vec3 N; flat varying float id; varying float far; ${HAZE}
      void main() { vec2 u = (abs(N.x) > .5 ? q.zy : q.xy) / vec2(.62 + id * .5, .95), i = floor(u), f = fract(u), w = fwidth(u); vec3 wall = mix(vec3(.006, .006, .012), vec3(.034, .026, .034), id) * (abs(N.x) > .5 ? .45 : 1.);
        vec2 e = smoothstep(vec2(.2, .28) - w, vec2(.2, .28) + w, f) * smoothstep(vec2(.8, .78) + w, vec2(.8, .78) - w, f); float r = h(i + floor(id * 97.)), on = step(.70 + .16 * h(vec2(id * 40., 2.)), r); vec3 warm = mix(vec3(1., .62, .27), r > .95 ? vec3(.62, .80, 1.) : vec3(1., .84, .58), h(i + 9.)) * (.25 + 1.0 * h(i + 31.));
        vec3 c = N.y > .5 ? wall * 2.2 + vec3(.012, .010, .022) : mix(wall, mix(wall * .45, warm, on), e.x * e.y); c = mix(haze, c, smoothstep(520., 130., far) * .92 + .08); gl_FragColor = vec4(c, 1.);
        #include <colorspace_fragment>
      }`}), n), o = new THREE.Object3D();
    for (let i = 0; i < n; i++) { const z = -120 - (i / n) ** 1.2 * 360, w = 6 + R() * 11, h = 22 + R() ** 3 * 74; o.position.set(-24 + (R() - .55) * -z * 1.5, -78 + h / 2, z); o.scale.set(w, h, 6 + R() * 11); o.rotation.y = R() < .7 ? .12 : .7; o.updateMatrix(); blocks.setMatrixAt(i, o.matrix); } blocks.frustumCulled = false;
    const back = new THREE.Mesh(new THREE.PlaneGeometry(1800, 700), new THREE.ShaderMaterial({toneMapped: false, depthWrite: false, vertexShader: 'varying vec3 q; void main() { q = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: `varying vec3 q; ${HAZE}
      void main() { float y = q.y; vec3 c = mix(vec3(.62, .25, .11), vec3(.20, .11, .20), smoothstep(0., 60., y)); c = mix(c, vec3(.03, .035, .10), smoothstep(40., 190., y)); c = mix(haze, c, smoothstep(-34., 8., y)); vec2 g = q.xy * vec2(.5, 1.2), i = floor(g); c += vec3(1., .66, .32) * step(.93, h(i)) * smoothstep(.34, .1, length(fract(g) - .5)) * smoothstep(-2., -22., y) * .7; gl_FragColor = vec4(c, 1.);
        #include <colorspace_fragment>
      }`})); back.position.set(-60, 0, -500); back.renderOrder = 50; H.add(back, blocks);
  }
  /* Modern: a warm living room. The hi-fi stands on a walnut cabinet for CDs, between two plants, under three framed pictures */
  function buildModern() {
    const {H, put} = shell3();
    const walnut = M({map: tex(grain('#7d4c29', '#3f2210', '#b0774a')), roughness: .46, clearcoat: .35}), inner = M({map: walnut.map, color: '#6d5444', roughness: .7}), black = M({color: '#141312', roughness: .5}), cream = M({color: '#d8cbb6', roughness: .95});
    const WIN = [-9.75, 1.5, -5.75, 9.5], [wx0, wy0, wx1, wy1] = WIN, wcx = (wx0 + wx1) / 2, wcy = (wy0 + wy1) / 2, ww = wx1 - wx0, wh = wy1 - wy0, paint = '#6e3a20', skirt = M({color: '#5f301a', roughness: .6}); // the window: left, bottom, right, top
    const flat = new THREE.Shape([[MID - 22, FL], [MID + 22, FL], [MID + 22, FL + 70], [MID - 22, FL + 70]].map(p => new THREE.Vector2(...p))); flat.holes.push(new THREE.Path([[wx0, wy0], [wx0, wy1], [wx1, wy1], [wx1, wy0]].map(p => new THREE.Vector2(...p)))); put(new THREE.ShapeGeometry(flat), M({color: paint, roughness: .93, ...rough('plaster', 1 / 7, 1 / 7, 1.2)}), 0, 0, BACK).castShadow = false; put(rb(44, .42, .1, .03), skirt, MID, FL + .21, BACK + .05);
    for (const [x, a] of [[-13.4, 1], [17.6, -1]]) { put(new THREE.PlaneGeometry(100, 70), M({color: paint, roughness: .93, ...rough('plaster', 100 / 7, 10, 1.2)}), x, FL + 35, BACK + 50).rotation.y = a * Math.PI / 2; put(new THREE.PlaneGeometry(100, .42), skirt, x + a * .04, FL + .21, BACK + 50).rotation.y = a * Math.PI / 2; }
    const planks = wrapT(tex(boardsArt()), 3, 10), floor = put(new THREE.PlaneGeometry(44, 100), M({map: planks, bumpMap: planks, bumpScale: 1.5, roughness: .4}), MID, FL, BACK + 50); floor.rotation.x = -Math.PI / 2; floor.castShadow = false; polish(floor, 'modern', .55, .012); const rug = put(new RoundedBoxGeometry(13.2, .07, 5.4, 2, .03), M({map: tex(rugArt()), roughness: 1, ...rough('weave', 7, 2.8, 5)}), MID + .3, FL + .035, 5.9); rug.castShadow = false;
    { // the window: a deep reveal, a wooden casing with one bar down and one across, a sill, and the town behind the glass
      const oakF = M({map: walnut.map, color: '#c79a74', roughness: .5}), rev = M({color: '#5a2f1b', roughness: .9}), D = .7; for (const s of [-1, 1]) { put(new THREE.BoxGeometry(.06, wh, D), rev, wcx + s * (ww / 2 + .03), wcy, BACK - D / 2); put(new THREE.BoxGeometry(ww, .06, D), rev, wcx, wcy + s * (wh / 2 + .03), BACK - D / 2); put(rb(.26, wh + .52, .12, .02), oakF, wcx + s * (ww / 2 + .13), wcy, BACK + .05); put(rb(.13, wh, .12, .02), oakF, wcx + s * (ww / 2 - .065), wcy, BACK - .5); put(rb(ww, .13, .12, .02), oakF, wcx, wcy + s * (wh / 2 - .065), BACK - .5); }
      put(rb(ww + .52, .26, .12, .02), oakF, wcx, wy1 + .13, BACK + .05); put(rb(ww + .8, .14, .42, .03), oakF, wcx, wy0 - .07, BACK + .12); put(rb(.13, wh, .11, .02), oakF, wcx, wcy, BACK - .5); put(rb(ww, .11, .11, .02), oakF, wcx, wy0 + wh * .66, BACK - .5);
      const pane = put(new THREE.PlaneGeometry(ww, wh), M({color: '#1a1512', roughness: .04, transparent: true, opacity: .16, depthWrite: false}), wcx, wcy, BACK - .5); pane.castShadow = pane.receiveShadow = false; town(H);
    }
    credenza(put, walnut, inner, black);
    const heart = leaf([[0, 0], [-.16, -.2, -.56, -.12, -.5, .28], [-.45, .62, -.14, .82, 0, 1.08], [.14, .82, .45, .62, .5, .28], [.56, -.12, .16, -.2, 0, 0]]), leafT = tex(leafArt()), green = M({map: leafT, emissiveMap: leafT, emissive: '#a88a5c', emissiveIntensity: .14, roughness: .36, bumpMap: leafT, bumpScale: 1.4, side: THREE.DoubleSide}), look = {keep: [[-10.2, .8, -3.2, -5.3, 1.6, -2.7], [-13, -9, -2.9, -9.2, 20, -2.2], [10.9, -9, -.8, 16, 0, 5]], leaf: heart, leafM: green, potM: black, hue: [.27, .07, .3, .75]};
    plant(H, put, -7.35, -.55, {...look, pot: 1, tall: 3.9, n: 46, size: 1}); plant(H, put, 9.35, -.6, {...look, pot: 1.12, tall: 7.9, n: 78, size: 1.25});
    // a linen curtain on the left, an armchair on the right
    const cg = new THREE.PlaneGeometry(3.6, 20, 260, 30), CP = cg.attributes.position; for (let i = 0; i < CP.count; i++) { const x = CP.getX(i), y = CP.getY(i) / 20 + .5, loose = 1 - y * .45, u = x + Math.sin(y * 4.2 + x * 2) * .05 * loose; CP.setZ(i, (Math.sin(u * 9.5) * .19 + Math.sin(u * 23 + y * 3) * .045 + Math.sin(u * 4.1 + y * 5) * .06) * loose); } cg.computeVertexNormals(); put(cg, M({color: '#e2d8c8', roughness: 1, ...rough('weave', 5, 28, 1.6), side: THREE.DoubleSide}), -11.1, FL + 10.02, BACK + .55);
    const cloth = Object.assign(cream, rough('weave', 5, 5, 2)), chair = new THREE.Group(); chair.position.set(13.1, FL, 1.6); chair.rotation.y = -.35; H.add(chair); for (const [w, h, d, x, y, z, r, puff, lean = 0] of [[.78, 1.95, 3.7, -1.78, 1.55, .02, .3, .05], [.78, 1.95, 3.7, 1.78, 1.55, .02, .3, .05], [2.9, .75, 3.4, 0, 1.0, .05, .16, .02], [2.72, .72, 3.05, 0, 1.72, .22, .26, .13], [3.9, 3.3, .7, 0, 2.3, -1.68, .3, .04, -.08], [2.66, 2.15, .75, 0, 2.95, -1.1, .32, .16, -.14]]) put(cushion(w, h, d, r, puff), cloth, x, y, z, chair).rotation.x = lean; for (const x of [-1.7, 1.7]) for (const z of [-1.45, 1.5]) put(new THREE.CylinderGeometry(.1, .06, .66, 24), black, x, .33, z, chair);
    const lath = M({map: walnut.map, color: '#e8cda8', roughness: .5}); for (let i = 0; i < 3; i++) framed(H, put, i, lath, MID + (i - 1) * 3.45, 6.95, BACK + .02);
    under(H, MID, FL + .012, .3, 15, 7.4, .72); under(H, -7.35, FL + .014, -.5, 3.4, 3.4, .7); under(H, 9.35, FL + .014, -.5, 3.8, 3.8, .7); under(H, 13.1, FL + .014, 1.6, 6, 6, .7).rotation.z = -.35; under(H, -11.1, FL + .013, BACK + .6, 5, 2.4, .6); under(H, MID, FL + 2.6, BACK + .012, 16, 10, .42, true); under(H, MID, FL + .011, BACK, 44, 3, .5); for (const x of [-13.4, 17.6]) under(H, x, FL + 13, BACK + .013, 3, 34, .2, true);
    const pool = new THREE.SpotLight('#ffd9b0', 190, 0, .7, 1, 1.7); pool.position.set(MID - 1.5, 13, 7.5); pool.target.position.set(MID, 3.2, BACK); H.add(pool, pool.target);
    return still2one(H);
  }
  /* Vintage: after Vann Molyvann's New Khmer Architecture of the 1960s. White fins let the daylight in between them, the floor is red cement tile, the furniture oak and leather, and the garden stands behind glass */
  function buildVintage() {
    const {H, put} = shell3(), white2 = M({color: '#dfe4ea', roughness: .94}), oak2 = M({map: tex(grain('#946a42', '#664424', '#bb9063')), roughness: .52, clearcoat: .3}), inner = M({map: oak2.map, color: '#6f6052', roughness: .8}), black = M({color: '#1b1a19', roughness: .55}), stone = M({color: '#857b6d', roughness: .95}), brass = M({color: '#c08a4a', metalness: .9, roughness: .3}), tan = M({color: '#73401f', roughness: .46, ...rough('hide', 2.8, 2.8, 1.1)}), pole = M({map: wrapT(oak2.map.clone(), .22, 1), roughness: .5}); pole.map.rotation = Math.PI / 2; // round parts: the grain runs along them
    const tiles = wrapT(tex(terracotta()), 14, 30.5); tiles.rotation = Math.PI / 4; const floor = put(new THREE.PlaneGeometry(46, 100), M({map: tiles, bumpMap: tiles, bumpScale: -1.2, roughness: .3}), MID, FL, BACK + 50); floor.rotation.x = -Math.PI / 2; floor.castShadow = false; polish(floor, 'vintage', .6, .006); const plaster = (w, h) => M({color: '#dfe4ea', roughness: .94, ...rough('plaster', w / 7, h / 7, 1)});
    // the wall: a low parapet, above it fins turned to the garden with the country behind them, a beam on top
    const TOP = 10.6, SILL = .5, GLASS = -11, IN = 35, IX = GLASS + IN / 2; put(new THREE.BoxGeometry(IN, SILL - FL, .5), white2, IX, (SILL + FL) / 2, BACK - .25); put(rb(IN, .16, 1.9, .03), white2, IX, SILL + .08, BACK - .75); put(new THREE.BoxGeometry(IN, .5, .1), M({color: '#5b1f19', roughness: .5}), IX, FL + .25, BACK + .03);
    for (let i = 0; i < 8; i++) { const x = -3.55 + i * 2.02, f = put(rb(.4, TOP - SILL, 1.85, .1), white2, x, (TOP + SILL) / 2, BACK - .95); f.rotation.y = -.74; }  put(new THREE.BoxGeometry(IN, 1.4, 2), white2, IX, TOP + .7, BACK - .9);
    put(new THREE.BoxGeometry(6.4, TOP - SILL + .4, 1.2), plaster(6.4, 10.5), -7.8, (TOP + SILL) / 2, BACK - .6); put(new THREE.PlaneGeometry(100, 18), plaster(100, 18), 17.6, FL + 9, BACK + 50).rotation.y = -Math.PI / 2; put(new THREE.PlaneGeometry(100, .5), M({color: '#5b1f19', roughness: .5}), 17.55, FL + .25, BACK + 50).rotation.y = -Math.PI / 2; const slats = M({map: tex(grain('#5c3420', '#311709', '#80502f')), roughness: .55, clearcoat: .3}); for (let i = 0; i < 26; i++) put(rb(.42, TOP - FL, .22, .03), slats, 11.6 + i * .47, (TOP + FL) / 2, BACK + .22); put(new THREE.BoxGeometry(.5, TOP - FL, 1.4), white2, 11.1, (TOP + FL) / 2, BACK - .1);
    const ceil = put(new THREE.PlaneGeometry(IN + 41.6, 100), M({color: '#d5d9de', roughness: .95, emissive: '#b9b1a5', emissiveIntensity: .55}), IX + 19.2, TOP + 1.2, BACK + 50); ceil.rotation.x = Math.PI / 2; ceil.castShadow = false; for (const x of [-7.4, -4.6, 5, 7.8]) { const s = new THREE.Group(); s.position.set(x, TOP + 1.2, BACK + 2.2); H.add(s); put(new THREE.CylinderGeometry(.05, .05, .4, 12), white2, 0, -.2, 0, s); const can = put(new THREE.CylinderGeometry(.17, .17, .75, 32), white2, 0, -.75, .05, s); can.rotation.x = -.25; can.castShadow = false; }
    credenza(put, oak2, inner, black, true);
    framed(H, put, 3, black, -7.6, 6.9, BACK + .02);
    // plants: a sea grape with round leaves, a bamboo in a stone jar
    const ROUND = [[0, 0], [-.3, -.02, -.58, .2, -.56, .5], [-.54, .86, -.24, 1.02, 0, 1.0], [.24, 1.02, .54, .86, .56, .5], [.58, .2, .3, -.02, 0, 0]], LANCE = [[0, 0], [-.12, .22, -.12, .62, 0, 1.5], [.12, .62, .12, .22, 0, 0]], round = leaf(ROUND, .12), lance = leaf(LANCE, .22), veinT = tex(leafArt()), veins = M({map: veinT, emissiveMap: veinT, emissive: '#b9c78a', emissiveIntensity: .2, roughness: .42, bumpMap: veinT, bumpScale: 1.4, envMapIntensity: 1.5, side: THREE.DoubleSide}), roundS = leaf(ROUND, .12, 4, 2), lanceS = leaf(LANCE, .22, 4, 2), bark = M({color: '#8d8273', roughness: .9}), cane = M({color: '#6f7a45', roughness: .6});
    const near3 = [[-40, -9, -20, -10.9, 20, 40], [-10.9, -9, .3, -8.9, -1.9, 2.5], [-6.6, 0, -1.7, -3, 5, .4], [11, -.3, -3, 13.8, 2.3, -.2], [11.3, -9, .5, 16, 0, 5]]; // glass, stool, flowers, lantern, chair
    plant(H, put, -7.2, -.35, {keep: near3, leaf: round, leafM: veins, potM: M({color: '#3a302d', roughness: .5}), hue: [.27, .06, .22, .66], pot: 1.05, tall: 5.3, n: 60, size: .82, wide: 1.05, droop: .2, wood: bark, from: .34, thick: .045, shape: p => [[.001, 0], [p * .9, 0], [p, .1], [p, p * 1.7], [p * .97, p * 1.82], [p * .9, p * 1.8], [p * .9, p * 1.6], [.001, p * 1.6]]});
    plant(H, put, 9.2, -.3, {keep: near3, leaf: lance, leafM: veins, potM: stone, hue: [.24, .07, .26, .72], pot: 1.1, tall: 7.4, n: 210, size: 1.0, wide: 1.05, droop: 1.1, wood: cane, from: .2, thick: .035, shape: p => [[.001, 0], [p * .62, 0], [p * .7, .12], [p * 1.02, p * .8], [p * 1.08, p * 1.15], [p * .86, p * 1.55], [p * .98, p * 1.8], [p * .9, p * 1.83], [p * .78, p * 1.6], [.001, p * 1.6]]});
    // the garden behind the glass: a planted bed, a jackfruit tree, the white wall around the plot, and the sky over it
    const out3 = M({color: '#eceae4', roughness: .95, emissive: '#c9c4b8', emissiveIntensity: .34}), soil = M({color: '#33261b', roughness: 1}), lawn = put(new THREE.PlaneGeometry(13, 46), M({color: '#3f5a2a', roughness: 1}), GLASS - 6.5, FL + .02, BACK + 22); lawn.rotation.x = -Math.PI / 2; lawn.castShadow = false;
    const bed = put(new THREE.BoxGeometry(8.4, .5, 34), soil, GLASS - 5, FL + .1, BACK + 17); bed.castShadow = false; put(new THREE.BoxGeometry(.5, .36, 34), stone, GLASS - .55, FL + .18, BACK + 17);
    put(new THREE.BoxGeometry(24, 6.6, .5), out3, GLASS - 12, FL + 3.3, BACK - .35); put(rb(24.4, .3, .9, .05), out3, GLASS - 12, FL + 6.7, BACK - .35); put(rb(24, .3, .7, .05), out3, GLASS - 12, FL + 3.9, BACK - .1); for (const x of [-3.2, -9.4, -15.6]) put(new THREE.BoxGeometry(1, 6.6, .9), out3, GLASS + x, FL + 3.3, BACK - .1);
    put(new THREE.BoxGeometry(.5, 5.4, 46), out3, GLASS - 13, FL + 2.7, BACK + 22); put(rb(.9, .3, 46, .05), out3, GLASS - 13, FL + 5.5, BACK + 22); for (let i = 0; i < 6; i++) put(new THREE.BoxGeometry(.9, 5.4, 1), out3, GLASS - 12.8, FL + 2.7, BACK + 3 + i * 6.4);
    const sunny = M({map: tex(leafArt()), roughness: .55, envMapIntensity: 1.8, emissive: '#dfe8b8', emissiveIntensity: .34, side: THREE.DoubleSide}); sunny.emissiveMap = sunny.map; // daylight outside is stronger than the lamps in here
    const q = new THREE.Object3D(), sow = (geo, n, place, open) => { const o = new THREE.InstancedMesh(geo, sunny, n); const G = geo.attributes.position, p = new THREE.Vector3(); for (let i = 0; i < n; i++) { for (let go = 0, free = false; go < 60 && !free; go++) { place(q, i); q.updateMatrix(); free = true; for (let k = 0; k < geo.userData.edge && free && !open; k++) { p.fromBufferAttribute(G, k).applyMatrix4(q.matrix); free = p.x < GLASS - .08 && !(p.z < BACK + .2 && p.y < 2.2) && !(p.x < GLASS - 12.2 && p.y < .9); } if (!free && go === 59) { q.scale.setScalar(0); q.updateMatrix(); } } /* none through the glass or the wall */ o.setMatrixAt(i, q.matrix); o.setColorAt(i, tint.setHSL(.24 + R() * .09, .3 + R() * .22, .75 + R() * .6)); } o.castShadow = o.receiveShadow = true; H.add(o); return o; };
    sow(lanceS, 420, (q, i) => { const k = i % 28, a = R() * 6.28, cx = GLASS - 1.8 - (k % 4) * 1.75 - R() * .5, cz = BACK + 1.4 + k * .95; q.position.set(cx + Math.cos(a) * .3, FL + .4 + R() * 2.1 * (1 + (k % 4) * .28), cz + Math.sin(a) * .3); q.rotation.set(.45 + R() * .85, a, 0, 'YXZ'); q.scale.setScalar(1.35 + R() * 1.35); });
    sow(roundS, 170, (q, i) => { q.position.set(GLASS - 1.1 - R() * 1.5, FL + .45 + R() * .5, BACK + 1 + i * .17); q.rotation.set(-1.1 + R() * .6, R() * 6.28, 0, 'YXZ'); q.scale.setScalar(.55 + R() * .5); });
    const tree = new THREE.Group(); tree.position.set(GLASS - 4.6, FL, BACK + 6.4); H.add(tree); const trunk = M({color: '#54463a', roughness: .95}), tips = [], branch = (pts, r0) => { const c = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))); put(new THREE.TubeGeometry(c, 24, r0, 9), trunk, 0, 0, 0, tree); for (let i = 0; i < 9; i++) tips.push(c.getPoint(.45 + i / 8 * .55)); };
    branch([[0, 0, 0], [.5, 2.4, .2], [.2, 5, .5], [.7, 8, .3]], .3); branch([[.3, 4.2, .4], [1.7, 6.2, 1.2], [2.6, 8.4, 1.8], [2.9, 10.4, 2]], .15); branch([[.25, 5, .5], [-1.4, 6.8, -.4], [-2.4, 9, -.8], [-2.6, 11, -1]], .16); branch([[.6, 7.4, .3], [.9, 9.6, -.9], [1.6, 11.6, -1.7]], .12); branch([[.6, 7.6, .3], [.1, 10, 1.6], [-.3, 12.2, 2.4]], .12);
    { const o = sow(roundS, 520, (q, i) => { const p = tips[i % tips.length], a = R() * 6.28, d = .3 + R() * 1.5; q.position.set(tree.position.x + p.x + Math.cos(a) * d, tree.position.y + p.y + (R() - .4) * 1.7, tree.position.z + p.z + Math.sin(a) * d); q.rotation.set(1.2 + R() * 1.4, a, 0, 'YXZ'); q.scale.setScalar(.6 + R() * .5); }); o.castShadow = false; }
    { // sugar palms standing in the fields, and the hedge outside the fins
      const at = [[-1.5, -34, 15], [4.5, -52, 17], [8.2, -30, 13], [13, -46, 16], [-46, -16, 15], [-54, 4, 17], [-40, -34, 14], [-62, -22, 18]], bole = new THREE.MeshBasicMaterial({color: '#8d8a78'}), fan = (() => { const o = new THREE.Shape(); o.moveTo(0, 0); for (let i = 0; i <= 26; i++) { const t = -1.25 + i / 26 * 2.5, r = i % 2 ? .66 : 1; o.lineTo(Math.sin(t) * r, .35 + Math.cos(t) * r * .8); } const g = new THREE.ShapeGeometry(o); g.userData.edge = 0; return g; })(), N = 44, v = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0);
      for (const [x, z, h] of at) { const y = 9 - .2 * Math.hypot(x, z - 30), t = put(new THREE.CylinderGeometry(.17, .3, h, 14), bole, x, y + h / 2, z); t.castShadow = t.receiveShadow = false; }
      const crown = sow(fan, at.length * N, (q, i) => { const [x, z, h] = at[i / N | 0], k = i % N, up = 1 - (k + .5) / N * 1.55, a = k * 2.39996, r = Math.sqrt(Math.max(0, 1 - up * up)); v.set(Math.cos(a) * r, up, Math.sin(a) * r); q.position.set(x, 9 - .2 * Math.hypot(x, z - 30) + h, z).addScaledVector(v, .9); q.quaternion.setFromUnitVectors(Y, v); q.rotateY(R() * 3); q.scale.setScalar(1.25 + R() * .35); }, true); crown.castShadow = false; for (let i = 0; i < at.length * N; i++) crown.setColorAt(i, tint.setHSL(.27 + R() * .04, .22, .62 + R() * .35));
      sow(roundS, 520, (q, i) => { const x = -4.5 + R() * 17, y = R() ** .7; q.position.set(x, -.8 + y * (2.6 + Math.sin(x * 1.3) * .5), BACK - 4.4 - R() * 1.6 + y * .4); q.rotation.set(-.2 + R() * 1.6, R() * 6.28, 0, 'YXZ'); q.scale.setScalar(.45 + R() * .4); }, true).castShadow = false;
    }
    const skin = canvas(256, 256); fill(skin, '#8c9440', 0, 0, 256, 256); for (let i = 0; i < 900; i++) { const x = (i % 30) * 8.6 + (i / 30 | 0) % 2 * 4.3, y = (i / 30 | 0) * 8.6; skin.fillStyle = i % 3 ? '#b3b258' : '#a39a46'; skin.beginPath(); skin.arc(x, y, 3, 0, 7); skin.fill(); } const fruit = M({map: tex(skin), bumpMap: tex(skin, false), bumpScale: 3, roughness: .85}); for (const [x, y, z, k] of [[.95, 3.9, .75, 1], [-.25, 4.5, 1.05, .85], [.85, 5.3, -.25, .75]]) { const f = put(new THREE.SphereGeometry(.42, 24, 18), fruit, x, y, z, tree); f.scale.set(k, k * 1.45, k); put(new THREE.CylinderGeometry(.035, .035, .5, 8), trunk, x * .8, y + .72 * k, z * .8, tree); } // jackfruits hang from the trunk
    const pane = put(new THREE.PlaneGeometry(40, TOP + 1.2 - FL), M({color: '#dfeae6', roughness: .05, transparent: true, opacity: .07, depthWrite: false, side: THREE.DoubleSide}), GLASS, (TOP + 1.2 + FL) / 2, BACK + 20); pane.rotation.y = Math.PI / 2; pane.castShadow = false; for (let i = 1; i < 6; i++) put(new THREE.BoxGeometry(.06, TOP + 1.2 - FL, .06), black, GLASS, (TOP + 1.2 + FL) / 2, BACK + i * 5.4); for (const y of [FL + .1, TOP + 1.1]) put(new THREE.BoxGeometry(.14, .14, 40), black, GLASS, y, BACK + 20);
    H.add(sky.mesh);
    // a Danish easy chair in leather, a paper lantern, a stool of stacked wedges
    const chair = new THREE.Group(); chair.position.set(13.2, FL, 2.4); chair.rotation.y = -.75; H.add(chair); const bar3 = (a, b, r0, m = pole) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), o = put(new THREE.CylinderGeometry(r0, r0, A.distanceTo(B), 28), m, 0, 0, 0, chair); o.position.copy(A).add(B).multiplyScalar(.5); o.quaternion.setFromUnitVectors(UP, B.sub(A).normalize()); return o; };
    for (const s of [-1, 1]) { bar3([s * 1.55, 0, 1.45], [s * 1.55, 2.55, 1.2], .11); bar3([s * 1.5, 0, -1.4], [s * 1.5, 2.75, -1.1], .11); const arm = put(new RoundedBoxGeometry(.42, .14, 3.1, 4, .07), oak2, s * 1.56, 2.68, .05, chair); arm.rotation.x = .06; bar3([s * 1.52, 1.05, 1.36], [s * 1.52, .95, -1.32], .08); } bar3([-1.55, 1.1, 1.34], [1.55, 1.1, 1.34], .08); bar3([-1.5, 1, -1.3], [1.5, 1, -1.3], .08); const seat = put(cushion(2.75, .55, 2.8, .2, .1), tan, 0, 1.42, .1, chair); seat.rotation.x = .08; const back = put(cushion(2.75, 2.5, .46, .19, .12), tan, 0, 2.95, -1.45, chair); back.rotation.x = -.24;
    const glow = new THREE.MeshBasicMaterial({color: '#ffe6bd', toneMapped: false}), lamp = new THREE.Group(); lamp.position.set(12.4, FL, -1.6); H.add(lamp); put(new THREE.CylinderGeometry(.7, .75, .1, 32), black, 0, .05, 0, lamp); put(new THREE.CylinderGeometry(.045, .045, 5.2, 12), black, 0, 2.6, 0, lamp); const ball = put(new THREE.SphereGeometry(1.15, 40, 24), glow, 0, 5.7, 0, lamp); ball.scale.y = .8; ball.castShadow = false; for (let i = -4; i <= 4; i++) { const y = i * .2, k = Math.sqrt(Math.max(0, 1 - (y / .93) ** 2)); put(new THREE.TorusGeometry(1.155 * k, .012, 6, 64).rotateX(Math.PI / 2), M({color: '#d8b98a', roughness: .9}), 0, 5.7 + y, 0, lamp).castShadow = false; }
    const zig = new THREE.Group(); zig.position.set(-9.9, FL, 1.4); H.add(zig); for (let i = 0; i < 6; i++) { const o = put(new THREE.CylinderGeometry(i % 2 ? .98 : .68, i % 2 ? .68 : .98, .42, 4), slats, 0, .21 + i * .42, 0, zig); o.rotation.y = Math.PI / 4; } put(rb(1.5, .12, 1.5, .03), slats, 0, 2.58, 0, zig);
    // on the cabinet: a glazed jar with bird of paradise flowers, and a small white table lamp
    const jar = new THREE.Group(); jar.position.set(-4.62, 0, -.75); H.add(jar); put(lathe([[.001, 0], [.2, 0], [.36, .16], [.43, .42], [.36, .68], [.2, .82], [.24, .92], [.2, .92], [.16, .8], [.001, .7]]), M({color: '#7d6242', roughness: .6, clearcoat: .3}), 0, 0, 0, jar); const orange = M({color: '#c9621a', roughness: .55, side: THREE.DoubleSide}), blue = M({color: '#3b3f9a', roughness: .5}), beak = M({color: '#7d4a35', roughness: .55}), petal = leaf([[0, 0], [-.09, .18, -.08, .42, 0, .72], [.08, .42, .09, .18, 0, 0]], .1);
    for (const [x, y, z, tilt] of [[-.75, 2.55, .2, .5], [-.2, 3.05, -.1, .15], [.42, 2.75, .1, -.35], [-1.1, 2.05, -.1, .8], [.75, 2.2, -.2, -.7], [.1, 2.35, .4, -.05]]) { const c = new THREE.CatmullRomCurve3([new THREE.Vector3(0, .75, 0), new THREE.Vector3(x * .35, 1.5, z * .4), new THREE.Vector3(x, y, z)]); put(new THREE.TubeGeometry(c, 16, .03, 8), stemM, 0, 0, 0, jar); const f = new THREE.Group(), s = x < 0 ? -1 : 1; f.position.set(x, y, z); f.rotation.set(0, 0, tilt * .4); f.scale.setScalar(1.05); jar.add(f); const b = put(new THREE.ConeGeometry(.07, .85, 12), beak, s * .34, .06, 0, f); b.rotation.z = -s * 1.42; for (let i = 0; i < 5; i++) { const p = put(petal, orange, s * .06, .05, 0, f); p.rotation.set((i % 2 ? .25 : -.25), i * .8, -s * (.05 + i * .24)); } const u = put(new THREE.ConeGeometry(.035, .5, 8), blue, s * .22, .2, .02, f); u.rotation.z = -s * .95; }
    const tl = new THREE.Group(); tl.position.set(6.72, 0, -1.35); H.add(tl); put(new THREE.CylinderGeometry(.2, .24, .05, 28), white2, 0, .03, 0, tl); put(new THREE.CylinderGeometry(.03, .03, 1.5, 12), brass, 0, .78, 0, tl); for (const [y, r0, h] of [[1.85, .24, .16], [1.62, .36, .16], [1.38, .52, .2]]) put(lathe([[r0 * .34, h], [r0 * .7, h * .7], [r0, 0], [r0 * .97, 0], [r0 * .66, h * .6], [r0 * .3, h * .85]]), M({color: '#fbf6ec', roughness: .4, emissive: '#ffdca8', emissiveIntensity: .55, side: THREE.DoubleSide}), 0, y, 0, tl);
    under(H, MID, FL + .012, .3, 15, 7.4, .6); under(H, -7.2, FL + .014, -.3, 3.3, 3.3, .65); under(H, 9.2, FL + .014, -.25, 3.5, 3.5, .65); under(H, 13.2, FL + .014, 2.4, 5, 5, .55).rotation.z = -.75; under(H, 12.4, FL + .013, -1.6, 2.4, 2.4, .5); under(H, -9.9, FL + .014, 1.4, 2.6, 2.6, .6).rotation.z = .78; under(H, MID, FL + .011, BACK, 44, 2.6, .4); under(H, MID, FL + 2.4, BACK + .012, 16, 8, .28, true); under(scene, -4.62, .007, -.75, 1, 1, .5); 
    const sun = new THREE.SpotLight('#fff0d8', 520, 0, .5, .8, 1.8); sun.position.set(-20, 14, 9); sun.target.position.set(2, -2, 1); H.add(sun, sun.target); const warm = new THREE.PointLight('#ffd39a', 13, 0, 1.8); warm.position.set(12.4, FL + 5.7, .4); H.add(warm);
    return still2one(H);
  }
  /* Drawing only when something changes: `awake` counts the frames still to draw after the last movement */
  renderer.shadowMap.autoUpdate = false; orbit.addEventListener('change', () => wakeUp(4)); for (const t of ['pointerdown', 'pointermove', 'wheel']) dom.addEventListener(t, () => wakeUp()); for (const t of ['pointerdown', 'pointerup', 'keydown', 'input', 'click']) addEventListener(t, () => wakeUp(), true); // the panel turns the same knobs
  let late = 0, drew = 0; const built = {}, build = {modern: buildModern, vintage: buildVintage};
  function setRoom(id) { mirrored = ''; // a room is built the first time it is chosen
    still = ''; wakeUp(); if (!(id in ROOMS)) id = 'modern'; const r = ROOMS[size.id = id], first = !built[id]; built[id] ??= build[id](); for (const k in built) built[k].visible = k === id; if (first && ready) renderer.compileAsync(scene, cam).catch(() => {}); // the lamps of this room change every material; those of a closed case would otherwise be made when the first CD comes out
    scene.background.set(r.bg); key.color.set(r.key[0]); key.intensity = r.key[1]; lampL.color.set(r.lamp[0]); lampL.intensity = r.lamp[1]; wash.intensity = r.wash; if (size.room !== r) { size.room = r; size(); }
  }
  return {
    angle: () => orbit.getAzimuthalAngle(), where(name) { // where a thing stands on the screen: x, y and how big it looks there, in pixels
      const l = K[name] ? [K[name]] : hits.filter(h => h.userData.act === name && shown(h)); if (!l.length) return null; const b = new THREE.Box3(); l.forEach(o => b.expandByObject(o)); const c = b.getCenter(new THREE.Vector3()), far = c.distanceTo(cam.position), r = dom.getBoundingClientRect(), size = b.getSize(new THREE.Vector3()).length() / 2; c.project(cam);
      return Math.abs(c.x) > 1 || Math.abs(c.y) > 1 ? null : [(c.x + 1) / 2 * r.width, (1 - c.y) / 2 * r.height, size / far / Math.tan(cam.fov * Math.PI / 360) * r.height / 2];
    },
    setRoom, setShot, S, K, vfd, spec, turn, zoom, show, cones, hang, paint() { A.paint(); E.paint(); C.paint(); tray.userData.paint(); },
    setArt(a) { setMap(frontM, tex(a.front)); setMap(backM, tex(a.back)); setMap(spineM, tex(a.spine)); setMap(inlayM, tex(a.inlay)); setMap(insideM, tex(a.inside)); S.label = !!a.label; setMap(labelM, a.label ? tex(a.label) : white); wakeUp(); },
    setRack(list) { still = ''; carried = before = null; wakeUp(); // [{id, tip, front, spine}] in slot order
      for (const s of slots) { rack.remove(s); hits.splice(hits.indexOf(s), 1); s.userData.papers.forEach(m => { m.map.dispose(); m.dispose(); }); }
      slots = list.map(d => shelfCase(d, slotPos(d.at)));
    },
    capacity: BOX + CELL * 8, async prepare() { // gets every material ready in the background, once, with the room's own lights
      const spare = [labelM, plainM].map(m => { const o = new THREE.Mesh(new THREE.PlaneGeometry(.01, .01), m); o.visible = false; scene.add(o); return o; }); try { await renderer.compileAsync(scene, cam); } catch { /* it is then done on the first frame */ } spare.forEach(o => scene.remove(o)); ready = true; wakeUp(60);
    },
    render(changed) {
      if (!ready) return; if (glide) { const k = Math.min(1, (performance.now() - glide.at) / 1100); aim(ease(k)); if (k === 1) glide = null; wakeUp(4); } indoors(); orbit.update(); pose(); sky.drift(performance.now()); // shadows are redrawn only while something moves
      const now = [S.side, S.tray, S.lid, S.flip, S.fly, S.pull, S.out, S.slot, S.eq, S.blank, S.power, S.near, S.near && cam.position.toArray(), S.grip, S.grip && hand.at, slots.map(s => s.id), JSON.stringify(S.led), hover?.id].join(); if (now !== still) { still = now; settle = 24; wakeUp(); } if (settle > 0) { settle--; renderer.shadowMap.needsUpdate = true; }
      if (awake <= 0 && !changed) { drew = 0; return; } awake--; const t0 = performance.now(); reflectRoom(); renderer.render(scene, cam); sky.drawn(performance.now() - t0);
      if (high && drew) { late = t0 - drew > 42 ? late + 1 : Math.max(0, late - 2); if (late > 45) { high = false; shadows(); still = ''; /* the smaller shadow is drawn at once: without one nothing lit by the lamp can be drawn */ size.w = 0; size(); for (const f of Object.values(floors)) if (f.k) f.k.value = 0; wakeUp(); } } drew = t0; // fewer than 24 pictures a second for a while: the plain picture from now on
    }
  };
}
