// The playing side of a CD, with its glare and rainbow
import './textures.js';
import * as THREE from 'three';

// The playing side of a CD. Its tracks split light, so the glare and rainbow move as you look around it,
// while only the markings near the hub turn with the disc.
export function mirrorDisc() {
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
