import * as T from './three.mjs';
import { H0, D, CW, clamp, smooth, mix } from './flight.mjs?v=20261229d';
import { Forge, group, place } from './ark/works.js';
import { rise, portal, mainPoint, mainStart, mainEnd, balancePoint, terminal } from './datum.js?v=20261229d';
export * from './datum.js?v=20261229d';
const S = [-1, 1];
export function anchorBlocks(ark, cw) {
  // Both the traction and locking assemblies sit above the maximum open SEV envelope.
  const m = new Forge('Drive platform');
  for (let sx of S)
    for (let sz of S) {
      let x = sx * 15.94,
        z = sz * 11.58;
      m.beam('steel', [x, 20.2, z], [x, 28.5, sz * 4.13], 1.65, 1.14);
      m.beam('slate', [x + sx * 1.58, 22.69, z], [sx * 28, 27.2, sz * 3.13], 1.27, 1.45);
      m.box('iron', x, 20.1, z, 4.34, 6.465, 4.258);
      m.box('shell', x, 20.73, z, 4.564, 4.41, 4.582);
      m.cylinder('carbon', x, 16.55, z, 1.765, 1.024, 16);
      m.cylinder('warning', x, 16.05, z, 1.331, 0.345, 16);
      m.cylinder('steel', x, 15.741, z, 1.014, 0.34, 16);
      for (let u of S) {
        m.cylinder('iron', x + u * 2.3, 20.2, z, 1.747, 0.78, 16, 1.747, 'metal', 0, Math.PI / 2);
        m.cylinder('pewter', x + u * 2.74, 20.2, z, 1.031, 0.21, 16, 1.031, 'metal', 0, Math.PI / 2);
        m.cylinder('honey', x + u * 2.906, 20.2, z, 0.44, 0.129, 12, 0.44, 'metal', 0, Math.PI / 2);
      }
      m.box('sky', x, 19.232, z + sz * 2.312, 3.111, 0.127, 0.09, 0, 0, 0, 'cyan');
      for (let j = 0; j < 7; j++) m.box('mid', x - 1.52 + j * 0.51, 21.42, z + sz * 2.321, 0.25, 1.82, 0.14);
      m.box('mid', x, 19.997, z + sz * 2.303, 4.31, 0.078, 0.072);
      m.box('steel', x, 19.227, z + sz * 2.3, 3.92, 0.242, 0.047);
      m.box('carbon', x, 22.8, z + sz * 2.31, 4.372, 0.115, 0.064);
      m.box('iron', x, 18.74, z + sz * 2.317, 4.272, 0.068, 0.113);
      for (let u of S)
        for (let i = 0; i < 9; i++) {
          m.cylinder(
            'slate',
            x + u * 2.026,
            18.941 + i * 0.431,
            z + sz * 2.292,
            0.046,
            0.052,
            6,
            0.046,
            'metal',
            Math.PI / 2
          );
        }
      for (let j = 0; j < 8; j++) {
        m.box('brass', x - 1.714 + j * 0.491, 17.695, z + sz * 2.156, 0.24, 0.49, 0.095, 0, 0, sz * 0.332);
      }
      for (let y of [16.184, 16.535, 16.764]) m.ring('pewter', x, y, z, 1.716, 1.788, 0.074, 36);
      m.ring('brass', x, 15.671, z, 0.73, 1.103, 0.112, 36);
    }
  const body = m.finish();
  for (let i = 0; i < 9; i++) {
    const { x, z, a } = portal(i, D);
    place(ark, body, 'Traction ' + (i + 1), x, -630, z, a);
  }
  const out = new Forge('Counterweight ferrule');
  out.cylinder('iron', 0, -819.25, 0, 15.8, 1.4, 36);
  for (let i = 0; i < 9; i++) {
    const [x, , z] = terminal(i);
    out.cylinder('slate', x, -820.77, z, 2.081, 2.45, 12);
    out.cylinder('brass', x, -822.184, z, 1.694, 0.411, 12);
    out.cylinder('steel', x, -824.02, z, 1.14, 3.721, 12);
  }
  cw.add(out.finish());
  const wheels = [],
    turns = [];
  // Two powered strands run through each guide. The upper jack has a coaxial,
  // counter-rotating traction pair. A smooth sleeve masks unresolved moving markings.
  const h = new Forge('Sheave housing');
  h.ring('iron', 0, 0, 0, 1.471, 1.777, 0.33, 48);
  h.ring('pewter', 0, 0.193, 0, 1.534, 1.744, 0.113, 48);
  h.ring('brass', 0, 0.256, 0, 1.702, 1.753, 0.028, 48);
  for (let j = 0; j < 20; j++) {
    h.local(0, 0, 0, (j * Math.PI) / 10, (g) => {
      g.cylinder('carbon', 0, 0.264, 1.624, 0.064, 0.056, 8);
      g.cylinder('slate', 0, 0.304, 1.624, 0.04, 0.04, 6);
      if (j % 5 === 0) {
        g.block('iron', 0, 0.244, 1.702, 0.373, 0.32, 0.348, 0.072);
        g.box('honey', 0, 0.42, 1.702, 0.244, 0.024, 0.276);
      }
    });
  }
  const rotor = new Forge('Traction rotor');
  rotor.ring('carbon', 0, 0.078, 0, 0.383, 1.451, 0.18, 48);
  rotor.ring('brass', 0, 0.196, 0, 1.332, 1.42, 0.084, 48);
  rotor.ring('pewter', 0, 0.233, 0, 0.483, 0.697, 0.255, 42);
  rotor.ring('graphite', 0, 0.359, 0, 0.533, 0.648, 0.033, 40);
  rotor.cylinder('iron', 0, 0.317, 0, 0.375, 0.16, 36);
  rotor.cylinder('slate', 0, 0.41, 0, 0.262, 0.054, 24);
  const marks = new Forge('Service stripe');
  for (let j = 0; j < 12; j++) {
    marks.local(0, 0, 0, (j * Math.PI) / 6, (g) => {
      g.block('slate', 0, 0.205, 0.995, 0.107, 0.091, 0.64, 0.026);
      g.cylinder('zinc', 0, 0.241, 1.074, 0.079, 0.081, 10);
      if (j % 3 === 0) g.box(j === 0 ? 'warning' : 'white', 0, 0.264, 1.239, 0.155, 0.036, 0.387);
    });
  }
  const outer = h.finish(),
    shaft = rotor.finish(),
    inner = marks.finish();
  const drive = ark.getObjectByName('Traction 2');
  for (let x of S)
    for (let z of S)
      for (let sign of S) {
        let frame = group(
          drive,
          'Upper gearbox ' + [x, z, sign].join('_'),
          x * 15.94 + sign * 2.72,
          20.2,
          z * 11.58
        );
        frame.rotation.z = -sign * Math.PI * 0.5;
        frame.add(outer.clone());
        const q = shaft.clone();
        q.name = 'Capstan_02_' + wheels.length;
        q.userData.effectiveRadius = 1.41;
        q.userData.driveDirection = sign * z;
        let dial = inner.clone();
        q.add(dial);
        frame.add(q);
        wheels.push(q);
        turns.push(dial);
      }
  return {
    wheels,
    turns,
    update(f) {
      const angle = (f.h / 1.41) % (Math.PI * 2);
      for (const [i, q] of wheels.entries()) {
        q.rotation.y = q.userData.driveDirection * angle;
        turns[i].visible = Math.abs(f.v) < 16;
      }
    },
  };
}
// Each cage runs on four 6-strand bundles. Generate camera-relative spans in metres;
// long-axis float precision cannot disturb small features of either station.
const stripVS = `
  #include <common>
  #include <logdepthbuf_pars_vertex>
  varying vec3 n; varying vec3 eye; varying float height; varying vec2 st;
  void main(){
    vec4 q=modelViewMatrix*vec4(position,1.);
    eye=-q.xyz; n=normalize(normalMatrix*normal);st=uv;
    height=(modelMatrix*vec4(position,1.)).y;
    gl_Position=projectionMatrix*q;
    #include <logdepthbuf_vertex>
  }`;
