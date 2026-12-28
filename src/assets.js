// Models + shared materials. Shading is baked into vertex colours, so the headset only does one light and one tiny texture.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
export const U = { time: { value: 0 } };
const c = document.createElement('canvas'); c.width = c.height = 128; { const g = c.getContext('2d'), d = g.createImageData(128, 128); let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; const n = new Float32Array(128 * 128);
  for (const [cell, amp] of [[32, .35], [16, .3], [8, .2], [2, .22], [1, .16]]) { const w = 128 / cell, v = Array.from({ length: w * w }, r); for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) { const fx = x / cell, fy = y / cell, x0 = fx | 0, y0 = fy | 0, a = fx - x0, b = fy - y0, q = (i, j) => v[(j % w) * w + (i % w)]; n[y * 128 + x] += amp * ((q(x0, y0) * (1 - a) + q(x0 + 1, y0) * a) * (1 - b) + (q(x0, y0 + 1) * (1 - a) + q(x0 + 1, y0 + 1) * a) * b); } }
  for (let i = 0; i < n.length; i++) { const v = Math.max(0, Math.min(255, n[i] * 205)); d.data.set([v, v, v, 255], i * 4); } g.putImageData(d, 0, 0); }
const grime = new THREE.CanvasTexture(c); grime.wrapS = grime.wrapT = THREE.RepeatWrapping; grime.anisotropy = 2;

function patch(m, freq, amt, bend) {
  m.onBeforeCompile = s => {
    s.uniforms.uGrime = { value: grime }; if (bend) Object.assign(s.uniforms, bend);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec2 vG;${bend ? '\nuniform vec4 uBend; uniform vec4 uWave;' : ''}`)
      .replace('#include <begin_vertex>', `vec3 transformed = position; vG = (abs(normal.y)>.7 ? position.xz : position.zy + vec2(position.x*.9,0.))*${freq.toFixed(2)};${bend ? BEND_POS : ''}`);
    if (bend) s.vertexShader = s.vertexShader.replace('#include <beginnormal_vertex>', BEND_N);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vG; uniform sampler2D uGrime;').replace('#include <color_fragment>', `#include <color_fragment>\n diffuseColor.rgb *= ${(1 - amt * .55).toFixed(3)} + ${amt.toFixed(3)}*texture2D(uGrime, vG).r;`);
  };
  m.customProgramCacheKey = () => `g${freq}_${amt}_${!!bend}`; return m;
}
// uBend: headX, bodyLength, totalAngle, swell   uWave: amp, phase, headZ?, -
const BEND_N = `
 float bS=max(0.,uBend.x-position.x), bC=abs(uBend.z)<1e-3?1e-3/uBend.y:uBend.z/uBend.y, bT=bC*bS; vec3 objectNormal=normal;
 objectNormal=vec3(normal.x*cos(bT)+normal.z*sin(bT), normal.y, -normal.x*sin(bT)+normal.z*cos(bT));`;
const BEND_POS = `
 { float s=max(0.,uBend.x-position.x), c=abs(uBend.z)<1e-3?1e-3/uBend.y:uBend.z/uBend.y, t=c*s; vec3 p=position; float belly=exp(-pow((s/uBend.y-.18)*4.,2.)); p.z*=1.+uBend.w*belly; p.y*=1.+uBend.w*.5*belly;
   p.z+=uWave.x*uBend.y*(s/uBend.y)*sin(s/uBend.y*5.-uWave.y);
   if(position.x<uBend.x){ transformed=vec3(uBend.x-sin(t)/c+p.z*sin(t), p.y, (1.-cos(t))/c+p.z*cos(t)); } else transformed=p; }`;
const make = {
  skin: b => patch(new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 18, specular: 0x2a2420 }), 5, .75, b),
  wet: b => patch(new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 55, specular: 0x6a6a66 }), 6, .8, b),
  prop: b => patch(new THREE.MeshLambertMaterial({ vertexColors: true }), 1.1, .9, b),
  teeth: b => patch(new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 110, specular: 0x999990 }), 9, .22, b),
  glow: () => new THREE.MeshBasicMaterial({ vertexColors: true }),
};
export const MAT = { skin: make.skin(), wet: make.wet(), prop: make.prop(), teeth: make.teeth(), glow: make.glow() };
export const bentMats = (kind, uni) => ({ skin: make.wet(uni), teeth: make.teeth(uni), prop: make.prop(uni) });
const loader = new GLTFLoader(), cache = {};
export async function load(name) {
  if (cache[name]) return cache[name];
  return cache[name] = loader.loadAsync(`models/${name}.glb`).then(g => {
    g.scene.traverse(o => { if (o.isMesh) { const n = (o.material.name || 'prop').split('.')[0]; o.userData.mat = n; o.material = MAT[n] || MAT.prop; o.geometry.deleteAttribute('uv'); o.geometry.computeBoundingSphere(); } });
    g.scene.updateMatrixWorld(true); return cache[name] = g.scene;
  });
}
export const ready = name => cache[name] && !cache[name].then;
// clone a loaded model, returns { root, n: {nodeName: Object3D} }
export function spawn(name) {
  const root = cache[name].clone(true), n = {}; root.traverse(o => { if (o.name && !n[o.name]) n[o.name] = o; }); return { root, n };
}
// flatten a model to world-space geometry per material, for instancing
export function parts(name) { const out = []; cache[name].traverse(o => { if (o.isMesh) out.push({ geometry: o.geometry, matrix: o.matrixWorld.clone(), material: o.material }); }); return out; }
export function marks(name) { const m = {}; cache[name].traverse(o => { if (!o.isMesh) m[o.name] = { p: new THREE.Vector3().setFromMatrixPosition(o.matrixWorld), s: o.getWorldScale(new THREE.Vector3()).x }; }); return m; }
