import * as T from './three.mjs';
import { seeded, clamp } from './geometry.js';
import { Smoke } from './streaks.mjs';
import { VelocityField, centre } from './field.mjs';

// Visual samples are in units of the inlet speed. No animation is applied
// to streamline coordinates in the shaders. Only the light travelling along
// each line is animated by the integrated travel time.
const palette = `
  vec3 colour(float speed) {
    vec3 slow=vec3(1.,.25,.058), low=vec3(1.,.72,.22);
    vec3 wind=vec3(.043,.88,.91), fast=vec3(.31,.31,1.);
    return mix(mix(mix(slow,low,smoothstep(.30,.76,speed)),wind,
      smoothstep(.75,1.,speed)),fast,smoothstep(1.02,1.38,speed));
  }
`;
const segmentVert = `
  attribute vec4 startPoint, endPoint, path;
  attribute vec3 before, after;
  uniform vec2 screen;
  uniform float scale, clock, particles, slice, mist;
  varying vec4 info;
  varying vec3 shade;
  void main() {
    vec4 a = modelViewMatrix*vec4(startPoint.xyz,1.);
    vec4 b = modelViewMatrix*vec4(endPoint.xyz,1.);
    vec4 A=projectionMatrix*a, B=projectionMatrix*b;
    float t=uv.x;
    vec4 pos=mix(A,B,t);
    vec3 direction=particles>.5 ? endPoint.xyz-startPoint.xyz : mix(before,after,t);
    vec4 axis=projectionMatrix*modelViewMatrix*vec4(direction,0.);
    vec2 line=(axis.xy*pos.w-pos.xy*axis.w)*screen;
    vec2 d=line/max(1.e-6,length(line));
    vec2 side=vec2(-d.y,d.x);
    float nearScale=clamp(6.6/max(.1,pos.w),.85,1.92);
    float px=mix(3.67,3.1,particles)*scale*nearScale;
    if(mist>.5)px=(.043+.043*path.z)*screen.y*projectionMatrix[1][1]*.5/max(.8,pos.w);
    vec2 offset=side*(uv.y*2.-1.)*px;
    pos.xy+=offset*(2.*pos.w)/screen;
    gl_Position=pos;
    vec3 p=mix(startPoint.xyz,endPoint.xyz,t);
    float alpha=path.w*smoothstep(.3,1.4,pos.w);
    float nearCar=smoothstep(-2.,-.6,p.x)*(1.-smoothstep(3.8,4.5,p.x));
    vec3 view=normalize(cameraPosition-vec3(1.45,.41,0.));
    float fg=dot(view,vec3(0.,p.y-.42,p.z));
    alpha*=1.-.77*nearCar*smoothstep(.04,1.18,fg);
    alpha*=smoothstep(-3.12,-2.23,p.x)*(1.-smoothstep(6.5,8.19,p.x));
    alpha*=1.-.42*slice;
    info=vec4(t,uv.y*2.-1.,mix(path.x,path.y,t)-clock,path.z);
    shade=vec3(alpha,startPoint.w,endPoint.w);
  }`;
const segmentFrag = `
  uniform float heat, particles, mist, focus;
  varying vec4 info;
  varying vec3 shade;
  ${palette}
  float hash(vec2 p) {
    vec3 a=fract(p.xyx*vec3(.107,.113,.139));
    a+=dot(a,a.yzx+19.19);
    return fract((a.x+a.y)*a.z);
  }
  float noise(vec2 p){
    vec2 a=floor(p),q=fract(p);q=q*q*(3.-2.*q);
    return mix(mix(hash(a),hash(a+vec2(1,0)),q.x),mix(hash(a+vec2(0,1)),hash(a+1.),q.x),q.y);
  }
  void main() {
    float seed=info.w, speed=shade.y, side=info.y;
    vec3 c=mix(vec3(.12,.46,.92),vec3(.17,1.,.91),seed);
    c=mix(c,vec3(.82,.94,1.),.46*smoothstep(1.,1.42,speed));
    c=mix(c,colour(speed),heat);
    float l=mod(info.z+7.3*seed+.15,1.43+1.67*seed)-.15;
    float pulse=exp(-26.*l*l)+.54*exp(-4.6*abs(l-.32));
    float body=exp(-22.*side*side), bloom=exp(-3.5*side*side);
    float f=(.36+.58*pulse)*body+(.061+.12*pulse)*bloom;
    if(mist>.5){
      float t=info.z+52.*seed;
      float drift=noise(vec2(1.45*t,2.4*side+11.*seed));
      float fine=noise(vec2(8.*t+drift,side*7.+34.*seed));
      float mask=side+.41*(drift-.5)+.16*(fine-.5);
      float sheet=exp(-mask*mask*5.25);
      float threads=.57+.43*cos(21.*mask+5.*drift+seed*33.);
      float opacity=(.5+1.08*drift)*(.56+.52*fine)*(.57+.58*threads);
      f=sheet*opacity*mix(.268,.139,focus);
      c=mix(mix(vec3(.29,.57,.77),vec3(.91,.965,1.),.6*drift+.4*seed),colour(speed),heat);
    }
    if(particles>.5) {
      f=(1.03*body+.29*bloom)*pow(max(info.x,.0),1.41);
      c=mix(c,vec3(.84,.99,1.),.30*smoothstep(.74,1.,info.x)*(1.-.53*heat));
    }
    gl_FragColor=vec4(c,f*shade.x*shade.z);
  }`;