const stripFS = `
  #include <common>
  #include <logdepthbuf_pars_fragment>
  uniform vec3 source;
  uniform float baseY,towY,fogH,traction,velocity,distinct,radiusM,zoom,lightS;
  varying vec3 n; varying vec3 eye; varying float height; varying vec2 st;
  void main(){
    #include <logdepthbuf_fragment>
    float dist=length(eye), side=abs(dot(normalize(eye),normalize(n)));
    float r2=dot(eye.xz,eye.xz);
    float cableDist=max(dist,1.);
    float l=.1+.9*max(dot(normalize(n),source),0.);
    float odd=distinct;
    float yy=height+(distinct>.99?towY:baseY);
    float lattice=1.-smoothstep(.7,2.4,fwidth(yy)+velocity*.04);
    float wire=sin(yy*13.+st.x*43.)*lattice;
    float w=abs(fract(yy/32.)-.5)*32.;
    float strip=(1.-smoothstep(.136,.37,w))*(1.-smoothstep(.12,.79,fwidth(yy)+velocity*.015));
    float edge=max(0.,1.-side);
    float sheen=pow(max(dot(normalize(eye),reflect(-source,normalize(n))),0.),32.);
    vec3 c=mix(vec3(.164,.183,.199),vec3(.604,.424,.197),odd);
    c=c*(.53+1.49*l)+.18*edge*edge+sheen*.46+.047*wire;
    c=mix(c,vec3(.965,.588,.17),strip*.91);
    c+=vec3(.012,.092,.132)*traction*odd;
    if(radiusM>2.){
      float shade=.46+.11*pow(.5+.5*cos(st.x*50.265),2.);
      c*=shade;
      c+=vec3(.044,.055,.074);
      c+=vec3(.176,.15,.131)*smoothstep(.961,.999,abs(cos(st.x*6.283*3.)))*.47;
      c+=vec3(.256,.141,.057)*strip;
    }
    float air=(1.-exp(-pow(dist*.000049,2.)))*fogH;
    float px=radiusM * zoom/max(1.,dist);
    float alpha=smoothstep(.012,.46,px)*lightS;
    alpha*=1.-smoothstep(2400.,6400.,dist);
    c=mix(c,vec3(.662,.755,.814),air);
    alpha*=1.-.92*air;
    if(alpha<.009)discard;gl_FragColor=sRGBTransferEOTF(vec4(c,alpha));
  }`;
