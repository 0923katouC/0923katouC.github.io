import * as T from './three.mjs';
import { clamp, seeded } from './geometry.js';
import { FieldView } from './field-view.js';

// Pack the actual world-space triangles, not bounding boxes. Meshes with indexed
// geometry keep their indices, so a large import does not expand into triangle soup.
export function packModel(object) {
  object.updateWorldMatrix(true, true);
  const meshes = [],
    transfer = [],
    p = new T.Vector3(),
    world = new T.Matrix4(),
    local = new T.Matrix4();
  let faces = 0;
  object.traverseVisible((o) => {
    if (!o.isMesh || o.material?.name === 'Livery | screen print') return;
    const g = o.geometry,
      attr = g.getAttribute('position');
    if (!attr) return;
    const count = o.isInstancedMesh ? o.count : 1;
    faces += (count * (g.index ? g.index.count : attr.count)) / 3;
    if (faces > 2200000) throw Error('三角面过多，请先精简至 220 万面以内。');
    for (let j = 0; j < count; j++) {
      const pos = new Float32Array(attr.count * 3);
      world.copy(o.matrixWorld);
      if (o.isInstancedMesh) {
        o.getMatrixAt(j, local);
        world.multiply(local);
      }
      for (let i = 0; i < attr.count; i++) {
        o.getVertexPosition(i, p);
        p.applyMatrix4(world);
        if (!Number.isFinite(p.x + p.y + p.z)) throw Error('顶点坐标无效。');
        p.toArray(pos, 3 * i);
      }
      const idx = g.index ? g.index.array.slice() : null;
      meshes.push({ pos, idx });
      transfer.push(pos.buffer);
      if (idx) transfer.push(idx.buffer);
    }
  });
  if (faces < 1) throw Error('文件中没有可显示的三角网格。');
  return { meshes, transfer, faces };
}
const vert = `
  attribute vec3 tangent3;
  attribute vec4 info;
  attribute vec4 strip;
  uniform vec2 viewport;
  uniform float clock,px,density,mode,inlet,outlet,fade;
  varying vec4 traj;
  varying vec4 style;
  varying float rear;
  vec3 wiggle(vec3 p){
    float k = max(0.0,p.x-outlet);
    float s = smoothstep(.1,2.3,k) * exp(-.46*abs(p.z)) * exp(-.48*abs(p.y-.64));
    float w = 4.4*(p.x-.76*clock) + 4.38*p.z - 1.82*p.y;
    p.y += s*(.082*sin(w)+.024*cos(1.76*w+3.1*p.y));
    p.z += s*(.067*cos(w*.88+4.0*p.y)+.026*sin(w*2.76));
    return p;
  }
  void main(){
    if(strip.y>density){gl_Position=vec4(2.,2.,2.,1.);return;}
    vec3 pos=wiggle(position);
    vec4 a=modelViewMatrix*vec4(pos,1.);
    vec4 P=projectionMatrix*a;
    vec4 Q=projectionMatrix*(modelViewMatrix*vec4(wiggle(position+.019*tangent3),1.));
    vec2 tangent=(Q.xy*P.w-P.xy*Q.w)*viewport;
    vec2 normal=vec2(-tangent.y,tangent.x)/max(1.e-6,length(tangent));
    float nearScale=clamp(1.+.32*(6.6/max(.3,-a.z)-1.),.86,2.0);
    float width=mode<.5?(3.81+1.39*strip.z):mode<1.5?(10.+8.3*strip.z):2.8;
    P.xy+=normal*(2.*strip.x*px*width*nearScale)*P.w/viewport;
    gl_Position=P;
    vec3 cam=normalize(cameraPosition-vec3(1.45,.43,0.));
    float foreground=dot(vec3(0.,pos.y-.44,pos.z),cam);
    float car=smoothstep(inlet-.7,inlet+.32,pos.x)*(1.-smoothstep(outlet-.13,outlet+.63,pos.x));
    float alpha=1.-.81*car*smoothstep(-.02,.91,foreground);
    float sceneFade=smoothstep(-8.13,-3.83,pos.x)*(1.-smoothstep(7.09,11.46,pos.x));
    float distFade=smoothstep(.15,1.31,-a.z);
    float topAttenuation=1.-.66*smoothstep(1.04,1.63,pos.y)*(1.-.54*smoothstep(outlet-.4,outlet+1.45,pos.x));
    float weight=sceneFade*distFade*alpha*info.z*fade*topAttenuation;
    rear=smoothstep(outlet-.4,outlet+1.45,pos.x);
    traj=vec4(strip.x,info.x,info.y,pos.x);
    style=vec4(weight,strip.z,strip.w,info.w);
  }`;
