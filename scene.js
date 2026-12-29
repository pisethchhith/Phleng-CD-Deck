// The 3D hi-fi: CD player, equalizer, amplifier, CD storage box, jewel case and disc. 1 unit = 10 cm.
import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';

export const KH = '"Kantumruy Pro",system-ui,sans-serif';
const LAB = '"Archivo Narrow","Arial Narrow",sans-serif', MARK = 'Michroma,"Arial Black",sans-serif';
export const BANDS = [31, 63, 87, 125, 175, 250, 350, 500, 700, 1000, 1400, 2000, 2800, 4000, 5600, 8000, 11200, 16000], RANGE = 15; // equalizer: hertz, and dB either way
export const hz = f => f < 1000 ? String(f) : f / 1000 + 'k';
const W = 4.3, F = 1.8, AMP = [.15, 1.6], EQ = [1.9, 1.3], CD = [3.35, 1.1];
const RX = 3.52, RTOP = 2.98, PER = 12, BOX = PER * 2, CELL = 15, CELLS = [-4.94, -2.897, 2.954, 4.997]; // storage box: centre x, top surface, discs per tier

export function canvas(w, h, live) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c.getContext('2d', {willReadFrequently: !!live}); } // live: redrawn often, so kept in memory for a cheap upload
function tex(g, srgb = true) { const t = new THREE.CanvasTexture(g.canvas); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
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
function grain(base, darkC, lightC) {
  const g = canvas(1024, 512); g.fillStyle = base; g.fillRect(0, 0, 1024, 512);
  for (let i = 0; i < 240; i++) {
    const y = Math.random() * 512, a = 3 + Math.random() * 12, p = Math.random() * 6; g.globalAlpha = .08 + Math.random() * .32;
    g.strokeStyle = Math.random() < .55 ? darkC : lightC; g.lineWidth = .6 + Math.random() * 3; g.beginPath();
    for (let x = 0; x <= 1024; x += 32) g.lineTo(x, y + a * Math.sin(x / 260 + p) + 2 * Math.sin(x / 57 + p));
    g.stroke();
  }
  g.globalAlpha = 1; return g;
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
function leafArt() { const g = canvas(256, 256), l = g.createLinearGradient(0, 256, 0, 0); l.addColorStop(0, '#1f4a27'); l.addColorStop(.6, '#2b5e30'); l.addColorStop(1, '#3d7238'); fill(g, l, 0, 0, 256, 256); g.lineCap = 'round'; g.strokeStyle = 'rgba(150,190,120,.5)'; g.lineWidth = 4; g.beginPath(); g.moveTo(128, 256); g.lineTo(128, 6); g.stroke(); g.lineWidth = 1.5; g.strokeStyle = 'rgba(150,190,120,.32)'; for (let i = 0; i < 7; i++) for (const d of [-1, 1]) { const y = 224 - i * 30; g.beginPath(); g.moveTo(128, y); g.quadraticCurveTo(128 + d * 60, y - 18, 128 + d * 122, y - 62); g.stroke(); } return g; }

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

/* Rooms: each paints its own wall and counter. The hi-fi itself never changes. */
const fill = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
function shopWall() { // a painted CD shop front
  const g = canvas(2048, 1024); fill(g, '#12a59a', 0, 0, 2048, 1024); for (let i = 0; i < 500; i++) fill(g, `rgba(${Math.random() < .5 ? '0,60,60' : '255,255,255'},.035)`, Math.random() * 2048, Math.random() * 1024, 40 + Math.random() * 260, 2 + Math.random() * 10);
  fill(g, '#f7f1df', 0, 826, 2048, 198); fill(g, '#d8341a', 0, 810, 2048, 16); const disc = (c, r) => { g.fillStyle = c; g.beginPath(); g.arc(650, 600, r, 0, 7); g.fill(); };
  disc('#0a5f5c', 176); disc('#ffd23c', 166); g.fillStyle = '#d8341a'; for (let k = 0; k < 8; k++) { g.beginPath(); g.moveTo(650, 600); g.arc(650, 600, 150, k * Math.PI / 4, k * Math.PI / 4 + .4); g.fill(); } disc('#f7f1df', 58); disc('#12a59a', 24);
  g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.font = '400 104px Moul,"Kantumruy Pro"'; for (const [d, c] of [[10, '#0a5f5c'], [5, '#d8341a'], [0, '#ffd23c']]) { g.fillStyle = c; g.fillText('ចម្រៀង', 1440 + d, 580 + d); }
  return g;
}
function krama() { // the checked Khmer scarf
  const g = canvas(256, 256); fill(g, '#fbf5ec', 0, 0, 256, 256); for (const a of [0, 1]) for (let i = 0; i < 4; i++) { const p = i * 64; g.globalAlpha = .62; a ? fill(g, '#d3201c', 0, p, 256, 32) : fill(g, '#d3201c', p, 0, 32, 256); } g.globalAlpha = 1; for (let i = 0; i < 256; i += 3) { fill(g, '#ffffff16', i, 0, 1, 256); fill(g, '#00000010', 0, i, 256, 1); } return g;
}
function marketWall() { // stalls after dark
  const g = canvas(2048, 1024); fill(g, '#1b2fb4', 0, 0, 2048, 1024); for (let x = 0; x < 2048; x += 34) fill(g, '#14239333', x, 0, 3, 1024);
  for (let i = 0; i < 17; i++) { g.fillStyle = i % 2 ? '#fff4dc' : '#ff5a1f'; g.fillRect(i * 124, 0, 124, 470); g.beginPath(); g.arc(i * 124 + 62, 470, 62, 0, Math.PI); g.fill(); }
  g.strokeStyle = '#0b1466'; g.lineWidth = 5; g.beginPath(); for (let x = 0; x <= 2048; x += 16) g.lineTo(x, 590 + 46 * Math.sin((x % 512) / 512 * Math.PI)); g.stroke();
  for (let x = 32; x < 2048; x += 80) { const y = 604 + 46 * Math.sin((x % 512) / 512 * Math.PI); fill(g, '#0b1466', x - 7, y - 12, 14, 16); g.fillStyle = ['#ffd23c', '#ff7bac', '#7ff0d0', '#fff6da'][x / 80 % 4 | 0]; g.beginPath(); g.arc(x, y + 20, 19, 0, 7); g.fill(); } return g;
}
/* Tile house: cement tiles, a border row, plank counter and shuttered sun */
function motif(g, x, y, s, tint) { // one patterned tile
  g.save(); g.translate(x + s / 2, y + s / 2); g.scale(s / 256, s / 256); fill(g, tint, -128, -128, 256, 256); g.fillStyle = '#9c1f2b'; for (let k = 0; k < 4; k++) { g.rotate(Math.PI / 2); g.beginPath(); g.moveTo(-128, -128); g.lineTo(-40, -128); g.quadraticCurveTo(-50, -50, -128, -40); g.fill(); }
  g.strokeStyle = '#d99a2b'; g.lineWidth = 6; for (let k = 0; k < 4; k++) { g.rotate(Math.PI / 2); g.beginPath(); g.moveTo(-26, -128); g.quadraticCurveTo(-38, -38, -128, -26); g.stroke(); }
  g.fillStyle = '#1d6552'; for (let k = 0; k < 8; k++) { g.rotate(Math.PI / 4); g.beginPath(); g.moveTo(0, -24); g.quadraticCurveTo(32, -60, 0, -102); g.quadraticCurveTo(-32, -60, 0, -24); g.fill(); } g.strokeStyle = tint; g.lineWidth = 3; for (let k = 0; k < 8; k++) { g.rotate(Math.PI / 4); g.beginPath(); g.moveTo(0, -36); g.lineTo(0, -84); g.stroke(); }
  g.fillStyle = '#d99a2b'; g.beginPath(); g.arc(0, 0, 26, 0, 7); g.fill(); g.fillStyle = '#9c1f2b'; g.beginPath(); g.arc(0, 0, 12, 0, 7); g.fill(); g.restore();
}
const TINTS = ['#f1e4ca', '#eddcbd', '#f4e9d3', '#efe0c6', '#e9d8ba', '#f2e6ce', '#eee0c2', '#f3e7d0'];
function tileArt() { const g = canvas(2048, 1024); for (let i = 0; i < 8; i++) motif(g, i % 4 * 512, (i >> 2) * 512, 512, TINTS[i]); for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(90,50,20,${Math.random() * .1})`; g.beginPath(); g.arc(Math.random() * 2048, Math.random() * 1024, 1 + Math.random() * 5, 0, 7); g.fill(); } g.strokeStyle = '#a8957a'; g.lineWidth = 9; for (let i = 0; i < 8; i++) g.strokeRect(i % 4 * 512, (i >> 2) * 512, 512, 512); return g; }
function tileRelief() { const g = canvas(2048, 1024); fill(g, '#fff', 0, 0, 2048, 1024); g.strokeStyle = '#000'; g.lineWidth = 12; for (let i = 0; i < 8; i++) g.strokeRect(i % 4 * 512, (i >> 2) * 512, 512, 512); return g; }
function borderArt() { const g = canvas(512, 256); fill(g, '#1d6552', 0, 0, 512, 256); fill(g, '#d99a2b', 0, 14, 512, 12); fill(g, '#d99a2b', 0, 230, 512, 12); for (let i = 0; i < 2; i++) { g.save(); g.translate(128 + i * 256, 128); g.fillStyle = '#f1e4ca'; g.beginPath(); g.moveTo(-104, 0); g.lineTo(0, -78); g.lineTo(104, 0); g.lineTo(0, 78); g.fill(); g.fillStyle = '#9c1f2b'; g.beginPath(); g.moveTo(-66, 0); g.lineTo(0, -48); g.lineTo(66, 0); g.lineTo(0, 48); g.fill(); g.fillStyle = '#d99a2b'; g.beginPath(); g.arc(0, 0, 15, 0, 7); g.fill(); g.restore(); fill(g, '#8d7b62', i * 256 - 2, 0, 4, 256); } return g; }
function plasterArt() { const g = canvas(1024, 512); fill(g, '#e3a636', 0, 0, 1024, 512); for (let i = 0; i < 900; i++) { g.fillStyle = Math.random() < .5 ? 'rgba(255,226,150,.05)' : 'rgba(130,70,10,.045)'; g.beginPath(); g.ellipse(Math.random() * 1024, Math.random() * 512, 10 + Math.random() * 70, 6 + Math.random() * 30, Math.random() * 3, 0, 7); g.fill(); } return g; }
function plankArt() { const g = canvas(2048, 1024); for (let p = 0; p < 5; p++) { const y = p * 205; fill(g, ['#5a2a1a', '#4d2114', '#613020', '#52251a', '#582818'][p], 0, y, 2048, 205); g.save(); g.beginPath(); g.rect(0, y, 2048, 205); g.clip(); for (let i = 0; i < 46; i++) { const q = y + Math.random() * 205, a = 2 + Math.random() * 7, f = Math.random() * 6; g.strokeStyle = Math.random() < .6 ? '#260d06' : '#8d5236'; g.globalAlpha = .1 + Math.random() * .22; g.lineWidth = 1 + Math.random() * 3; g.beginPath(); for (let x = 0; x <= 2048; x += 32) g.lineTo(x, q + a * Math.sin(x * Math.PI / 1024 * (1 + i % 3) + f)); g.stroke(); } g.restore(); g.globalAlpha = 1; fill(g, '#160603', 0, y, 2048, 5); } return g; }
function shutterLight() { // what the sun looks like after louvred shutters and a few leaves
  const g = canvas(512, 512); fill(g, '#000', 0, 0, 512, 512); for (const x of [40, 268]) for (let y = 34; y < 470; y += 34) { const b = g.createLinearGradient(0, y, 0, y + 21); b.addColorStop(0, '#000'); b.addColorStop(.3, '#fff'); b.addColorStop(.75, '#fff'); b.addColorStop(1, '#000'); g.fillStyle = b; g.fillRect(x, y, 204, 21); }
  g.fillStyle = '#000000b8'; for (let i = 0; i < 9; i++) { g.save(); g.translate(330 + i * 22, 60 + (i * 53) % 150); g.rotate(i * .7); g.beginPath(); g.ellipse(0, 0, 12, 44, 0, 0, 7); g.fill(); g.restore(); } return g;
}
export const ROOMS = {
  tiles: {name: 'Tile house', built: true, bg: '#b9801f', top: plankArt, rep: [2, 1], edge: '#4a1d10', under: '#2c0f08', key: ['#fff0da', 1.55], lamp: ['#ffb870', 26], wash: .5},
  modern: {name: 'Modern', built: true, bg: '#4a2411', edge: '#5b3218', under: '#1a0d07', key: ['#ffe6cb', 1.35], lamp: ['#ffb57a', 13], wash: .3, view: [13.6, 12.6, 2.5, 1.55], shade: 16, cabinet: true},
  shop: {name: 'CD shop', wall: shopWall, bg: '#0d7f78', top: krama, rep: [18, 4.2], edge: '#d8341a', under: '#8f1d10', key: ['#fff8ea', 2.7], lamp: ['#fff0cf', 26], wash: .7},
  market: {name: 'Night market', wall: marketWall, bg: '#14238f', edge: '#ffc21a', under: '#b6420d', key: ['#ffe9cf', 2.3], lamp: ['#ff6a3c', 80], wash: .45}
};

/* Room for a CD at place `to`: its row moves up towards the nearest gap; in a full row it changes places with the CD that stands there */
export const rowOf = i => i < 24 ? i / 12 | 0 : 2 + ((i - 24) / 15 | 0);
export function makeRoom(all, me, to) {
  const from = me.at, there = new Map(all.filter(x => x !== me).map(x => [x.at, x])); me.at = to; if (!there.has(to)) return; let gap = -1; for (let i = 0; i < 144; i++) if (rowOf(i) === rowOf(to) && !there.has(i) && (gap < 0 || Math.abs(i - to) < Math.abs(gap - to) || (i === from && Math.abs(i - to) === Math.abs(gap - to)))) gap = i;
  if (gap < 0) { there.get(to).at = from; return; } const d = gap < to ? 1 : -1; for (let i = gap + d; i !== to + d; i += d) there.get(i).at = i - d;
}
export function createScene(stage, on) {
  const renderer = new THREE.WebGLRenderer({antialias: true});
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.debug.checkShaderErrors = !!window.PHLENG_DEBUG; /* asking after each one makes the first picture wait for the graphics card */ renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.12;
  const dom = renderer.domElement; dom.tabIndex = 0; dom.setAttribute('role', 'img');
  dom.setAttribute('aria-label', '3D CD player, equalizer, amplifier and CD storage box. Every control is also available as a button on the page.'); stage.prepend(dom);

  let still = '', settle = 0, awake = 0, ready = false; const wakeUp = (n = 40) => { awake = Math.max(awake, n); };
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#2a180e');
  const cam = new THREE.PerspectiveCamera(25, 1, .1, 80), orbit = new OrbitControls(cam, dom);
  Object.assign(orbit, {enableDamping: true, enablePan: false, minPolarAngle: .7, maxPolarAngle: 1.54, minAzimuthAngle: -1.1, maxAzimuthAngle: 1.1});
  orbit.target.set(.98, 2.02, .1);
  {
    const env = new THREE.Scene(); env.background = new THREE.Color('#1d1510');
    const box = (w, h, x, y, z, c, k) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide})); m.position.set(x, y, z); m.lookAt(0, 0, 0); env.add(m); };
    box(9, 3, 1, 8, 3, '#ffe9cf', 5); box(3, 6, -8, 2, 2, '#ffb566', 7); box(2, 7, 8, 3, 4, '#ffe3c4', 3); box(18, 1, 0, 2.4, 10, '#fff1de', 2.2); box(22, 9, 0, -5, 8, '#8d6b4c', .9);
    scene.environment = new THREE.PMREMGenerator(renderer).fromScene(env, .03).texture; scene.environmentIntensity = .8;
  }
  const key = new THREE.DirectionalLight('#ffe6c6', 2.1); key.position.set(4.5, 9, 7); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.radius = 5; key.shadow.bias = -.0004; key.shadow.normalBias = .02;
  Object.assign(key.shadow.camera, {left: -7, right: 7, top: 6, bottom: -5, near: 1, far: 24});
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

  const bg = new THREE.Mesh(new THREE.PlaneGeometry(30, 15), new THREE.MeshBasicMaterial({map: white, toneMapped: false})); bg.position.set(1, 4.4, -5.5); scene.add(bg);
  const board = new THREE.Mesh(new RoundedBoxGeometry(30, .34, 7, 3, .03), M({color: '#e9e2da', roughness: .35, clearcoat: .6})); board.position.set(0, -.17, -.9); board.receiveShadow = true; scene.add(board);
  const cloth = new THREE.Mesh(new THREE.PlaneGeometry(30, 7), M({roughness: .9})); cloth.rotation.x = -Math.PI / 2; cloth.position.set(0, .004, -.9); cloth.receiveShadow = true; scene.add(cloth);
  const under = new THREE.Mesh(new THREE.PlaneGeometry(40, 24), M({color: '#3a2519', roughness: 1})); under.position.set(0, -12.3, 2.2); scene.add(under);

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
    const items = [], label = (s, x, y, size = .045, o = {}) => items.push({s, x, y, size, ...o});
    return {u, h, label, line: (x1, y1, x2, y2) => items.push({l: [x1, y1, x2, y2]}), paint() {
      const X = x => (x + W / 2) * 600, Y = y => (h - y) * 600; g.clearRect(0, 0, 2580, h * 600); g.textBaseline = 'middle';
      for (const i of items) {
        if (i.l) { g.strokeStyle = '#000'; g.lineWidth = 9; g.beginPath(); g.moveTo(X(i.l[0]), Y(i.l[1])); g.lineTo(X(i.l[2]), Y(i.l[3])); g.stroke(); g.strokeStyle = '#ffffff30'; g.lineWidth = 2; g.translate(0, 6); g.stroke(); g.translate(0, -6); continue; }
        g.save(); g.translate(X(i.x), Y(i.y)); if (i.wide) g.scale(i.wide, 1); g.textAlign = i.align || 'center'; g.fillStyle = i.c || '#e4ded6'; g.font = `${i.w || 600} ${i.size * 600}px ${i.f || LAB}`; g.fillText(i.s, 0, 0); g.restore();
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
  C.label('COMPATIBLE WITH', window.CDLOGO ? -1.5 : -1.4, .258, .019);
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
  /* Places 0 to 23 are the storage box; in the Modern room 120 more follow in the cabinet: two rows of four compartments, 15 CDs in each */
  let cabinet = false; const slotPos = i => { if (i < BOX) return new THREE.Vector3(RX - .69 + (i % PER) * .125, (i / PER | 0) % 2 ? .73 : 2.17, .74); const k = i - BOX, c = k / CELL | 0; return new THREE.Vector3(CELLS[c % 4] + .06 + k % CELL * .125, c < 4 ? -.9 : -2.365, 1.5); };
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
  const PAIR = {empty: [-.3, .4, -.75], other: [.1, 1, -.75]}; // two cases on top of the box: where each stands, and how far it is turned
  /* the disc goes over in one sweep, leaving the case a little forward first so that it clears the open lid */
  const hand = {p: new THREE.Vector3(), q: new THREE.Quaternion(), way: 0}, look = new THREE.Vector3(), flat = v => { const p = v.clone().project(cam); return new THREE.Vector2(p.x * cam.aspect, p.y); };
  function reach() { // where the held disc is: under the pointer, at a depth between the case and the tray, tilting from one to the other on the way
    boxSock.getWorldPosition(v1); traySock.getWorldPosition(v2); boxSock.getWorldQuaternion(q1); traySock.getWorldQuaternion(q2); const a = flat(v1), b = flat(v2), p = new THREE.Vector2(P.x * cam.aspect, P.y), ab = b.clone().sub(a), t = Math.min(1, Math.max(0, p.clone().sub(a).dot(ab) / ab.lengthSq()));
    cam.getWorldDirection(look); const near = v => v.clone().sub(cam.position).dot(look), depth = near(v1) + (near(v2) - near(v1)) * t - .15 - .55 * Math.sin(Math.PI * t); ray.setFromCamera(P, cam); hand.p.copy(ray.ray.direction).multiplyScalar(depth / ray.ray.direction.dot(look)).add(cam.position); hand.q.slerpQuaternions(q1, q2, ease(t)).multiply(qs.setFromAxisAngle(Z, S.spin)); hand.way = p.distanceTo(b) < p.distanceTo(a) ? 1 : 0; hand.at = P.x + ',' + P.y;
  }
  const ease = t => t < .5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2; let hover = null, carried = null; const slide = new THREE.Vector3();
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
      v1.copy(a).setZ(a.z + 1.62 * ease(k)); box.position.lerpVectors(v1, REST, m); box.position.y = v1.y + (REST.y - v1.y) * ease(Math.min(1, Math.max(0, (p - .42) / .58) * 1.5)); box.position.z += Math.sin(Math.PI * m); /* rises a little ahead, so it goes over the shelf and not through it */ box.position.x += .16 * S.lid + PAIR.other[0] * S.side * m; box.position.z += (PAIR.other[1] - REST.z) * S.side * m; box.position.z += .1 * S.lid; // an open case stands clear of the player
      box.rotation.set(-.12 * m * Math.cos(Math.PI * S.flip), Math.PI / 2 * (1 - m) + (S.side ? PAIR.other[2] : -.1) * m + Math.PI * S.flip, 0, 'YXZ'); lid.rotation.y = -1.8 * S.lid; // the lid stops before it would touch the player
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
    slots.forEach(s => { s.visible = !(S.out && S.slot === s.userData.at); }); besides(); tidy();
    caps.forEach((c, i) => { c.position.y = EY + S.eq[i] / RANGE * ET; });
    for (const n in lamps) lamps[n].emissiveIntensity = S.power && S.led[n] ? 3 : 0;
    for (const b of pressers) b.position.z += ((b.userData.z - (b.userData.t > performance.now() ? .03 : 0)) - b.position.z) * .35;
  }

  /* Real cases can't pass through each other. One on its way to another place comes right out of the row, goes along in front of the shelf and slides in where there is room;
     a step that would touch another case waits, and one that meets the case in your hand goes round in front of it. */
  let FRONT = 2.35, CLEAR = 2.24; const THICK = .112, TALL = 1.26, DEEP = 1.43;
  const free = (s, x, y, z) => !slots.some(o => { if (o === s || !o.visible) return false; const q = o.position, p = s.position, in3 = (x, y, z) => Math.abs(x - q.x) < THICK && Math.abs(y - q.y) < TALL && Math.abs(z - q.z) < DEEP; return in3(x, y, z) && !in3(p.x, p.y, p.z); });
  const lone = new THREE.Quaternion().setFromEuler(new THREE.Euler(-.12, -.1, 0, 'YXZ')), turned = new THREE.Quaternion().setFromAxisAngle(UP, -Math.PI / 2); let guest = null;
  function besides() { // the empty case of the playing CD makes room for another one: its shelf case stands in for it, in the same colours as when it is in use
    const o = slots.find(s => s.userData.act === 'slot:' + S.aside) || null; if (guest !== o) { for (const [g, k] of [[guest, .45], [o, .8]]) g?.userData.papers.forEach(m => { m.color.setScalar(1 - k); m.emissive.setScalar(k); if (k === .8) m.map.needsUpdate = true; }); guest?.quaternion.identity(); guest?.position.copy(slotPos(guest.userData.at)); guest = o; } if (!o) return;
    const e = ease(S.side), [x, z, yaw] = PAIR.empty; o.position.set(REST.x + x * e, REST.y + Math.sin(Math.PI * e) * .05, REST.z + (z - REST.z) * e); o.quaternion.copy(lone).slerp(q2.setFromEuler(new THREE.Euler(-.12, yaw, 0, 'YXZ')), e).multiply(turned);
  }
  function step(s) {
    if (s === guest) return; const to = slotPos(s.userData.at), q = s.position, held = carried === s; if (!s.visible) return q.copy(to); if (held) to.copy(slide); const dx = to.x - q.x, dy = to.y - q.y; if (held) s.userData.row = -1; else if (Math.abs(dx) + Math.abs(dy) < .012) s.userData.row = rowOf(s.userData.at); const floor = Math.abs(dy) > .03 || s.userData.row !== rowOf(s.userData.at), out = q.z > to.z + .3;
    let z = held ? FRONT : to.z + (s.userData.act === 'slot:blank' && S.blank ? .95 : hover === s && !carried ? .2 : 0); if (!held && (floor || (out && Math.abs(dx) > .012))) z = FRONT;
    const k = held ? .5 : .2, go = (x, y, z) => free(s, x, y, z) && (q.set(x, y, z), true); let stuck = false;
    if (q.z > CLEAR || !(held || floor || out)) { stuck = !go(q.x + dx * k, q.y, q.z) | (!floor && !held ? !go(q.x, q.y + dy, q.z) : !go(q.x, q.y + dy * k, q.z)); }
    if (!held && out && (s.userData.round = stuck || (s.userData.round && !free(s, q.x, q.y, FRONT)))) z = FRONT + DEEP + .1; go(q.x, q.y, q.z + (z - q.z) * .2);
    if (Math.abs(dx) + Math.abs(dy) + Math.abs(z - q.z) > .004) { wakeUp(2); settle = Math.max(settle, 2); }
  }
  function tidy() { const left = s => slotPos(s.userData.at).x <= s.position.x, l = [...slots].sort((a, b) => a.position.x - b.position.x); l.forEach(s => left(s) && step(s)); l.reverse().forEach(s => left(s) || step(s)); } // the front one of a row that moves goes first

  let before = null; // the places as they were when the CD was taken, so that a row it only passed closes up again
  function shelve() { // the carried case follows the pointer, and the others make room for it
    ray.setFromCamera(P, cam); const d = ray.ray, on = z => d.direction.clone().multiplyScalar((z - d.origin.z) / d.direction.z).add(d.origin), at = on(1.45), low = on(2.21), near = (v, a, b) => Math.min(b, Math.max(a, v)); slide.copy(on(FRONT + .71)).setZ(FRONT); /* pointed at where the spines stand, held in front of them */ slide.x = cabinet ? near(slide.x, -5.1, 7.1) : near(slide.x, RX - 1.1, RX + 1.1); slide.y = near(slide.y, cabinet ? -2.5 : .65, 2.6);
    let to = carried.userData.at; if (!cabinet || (at.y > 0 && Math.abs(at.x - RX) < 1.1)) to = (at.y > 1.49 ? 0 : PER) + near(Math.round((at.x - (RX - .69)) / .125), 0, PER - 1); else if (low.y < .1) { const c = CELLS.reduce((b, x, i) => Math.abs(low.x - x - .97) < Math.abs(low.x - CELLS[b] - .97) ? i : b, 0); to = BOX + (low.y > -1.6 ? 0 : CELL * 4) + c * CELL + near(Math.round((low.x - CELLS[c] - .11) / .125), 0, CELL - 1); }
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
    const o = pick(e), was = hover; hover = o && slots.includes(o) ? o : null; if (hover && hover !== was) on.touch(); dom.style.cursor = o ? (o.userData.knob ? 'ns-resize' : 'pointer') : 'grab'; on.tip(o?.userData.tip || '', e);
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
    if (full !== size.w || h !== size.h) { renderer.setSize(size.w = full, size.h = h, false); } dom.style.width = sliding ? full + 'px' : ''; dom.style.left = sliding ? (w - full) / 2 + 'px' : ''; cam.aspect = full / h; bg.scale.setScalar(h > full ? 1.45 : 1); // an upright phone sees more of the wall
    const t = Math.tan(cam.fov * Math.PI / 360), [wide, high, look, away] = size.room?.view || [10.7, 5.9, 2.02, 1.1], dist = Math.max(high / 2 / t, wide / 2 / t / (w / h)) + 1.8, dir = cam.position.clone().sub(orbit.target); if (!size.done) dir.set(-.2, .27, 1); size.done = true; orbit.target.y = look;
    cam.position.copy(orbit.target).addScaledVector(dir.normalize(), dist); orbit.minDistance = dist * .35; orbit.maxDistance = dist * away; const free = innerWidth > 860 || stage.parentElement.classList.contains('closed'); orbit.enableZoom = free || navigator.maxTouchPoints > 0; /* two fingers never scroll the page */ dom.style.touchAction = free ? 'none' : 'pan-y'; cam.updateProjectionMatrix(); // leave swipes to the page when it scrolls
  }
  const stageSize = new ResizeObserver(() => { size(); if (ready) renderer.render(scene, cam); }); stageSize.observe(stage); size(); // drawn at once, as resizing empties the picture

  const setMap = (m, t) => { const old = m.map; if (old && old !== white) old.dispose(); if (!old !== !t) m.needsUpdate = true; m.map = t; if (m.emissiveMap) m.emissiveMap = t; };
  /* Modern: a warm living room. The hi-fi stands on a walnut cabinet for CDs, between two plants, under three framed pictures */
  function buildModern() {
    const H = new THREE.Group(), Z = -3.1, FL = -4.75, MID = 1, R = Math.random, put = (g, m, x, y, z, p = H) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; p.add(o); return o; }, lathe = (pts, n = 48) => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), n); scene.add(H);
    const walnut = M({map: tex(grain('#7d4c29', '#3f2210', '#b0774a')), roughness: .46, clearcoat: .35}), inner = M({map: walnut.map, color: '#6d5444', roughness: .7}), black = M({color: '#141312', roughness: .5}), cream = M({color: '#d8cbb6', roughness: .95});
    put(new THREE.PlaneGeometry(44, 26), M({color: '#6e3a20', roughness: .96}), MID, FL + 13, Z).castShadow = false; put(new THREE.BoxGeometry(44, .42, .09), M({color: '#5f301a', roughness: .75}), MID, FL + .21, Z + .05);
    const floor = put(new THREE.PlaneGeometry(44, 26), M({map: wrapT(tex(boardsArt()), 3, 2.6), roughness: .4, clearcoat: .4}), MID, FL, Z + 13); floor.rotation.x = -Math.PI / 2; floor.castShadow = false; const rug = put(new RoundedBoxGeometry(13.2, .07, 5.4, 2, .03), M({map: tex(rugArt()), roughness: 1}), MID + .3, FL + .035, 5.9); rug.castShadow = false;
    // the cabinet: 12 wide, open at both sides for CDs, an amplifier shelf and three drawers in the middle
    const CWD = 12.2, CHT = 3.15, D0 = -2.35, D1 = 2.35, DP = D1 - D0, ZC = (D0 + D1) / 2, t = .16, bay = 4.05, plank = (w, h, d, x, y, z, m = walnut) => put(rb(w, h, d, .025), m, x, y, z);
    plank(CWD, t, DP, MID, -t / 2, ZC); plank(CWD, t, DP, MID, -CHT + t / 2, ZC); for (const s of [-1, 1]) { plank(t, CHT - t * 2, DP, MID + s * (CWD - t) / 2, -CHT / 2, ZC); plank(t * .8, CHT - t * 2, DP - .1, MID + s * (CWD / 2 - bay - t), -CHT / 2, ZC - .05); } put(new THREE.BoxGeometry(CWD - .2, CHT - .2, .06), inner, MID, -CHT / 2, D0 + .06);
    const DW = CWD - bay * 2 - t * 3; plank(DW, t * .7, DP - .1, MID, -.82, ZC - .05); put(rb(DW - .35, .42, 2.6, .03), black, MID, -.52, .55); for (let i = 0; i < 3; i++) { const h = (CHT - t * 2 - .74) / 3, y = -.88 - h * (i + .5); plank(DW - .05, h - .04, .12, MID, y, D1 - .1); put(rb(.62, .1, .05, .02), M({color: '#2a1508', roughness: .5}), MID, y, D1 - .02); }
    for (const s of [-1, 1]) { for (const z of [D0 + .5, D1 - .5]) { const l = put(new THREE.CylinderGeometry(.17, .095, -FL - CHT + .06, 20), walnut, MID + s * (CWD / 2 - 1.15), (FL - CHT) / 2, z); l.rotation.z = s * .13; } } plank(CWD - 1.9, .2, .16, MID, -CHT - .1, D1 - .5); plank(CWD - 1.9, .2, .16, MID, -CHT - .1, D0 + .5);
    // compartments for CDs on both sides: a shelf, a divider and a back just behind the cases
    for (const s of [0, 2]) { const x = CELLS[s]; plank(3.99, .1, DP - .12, x + 1.993, -1.575, ZC - .06); plank(.1, CHT - t * 2, DP - .12, CELLS[s + 1] - .05, -CHT / 2, ZC - .06); put(new THREE.BoxGeometry(3.99, CHT - t * 2, .05), inner, x + 1.993, -CHT / 2, .72); }
    const tint = new THREE.Color();
    // plants: heart-shaped leaves on arching stems, in matt black pots
    const heart = new THREE.Shape(); heart.moveTo(0, 0); heart.bezierCurveTo(-.16, -.2, -.56, -.12, -.5, .28); heart.bezierCurveTo(-.45, .62, -.14, .82, 0, 1.08); heart.bezierCurveTo(.14, .82, .45, .62, .5, .28); heart.bezierCurveTo(.56, -.12, .16, -.2, 0, 0); const leafG = new THREE.ShapeGeometry(heart, 10), LP = leafG.attributes.position, LU = leafG.attributes.uv; for (let i = 0; i < LP.count; i++) { const x = LP.getX(i), y = LP.getY(i); LU.setXY(i, x + .5, (y + .15) / 1.25); LP.setZ(i, Math.abs(x) * .32 - y * y * .3); } leafG.computeVertexNormals();
    const leafM = M({map: tex(leafArt()), roughness: .42, side: THREE.DoubleSide}), stem = M({color: '#3d5a2c', roughness: .7}), UPV = new THREE.Vector3(0, 0, 1);
    const plant = (x, z, pot, tall, n, size) => { const g = new THREE.Group(); g.position.set(x, FL, z); H.add(g); put(lathe([[.001, 0], [pot * .74, 0], [pot * .8, .06], [pot, pot * 1.75], [pot * 1.03, pot * 1.82], [pot * .94, pot * 1.82], [pot * .92, pot * 1.6], [.001, pot * 1.6]]), black, 0, 0, 0, g); put(new THREE.CylinderGeometry(pot * .92, pot * .92, .05, 32), M({color: '#2a1a10', roughness: 1}), 0, pot * 1.62, 0, g);
      const leaves = new THREE.InstancedMesh(leafG, leafM, n), a = new THREE.Object3D(), out = new THREE.Vector3(); for (let i = 0; i < n; i++) { const u = (i + .5) / n, ang = i * 2.39996 + R() * .5, up = pot * 1.6 + tall * (.16 + .84 * u) + R() * .25, reach = pot * (1.5 + 1.15 * Math.sin(Math.PI * Math.min(1, u * 1.05 + .1))) * (.55 + R() * .55), e = new THREE.Vector3(Math.cos(ang) * reach, up, Math.sin(ang) * reach * .75); if (e.z + z < Z + .55) e.z = Z + .55 - z + R() * .2;
        const c = new THREE.CatmullRomCurve3([new THREE.Vector3(Math.cos(ang) * pot * .2, pot * 1.55, Math.sin(ang) * pot * .2), new THREE.Vector3(e.x * .35, pot * 1.6 + (up - pot * 1.6) * .72, e.z * .35), e]); put(new THREE.TubeGeometry(c, 10, .022, 5), stem, 0, 0, 0, g);
        out.set(Math.cos(ang), -.35 - R() * .7, Math.sin(ang) * .75 + .25).normalize(); a.position.copy(e); a.up.set(0, 1, 0); const f = new THREE.Vector3(out.x * .35 + (R() - .5) * .3, .75, 1).normalize(), side = new THREE.Vector3().crossVectors(out, f).normalize(); a.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(side, out, new THREE.Vector3().crossVectors(side, out))); a.scale.setScalar(size * (.7 + R() * .55)); a.updateMatrix(); leaves.setMatrixAt(i, a.matrix); leaves.setColorAt(i, tint.setHSL(.27 + R() * .07, .2 + R() * .2, .55 + R() * .4)); } leaves.castShadow = leaves.receiveShadow = true; g.add(leaves); };
    plant(-7.35, -.55, 1, 3.9, 46, 1); plant(9.35, -.6, 1.12, 7.9, 78, 1.25);
    // a linen curtain on the left, an armchair on the right
    const cg = new THREE.PlaneGeometry(3.6, 20, 90, 1), CP = cg.attributes.position; for (let i = 0; i < CP.count; i++) { const x = CP.getX(i); CP.setZ(i, Math.sin(x * 9.5) * .16 + Math.sin(x * 23) * .035); } cg.computeVertexNormals(); put(cg, M({color: '#e2d8c8', roughness: 1, side: THREE.DoubleSide}), -11.1, FL + 10, Z + .55);
    const chair = new THREE.Group(); chair.position.set(13.1, FL, 1.6); chair.rotation.y = -.35; H.add(chair); for (const [w, h, d, x, y, z] of [[.75, 2.7, 3.6, -1.75, 1.95, 0], [.75, 2.7, 3.6, 1.75, 1.95, 0], [2.9, .95, 3.3, 0, 1.75, .15], [3.9, 3.9, .85, 0, 2.6, -1.6]]) put(new RoundedBoxGeometry(w, h, d, 5, .24), cream, x, y, z, chair); for (const x of [-1.7, 1.7]) for (const z of [-1.5, 1.5]) put(new THREE.CylinderGeometry(.09, .06, .62, 14), black, x, .31, z, chair);
    // three frames for pictures of your own; until then only the mat is in them
    const lath = M({map: walnut.map, color: '#e8cda8', roughness: .5}), mat = M({color: '#efe8da', roughness: .95}), w = 2.95, h = 3.3; for (let i = 0; i < 3; i++) { const f = new THREE.Group(); f.position.set(MID + (i - 1) * 3.45, 6.95, Z + .02); H.add(f); for (const s of [-1, 1]) { put(new THREE.BoxGeometry(.09, h, .14), lath, s * (w - .09) / 2, 0, .07, f); put(new THREE.BoxGeometry(w - .18, .09, .14), lath, 0, s * (h - .09) / 2, .07, f); }
      act(put(new THREE.PlaneGeometry(w - .16, h - .16), mat, 0, 0, .04, f), 'frame:' + i, 'Click to hang your own picture'); const p = frames[i] = put(new THREE.PlaneGeometry(1, 1), M({map: white, roughness: .9}), 0, 0, .055, f); p.castShadow = p.visible = false; if (wall[i]) hang(i, wall[i]); }
    const pool = new THREE.SpotLight('#ffd9b0', 190, 0, .7, 1, 1.7); pool.position.set(MID - 1.5, 13, 7.5); pool.target.position.set(MID, 3.2, Z); H.add(pool, pool.target);
    return still2one(H);
  }
  /* the Tile house is built, not painted, so light and shadows fall on it */
  let house = null, modern = null; const wall = [], frames = [];
  function hang(i, g) { // fitted into its mat whole, nothing cut off
    wall[i] = g; const p = frames[i]; if (!p) return; const k = Math.min(2.2 / g.canvas.width, 2.55 / g.canvas.height); setMap(p.material, tex(g)); p.scale.set(g.canvas.width * k, g.canvas.height * k, 1); p.visible = true; still = ''; wakeUp();
  } const wrapT = (t, x, y) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(x, y); return t; };
  function buildHouse() {
    const H = new THREE.Group(), Z = -3.1, solid = (g, m, x, y, z, p = H) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; p.add(o); return o; }, lathe = (pts, n = 56) => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), n), glossy = o => M({side: THREE.DoubleSide, ...o}); scene.add(H);
    solid(new THREE.PlaneGeometry(35.2, 3.3), M({map: wrapT(tex(tileArt()), 8, 1.5), bumpMap: wrapT(tex(tileRelief(), false), 8, 1.5), bumpScale: 2.5, roughness: .34, clearcoat: .55, clearcoatRoughness: .2}), 1, 1.65, Z).castShadow = false;
    solid(new THREE.BoxGeometry(35.2, .55, .07), M({map: wrapT(tex(borderArt()), 32, 1), roughness: .32, clearcoat: .6}), 1, 3.575, Z + .02); solid(new RoundedBoxGeometry(35.2, .13, .2, 3, .03), rose, 1, 3.915, Z + .06);
    solid(new THREE.PlaneGeometry(35.2, 18), M({map: wrapT(tex(plasterArt()), 3, 2), roughness: .95}), 1, 12.9, Z).castShadow = false;
    // lotus in a green glazed jar
    const jar = new THREE.Group(); jar.position.set(-5.35, 0, -.35); H.add(jar); const celadon = glossy({color: '#1f7a63', roughness: .16, clearcoat: 1}), stem = M({color: '#4f7a35', roughness: .7}), petal = glossy({color: '#f08bab', roughness: .55}), tip = glossy({color: '#d9436f', roughness: .55});
    solid(lathe([[.001, 0], [.34, 0], [.38, .05], [.58, .42], [.62, .72], [.5, 1.02], [.3, 1.2], [.27, 1.3], [.35, 1.4], [.31, 1.4], [.23, 1.3], [.2, 1.1]]), celadon, 0, 0, 0, jar); for (const [y, q] of [[.42, .592], [1.0, .518]]) solid(new THREE.TorusGeometry(q, .016, 8, 64).rotateX(Math.PI / 2), foot, 0, y, 0, jar);
    for (const [x, y, z, k, open] of [[-.5, 2.75, .1, 1, 0], [.12, 3.2, -.1, 1.15, 0], [.6, 2.5, .15, 1.25, 1], [-.12, 2.35, .4, .85, 0]]) {
      const c = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 1, 0), new THREE.Vector3(x * .3, 1.7, z * .4), new THREE.Vector3(x, y, z)]); solid(new THREE.TubeGeometry(c, 24, .022, 8), stem, 0, 0, 0, jar); const b = new THREE.Group(); b.position.set(x, y, z); b.rotation.set(z * .5, 0, -x * .45); b.scale.setScalar(k); jar.add(b);
      const leaf = lathe([[.001, 0], [.07, .02], [.115, .12], [.09, .26], [.001, .4]], 14); if (!open) { solid(leaf, petal, 0, 0, 0, b); for (let i = 0; i < 5; i++) { const o = solid(leaf, i % 2 ? tip : petal, Math.cos(i * 1.257) * .035, -.01, Math.sin(i * 1.257) * .035, b); o.scale.set(.8, .82, .8); } }
      else { for (const [n, a, q, m] of [[9, .95, 1, petal], [7, .5, .85, tip]]) for (let i = 0; i < n; i++) { const h = new THREE.Group(); h.rotation.y = i / n * Math.PI * 2; b.add(h); const o = solid(leaf, m, 0, 0, 0, h); o.scale.set(.95, q, .3); o.rotation.x = a; } solid(new THREE.SphereGeometry(.06, 16, 12), foot, 0, .1, 0, b); }
    }
    for (const [x, y, z, q, t] of [[-.72, 1.95, .25, .36, .5], [.5, 1.85, .45, .3, -.45]]) { const c = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 1.1, 0), new THREE.Vector3(x * .5, 1.7, z * .5), new THREE.Vector3(x, y, z)]); solid(new THREE.TubeGeometry(c, 20, .02, 8), stem, 0, 0, 0, jar); const l = solid(lathe([[.001, 0], [q * .5, .03], [q * .85, .1], [q, .06]], 40), glossy({color: '#3f7f45', roughness: .6}), x, y, z, jar); l.rotation.set(.45, 0, t); }
    // folded krama with a brass bowl, and two old cassettes
    const kr = wrapT(tex(krama()), 2, 2), km = M({map: kr, roughness: .95}), pile = new THREE.Group(); pile.position.set(7, 0, .75); pile.rotation.y = -.22; H.add(pile); [[1.25, .95], [1.2, .92], [1.23, .9]].forEach(([a, b], i) => solid(new RoundedBoxGeometry(a, .11, b, 4, .05), km, i % 2 * .02, .056 + i * .105, 0, pile));
    solid(lathe([[.001, 0], [.16, 0], [.17, .03], [.13, .06], [.3, .2], [.37, .4], [.39, .42], [.35, .4], [.27, .2], [.001, .1]]), glossy({color: '#d9a441', metalness: 1, roughness: .2}), 0, .32, 0, pile);
    const tapeArt = c => { const g = canvas(512, 320); fill(g, '#171717', 0, 0, 512, 320); fill(g, c, 34, 26, 444, 196); fill(g, '#f4ead6', 34, 60, 444, 52); g.fillStyle = '#191512'; g.font = '400 34px Moul,"Kantumruy Pro"'; g.textAlign = 'center'; g.fillText('ចម្រៀង', 256, 98); fill(g, '#171717', 138, 128, 236, 70); for (const x of [178, 334]) { g.fillStyle = '#e8e2d6'; g.beginPath(); g.arc(x, 163, 27, 0, 7); g.fill(); g.fillStyle = '#171717'; g.beginPath(); g.arc(x, 163, 12, 0, 7); g.fill(); } return tex(g); };
    [['#d8341a', 3.55, 2.05, .35, .05], ['#1d6552', 3.75, 1.95, -.28, .15]].forEach(([c, x, z, a, y]) => { const side = M({color: '#1b1b1c', roughness: .4}), o = solid(new THREE.BoxGeometry(1, .09, .63), [side, side, M({map: tapeArt(c), roughness: .45, clearcoat: .4}), side, side, side], x, y, z); o.rotation.y = a; });
    const sun = new THREE.SpotLight('#ffcf8a', 5.2, 0, .5, .25, 0); sun.position.set(-8, 8.5, 9); sun.target.position.set(1.6, 2, -2.6); sun.map = tex(shutterLight()); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -.0006; sun.shadow.normalBias = .03; sun.shadow.camera.near = 4; sun.shadow.camera.far = 26; H.add(sun, sun.target);
    return still2one(H);
  }
  /* Drawing only when something changes: `awake` counts the frames still to draw after the last movement */
  renderer.shadowMap.autoUpdate = false; orbit.addEventListener('change', () => wakeUp(4)); for (const t of ['pointerdown', 'pointermove', 'wheel']) dom.addEventListener(t, () => wakeUp()); for (const t of ['pointerdown', 'pointerup', 'keydown', 'input', 'click']) addEventListener(t, () => wakeUp(), true); // the panel turns the same knobs
  function setRoom(id) {
    still = ''; wakeUp();
    const r = ROOMS[id] || ROOMS.tiles; if (r === ROOMS.tiles) house ??= buildHouse(); if (r === ROOMS.modern) modern ??= buildModern(); if (house) house.visible = r === ROOMS.tiles; if (modern) modern.visible = r === ROOMS.modern; board.visible = under.visible = r !== ROOMS.modern; bg.visible = !r.built; const rep = (t, x, y) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(x, y); return t; }, w = r.wall && tex(r.wall()); if (w) setMap(bg.material, w); scene.background.set(r.bg);
    cloth.visible = !!r.top; if (r.top) setMap(cloth.material, rep(tex(r.top()), ...r.rep)); board.material.color.set(r.edge); under.material.color.set(r.under); key.color.set(r.key[0]); key.intensity = r.key[1]; lampL.color.set(r.lamp[0]); lampL.intensity = r.lamp[1]; wash.intensity = r.wash; const b = r.shade || 7; Object.assign(key.shadow.camera, {left: -b, right: b, bottom: r.shade ? -9 : -5}); key.shadow.camera.updateProjectionMatrix(); cabinet = !!r.cabinet; [FRONT, CLEAR] = cabinet ? [3.22, 3.08] : [2.35, 2.24]; if (size.room !== r) { size.room = r; size(); }
  }
  return {
    setRoom, S, K, vfd, spec, turn, zoom, show, cones, hang, paint() { A.paint(); E.paint(); C.paint(); tray.userData.paint(); },
    setArt(a) { setMap(frontM, tex(a.front)); setMap(backM, tex(a.back)); setMap(spineM, tex(a.spine)); setMap(inlayM, tex(a.inlay)); setMap(insideM, tex(a.inside)); S.label = !!a.label; setMap(labelM, a.label ? tex(a.label) : white); wakeUp(); },
    setRack(list) { still = ''; carried = before = null; wakeUp(); // [{id, tip, front, spine}] in slot order
      for (const s of slots) { rack.remove(s); hits.splice(hits.indexOf(s), 1); s.userData.papers.forEach(m => { m.map.dispose(); m.dispose(); }); }
      slots = list.map(d => shelfCase(d, slotPos(d.at)));
    },
    get cabinet() { return cabinet; }, get capacity() { return cabinet ? BOX + CELL * 8 : BOX; }, async prepare() { // gets every material ready in the background, once, with the room's own lights
      const spare = [labelM, plainM].map(m => { const o = new THREE.Mesh(new THREE.PlaneGeometry(.01, .01), m); o.visible = false; scene.add(o); return o; }); try { await renderer.compileAsync(scene, cam); } catch { /* it is then done on the first frame */ } spare.forEach(o => scene.remove(o)); ready = true; wakeUp(60);
    },
    render(changed) {
      if (!ready) return; orbit.update(); pose(); // shadows are redrawn only while something moves
      const now = [S.side, S.tray, S.lid, S.flip, S.fly, S.pull, S.out, S.slot, S.eq, S.blank, S.power, S.near, S.near && cam.position.toArray(), S.grip, S.grip && hand.at, slots.map(s => s.id), JSON.stringify(S.led), hover?.id].join(); if (now !== still) { still = now; settle = 24; wakeUp(); } if (settle > 0) { settle--; renderer.shadowMap.needsUpdate = true; }
      if (awake <= 0 && !changed) return; awake--; renderer.render(scene, cam);
    }
  };
}