const V = (...p) => new T.Vector3(...p);
export function buildGuides(scene) {
  const group = new T.Group();
  group.name = 'SELC 216 guide strands';
  scene.add(group);
  const uniforms = {
    source: { value: V(1, 0, 0) },
    baseY: { value: 0 },
    towY: { value: 0 },
    fogH: { value: 1 },
    traction: { value: 0 },
    velocity: { value: 0 },
    zoom: { value: 1000 },
    lightS: { value: 1 },
  };
  const geo = new T.CylinderGeometry(1, 1, 1, 9, 1, true);
  const mat = (r, d) =>
    new T.ShaderMaterial({
      uniforms: { ...uniforms, distinct: { value: d }, radiusM: { value: r } },
      vertexShader: stripVS,
      fragmentShader: stripFS,
      transparent: true,
      depthWrite: true,
    });
  const metals = [mat(0.132, 0), mat(0.063, 1), mat(0.394, 0.23), mat(1.04, 0.28)];
  const blocks = [],
    upper = [],
    stays = [];
  const backbone = mat(4, 0.14),
    stayShape = new T.CylinderGeometry(1, 1, 1, 24, 1, true);
  for (let i = 0; i < 9; i++) {
    const bundle = new T.Group();
    bundle.name = 'Lane_' + String(i + 1).padStart(2, '0');
    group.add(bundle);
    const rows = new T.Group(),
      simple = new T.Group();
    bundle.add(rows, simple);
    blocks.push({ bundle, rows, simple });
    for (let sx of S)
      for (let sz of S) {
        const x = sx * 15.94,
          z = sz * 11.58,
          phi = Math.atan2(sz * 0.486, sx * 0.874);
        for (let s = 0; s < 6; s++) {
          const thin = s % 3 === 0;
          let m = new T.Mesh(geo, metals[thin ? 1 : 0]);
          m.position.set(
            x + 0.342 * Math.cos((s * Math.PI) / 3 + phi),
            0,
            z + 0.342 * Math.sin((s * Math.PI) / 3 + phi)
          );
          m.scale.set(thin ? 0.063 : 0.132, 1, thin ? 0.063 : 0.132);
          m.renderOrder = 2;
          rows.add(m);
        }
        const m = new T.Mesh(geo, metals[2]);
        m.position.set(x, 0, z);
        m.scale.set(0.394, 1, 0.394);
        simple.add(m);
      }
    const stay = new T.Mesh(stayShape, backbone);
    group.add(stay);
    stays.push(stay);
    const rod = new T.Mesh(geo, metals[3]);
    const p = V(...balancePoint(i)),
      q = V(...terminal(i)),
      dir = q.clone().sub(p).normalize();
    rod.quaternion.setFromUnitVectors(V(0, 1, 0), dir);
    group.add(rod);
    upper.push({ p, q, rod });
  }
  return {
    group,
    update(f, anchor, eye, view, sun, drive, px) {
      const earthY = eye.y + anchor;
      uniforms.source.value.copy(sun).transformDirection(view.matrixWorldInverse);
      uniforms.baseY.value = anchor % 32;
      // The bronze pair pays out in sync with the cabin before taking up the load.
      uniforms.towY.value = (anchor - f.h) % 32;
      uniforms.fogH.value = 1 - smooth(4000, 19800, earthY);
      uniforms.traction.value = drive.pull;
      uniforms.velocity.value = Math.abs(f.v);
      uniforms.zoom.value = px;
      const bottom = Math.max(153.65, earthY - 7000),
        top = Math.min(rise + 16.1, earthY + 7000);
      for (let i = 0; i < 9; i++) {
        let { bundle, rows, simple } = blocks[i];
        bundle.visible = top > bottom;
        if (!bundle.visible) continue;
        let { x, z, a } = portal(i, anchor - H0);
        bundle.position.set(x, (bottom + top) / 2 - anchor, z);
        bundle.rotation.y = a;
        bundle.scale.y = top - bottom;
        rows.visible = i === 1 || Math.hypot(x - eye.x, z - eye.z) < 109;
        simple.visible = !rows.visible;
      }
      const lo = Math.max(mainStart - 1, earthY - 7200),
        hi = Math.min(mainEnd, earthY + 7200);
      for (const [i, o] of stays.entries()) {
        o.visible = lo < hi;
        if (!o.visible) continue;
        const [x, y, z, r] = mainPoint(i, earthY);
        o.position.set(x, (lo + hi) * 0.5 - anchor, z);
        o.scale.set(r, hi - lo, r);
      }
      for (let { p, q, rod } of upper) {
        let start = Math.max(p.y, earthY - 7000),
          end = Math.min(q.y, earthY + 7000);
        rod.visible = end > start;
        if (!rod.visible) continue;
        rod.position.copy(p).lerp(q, ((start + end) * 0.5 - p.y) / (q.y - p.y));
        rod.position.y -= anchor;
        rod.scale.set(1.04, end - start, 1.04);
      }
    },
  };
}