const frag = `
  uniform float clock,mode,heat;
  varying vec4 traj;
  varying vec4 style;
  varying float rear;
  float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453123);}
  float noise(vec2 p){
    vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
  }
  vec3 palette(float s){
    vec3 slow=vec3(1.,.39,.092),slow2=vec3(.98,.76,.27);
    vec3 mid=vec3(.08,.84,1.),high=vec3(.24,.35,1.);
    vec3 a=mix(slow,slow2,smoothstep(.4,.78,s));
    a=mix(a,mid,smoothstep(.76,1.02,s));
    return mix(a,high,smoothstep(1.03,1.48,s));
  }
  void main(){
    float edge=abs(traj.x),time=traj.y-clock,speed=traj.z,seed=style.y,id=style.z;
    vec3 base=mix(vec3(.126,.52,1.),vec3(.08,1.,.871),smoothstep(.16,.87,id));
    base=mix(base,vec3(.61,.78,1.),.52*smoothstep(.98,1.46,speed));
    base=mix(base,vec3(.48,.37,1.),.66*rear*smoothstep(.17,.8,1.-id));
    base=mix(base,palette(speed),heat);
    float alpha=0.;vec3 col=base;
    if(mode<.5){
      float period=1.52+1.71*seed,phase=mod(time+style.w*9.+.12,period)-.12;
      float tail=exp(min(0.,phase)*(3.8+2.75*id))*(1.-smoothstep(-.004,.051,phase));
      // Repeat from the previous period to keep the travelling crest continuous.
      if(phase>.08)tail=exp((phase-period)*(3.8+2.75*id));
      float tip=exp(-phase*phase*663.);
      float aa=clamp(2.35*fwidth(traj.x),1.,1.85);
      float core=exp(-edge*edge*50./aa)/sqrt(aa);
      float halo=exp(-edge*edge*4.);
      alpha=(.165+.156*seed)*core+.033*halo+tail*(.871*core+.163*halo)+.31*tip*core;
      col=mix(base,vec3(.72,.978,1.),(.31*tail+.32*tip)*(1.-heat*.48));
    }else if(mode<1.5){
      float f=time*.94+style.w*10.;
      float w=noise(vec2(f*2.15,traj.x*2.1+id*32.));
      float ribbon=exp(-pow(abs(traj.x+.23*(w-.5)),2.)*5.8);
      float ripple=.27+.72*noise(vec2(f*3.7,w*1.9+traj.x*4.9));
      float wisps=sin((traj.x+.6*w)*26.+seed*20.)*.5+.5;
      float crest=.48+.52*noise(vec2(time*2.+seed,id));
      alpha=ribbon*(.058+.163*wisps)*ripple*(.61+.91*crest);
      col=mix(mix(vec3(.49,.808,1.),vec3(.79,.945,1.),w),base,.17+.83*heat);
    }else{
      float per=.29+seed*.39;
      float phase=mod(time+style.w*8.7+.13,per)-.13;
      float q=clamp(.027/max(fwidth(time),.002),.17,1.);
      float dash=exp(min(phase,0.)*25.)*(1.-smoothstep(-.001,.017,phase));
      alpha=dash*(exp(-edge*edge*20.)+.23*exp(-edge*edge*5.))*(.81+.26*q);
      col=mix(base,vec3(.76,1.,1.),.27);
    }
    gl_FragColor=vec4(col,clamp(alpha*style.x,0.,1.));
  }`;

