// The sky and the country under it, outside the Vintage room
import {BACK} from './room-parts.js';
import * as THREE from 'three';
import {size} from './camera.js';
import {ROOMS} from './config.js';
import {S} from './state.js';
import {calm2, cam, orbit, wakeUp} from './view.js';

/* A sky at the horizon: layered noise drifting slowly, brighter towards the sun. It is redrawn only while some of it is in view */
export const sky = (() => {
  const m = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      toneMapped: false,
      uniforms: {t: {value: 40}},
      vertexShader: 'varying vec3 d; void main() { d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `uniform float t; varying vec3 d;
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
    }`
    }),
    mesh = new THREE.Mesh(new THREE.SphereGeometry(600, 32, 20), m);
  mesh.renderOrder = 50;
  /* last, so that only the part you can see is worked out */ mesh.frustumCulled = false;
  mesh.castShadow = mesh.receiveShadow = false;
  let last = 0,
    cost = 0;
  return {
    mesh,
    drawn(ms) {
      cost = ms;
    },
    drift(now) {
      // the camera is always in its middle, so it is endlessly far away
      if (size.room !== ROOMS.vintage) return;
      mesh.position.copy(cam.position);
      const a = orbit.getAzimuthalAngle() + Math.atan(Math.tan((cam.fov * Math.PI) / 360) * cam.aspect),
        open = cam.position.x - (cam.position.z - BACK) * Math.tan(Math.min(1.5, a)) < -15;
      if (calm2 || S.near || !open || now - last < Math.min(400, Math.max(50, cost * 7))) return;
      m.uniforms.t.value += last ? Math.min(0.5, (now - last) / 1000) : 0;
      last = now;
      wakeUp(1); // a slow machine gets fewer pictures, never a hot one
    }
  };
})();