const sliceVert = `
  varying vec2 st;
  void main() {
    st=vec2(uv.x,1.-uv.y);
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  }`;
const sliceFrag = `
  varying vec2 st;
  uniform sampler2D section;
  uniform vec2 cells;
  ${palette}
  float segment(vec2 p,vec2 a,vec2 b){
    vec2 d=b-a;
    float f=clamp(dot(p-a,d)/dot(d,d),0.,1.);
    return length(p-a-f*d);
  }
  void main() {
    vec4 raw=texture2D(section,st);
    vec3 v=(raw.rgb*255.-128.)/48.;
    float speed=length(v);
    float edge=smoothstep(.0,.052,min(min(st.x,1.-st.x),min(st.y,1.-st.y)));
    float alpha=edge*(1.-smoothstep(.16,.61,raw.a));
    vec3 col=colour(speed);
    float band=abs(fract(speed*5.+.5)-.5);
    float contour=1.-smoothstep(.0,max(.018,1.2*fwidth(speed*5.)),band);
    col=mix(col*.47,col,.37*contour+.36);
    // Sample each arrow once at its own centre to preserve direction across
    // steep gradients. The full vector magnitude controls the background.
    vec2 ij=st*cells;
    vec2 center=(floor(ij)+.5)/cells;
    vec4 sampleV=texture2D(section,center);
    vec2 d=(sampleV.rb*255.-128.)/48.;
    float m=length(d);
    vec2 dir=d/max(1.e-5,m);
    vec2 p=fract(ij)-.5;
    p=vec2(dot(p,dir),dot(p,vec2(-dir.y,dir.x)));
    float a=clamp(.21*m,.06,.32);
    float glyph=segment(p,vec2(-a,0.),vec2(a,0.));
    glyph=min(glyph,segment(vec2(p.x,abs(p.y)),vec2(a,0.),vec2(a-.10,.083)));
    float ink=(1.-smoothstep(.009,.015+fwidth(glyph)*.89,glyph))*step(.056,m)*(1.-sampleV.a);
    col=mix(col,vec3(.92,.99,1.),.91*ink);
    gl_FragColor=vec4(col,alpha*(.61+.32*ink));
  }`;

function dynamic(array, size = 4) {
  return new T.InstancedBufferAttribute(array, size).setUsage(T.DynamicDrawUsage);
}
function upload(a, n) {
  a.clearUpdateRanges();
  if (n > 0) a.addUpdateRange(0, n * a.itemSize);
  a.needsUpdate = true;
}
function drawable(parent, geom, uniforms, vertexShader, fragmentShader, section = false) {
  const material = new T.ShaderMaterial({
    uniforms,
    vertexShader,
    fragmentShader,
    transparent: true,
    depthWrite: false,
    toneMapped: false,
    side: T.DoubleSide,
    blending: section ? T.NormalBlending : T.AdditiveBlending,
  });
  material.forceSinglePass = true;
  const mesh = new T.Mesh(geom, material);
  mesh.frustumCulled = false;
  mesh.renderOrder = section ? 6 : 8;
  mesh.visible = false;
  parent.add(mesh);
  return mesh;
}