function makeRibbons({ values: v, starts, mode }, material) {
  const n = v.length / 6;
  const pos = new Float32Array(n * 6),
    dir = new Float32Array(n * 6),
    info = new Float32Array(n * 8),
    strip = new Float32Array(n * 8);
  const idx = new Uint32Array((n - starts.length + 1) * 6);
  const rand = seeded(226);
  let k = 0;
  for (let line = 0; line < starts.length - 1; line++) {
    let begin = starts[line],
      end = starts[line + 1],
      l = rand(),
      phase = rand(),
      id = rand(),
      rank = (line + 0.5) / (starts.length - 1);
    for (let j = begin; j < end; j++) {
      const i = j * 6,
        a = Math.max(begin, j - 1) * 6,
        b = Math.min(end - 1, j + 1) * 6;
      const dx = v[b] - v[a],
        dy = v[b + 1] - v[a + 1],
        dz = v[b + 2] - v[a + 2],
        inv = 1 / (Math.sqrt(dx * dx + dy * dy + dz * dz) || 1);
      for (let s = 0; s < 2; s++) {
        let p = i + s * 3,
          t = j * 8 + s * 4;
        pos[p] = v[i];
        pos[p + 1] = v[i + 1];
        pos[p + 2] = v[i + 2];
        dir[p] = dx * inv;
        dir[p + 1] = dy * inv;
        dir[p + 2] = dz * inv;
        info[t] = v[i + 3];
        info[t + 1] = v[i + 4];
        info[t + 2] = clamp((j - begin) / 4) * clamp((end - 1 - j) / 12);
        info[t + 3] = phase;
        strip[t] = 2 * s - 1;
        strip[t + 1] = rank;
        strip[t + 2] = l;
        strip[t + 3] = id;
      }
      if (j + 1 < end) {
        let p = j * 2;
        idx[k++] = p;
        idx[k++] = p + 1;
        idx[k++] = p + 2;
        idx[k++] = p + 1;
        idx[k++] = p + 3;
        idx[k++] = p + 2;
      }
    }
  }
  const g = new T.BufferGeometry();
  for (let [key, data, size] of [
    ['position', pos, 3],
    ['tangent3', dir, 3],
    ['info', info, 4],
    ['strip', strip, 4],
  ])
    g.setAttribute(key, new T.BufferAttribute(data, size));
  g.setIndex(new T.BufferAttribute(idx, 1));
  const m = new T.Mesh(g, material);
  m.frustumCulled = false;
  m.renderOrder = 8;
  return m;
}

