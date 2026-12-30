// The town at dusk, outside the Modern room
import './plants.js';
import * as THREE from 'three';
import {R} from './room-parts.js';

/* The town outside the Modern room at dusk, seen from a high floor: real blocks with lit windows, paler the further away they stand */
const HAZE =
  'const vec3 haze = vec3(.075, .058, .105); float h(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }';
export function town(H) {
  const n = 640,
    blocks = new THREE.InstancedMesh(
      new THREE.BoxGeometry(1, 1, 1),
      new THREE.ShaderMaterial({
        toneMapped: false,
        vertexShader: `varying vec3 q; flat varying vec3 N; flat varying float id; varying float far;
    void main() { q = position * vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz)); N = normal; id = fract(sin(dot(instanceMatrix[3].xz, vec2(12.9, 78.2))) * 43758.5); vec4 v = modelViewMatrix * instanceMatrix * vec4(position, 1.); far = -v.z; gl_Position = projectionMatrix * v; }`,
        fragmentShader: `varying vec3 q; flat varying vec3 N; flat varying float id; varying float far; ${HAZE}
    void main() { vec2 u = (abs(N.x) > .5 ? q.zy : q.xy) / vec2(.62 + id * .5, .95), i = floor(u), f = fract(u), w = fwidth(u); vec3 wall = mix(vec3(.006, .006, .012), vec3(.034, .026, .034), id) * (abs(N.x) > .5 ? .45 : 1.);
      vec2 e = smoothstep(vec2(.2, .28) - w, vec2(.2, .28) + w, f) * smoothstep(vec2(.8, .78) + w, vec2(.8, .78) - w, f); float r = h(i + floor(id * 97.)), on = step(.70 + .16 * h(vec2(id * 40., 2.)), r); vec3 warm = mix(vec3(1., .62, .27), r > .95 ? vec3(.62, .80, 1.) : vec3(1., .84, .58), h(i + 9.)) * (.25 + 1.0 * h(i + 31.));
      vec3 c = N.y > .5 ? wall * 2.2 + vec3(.012, .010, .022) : mix(wall, mix(wall * .45, warm, on), e.x * e.y); c = mix(haze, c, smoothstep(520., 130., far) * .92 + .08); gl_FragColor = vec4(c, 1.);
      #include <colorspace_fragment>
    }`
      }),
      n
    ),
    o = new THREE.Object3D();
  for (let i = 0; i < n; i++) {
    const z = -120 - (i / n) ** 1.2 * 360,
      w = 6 + R() * 11,
      h = 22 + R() ** 3 * 74;
    o.position.set(-24 + (R() - 0.55) * -z * 1.5, -78 + h / 2, z);
    o.scale.set(w, h, 6 + R() * 11);
    o.rotation.y = R() < 0.7 ? 0.12 : 0.7;
    o.updateMatrix();
    blocks.setMatrixAt(i, o.matrix);
  }
  blocks.frustumCulled = false;
  const back = new THREE.Mesh(
    new THREE.PlaneGeometry(1800, 700),
    new THREE.ShaderMaterial({
      toneMapped: false,
      depthWrite: false,
      vertexShader: 'varying vec3 q; void main() { q = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `varying vec3 q; ${HAZE}
    void main() { float y = q.y; vec3 c = mix(vec3(.62, .25, .11), vec3(.20, .11, .20), smoothstep(0., 60., y)); c = mix(c, vec3(.03, .035, .10), smoothstep(40., 190., y)); c = mix(haze, c, smoothstep(-34., 8., y)); vec2 g = q.xy * vec2(.5, 1.2), i = floor(g); c += vec3(1., .66, .32) * step(.93, h(i)) * smoothstep(.34, .1, length(fract(g) - .5)) * smoothstep(-2., -22., y) * .7; gl_FragColor = vec4(c, 1.);
      #include <colorspace_fragment>
    }`
    })
  );
  back.position.set(-60, 0, -500);
  back.renderOrder = 50;
  H.add(back, blocks);
}
