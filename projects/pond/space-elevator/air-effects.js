import * as T from './three.mjs';
import { SONIC, SUBSONIC, smooth } from './flight.mjs?v=20261229c';

// Particle seeds are immutable. Position comes from distance and physical time,
// so a paused frame, a direct chapter jump and normal playback agree.
export function seeds(count, seed) {
  const geo = new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(1, 1));
  const rand = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  geo.setAttribute('seed', new T.InstancedBufferAttribute(Float32Array.from({ length: count * 4 }, rand), 4));
  geo.instanceCount = count;
  return geo;
}
export function effect(parent, name, geometry, values, vs, fs, order, additive = false, opaque = false) {
  const material = new T.ShaderMaterial({
    uniforms: values,
    transparent: !opaque,
    depthWrite: opaque,
    side: T.DoubleSide,
    blending: additive ? T.AdditiveBlending : T.NormalBlending,
    toneMapped: false,
    vertexShader: `
      #include <common>
      #include <logdepthbuf_pars_vertex>
      ${vs}
      #include <logdepthbuf_vertex>
    }`,
    fragmentShader: `
      #include <common>
      #include <logdepthbuf_pars_fragment>
      ${fs}
      #include <logdepthbuf_fragment>
    }`,
  });
  material.forceSinglePass = true;
  const mesh = new T.Mesh(geometry, material);
  mesh.name = name;
  mesh.frustumCulled = false;
  mesh.renderOrder = order;
  parent.add(mesh);
  return mesh;
}

const haze = `
  uniform highp sampler3D noiseMap;
  float fbm(vec3 p) {
    return .51*textureLod(noiseMap,p,0.).r+.28*textureLod(noiseMap,2.14*p,0.).r
          +.14*textureLod(noiseMap,4.51*p,0.).r+.07*textureLod(noiseMap,9.57*p,0.).r;
  }
`;