export class Wind {
  constructor(scene, events) {
    this.scene = scene;
    this.events = events;
    this.token = 0;
    this.request = 0;
    this.map = new Map();
    this.url = new URL('./solver.js?v=20261229', import.meta.url);
    this.u = {
      viewport: { value: new T.Vector2() },
      clock: { value: 0 },
      px: { value: 1 },
      density: { value: 0.42 },
      heat: { value: 0 },
      mode: { value: 0 },
      inlet: { value: -1.2 },
      outlet: { value: 4.08 },
      fade: { value: 1 },
    };
    this.mat = new T.ShaderMaterial({
      vertexShader: vert,
      fragmentShader: frag,
      uniforms: this.u,
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      blending: T.AdditiveBlending,
      toneMapped: false,
      forceSinglePass: true,
    });
    this.mat.forceSinglePass = true;
  }
  init(root, shape, opts, packed) {
    const { meshes, transfer } = packed || packModel(root);
    this.worker?.terminate();
    this.live?.dispose();
    this.live = null;
    this.spare = null;
    this.focus = null;
    this.stats = null;
    this.pendingDistance = 0;
    this.boundary = null;
    this.lastClock = null;
    this.probeKey = null;
    this.ready = false;
    this.busy = false;
    this.active = '';
    this.token++;
    this.hide();
    this.map.clear();
    this.opts = opts;
    this.events('solving');
    this.u.inlet.value = shape.maxX - shape.length;
    this.u.outlet.value = shape.maxX;
    const w = (this.worker = new Worker(this.url));
    w.onerror = (err) => {
      if (this.worker !== w) return;
      console.error(err);
      this.events('error');
    };
    w.onmessage = ({ data }) => {
      if (data.version !== this.token) return;
      if (data.type === 'field') {
        this.acceptField(data);
        return;
      }
      if (data.type === 'ready') {
        this.ready = true;
        this.elapsed = data.elapsed;
        this.send();
      }
      if (data.type === 'error') {
        console.error(data.message);
        this.events('error');
      }
      if (data.type === 'lines') {
        this.busy = false;
        const key = this.running;
        this.map.set(key, data);
        if (this.map.size > 6) this.map.delete(this.map.keys().next().value);
        if (this.key() === key) this.display(data, key);
        else this.send();
      }
    };
    const { real, speed, yaw } = opts;
    const compact =
      matchMedia('(max-width: 820px), (pointer: coarse)').matches ||
      navigator.hardwareConcurrency <= 4 ||
      navigator.deviceMemory <= 4;
    if (real) {
      this.live = new FieldView(this.scene, shape, opts, compact);
      this.busy = true;
    }
    w.postMessage({ type: 'init', real, speed, yaw, compact, meshes, shape, version: this.token }, transfer);
  }
  // At most one in-flight simulation job and two transferred field buffers.
  // Coalesce slider events and discard results for superseded geometries.
  requestField() {
    if (this.busy || !this.live) return;
    const { speed, yaw, playing, visible } = this.opts;
    const grid = this.live.grid;
    const reset = !grid || this.boundary?.speed !== speed || this.boundary?.yaw !== yaw;
    if (!reset && (!visible || !playing || !speed || this.pendingDistance < grid.h * 0.65)) return;
    if (reset) {
      this.ready = false;
      this.live.group.visible = false;
      this.events('solving');
    }
    const buffer = this.spare;
    this.spare = null;
    this.busy = true;
    this.worker.postMessage(
      {
        type: 'advance',
        version: this.token,
        request: ++this.request,
        speed,
        yaw,
        distance: this.pendingDistance,
        buffer,
      },
      buffer ? [buffer] : []
    );
  }
  acceptField(data) {
    this.busy = false;
    this.boundary = { speed: data.speed, yaw: data.yaw };
    // Keep accumulated advective distance and completed steps in sync.
    // A final full CFL step may place the grid slightly ahead of the display.
    this.pendingDistance -= data.advanced;
    const { speed, yaw, playing, visible } = this.opts;
    if (data.speed !== speed || data.yaw !== yaw) {
      this.spare = data.field.buffer;
      this.requestField();
      return;
    }
    if (!data.reset && (!playing || !visible || document.hidden)) {
      this.spare = data.field.buffer;
      return;
    }
    this.spare = this.live.accept(data);
    this.stats = { h: data.h, solids: data.solids, steps: data.steps, time: data.time };
    if (data.reset || !this.ready) {
      this.live.update(this.opts);
      this.probeKey = null;
      this.ready = true;
      this.pendingDistance = 0;
      this.locateProbe();
      this.events('done');
    } else this.events('frame');
  }
  locateProbe() {
    const { probe, mode } = this.opts;
    if (!probe?.target || mode !== 'smoke') {
      this.probeKey = null;
      this.focus = null;
      return;
    }
    if (!this.live.grid || this.probeKey === probe.target) return;
    this.probeKey = probe.target;
    this.focus = this.live.grid.probe(probe.target);
    this.opts.height = this.focus.height;
    probe.lateral = this.focus.lateral;
  }
  key() {
    let o = this.opts;
    return [
      o.mode,
      o.yaw,
      o.mode === 'smoke'
        ? o.probe?.target
          ? 'locked:' + o.probe.target.join(',')
          : o.height + (o.probe ? '@' + o.probe.lateral : '')
        : '',
    ].join('|');
  }
  update(opts) {
    this.opts = opts;
    if (this.live) {
      this.live.update(opts);
      if (this.live.grid && (opts.yaw !== this.live.grid.yaw || opts.speed !== this.live.grid.speed)) {
        this.live.group.visible = false;
        this.ready = false;
        this.events('solving');
      }
      this.locateProbe();
      this.requestField();
      return;
    }
    this.u.density.value = opts.mode === 'smoke' ? 0.111 + 0.889 * opts.density : opts.density;
    this.u.heat.value = +opts.heat;
    if (this.mesh) this.mesh.visible = opts.visible;
    this.send();
  }
  hide() {
    if (this.mesh) {
      this.scene.remove(this.mesh);
      this.mesh.geometry.dispose();
      this.mesh = null;
    }
  }
  send() {
    if (!this.ready) return;
    const key = this.key();
    if (this.active === key) {
      this.events('done');
      return;
    }
    if (this.map.has(key)) {
      this.display(this.map.get(key), key);
      return;
    }
    if (this.busy) return;
    this.busy = true;
    this.running = key;
    this.events('tracing');
    const { mode, yaw, height, probe } = this.opts;
    this.worker.postMessage({
      type: 'paths',
      version: this.token,
      request: ++this.request,
      mode,
      yaw,
      height,
      probe,
    });
  }
  display(data, key) {
    this.hide();
    this.stats = data.stats;
    this.active = key;
    this.focus = data.focus;
    if (data.focus && this.opts.probe) {
      this.opts.probe.lateral = data.focus.lateral;
      this.opts.height = data.focus.height;
    }
    this.u.mode.value = { lines: 0, smoke: 1, points: 2 }[data.mode];
    this.u.density.value = data.mode === 'smoke' ? 0.111 + 0.889 * this.opts.density : this.opts.density;
    this.mesh = makeRibbons(data, this.mat);
    this.scene.add(this.mesh);
    this.mesh.visible = this.opts.visible;
    this.events('done');
  }
  draw(t, width, height, dpr) {
    if (this.live) {
      const dt = t - (this.lastClock ?? t);
      this.lastClock = t;
      this.live.draw(t, width, height, dpr);
      if (dt > 0 && this.ready) {
        this.pendingDistance = Math.min(0.28, this.pendingDistance + dt);
        this.requestField();
      }
      return;
    }
    this.u.clock.value = t;
    this.u.fade.value = this.opts.speed ? (this.focus ? 0.63 : 1) : 0;
    this.u.viewport.value.set(width * dpr, height * dpr);
    this.u.px.value = dpr * clamp(width / 1290, 0.55, 1.21);
  }
}
