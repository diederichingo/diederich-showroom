// v0.3 "look" layer: dusk sky dome, wet stone + lawn ground shader, water shader, environment map, bloom.
// Everything here is procedural and made for this showroom only.
import * as THREE from 'three';

const NOISE = /* glsl */`
float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(h21(i),h21(i+vec2(1,0)),f.x), mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x), f.y); }
float fbm(vec2 p){ float a=.5, s=0.; for(int i=0;i<5;i++){ s+=a*vn(p); p=p*2.03+vec2(17.1,9.7); a*=.5; } return s; }
`;

// ---------- sky ----------
export const SKY = { zen: new THREE.Color(0x0a1734), mid: new THREE.Color(0x1f3c6e), hor: new THREE.Color(0x5d78a6), warm: new THREE.Color(0xd9865a), sunDir: new THREE.Vector3(-0.95, 0.0, -0.3).normalize() };
export function skyMaterial(o = {}) {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { uZen: { value: SKY.zen }, uMid: { value: SKY.mid }, uHor: { value: SKY.hor }, uWarm: { value: SKY.warm }, uSun: { value: SKY.sunDir }, uT: { value: 0 }, uStars: { value: o.stars ?? 1 }, uGround: { value: new THREE.Color(0x10161f) } },
    vertexShader: `varying vec3 vD; void main(){ vD = normalize(position); vec4 p = modelViewMatrix*vec4(position,1.); gl_Position = projectionMatrix*p; gl_Position.z = gl_Position.w*0.99999; }`,
    fragmentShader: NOISE + `
      uniform vec3 uZen,uMid,uHor,uWarm,uSun,uGround; uniform float uT,uStars; varying vec3 vD;
      vec3 sky(vec3 d){
        float y = max(d.y, 0.0);
        vec3 c = mix(uHor, uMid, smoothstep(0.0, 0.28, y)); c = mix(c, uZen, smoothstep(0.22, 0.85, y));
        float s = max(dot(normalize(vec3(d.x,0.,d.z)), normalize(vec3(uSun.x,0.,uSun.z))), 0.0);
        float glow = pow(s, 3.0) * (1.0 - smoothstep(0.0, 0.35, y));
        c = mix(c, uWarm, glow*0.85);
        c += uWarm * pow(s, 18.0) * (1.0 - smoothstep(0.0, 0.12, y)) * 0.25;
        // clouds: soft streaks in a layer
        vec2 uv = d.xz / (y + 0.12) * 1.3 + vec2(uT*0.004, 0.0);
        float cl = smoothstep(0.52, 0.82, fbm(uv*vec2(0.55,1.4)));
        vec3 cc = mix(vec3(0.16,0.2,0.32), mix(vec3(0.42,0.36,0.44), uWarm*0.9, glow), 0.6 + 0.4*s);
        c = mix(c, cc, cl * 0.55 * smoothstep(0.02, 0.15, y) * (1.0 - smoothstep(0.55, 0.95, y)));
        // stars
        if (uStars > 0.0) { vec3 q = d*260.0; float st = h21(floor(q.xz + q.y*7.0)); c += vec3(0.9,0.95,1.0) * step(0.9975, st) * smoothstep(0.3, 0.7, y) * (1.0 - cl) * uStars * 0.8; }
        return c;
      }
      void main(){
        vec3 d = normalize(vD);
        vec3 c;
        if (d.y >= 0.0) c = sky(d);
        else { vec3 r = vec3(d.x, -d.y, d.z); c = mix(sky(r) * 0.55, uGround, smoothstep(0.0, 0.5, -d.y)); }
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
      }`,
  });
}

