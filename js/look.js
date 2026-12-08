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
export const SKY = { zen: new THREE.Color(0x050a20), mid: new THREE.Color(0x18225a), hor: new THREE.Color(0x56558e), warm: new THREE.Color(0xe8905c), sunDir: new THREE.Vector3(-0.95, 0.0, -0.3).normalize() };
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
        vec3 cc = mix(vec3(0.10,0.11,0.22), mix(vec3(0.34,0.27,0.40), uWarm*0.8, glow), 0.6 + 0.4*s);
        c = mix(c, cc, cl * 0.45 * smoothstep(0.02, 0.15, y) * (1.0 - smoothstep(0.55, 0.95, y)));
        // stars
        if (uStars > 0.0) { vec3 q = d*260.0; float st = h21(floor(q.xz + q.y*7.0)); c += vec3(0.9,0.95,1.0) * step(0.9982, st) * smoothstep(0.35, 0.75, y) * (1.0 - cl) * uStars * 0.6; }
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
    uniforms: { uP: { value: P }, uFog: { value: new THREE.Color(0x26324a) }, uT: { value: 0 }, uRefl: { value: 0.80 }, uHole: { value: new THREE.Vector4(0, 0, 0, 0) } },   // v0.9.4 draft: uHole (x,z centre, x,z half axes): the yard pool story digs below ground; off when z = 0
    vertexShader: `varying vec3 vW; varying float vDist; void main(){ vec4 w = modelMatrix*vec4(position,1.); vW = w.xyz; vec4 mv = viewMatrix*w; vDist = -mv.z; gl_Position = projectionMatrix*mv; }`,
    fragmentShader: NOISE + `
      uniform vec4 uP[6]; uniform vec4 uHole; uniform vec3 uFog; uniform float uT, uRefl; varying vec3 vW; varying float vDist;
      float sdRR(vec2 p, vec2 b, float r){ vec2 q = abs(p)-b+r; return length(max(q,0.)) + min(max(q.x,q.y),0.) - r; }
      void main(){
        vec2 p = vW.xz;
        if (uHole.z > 0.0 && length((p - uHole.xy) / uHole.zw) < 1.0) discard;
        float d = 1e5; for (int i=0;i<6;i++){ d = min(d, sdRR(p - uP[i].xy, uP[i].zw, 3.0)); }
        float paved = 1.0 - smoothstep(-0.05, 0.05, d);
        // v0.6: pale limestone pavers 1.2 x 0.6 m, running bond, anti-aliased joints (no shimmer far away)
        vec2 s = p / vec2(1.2, 0.6); s.x += 0.5*mod(floor(s.y), 2.0); vec2 f = fract(s), id = floor(s);
        vec2 e2 = min(f, 1.0 - f) * vec2(1.2, 0.6);                        // metres to the slab edge
        float ed = min(e2.x, e2.y);
        float fw = max(fwidth(p.x), fwidth(p.y));
        float jw = 0.006;
        float joint = 1.0 - smoothstep(jw - fw*0.5, jw + fw*1.0, ed);
        joint *= 1.0 - smoothstep(0.02, 0.09, fw);                         // fade joints out where they would alias
        float tone = h21(id);
        vec3 alb = mix(vec3(0.50,0.46,0.40), vec3(0.62,0.57,0.50), tone) * (0.94 + 0.12*vn(p*2.3)) * (0.97 + 0.06*vn(p*11.0));
        float bev = smoothstep(0.0, 0.05, ed);                             // slight edge bevel catches less light
        // asphalt for the car park and the drive
        bool asph = (p.y > 15.6) || (p.x > 19.5 && p.y < -21.0);
        vec3 aAlb = vec3(0.085,0.088,0.095) * (0.85 + 0.3*vn(p*6.0)) * (0.92 + 0.16*h21(floor(p*40.0)));
        // baked dusk light: cool sky fill + warm pools from the lobby, the arch and the basin LEDs
        vec3 amb = vec3(0.030,0.034,0.052);
        vec3 warmC = vec3(1.0,0.62,0.32);
        float fz = p.y - 4.8;
        float spill = (fz > -0.5 ? exp(-max(fz,0.0)/4.2) : 0.0) * (1.0 - smoothstep(9.0, 11.5, abs(p.x)));
        float archP = exp(-length(vec2(p.x*0.75, max(fz,0.0)))/3.2) * step(-0.5, fz);
        vec2 bq = vec2(abs(p.x) - 6.25, p.y - 9.4); vec2 bd = abs(bq) - vec2(3.5, 2.65); float db = length(max(bd,0.0)) + min(max(bd.x,bd.y),0.0);
        float basin = exp(-max(db,0.0)/0.55) * step(0.0, db);
        float lamps = 0.0;
        vec2 L[6]; L[0]=vec2(-3.6,19.0); L[1]=vec2(3.6,19.0); L[2]=vec2(-3.6,31.0); L[3]=vec2(3.6,31.0); L[4]=vec2(-19.0,28.0); L[5]=vec2(19.0,28.0);
        for (int i=0;i<6;i++){ vec2 q = p - L[i]; lamps += exp(-dot(q,q)/7.0); }
        vec3 light = amb + warmC*(spill*0.26 + archP*0.32 + basin*0.6 + lamps*0.3);
        // contact shade at the foot of the facade and around the basins
        float ao = 1.0;
        if (fz > 0.0 && abs(p.x) < 10.8) ao *= mix(0.55, 1.0, smoothstep(0.0, 1.1, fz));
        ao *= mix(0.7, 1.0, smoothstep(0.0, 0.35, db));
        vec3 stone = alb * light * ao * mix(0.8, 1.0, bev);
        stone = mix(stone, stone*0.35, joint);
        vec3 asphalt = aAlb * light * ao;
        vec3 pav = asph ? asphalt : stone;
        // v0.6.1 courtyard: dark granite 0.6 m pavers, planting beds beside the pool, warm light from the glass wings
        float ax = abs(p.x);
        bool court = ax < 9.2 && p.y < -9.8 && p.y > -38.2;
        float bed = 0.0;
        if (court) {
          vec2 cs = p / 0.6; vec2 cf = fract(cs), cid = floor(cs);
          vec2 ce2 = min(cf, 1.0 - cf) * 0.6; float ced = min(ce2.x, ce2.y);
          float cj = 1.0 - smoothstep(0.005 - fw*0.5, 0.005 + fw, ced); cj *= 1.0 - smoothstep(0.02, 0.09, fw);
          vec3 cAlb = mix(vec3(0.20,0.20,0.21), vec3(0.29,0.28,0.27), h21(cid)) * (0.9 + 0.2*vn(p*5.0)) * (0.96 + 0.08*vn(p*17.0));
          bed = step(2.62, ax) * step(ax, 3.68) * step(-33.4, p.y) * step(p.y, -14.6);
          if (p.x > 0.0 && p.y > -27.2 && p.y < -21.8) bed = 0.0;              // keep the Abundia stand free
          float wing = exp(-max(9.0 - ax, 0.0)/2.0);
          float lob = exp(-max(-10.0 - p.y, 0.0)/2.4);
          float dpool = max(ax - 2.45, 0.0) + max(max(-34.25 - p.y, p.y + 13.75), 0.0);
          float poolG = exp(-dpool/0.8);
          vec3 cl = amb*1.3 + warmC*(wing*0.55 + lob*0.45) + vec3(0.55,0.75,1.0)*poolG*0.14;
          float cao = mix(0.6, 1.0, smoothstep(0.0, 0.5, dpool)) * mix(0.65, 1.0, smoothstep(0.0, 0.9, 9.0 - ax));
          vec3 cst = cAlb * cl * cao; cst = mix(cst, cst*0.35, cj);
          vec3 cover = mix(vec3(0.10,0.17,0.06), vec3(0.16,0.24,0.08), fbm(p*2.6)) * (0.7 + 0.5*vn(p*14.0));
          vec3 bedC = cover * (amb*1.6 + warmC*(wing*0.45 + poolG*0.25 + lob*0.3)) * cao;
          pav = mix(cst, bedC, bed);
        }
        float wet = smoothstep(0.48, 0.62, fbm(p*0.12 + 3.1));             // puddles
        float aStone = mix(0.86, 0.38, wet);                                // lower alpha = more mirror shows through
        if (!asph) aStone = mix(0.9, 0.62, wet);                            // polished stone: soft, not a mirror
        if (court) aStone = mix(mix(0.93, 0.78, wet), 1.0, bed);
        aStone = 1.0 - uRefl * (1.0 - aStone);                              // uRefl 0.80 = ~20% less reflectivity (v0.4.8)
        // lawn / meadow
        float gn = fbm(p*0.35); vec3 grass = mix(vec3(0.006,0.014,0.008), vec3(0.016,0.03,0.012), gn) * (0.85 + 0.3*h21(floor(p*9.0)));
        float edge = smoothstep(0.0, 0.35, d) * (1.0 - smoothstep(0.35, 0.6, d));    // kerb line
        vec3 c = mix(grass, pav, paved); c = mix(c, vec3(0.09,0.09,0.1), edge*0.6);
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
    uniforms: {
      uT: { value: 0 }, uWarm: { value: SKY.warm }, uHor: { value: SKY.hor },
      uRip: { value: [new THREE.Vector4(-6.25, 9.4, 0.55, 0), new THREE.Vector4(6.25, 9.4, 0.55, 0)] },
    },
    vertexShader: `varying vec3 vW; void main(){ vec4 w = modelMatrix*vec4(position,1.); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }`,
    fragmentShader: NOISE + `
      uniform float uT; uniform vec3 uWarm, uHor; uniform vec4 uRip[2]; varying vec3 vW;
      float hgt(vec2 p){
        float h = vn(p*2.2 + vec2(uT*0.35, uT*0.2))*0.6 + vn(p*4.7 - vec2(uT*0.25, -uT*0.4))*0.4;
        for (int i = 0; i < 2; i++) { float d = length(p - uRip[i].xy); h += uRip[i].z * sin(d * 16.0 - uT * 6.0) * exp(-d * 1.05) * 0.5; }
        return h;
      }
      void main(){
        // v0.6.1: proper water: normals from the ripple height, sky reflection with fresnel, warm glints, deep teal body
        vec2 p = vW.xz; float e = 0.06;
        float h0 = hgt(p), hx = hgt(p + vec2(e, 0.0)), hz = hgt(p + vec2(0.0, e));
        vec3 n = normalize(vec3(-(hx - h0) * 0.9, 1.0, -(hz - h0) * 0.9));
        vec3 V = normalize(cameraPosition - vW);
        vec3 R = reflect(-V, n);
        float fres = 0.03 + 0.97 * pow(1.0 - max(dot(n, V), 0.0), 5.0);
        vec3 skyR = mix(uHor * 0.45, vec3(0.02,0.03,0.08), smoothstep(0.0, 0.6, R.y));
        float glintL = pow(max(dot(R, normalize(vec3(0.0, 0.25, 1.0))), 0.0), 90.0) + pow(max(dot(R, normalize(vec3(0.0, 0.3, -1.0))), 0.0), 90.0);
        vec3 deep = vec3(0.004, 0.02, 0.028);
        vec3 c = mix(deep, skyR, fres) + uWarm * glintL * 0.9;
        float fRip = 0.0;
        for (int i = 0; i < 2; i++) { float d = length(p - uRip[i].xy); fRip += uRip[i].z * sin(d * 16.0 - uT * 6.0) * exp(-d * 1.05); }
        c += uWarm * max(fRip, 0.0) * 0.25;
        gl_FragColor = vec4(c, clamp(0.42 + fres * 0.45 + abs(fRip) * 0.1, 0.0, 0.92));
        #include <colorspace_fragment>
      }`,
  });
}

// soft droplet sprite for the entrance fountains
function dropTex() {
  const c = document.createElement('canvas'); c.width = 64; c.height = 64;
  const x = c.getContext('2d');
  const g = x.createRadialGradient(32, 28, 2, 32, 32, 30);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.18, 'rgba(240,250,255,0.75)'); g.addColorStop(0.45, 'rgba(210,235,255,0.18)'); g.addColorStop(1, 'rgba(180,210,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

// shader-driven fountain jets (ring arcing to the centre + a central plume). Two mirrored basins.
export function fountainMaterial() {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false,
    uniforms: {
      uT: { value: 0 }, uMap: { value: dropTex() }, uFast: { value: 0 },
      uCol0: { value: new THREE.Color(0xffe566) }, uCol1: { value: new THREE.Color(0x5aa8ff) },
    },
    vertexShader: `
      uniform float uT, uFast; uniform vec3 uCol0, uCol1;
      attribute float aJet; attribute float aOff; attribute float aSide;
      varying float vFade; varying vec3 vCol;
      void main(){
        float t = fract(uT * 0.58 + aOff);
        vec3 loc;
        if (aJet < 0.0) {
          float ang = aOff * 43.982;
          float spr = 0.2 * t * t;
          loc = vec3(cos(ang) * spr, 4.0 * 2.5 * t * (1.0 - t) + 0.04, sin(ang) * spr);
        } else {
          float a = (aJet + 0.5) / 12.0 * 6.2831853;
          vec3 s = vec3(cos(a) * 1.95, 0.05, sin(a) * 1.38);
          vec3 e = vec3(cos(a) * 0.12, 0.04, sin(a) * 0.10);
          loc = mix(s, e, t);
          loc.y = 4.0 * 1.85 * t * (1.0 - t) + 0.05;
        }
        vec3 wpos = vec3(aSide * 6.25 + loc.x * aSide, loc.y, 9.4 + loc.z);
        vec4 mv = viewMatrix * vec4(wpos, 1.0);
        gl_Position = projectionMatrix * mv;
        float dist = max(0.6, -mv.z);
        float puff = (t > 0.82) ? 1.35 : 1.0;
        float keep = (uFast > 0.5 && aOff > 0.52 && aJet >= 0.0) ? 0.0 : 1.0;
        gl_PointSize = clamp(210.0 / dist, 2.5, 11.0) * puff * (aJet < 0.0 ? 1.1 : 1.0) * (uFast > 0.5 ? 0.85 : 1.0) * keep;
        vFade = smoothstep(0.0, 0.08, t) * smoothstep(1.0, 0.86, t);
        vCol = mix((aSide < 0.0) ? uCol0 : uCol1, vec3(1.0), 0.18 + 0.3 * step(0.8, fract(aOff * 7.31)));
      }`,
    fragmentShader: `
      uniform sampler2D uMap; varying float vFade; varying vec3 vCol;
      void main(){
        vec4 s = texture2D(uMap, gl_PointCoord);
        if (s.a < 0.04) discard;
        gl_FragColor = vec4(vCol * s.rgb * 0.9, s.a * vFade * 0.42);
        #include <colorspace_fragment>
      }`,
  });
}

// modest courtyard bubblers (low jets + a tight plume). aId selects which of 5 colour slots.
export function bubblerMaterial() {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false,
    uniforms: {
      uT: { value: 0 }, uMap: { value: dropTex() }, uFast: { value: 0 },
      uCols: { value: [new THREE.Color(0xff5a5a), new THREE.Color(0x54e07a), new THREE.Color(0x5aa8ff), new THREE.Color(0xffe566), new THREE.Color(0xc070ff)] },
    },
    vertexShader: `
      uniform float uT, uFast; uniform vec3 uCols[5];
      attribute float aId; attribute float aOff; attribute float aKind; attribute float aX; attribute float aZ;
      varying float vFade; varying vec3 vCol;
      void main(){
        float t = fract(uT * 0.72 + aOff);
        vec3 loc;
        if (aKind < 0.5) {
          float ang = aOff * 37.699;
          float spr = 0.07 * t * t;
          loc = vec3(cos(ang) * spr, 4.0 * 0.46 * t * (1.0 - t) + 0.02, sin(ang) * spr);
        } else {
          float a = aKind * 6.2831853;
          vec3 s = vec3(cos(a) * 0.06, 0.02, sin(a) * 0.06);
          loc = mix(s, vec3(0.0, 0.02, 0.0), t);
          loc.y = 4.0 * 0.38 * t * (1.0 - t) + 0.02;
        }
        vec3 wpos = vec3(aX + loc.x, loc.y, aZ + loc.z);
        vec4 mv = viewMatrix * vec4(wpos, 1.0);
        gl_Position = projectionMatrix * mv;
        float dist = max(0.5, -mv.z);
        int i = int(aId + 0.1);
        vCol = mix(uCols[i], vec3(1.0), 0.2 + 0.3 * step(0.75, fract(aOff * 5.17)));
        float keep = (uFast > 0.5 && aOff > 0.48) ? 0.0 : 1.0;
        gl_PointSize = clamp(160.0 / dist, 2.2, 7.5) * (uFast > 0.5 ? 0.8 : 1.0) * keep;
        vFade = smoothstep(0.0, 0.1, t) * smoothstep(1.0, 0.82, t);
      }`,
    fragmentShader: `
      uniform sampler2D uMap; varying float vFade; varying vec3 vCol;
      void main(){
        vec4 s = texture2D(uMap, gl_PointCoord);
        if (s.a < 0.04) discard;
        gl_FragColor = vec4(vCol * s.rgb * 1.1, s.a * vFade * 0.62);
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
  [[0, 1.5, 30, 26, 2.2], [0, 1.2, -30, 26, 1.6]].forEach(([x, y, z, w, d]) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffc490).multiplyScalar(0.45), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, y, 0); s.add(m); });
  const floorM = new THREE.Mesh(new THREE.CircleGeometry(48, 32), new THREE.MeshBasicMaterial({ color: 0x2a221c })); floorM.rotation.x = -Math.PI / 2; floorM.position.y = -1; s.add(floorM);
  const pm = new THREE.PMREMGenerator(renderer); const rt = pm.fromScene(s, 0.02); pm.dispose();
  return rt.texture;
}