class Strokes {
  constructor(parent, uniforms, compact) {
    this.capacity = (compact ? 163 : 255) * 295;
    const g = new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(1, 1));
    for (const key of ['startPoint', 'endPoint', 'path']) {
      const arr = (this[key] = new Float32Array(4 * this.capacity));
      g.setAttribute(key, dynamic(arr));
    }
    for (const key of ['before', 'after']) {
      const arr = (this[key] = new Float32Array(3 * this.capacity));
      g.setAttribute(key, dynamic(arr, 3));
    }
    g.instanceCount = 0;
    this.mesh = drawable(parent, g, uniforms, segmentVert, segmentFrag);
    this.count = 0;
  }
  put(x, y, z, X, Y, Z, speed, t0, t1, seed, alpha, fade = 1) {
    const j = 4 * this.count++,
      a = this.startPoint,
      b = this.endPoint,
      c = this.path;
    a[j] = x;
    a[j + 1] = y;
    a[j + 2] = z;
    a[j + 3] = speed;
    b[j] = X;
    b[j + 1] = Y;
    b[j + 2] = Z;
    b[j + 3] = fade;
    c[j] = t0;
    c[j + 1] = t1;
    c[j + 2] = seed;
    c[j + 3] = alpha;
  }
  join(start) {
    // Adjacent quads share the same projected tangent at a node. Avoid
    // double-bright dots or wedges where a trajectory changes direction.
    for (let n = start; n < this.count; n++) {
      const a = 4 * Math.max(start, n - 1),
        b = 4 * Math.min(n + 1, this.count - 1);
      for (let k = 0; k < 3; k++) {
        this.before[n * 3 + k] = this.endPoint[n * 4 + k] - this.startPoint[a + k];
        this.after[n * 3 + k] = this.endPoint[b + k] - this.startPoint[n * 4 + k];
      }
    }
  }
  flush() {
    const g = this.mesh.geometry;
    g.instanceCount = this.count;
    for (const key of ['startPoint', 'endPoint', 'path', 'before', 'after'])
      upload(g.attributes[key], this.count);
    this.count = 0;
  }
}
function halton(n, base) {
  let a = 0,
    f = 1;
  while (n > 0) {
    f /= base;
    a += f * (n % base);
    n = Math.floor(n / base);
  }
  return a;
}

export class FieldView {
  constructor(scene, shape, opts, compact) {
    this.group = new T.Group();
    scene.add(this.group);
    this.shape = shape;
    this.compact = compact;
    this.u = {
      clock: { value: 0 },
      screen: { value: new T.Vector2() },
      scale: { value: 1 },
      heat: { value: 0 },
      particles: { value: 0 },
      mist: { value: 0 },
      slice: { value: 0 },
      focus: { value: 0 },
      section: { value: null },
      cells: { value: new T.Vector2(33, 15) },
    };
    this.strokes = new Strokes(this.group, this.u, compact);
    this.limit = compact ? 12500 : 24400;
    this.position = new Float32Array(this.limit * 3);
    this.seed = new Float32Array(this.limit);
    this.age = new Float32Array(this.limit);
    this.section = drawable(
      this.group,
      new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
      this.u,
      sliceVert,
      sliceFrag,
      true
    );
    this.opts = opts;
    this.rand = seeded(771);
    this.filaments = null;
    this.next = 0;
  }
  dispose() {
    this.group.removeFromParent();
    for (const obj of this.group.children) {
      obj.geometry.dispose();
      obj.material.dispose();
    }
    this.u.section.value?.dispose();
  }
  accept(data) {
    const recycle = this.grid?.field?.buffer;
    this.grid = new VelocityField(data);
    this.refresh = true;
    if (data.reset) this.key = null;
    return recycle;
  }
  update(opts) {
    this.opts = opts;
    this.group.visible = opts.visible && opts.speed > 0;
    this.u.heat.value = +opts.heat;
    this.u.particles.value = +(opts.mode === 'points');
    this.u.mist.value = +(opts.mode === 'smoke');
    this.u.slice.value = +opts.slice;
    this.u.focus.value = +!!opts.probe;
  }
  // Instantaneous streamlines, with extra seeds inside the wake so detached
  // reverse-flow regions can be seen even when no inlet line reaches them.
  lines() {
    const { grid, opts, shape, strokes } = this;
    const count = Math.round((this.compact ? 160 : 250) * opts.density);
    const height = clamp(shape.height + 0.46, 1.35, 2.2);
    const width = clamp(shape.width * 0.5 + 0.42, 1.05, 1.91);
    for (let i = 0; i < count; i++) {
      const rear = i % 6 === 4,
        rank = halton(i + 3, 5);
      let y = 0.052 + halton(i + 4, 2) * (rear ? shape.height : height);
      const x = rear ? shape.maxX + 0.2 + 1.09 * rank : -3.16;
      let z = (2 * halton(i + 1, 3) - 1) * (rear ? shape.width * 0.53 : width);
      const start = strokes.count;
      grid.trace(
        y,
        z,
        (X, Y, Z, a, b, c, speed, t0, t1, k) => {
          strokes.put(X, Y, Z, a, b, c, speed, t0, t1, rank, (rear ? 0.91 : 1.05) * clamp(k / 6));
        },
        x
      );
      strokes.join(start);
      for (let j = strokes.count - 1; j >= start && j >= strokes.count - 6; j--)
        strokes.endPoint[j * 4 + 3] = (strokes.count - j) / 6;
    }
    strokes.flush();
  }