export function airEffects(root, texture) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const u = {
    time: { value: 0 },
    boom: { value: 0 },
    dir: { value: 1 },
    level: { value: 0 },
    travel: { value: 0 },
    height: { value: 0 },
    mach: { value: 0 },
    noiseMap: { value: texture },
  };
  // The condensation skirt is attached to the shoulders. Its angle closes
  // as the cabin accelerates. The detached pressure front expands independently.
  const cone = effect(
    root,
    'Transonic condensation',
    new T.CylinderGeometry(1, 1, 1, 112, 42, true),
    u,
    `
    uniform float time, dir, mach, boom;
    varying vec3 pt;
    varying float t, facing;
    void main() {
      t=1.-uv.y;
      float a=uv.x*6.283185;
      float ripple=sin(a*6.+time*9.+t*17.)+.48*sin(17.*a-11.*t-time*7.);
      float r=mix(15.5,60.,pow(t,.74)) + ripple*(.6+t*1.22);
      pt=vec3(position.x*r,dir*(5.3-t*(13.+36.*sqrt(max(.002,mach*mach-1.))) + ripple),position.z*r*.93);
      vec4 v=modelViewMatrix*vec4(pt,1.);
      facing=abs(dot(normalize(normalMatrix*vec3(position.x,.69*dir,position.z)),normalize(v.xyz)));
      gl_Position=projectionMatrix*v;`,
    `
    ${haze}
    uniform float time, boom, dir;
    varying vec3 pt;
    varying float t, facing;
    void main() {
      float m=fbm(pt*.006+vec3(0.,dir*time*.24,0.));
      float layer=smoothstep(.0,.125,t)*(1.-smoothstep(.39,1.,t+.46*(.5-m)));
      float lip=exp(-abs(t-.19-.085*(m-.48))*19.);
      float life=smoothstep(-.65,-.02,boom)*(1.-smoothstep(.38,1.43,boom));
      float alpha=(.70*layer*smoothstep(.19,.77,m)+.26*lip)*life;
      vec3 mist=mix(vec3(.42,.66,.86),vec3(1.37,1.52,1.70),m*1.16);
      gl_FragColor=vec4(mist,alpha*(1.-.35*facing));`,
    7
  );

  const wave = effect(
    root,
    'Sonic pressure front',
    new T.RingGeometry(0.01, 1, 144, 24),
    u,
    `
    uniform float boom, dir;
    varying vec3 pt;
    varying float w;
    void main(){
      w=length(position.xy);
      float e=max(0.,boom+.08);
      float r=17.+e*119.;
      pt=vec3(position.x*r,dir*(3.-e*e*46.-9.*w*w),position.y*r);
      gl_Position=projectionMatrix*modelViewMatrix*vec4(pt,1.);`,
    `
    ${haze}
    varying vec3 pt;
    varying float w;
    uniform float boom;
    void main() {
      float n=fbm(pt*.005);
      float r=w+(n-.5)*.031;
      float rim=exp(-abs(r-.951)*100.)+.42*exp(-abs(r-.739)*71.);
      float haze=smoothstep(.52,.93,r)*(1.-smoothstep(.91,.98,r));
      float life=smoothstep(-.17,.012,boom)*(1.-smoothstep(.25,1.12,boom));
      gl_FragColor=vec4(vec3(1.04,1.26,1.56),life*(.57*rim+.15*haze)*(.64+n));`,
    8,
    true
  );

  const lines = effect(
    root,
    'Slipstream',
    seeds(370, 497),
    u,
    `
    attribute vec4 seed;
    uniform float dir, travel, level;
    varying vec2 st;
    varying float opacity, lamp;
    void main() {
      float a=seed.x*6.283185;
      float r=28.+seed.y*92.;
      lamp=step(.82,seed.z);
      float ht=mod(420.*seed.w-travel,420.)-210.;
      vec3 p=vec3(r*cos(a), ht, r*sin(a));
      vec4 v=modelViewMatrix*vec4(p,1.);
      vec3 streak=mat3(modelViewMatrix)*vec3(0.,dir,0.);
      vec2 normal=normalize(vec2(streak.y,-streak.x)+vec2(.0001));
      v.xy+=normal*(.08+.28*seed.z)*position.x;
      v.xyz+=streak*(3.+level*(8.+seed.z*24.))*position.y;
      st=uv;
      opacity=level*(.11+.48*seed.z)*smoothstep(12.,46.,-v.z);
      gl_Position=projectionMatrix*v;`,
    `
    varying vec2 st;
    varying float opacity, lamp;
    void main() {
      float w=(1.-abs(st.x*2.-1.))*sin(3.14159*st.y);
      gl_FragColor=vec4(mix(vec3(.53,.77,1.18),vec3(1.34,.88,.23),lamp),opacity*w);`,
    6,
    true
  );

  // Near-field condensation folds back into a toroidal cloud lip. The longer
  // wake is clipped to the layers of air the vehicle just crossed.
  const vapor = effect(
    root,
    'Entrained cloud and rolling wake',
    seeds(580, 3743),
    u,
    `
    attribute vec4 seed;
    varying vec2 st;
    varying vec3 coord;
    varying float weight, lit;
    uniform float time, dir, height, travel;
    void main() {
      float a=6.283185*seed.x;
      float lane=seed.z>.59?1.:0.;
      float d=mod(430.*seed.y+dir*travel,430.);
      float age=d/430.;
      float rho=21.+seed.w*14.+d*(.115+.058*seed.z);
      float y=-dir*d+seed.w*12.;
      float size=14.+seed.z*18.+.21*d;
      float strength=smoothstep(2450.,3300.,height+y)*(1.-smoothstep(5600.,6550.,height+y));
      if (dir>0.) {
        // A fraction of the water is pulled above the local cloud top.
        float trail=smoothstep(5550.,6200.,height)*(1.-smoothstep(6750.,10900.,height));
        float phase=mod(420.*seed.y+travel,420.);
        a+=phase*.012+.37*sin(seed.z*11.);
        y=-phase;
        rho=mix(rho,19.+10.*seed.z+phase*.04,trail);
        size=mix(size,10.+seed.z*15.+.092*phase,trail);
        strength=max(strength,trail*smoothstep(12.,77.,phase));
      }
      if(lane>.5){
        // A ring expands across the cloud top. Its centre remains tied to
        // the cable in world space, independent of the selected camera.
        float top=dir>0.?6030.:3030.;
        float elapsed=dir*(height-top)/(dir>0.?690.:325.);
        float roll=seed.y*6.283185+elapsed*2.41;
        rho=40.+max(0.,elapsed)*(137.+47.*seed.z)+cos(roll)*(16.+max(0.,elapsed)*34.);
        size=(37.+67.*seed.w)*(1.+.71*max(0.,elapsed));
        y=top-height+sin(roll)*size*.34+dir*max(0.,elapsed)*66.;
        strength=smoothstep(-.42,.03,elapsed)*(1.-smoothstep(2.55,6.,elapsed));
        a+=elapsed*.068;
      }
      vec3 p=vec3(cos(a)*rho,y,sin(a)*rho);
      vec4 v=modelViewMatrix*vec4(p,1.);
      float angle=seed.w*6.283185+.48*time;
      vec2 plane=mat2(cos(angle),sin(angle),-sin(angle),cos(angle))*position.xy;
      v.xy+=plane*size*vec2(1.,.86);
      st=uv*2.-1.;
      coord=vec3(plane*.12+seed.xy,seed.z+time*.035);
      float fade=smoothstep(.27,1.45,-v.z/size);
      lit=.46+.116*sin(a+.64)+.14*seed.w+.05*cos(12.*a);
      weight=fade*strength*mix(.50,.88,lane)*mix(1.-smoothstep(.64,1.,age),1.,lane);
      gl_Position=projectionMatrix*v;`,
    `
    ${haze}
    varying vec2 st;
    varying vec3 coord;
    varying float weight, lit;
    void main(){
      if(weight<.004 || dot(st,st)>1.) discard;
      float noise=fbm(coord);
      float density=clamp((noise-.27)*2.28,0.,1.);
      float edge=1.-smoothstep(.0,1.,dot(st,st)+.44*(.5-noise));
      vec3 c=mix(vec3(.135,.193,.264),vec3(.87,.92,1.02),clamp(lit+.68*(noise-.55),.0,1.));
      gl_FragColor=vec4(c,weight*edge*density);`,
    6
  );

  return (f) => {
    const dt = f.down ? f.t - SUBSONIC : f.t - SONIC;
    u.dir.value = f.down ? -1 : 1;
    u.height.value = f.alt;
    u.time.value = f.t;
    u.boom.value = dt;
    u.travel.value = f.h % 18060; // common multiple of both particle periods
    u.mach.value = f.mach || 0;
    u.level.value =
      smooth(12, f.down ? 290 : 205, Math.abs(f.v)) *
      (1 - smooth(1400, 16400, f.h)) *
      (reduced.matches ? 0.12 : 1);
    cone.visible = dt > -0.65 && dt < 1.43;
    wave.visible = dt > -0.17 && dt < 1.12;
    lines.visible = u.level.value > 0.01;
    vapor.visible = f.alt > 800 && f.alt < 12400;
  };
}