// ---------- bloom (Smooth quality only) ----------
export async function makeComposer(renderer, scene, camera, o = {}) {
  const [{ EffectComposer }, { RenderPass }, { UnrealBloomPass }, { OutputPass }] = await Promise.all([
    import('three/addons/postprocessing/EffectComposer.js'), import('three/addons/postprocessing/RenderPass.js'),
    import('three/addons/postprocessing/UnrealBloomPass.js'), import('three/addons/postprocessing/OutputPass.js')]);
  const size = renderer.getDrawingBufferSize(new THREE.Vector2());
  const rt = new THREE.WebGLRenderTarget(size.x, size.y, { type: THREE.HalfFloatType, samples: o.samples ?? 4 });
  const comp = new EffectComposer(renderer, rt);
  comp.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(size.x / 2, size.y / 2), 0.55, 0.16, 1.1); comp.addPass(bloom);
  comp.addPass(new OutputPass());
  // v0.6.1: tight glow hugging the LEDs: weight the sharp mips, almost nothing in the wide ones (no veil / haze)
  bloom.radius = 0; bloom.compositeMaterial.uniforms.bloomRadius.value = 0;
  bloom.compositeMaterial.uniforms.bloomFactors.value = [1.0, 0.6, 0.22, 0.05, 0.0];
  comp.bloom = bloom;
  return comp;
}