// ---------- ground: wet stone forecourt, fading into lawn and meadow ----------
// pave: list of rounded rects {x0,x1,z0,z1,r} where the ground is paved (else lawn)
export function groundMaterial(pave) {
  const P = pave.map((p) => new THREE.Vector4((p.x0 + p.x1) / 2, (p.z0 + p.z1) / 2, (p.x1 - p.x0) / 2, (p.z1 - p.z0) / 2));
  while (P.length < 6) P.push(new THREE.Vector4(9999, 9999, 0, 0));
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, fog: false,
    uniforms: { uP: { value: P }, uFog: { value: new THREE.Color(0x26324a) }, uT: { value: 0 } },
    vertexShader: `varying vec3 vW; varying float vDist; void main(){ vec4 w = modelMatrix*vec4(position,1.); vW = w.xyz; vec4 mv = viewMatrix*w; vDist = -mv.z; gl_Position = projectionMatrix*mv; }`,
    fragmentShader: NOISE + `
      uniform vec4 uP[6]; uniform vec3 uFog; uniform float uT; varying vec3 vW; varying float vDist;
      float sdRR(vec2 p, vec2 b, float r){ vec2 q = abs(p)-b+r; return length(max(q,0.)) + min(max(q.x,q.y),0.) - r; }
      void main(){
        vec2 p = vW.xz;
        float d = 1e5; for (int i=0;i<6;i++){ d = min(d, sdRR(p - uP[i].xy, uP[i].zw, 3.0)); }
        float paved = 1.0 - smoothstep(-0.05, 0.05, d);
        // stone slabs 1.6 x 0.8 m, running bond
        vec2 s = p / vec2(1.6, 0.8); s.x += 0.5*mod(floor(s.y), 2.0); vec2 f = fract(s), id = floor(s);
        float joint = 1.0 - smoothstep(0.0, 0.035, min(min(f.x, 1.0-f.x)*1.6, min(f.y, 1.0-f.y)*0.8));
        float tone = h21(id) * 0.1;
        vec3 stone = vec3(0.022, 0.026, 0.036) * (1.0 + tone*6.0) + (vn(p*3.0)-0.5)*0.006;
        stone = mix(stone, vec3(0.006,0.007,0.01), joint*0.85);
        float wet = smoothstep(0.48, 0.62, fbm(p*0.12 + 3.1));             // puddles
        float aStone = mix(0.86, 0.38, wet);                                // lower alpha = more mirror shows through
        // lawn / meadow
        float gn = fbm(p*0.35); vec3 grass = mix(vec3(0.006,0.014,0.008), vec3(0.016,0.03,0.012), gn) * (0.85 + 0.3*h21(floor(p*9.0)));
        grass = mix(grass, vec3(0.03,0.05,0.04), smoothstep(-6.0, -40.0, -d) * 0.0);
        float edge = smoothstep(0.0, 0.35, d) * (1.0 - smoothstep(0.35, 0.6, d));    // kerb line
        vec3 c = mix(grass, stone, paved); c = mix(c, vec3(0.09,0.09,0.1), edge*0.6);
        float a = mix(1.0, aStone, paved);
        float fogF = smoothstep(60.0, 260.0, vDist); c = mix(c, uFog, fogF); a = mix(a, 1.0, fogF);
        gl_FragColor = vec4(c, a);
        #include <colorspace_fragment>
      }`,
  });
}

// ---------- water: dark, a little rippled, lets the mirrored world show through ----------
export function waterMaterial() {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, fog: false,
    uniforms: { uT: { value: 0 }, uWarm: { value: SKY.warm }, uHor: { value: SKY.hor } },
    vertexShader: `varying vec3 vW; void main(){ vec4 w = modelMatrix*vec4(position,1.); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }`,
    fragmentShader: NOISE + `
      uniform float uT; uniform vec3 uWarm, uHor; varying vec3 vW;
      void main(){
        vec2 p = vW.xz;
        float r1 = vn(p*2.2 + vec2(uT*0.35, uT*0.2)), r2 = vn(p*4.7 - vec2(uT*0.25, -uT*0.4));
        float rip = r1*0.6 + r2*0.4;
        vec3 V = normalize(cameraPosition - vW); float fres = pow(1.0 - max(V.y, 0.0), 3.0);
        vec3 c = mix(vec3(0.01,0.03,0.06), uHor*0.35, fres*0.6);
        c += uWarm * smoothstep(0.72, 0.9, rip) * 0.10;
        gl_FragColor = vec4(c, 0.22 + fres*0.25 + rip*0.06);
        #include <colorspace_fragment>
      }`,
  });
}

// environment map from a tiny dusk scene (sky + a few warm light strips) -> reflections in glass, white shell, metal
export function makeEnvironment(renderer) {
  const s = new THREE.Scene();
  s.add(new THREE.Mesh(new THREE.SphereGeometry(50, 48, 24), skyMaterial({ stars: 0 })));
  const strip = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffb46a).multiplyScalar(0.7), side: THREE.DoubleSide });
  [[0, 4, -20, 40, 1.2], [-25, 6, 0, 1.2, 30], [25, 3, 0, 1.2, 30], [0, 8, 22, 30, 0.8]].forEach(([x, y, z, w, d]) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), strip); m.position.set(x, y, z); m.lookAt(0, y, 0); if (w < 2) m.rotation.y += 0; s.add(m); });
  const floorM = new THREE.Mesh(new THREE.CircleGeometry(48, 32), new THREE.MeshBasicMaterial({ color: 0x12161e })); floorM.rotation.x = -Math.PI / 2; floorM.position.y = -1; s.add(floorM);
  const pm = new THREE.PMREMGenerator(renderer); const rt = pm.fromScene(s, 0.02); pm.dispose();
  return rt.texture;
}

// ---------- bloom (Smooth quality only) ----------
export async function makeComposer(renderer, scene, camera) {
  const [{ EffectComposer }, { RenderPass }, { UnrealBloomPass }, { OutputPass }] = await Promise.all([
    import('three/addons/postprocessing/EffectComposer.js'), import('three/addons/postprocessing/RenderPass.js'),
    import('three/addons/postprocessing/UnrealBloomPass.js'), import('three/addons/postprocessing/OutputPass.js')]);
  const size = renderer.getDrawingBufferSize(new THREE.Vector2());
  const rt = new THREE.WebGLRenderTarget(size.x, size.y, { type: THREE.HalfFloatType, samples: 4 });
  const comp = new EffectComposer(renderer, rt);
  comp.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(size.x / 2, size.y / 2), 0.55, 0.55, 0.92); comp.addPass(bloom);
  comp.addPass(new OutputPass());
  comp.bloom = bloom;
  return comp;
}
