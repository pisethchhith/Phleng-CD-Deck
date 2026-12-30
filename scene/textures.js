// Surfaces painted in the browser: metal, wood, plaster, cloth, leather, floors and leaves
import * as THREE from 'three';

export function canvas(w, h, live) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c.getContext('2d', {willReadFrequently: !!live});
} // live: redrawn often, so kept in memory for a cheap upload
export function tex(g, srgb = true) {
  const t = new THREE.CanvasTexture(g.canvas);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 16;
  return t;
} // 16: a floor or a panel seen at a slant stays sharp far away
export function brushed() {
  const g = canvas(1024, 1024);
  g.fillStyle = '#c4c4c4';
  g.fillRect(0, 0, 1024, 1024);
  for (let i = 0; i < 8000; i++) {
    const v = (150 + Math.random() * 105) | 0;
    g.fillStyle = `rgba(${v},${v},${v},.2)`;
    g.fillRect(Math.random() * 1200 - 200, Math.random() * 1024, 100 + Math.random() * 700, 1);
  }
  return g;
}
export function spun() {
  const g = canvas(512, 512),
    c = g.createConicGradient(0, 256, 256);
  for (let i = 0; i <= 24; i++) {
    const v = (150 + 100 * Math.abs(Math.sin((i / 24) * Math.PI * 2 + 0.6))) | 0;
    c.addColorStop(i / 24, `rgb(${v},${v},${v})`);
  }
  g.fillStyle = c;
  g.fillRect(0, 0, 512, 512);
  for (let r = 4; r < 256; r += 2) {
    g.strokeStyle = `rgba(0,0,0,${Math.random() * 0.14})`;
    g.beginPath();
    g.arc(256, 256, r, 0, 7);
    g.stroke();
  }
  return g;
}
export function grain(base, darkC, lightC) {
  // long fibres of many widths, then the short dark pores that make it wood and not stripes
  const g = canvas(2048, 1024),
    R = Math.random;
  g.fillStyle = base;
  g.fillRect(0, 0, 2048, 1024);
  for (let i = 0; i < 620; i++) {
    const y = R() * 1024,
      a = 6 + R() * 22,
      p = R() * 6;
    g.globalAlpha = 0.05 + R() * 0.24;
    g.strokeStyle = R() < 0.55 ? darkC : lightC;
    g.lineWidth = 0.6 + R() ** 3 * 9;
    g.beginPath();
    for (let x = 0; x <= 2048; x += 32) g.lineTo(x, y + a * Math.sin(x / 520 + p) + 4 * Math.sin(x / 114 + p));
    g.stroke();
  }
  g.fillStyle = darkC;
  for (let i = 0; i < 5200; i++) {
    g.globalAlpha = 0.1 + R() * 0.3;
    g.fillRect(R() * 2048, R() * 1024, 6 + R() * 34, 1 + R());
  }
  g.globalAlpha = 1;
  return g;
}
/* Height maps, grey = level: the small unevenness that lets light show what a thing is made of */
export function relief(kind) {
  const g = canvas(512, 512),
    R = Math.random;
  g.fillStyle = '#808080';
  g.fillRect(0, 0, 512, 512);
  const each = (x, y, r, f) => {
    for (const u of [x, x - 512, x + 512])
      for (const v of [y, y - 512, y + 512]) if (u > -r && u < 512 + r && v > -r && v < 512 + r) f(u, v);
  }; // runs on over the edges, so no seam shows when it repeats
  if (kind === 'plaster')
    for (let i = 0; i < 3200; i++) {
      const r = 3 + R() ** 3 * 46;
      g.fillStyle = R() < 0.5 ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.05)';
      const q = R() * 3,
        k = 0.4 + R() * 0.6;
      each(R() * 512, R() * 512, r, (x, y) => {
        g.beginPath();
        g.ellipse(x, y, r, r * k, q, 0, 7);
        g.fill();
      });
    }
  if (kind === 'weave')
    for (let y = 0; y < 64; y++)
      for (let x = 0; x < 64; x++) {
        const over = (x + y) % 2,
          v = (150 + R() * 70) | 0,
          l = over ? g.createLinearGradient(0, y * 8, 0, y * 8 + 8) : g.createLinearGradient(x * 8, 0, x * 8 + 8, 0);
        l.addColorStop(0, '#303030');
        l.addColorStop(0.5, `rgb(${v},${v},${v})`);
        l.addColorStop(1, '#303030');
        g.fillStyle = l;
        g.fillRect(x * 8, y * 8, 8, 8);
      }
  if (kind === 'hide') {
    g.fillStyle = '#505050';
    g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 5200; i++) {
      const r = 4 + R() * 6,
        v = (110 + R() * 90) | 0;
      each(R() * 512, R() * 512, r, (x, y) => {
        const c = g.createRadialGradient(x, y, 0, x, y, r);
        c.addColorStop(0, `rgba(${v + 30},${v + 30},${v + 30},.9)`);
        c.addColorStop(0.75, `rgba(${v},${v},${v},.7)`);
        c.addColorStop(1, 'rgba(40,40,40,.25)');
        g.fillStyle = c;
        g.beginPath();
        g.arc(x, y, r, 0, 7);
        g.fill();
      });
    }
  }
  return g;
}
export function cherry() {
  // cherry veneer, its grain standing upright: long soft streaks, a few cathedral arches and small dark flecks
  const g = canvas(512, 1536),
    R = Math.random;
  g.fillStyle = '#b56a30';
  g.fillRect(0, 0, 512, 1536);
  for (let i = 0; i < 520; i++) {
    const x = R() * 512,
      w = R() * 10 - 5;
    g.strokeStyle = R() < 0.5 ? `rgba(120,58,20,${0.03 + R() * 0.09})` : `rgba(232,160,92,${0.03 + R() * 0.09})`;
    g.lineWidth = 0.6 + R() * 3;
    g.beginPath();
    g.moveTo(x, 0);
    g.bezierCurveTo(x + w, 500, x - w, 1000, x + w * 0.6, 1536);
    g.stroke();
  }
  for (const [x, y] of [
    [170, 300],
    [350, 900],
    [210, 1350]
  ])
    for (let i = 1; i < 15; i++) {
      g.strokeStyle = 'rgba(122,60,22,.1)';
      g.lineWidth = 1.5;
      g.beginPath();
      g.moveTo(x - i * 9, y + 330);
      g.quadraticCurveTo(x - i * 5, y - i * 26, x, y - i * 30);
      g.quadraticCurveTo(x + i * 5, y - i * 26, x + i * 9, y + 330);
      g.stroke();
    }
  for (let i = 0; i < 46; i++) {
    g.fillStyle = `rgba(58,24,10,${0.25 + R() * 0.4})`;
    g.beginPath();
    g.ellipse(R() * 512, R() * 1536, 0.8 + R(), 3 + R() * 9, 0, 0, 7);
    g.fill();
  }
  return g;
}
/* Modern: oak floorboards, a striped rug and the veins of a leaf */
export function boardsArt() {
  const g = canvas(2048, 1024),
    R = Math.random;
  for (let row = 0; row < 8; row++) {
    let x = -R() * 500;
    while (x < 2048) {
      const w = 420 + R() * 520,
        y = row * 128,
        l = 27 + R() * 9;
      g.fillStyle = `hsl(${20 + R() * 5} ${44 + R() * 10}% ${l}%)`;
      g.fillRect(x, y, w, 128);
      g.save();
      g.beginPath();
      g.rect(x, y, w, 128);
      g.clip();
      for (let i = 0; i < 34; i++) {
        g.strokeStyle = R() < 0.6 ? `rgba(48,20,8,${0.05 + R() * 0.14})` : `rgba(230,160,100,${0.03 + R() * 0.08})`;
        g.lineWidth = 0.6 + R() * 2.4;
        const a = y + R() * 128;
        g.beginPath();
        g.moveTo(x, a);
        g.bezierCurveTo(x + w * 0.3, a + R() * 10 - 5, x + w * 0.6, a + R() * 12 - 6, x + w, a + R() * 8 - 4);
        g.stroke();
      }
      g.restore();
      g.fillStyle = 'rgba(20,8,3,.75)';
      g.fillRect(x, y, 3, 128);
      g.fillRect(x, y, w, 3);
      x += w;
    }
  }
  return g;
}
export function rugArt() {
  const g = canvas(2048, 768),
    R = Math.random;
  fill(g, '#d9cdb4', 0, 0, 2048, 768);
  for (const [x, w] of [
    [0, 90],
    [150, 40],
    [235, 90],
    [430, 60],
    [560, 250],
    [900, 250],
    [1240, 60],
    [1400, 250],
    [1720, 60],
    [1830, 100],
    [1985, 63]
  ])
    fill(g, '#1b1a19', x, 0, w, 768);
  for (let i = 0; i < 26000; i++) {
    g.fillStyle = R() < 0.5 ? 'rgba(255,245,225,.07)' : 'rgba(0,0,0,.09)';
    g.fillRect(R() * 2048, R() * 768, 2, 6);
  }
  return g;
}
export function leafArt() {
  // midrib, side veins and the fine net between them
  const g = canvas(512, 512),
    R = Math.random,
    l = g.createLinearGradient(0, 512, 0, 0);
  l.addColorStop(0, '#1f4a27');
  l.addColorStop(0.6, '#2b5e30');
  l.addColorStop(1, '#3d7238');
  fill(g, l, 0, 0, 512, 512);
  g.lineCap = 'round';
  for (let i = 0; i < 900; i++) {
    g.fillStyle = R() < 0.5 ? 'rgba(12,40,16,.10)' : 'rgba(150,190,110,.07)';
    g.beginPath();
    g.ellipse(R() * 512, R() * 512, 3 + R() * 16, 2 + R() * 7, R() * 3, 0, 7);
    g.fill();
  }
  g.strokeStyle = 'rgba(160,200,130,.13)';
  g.lineWidth = 1;
  for (let i = 0; i < 420; i++) {
    const x = R() * 512,
      y = R() * 512;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + R() * 26 - 13, y - 8 - R() * 16);
    g.stroke();
  }
  g.strokeStyle = 'rgba(165,205,135,.6)';
  g.lineWidth = 7;
  g.beginPath();
  g.moveTo(256, 512);
  g.lineTo(256, 10);
  g.stroke();
  g.lineWidth = 2.4;
  g.strokeStyle = 'rgba(160,200,130,.42)';
  for (let i = 0; i < 11; i++)
    for (const d of [-1, 1]) {
      const y = 470 - i * 42;
      g.beginPath();
      g.moveTo(256, y);
      g.quadraticCurveTo(256 + d * 120, y - 30, 256 + d * 250, y - 120);
      g.stroke();
    }
  return g;
}

export const fill = (g, c, x, y, w, h) => {
  g.fillStyle = c;
  g.fillRect(x, y, w, h);
};
/* Vintage: red cement tiles laid on the diagonal */
export function terracotta() {
  const g = canvas(1024, 1024),
    R = Math.random,
    N = 4,
    q = 1024 / N;
  fill(g, '#94695c', 0, 0, 1024, 1024);
  for (let j = 0; j < N; j++)
    for (let i = 0; i < N; i++) {
      const x = i * q + 5,
        y = j * q + 5,
        w = q - 10;
      g.save();
      g.beginPath();
      g.roundRect(x, y, w, w, 7);
      g.clip();
      g.fillStyle = `hsl(${7 + R() * 5} ${36 + R() * 8}% ${22 + R() * 6}%)`;
      g.fillRect(x, y, w, w);
      for (let k = 0; k < 40; k++) {
        g.fillStyle = R() < 0.5 ? 'rgba(230,150,120,.04)' : 'rgba(30,4,2,.07)';
        g.beginPath();
        g.ellipse(x + R() * w, y + R() * w, 10 + R() * 60, 8 + R() * 34, R() * 3, 0, 7);
        g.fill();
      }
      g.restore();
    }
  return g;
}