// ---------- v0.6 small procedural textures (no downloads) ----------
const cnv = (w, h = w) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
let _seed = 1234; const rnd = () => ((_seed = (_seed * 16807) % 2147483647) / 2147483647);
function noiseLayer(x, w, h, cell, alpha, dark = true) {
  for (let yy = 0; yy < h; yy += cell) for (let xx = 0; xx < w; xx += cell) { const v = rnd(); x.fillStyle = dark ? `rgba(60,50,40,${v * alpha})` : `rgba(255,250,240,${v * alpha})`; x.fillRect(xx, yy, cell, cell); }
}
// polished limestone floor: 2 x 2 large tiles, soft clouds and faint veins, crisp joints
export function stoneTileTex(size = 512) {
  _seed = 77; const [c, x] = cnv(size); const t = size / 2;
  for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) {
    const tone = 228 + Math.floor(rnd() * 14); x.fillStyle = `rgb(${tone},${tone - 6},${tone - 16})`; x.fillRect(i * t, j * t, t, t);
    for (let k = 0; k < 26; k++) { const g = x.createRadialGradient(i * t + rnd() * t, j * t + rnd() * t, 0, i * t + rnd() * t, j * t + rnd() * t, 20 + rnd() * 70); const a = 0.04 + rnd() * 0.05; g.addColorStop(0, rnd() < 0.5 ? `rgba(200,186,160,${a})` : `rgba(255,252,244,${a})`); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(i * t, j * t, t, t); }
    x.strokeStyle = 'rgba(150,135,112,0.16)'; x.lineWidth = 1.2;
    for (let v = 0; v < 3; v++) { x.beginPath(); let px = i * t + rnd() * t, py = j * t; x.moveTo(px, py); for (let s2 = 0; s2 < 12; s2++) { px += (rnd() - 0.5) * 30; py += t / 12; x.lineTo(px, py); } x.stroke(); }
  }
  x.save(); x.globalAlpha = 1; noiseLayer(x, size, size, 2, 0.05); noiseLayer(x, size, size, 3, 0.04, false); x.restore();
  x.fillStyle = 'rgba(90,80,66,0.55)'; for (let k = 0; k <= 2; k++) { x.fillRect(k * t - 1, 0, 2, size); x.fillRect(0, k * t - 1, size, 2); }
  return c;
}
// fine oak for counters
export function oakTex(size = 256) {
  _seed = 9; const [c, x] = cnv(size); x.fillStyle = '#c99d68'; x.fillRect(0, 0, size, size);
  for (let i = 0; i < 90; i++) { const y = rnd() * size, a = 0.04 + rnd() * 0.1; x.strokeStyle = rnd() < 0.5 ? `rgba(110,70,35,${a})` : `rgba(235,200,150,${a})`; x.lineWidth = 0.6 + rnd() * 1.6; x.beginPath(); x.moveTo(0, y); for (let s2 = 1; s2 <= 8; s2++) x.lineTo(s2 * size / 8, y + Math.sin(s2 * 0.9 + i) * 2.5); x.stroke(); }
  noiseLayer(x, size, size, 2, 0.04);
  return c;
}
// clipped boxwood: dense small leaves
export function boxwoodTex(size = 256) {
  _seed = 31; const [c, x] = cnv(size); x.fillStyle = '#2f5a2c'; x.fillRect(0, 0, size, size);
  for (let i = 0; i < 2600; i++) { const px = rnd() * size, py = rnd() * size, r = 1.5 + rnd() * 3.2, l = 30 + rnd() * 40; x.fillStyle = `hsl(${95 + rnd() * 30},${38 + rnd() * 20}%,${l * 0.6}%)`; x.beginPath(); x.ellipse(px, py, r, r * 0.55, rnd() * 3.14, 0, 6.283); x.fill(); }
  return c;
}
// soft contact shadow (AO blob)
export function blobTex(size = 128) {
  const [c, x] = cnv(size); const g = x.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, 'rgba(0,0,0,0.8)'); g.addColorStop(0.5, 'rgba(0,0,0,0.45)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, size, size); return c;
}