  // The measured horizontal plane has no synthesis or streamline smoothing.
  slice() {
    const { grid, opts, u, section } = this;
    const { nx, ny, nz, plane, h, field, origin } = grid;
    let texture = u.section.value;
    if (!texture) {
      texture = new T.DataTexture(new Uint8Array(plane * 4), nx, nz, T.RGBAFormat);
      texture.magFilter = texture.minFilter = T.LinearFilter;
      texture.generateMipmaps = false;
      u.section.value = texture;
      section.scale.set(nx * h, 1, nz * h);
    }
    const y = clamp(opts.height / h + 0.5, 1, ny - 2),
      a = Math.floor(y) * plane * 4,
      b = a + plane * 4;
    const pixels = texture.image.data;
    for (let i = 0; i < pixels.length; i++)
      pixels[i] = Math.round(field[a + i] + (y % 1) * (field[b + i] - field[a + i]));
    texture.needsUpdate = true;
    section.position.set(origin + nx * h * 0.5, opts.height, 0);
  }

  seedParcel(i, initial = false) {
    const { grid, position: p, age, rand, shape } = this;
    const j = i * 3;
    const x = initial ? -3.09 + rand() * (grid.end + 3.09) : -3.09;
    p[j] = x;
    p[j + 1] = 0.033 + rand() * clamp(shape.height + 0.37, 1.34, 2.14);
    p[j + 2] = (rand() - 0.5) * clamp(shape.width + 1.17, 2.4, 3.89) + ((x - centre) * grid.dz) / grid.dx;
    age[i] = x + 3.09;
    this.seed[i] = rand();
  }
  parcels(distance) {
    const { grid, position: p, seed, age, strokes } = this;
    const nSteps = Math.max(1, Math.ceil(distance / (grid.h * 0.53)));
    const dt = distance / nSteps;
    for (let i = 0; i < this.count; i++) {
      let j = i * 3,
        x = p[j],
        y = p[j + 1],
        z = p[j + 2];
      let u = 0,
        v = 0,
        w = 0,
        hit = false;
      for (let step = 0; step < nSteps; step++) {
        const q = grid.sample(x, y, z);
        if (q[3]) {
          hit = true;
          break;
        }
        const b = grid.sample(x + q[0] * dt * 0.5, y + q[1] * dt * 0.5, z + q[2] * dt * 0.5);
        if (b[3]) {
          hit = true;
          break;
        }
        u = b[0];
        v = b[1];
        w = b[2];
        x += dt * u;
        y += dt * v;
        z += dt * w;
      }
      age[i] += distance;
      const speed = Math.sqrt(u * u + v * v + w * w);
      if (
        hit ||
        x > grid.end ||
        Math.abs(z) > 3.46 ||
        y < 0.005 ||
        y > 2.58 ||
        age[i] > 22 ||
        grid.sample(x, y, z)[3]
      ) {
        this.seedParcel(i, null);
        continue;
      }
      p[j] = x;
      p[j + 1] = y;
      p[j + 2] = z;
      const alpha = clamp((x + 3.09) * 1.6) * clamp((grid.end - x) * 0.81) * clamp((22 - age[i]) * 0.5);
      const d = 0.046 + 0.097 * seed[i];
      strokes.put(x - d * u, y - d * v, z - d * w, x, y, z, speed, 0, 0, seed[i], alpha * 1.23);
    }
    strokes.flush();
  }

  draw(clock, width, height, dpr) {
    const { opts, grid, u } = this;
    const delta = clamp(clock - (this.last ?? clock), 0, 0.2);
    this.last = clock;
    if (!grid || !this.group.visible) return;
    u.clock.value = clock;
    u.screen.value.set(width * dpr, height * dpr);
    u.scale.value = dpr * clamp(width / 1290, 0.62, 1.28);
    const key = [
      opts.mode,
      opts.height,
      opts.density,
      opts.probe?.target?.join(',') ?? opts.probe?.lateral,
    ].join('|');
    const changed = this.key !== key;
    this.key = key;
    this.strokes.mesh.visible = true;
    this.section.visible = !!opts.slice;
    if (opts.slice && (this.refresh || changed || !this.wasSlice)) this.slice();
    this.wasSlice = opts.slice;
    if (opts.mode === 'lines') {
      if (changed || (this.refresh && clock >= this.next)) {
        this.lines();
        this.next = clock + 0.142;
      }
    } else if (opts.mode === 'smoke') {
      if (changed) this.filaments = new Smoke(grid, opts, this.shape, this.rand, this.compact);
      this.filaments.advance(grid, changed ? 0 : delta, this.strokes);
    } else {
      if (changed) {
        this.count = Math.floor(this.limit * opts.density * 0.56);
        for (let i = 0; i < this.count; i++) this.seedParcel(i, true);
      }
      this.parcels(delta);
    }
    this.refresh = false;
  }
}