// ---------- v0.6.2 room textures (procedural, no downloads) ----------
// wide oak floor planks: staggered boards, grain, soft tone variation, fine dark seams
export function plankTex(size = 512) {
  _seed = 21; const [c, x] = cnv(size); const rows = 8, bh = size / rows;
  for (let r = 0; r < rows; r++) {
    let px = -rnd() * size * 0.5;
    while (px < size) {
      const len = size * (0.45 + rnd() * 0.5), tone = rnd();
      const R = 196 + tone * 26, G = 152 + tone * 22, B = 102 + tone * 16;
      x.fillStyle = `rgb(${R | 0},${G | 0},${B | 0})`; x.fillRect(px, r * bh, len, bh);
      for (let i = 0; i < 9; i++) { const y = r * bh + 2 + rnd() * (bh - 4), a = 0.04 + rnd() * 0.08; x.strokeStyle = rnd() < 0.6 ? `rgba(110,68,32,${a})` : `rgba(240,205,160,${a})`; x.lineWidth = 0.6 + rnd() * 1.4; x.beginPath(); x.moveTo(px, y); for (let s2 = 1; s2 <= 6; s2++) x.lineTo(px + s2 * len / 6, y + Math.sin(s2 + i * 1.7) * 1.6); x.stroke(); }
      x.fillStyle = 'rgba(70,44,22,0.55)'; x.fillRect(px, r * bh, 1.5, bh);
      px += len;
    }
    x.fillStyle = 'rgba(70,44,22,0.6)'; x.fillRect(0, r * bh, size, 1.5);
  }
  noiseLayer(x, size, size, 2, 0.035);
  return c;
}
// warm timber ceiling slats with dark shadow gaps
export function slatTex(size = 256) {
  _seed = 5; const [c, x] = cnv(size); x.fillStyle = '#2a1d12'; x.fillRect(0, 0, size, size);
  const n = 8, w = size / n;
  for (let i = 0; i < n; i++) { const t = rnd(); x.fillStyle = `rgb(${(206 + t * 22) | 0},${(160 + t * 18) | 0},${(108 + t * 14) | 0})`; x.fillRect(i * w + 2, 0, w - 4, size); for (let k = 0; k < 6; k++) { x.fillStyle = `rgba(120,76,36,${0.05 + rnd() * 0.07})`; x.fillRect(i * w + 2 + rnd() * (w - 6), 0, 1 + rnd() * 1.5, size); } }
  return c;
}
// polished warm concrete with saw-cut joints (workshop hall)
export function concreteTex(size = 512) {
  _seed = 41; const [c, x] = cnv(size); x.fillStyle = '#a49a8c'; x.fillRect(0, 0, size, size);
  for (let k = 0; k < 60; k++) { const g = x.createRadialGradient(rnd() * size, rnd() * size, 0, rnd() * size, rnd() * size, 30 + rnd() * 90); const a = 0.04 + rnd() * 0.06; g.addColorStop(0, rnd() < 0.5 ? `rgba(110,98,84,${a})` : `rgba(210,200,184,${a})`); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, size, size); }
  noiseLayer(x, size, size, 2, 0.06); noiseLayer(x, size, size, 1, 0.04, false);
  x.fillStyle = 'rgba(52,46,40,0.6)'; x.fillRect(0, 0, size, 2); x.fillRect(0, 0, 2, size);
  return c;
}
// dark hand-made brick (workshop walls)
export function brickTex(size = 512) {
  _seed = 63; const [c, x] = cnv(size); x.fillStyle = '#3b2f28'; x.fillRect(0, 0, size, size);
  const rows = 16, bh = size / rows, bw = size / 4;
  for (let r = 0; r < rows; r++) { const off = r % 2 ? bw / 2 : 0; for (let k = -1; k < 5; k++) { const t = rnd(); x.fillStyle = `rgb(${(122 + t * 40) | 0},${(66 + t * 22) | 0},${(46 + t * 14) | 0})`; x.fillRect(off + k * bw + 2, r * bh + 2, bw - 4, bh - 4); x.fillStyle = `rgba(30,18,12,${0.1 + rnd() * 0.2})`; x.fillRect(off + k * bw + 2, r * bh + bh - 5, bw - 4, 3); } }
  noiseLayer(x, size, size, 2, 0.08);
  return c;
}
// compacted gravel / hardstanding (yard)
export function gravelTex(size = 256) {
  _seed = 88; const [c, x] = cnv(size); x.fillStyle = '#6e665a'; x.fillRect(0, 0, size, size);
  for (let i = 0; i < 2200; i++) { const t = rnd(); x.fillStyle = `rgba(${(90 + t * 110) | 0},${(84 + t * 100) | 0},${(72 + t * 90) | 0},${0.35 + rnd() * 0.5})`; x.beginPath(); x.ellipse(rnd() * size, rnd() * size, 0.8 + rnd() * 2.2, 0.6 + rnd() * 1.6, rnd() * 3, 0, 6.283); x.fill(); }
  return c;
}
// downlight wall wash: a soft scalloped cone from the ceiling (additive)
export function washTex(w = 128, h = 256) {
  const [c, x] = cnv(w, h); const img = x.createImageData(w, h), d = img.data;
  for (let yy = 0; yy < h; yy++) { const t = yy / (h - 1); const spread = 0.18 + t * 0.55, fall = Math.pow(1 - t, 1.6) * Math.min(1, t * 14);
    for (let px = 0; px < w; px++) { const u = (px / (w - 1) - 0.5) / spread; const k = fall * Math.exp(-u * u * 3.2) * 0.85, i = (yy * w + px) * 4; d[i] = 255; d[i + 1] = 196; d[i + 2] = 128; d[i + 3] = k * 255; } }
  x.putImageData(img, 0, 0); return c;
}
// lit upper-floor interior seen through glass: warm ceiling band, pendant dots, desk/plant silhouettes
export function roomBackTex(w = 1024, h = 128) {
  _seed = 14; const [c, x] = cnv(w, h);
  const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#ffcf96'); g.addColorStop(0.18, '#e7a464'); g.addColorStop(0.6, '#8a5a34'); g.addColorStop(1, '#3a2616'); x.fillStyle = g; x.fillRect(0, 0, w, h);
  for (let px = 20; px < w; px += 46 + rnd() * 40) { const rg = x.createRadialGradient(px, 8, 0, px, 8, 26); rg.addColorStop(0, 'rgba(255,240,210,0.95)'); rg.addColorStop(1, 'rgba(255,200,140,0)'); x.fillStyle = rg; x.fillRect(px - 26, 0, 52, 40); }
  for (let px = 0; px < w; px += 30 + rnd() * 70) { const k = rnd(); x.fillStyle = 'rgba(40,24,14,0.75)';
    if (k < 0.45) { x.fillRect(px, h * 0.62, 34, 4); x.fillRect(px + 3, h * 0.62, 3, h * 0.38); x.fillRect(px + 28, h * 0.62, 3, h * 0.38); }
    else if (k < 0.7) { x.beginPath(); x.ellipse(px + 10, h * 0.6, 9, 14, 0, 0, 6.283); x.fill(); x.fillRect(px + 6, h * 0.7, 8, h * 0.3); }
    else { x.fillRect(px, h * 0.5, 4, h * 0.5); } }
  x.fillStyle = 'rgba(20,14,10,0.9)'; for (let px = 0; px < w; px += 256) x.fillRect(px, 0, 4, h);
  x.fillStyle = 'rgba(255,255,255,0.06)'; x.fillRect(0, 0, w, h * 0.12);
  return c;
}
// one additive atlas for every floor glow, light pool and wall wash = one material, one draw call
// regions (each a third of the width): 0 = lamp glow, 1 = soft interior light pool, 2 = ceiling-down wall wash
export function fxAtlasTex() {
  const W3 = 128, H = 256; const [c, x] = cnv(W3 * 3, H);
  const radial = (ox, a0, a1) => { x.save(); x.translate(ox + W3 / 2, H / 2); x.scale(1, 2); const g = x.createRadialGradient(0, 0, 1, 0, 0, W3 / 2 - 2); g.addColorStop(0, `rgba(255,190,110,${a0})`); g.addColorStop(0.5, `rgba(255,170,80,${a1})`); g.addColorStop(1, 'rgba(255,160,70,0)'); x.fillStyle = g; x.fillRect(-W3 / 2, -H / 4, W3, H / 2); x.restore(); };
  radial(0, 0.9, 0.28); radial(W3, 0.9 * 0.42, 0.28 * 0.42);
  const img = x.getImageData(W3 * 2, 0, W3, H), d = img.data;
  for (let yy = 0; yy < H; yy++) { const t = yy / (H - 1); const spread = 0.18 + t * 0.55, fall = Math.pow(1 - t, 1.6) * Math.min(1, t * 14);
    for (let px = 0; px < W3; px++) { const u = (px / (W3 - 1) - 0.5) / spread; const edge = Math.min(1, Math.min(px, W3 - 1 - px) / 6); const k = fall * Math.exp(-u * u * 3.2) * 0.85 * 0.55 * edge, i = (yy * W3 + px) * 4; d[i] = 255; d[i + 1] = 196; d[i + 2] = 128; d[i + 3] = k * 255; } }
  x.putImageData(img, W3 * 2, 0);
  return c;
}
