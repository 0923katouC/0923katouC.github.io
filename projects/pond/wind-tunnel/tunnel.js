import * as T from './three.mjs';
import { OrbitControls } from '../../games/rooftop-reunion/vendor/OrbitControls.js';
import {
  pi,
  tau,
  v,
  mix,
  clamp,
  ease,
  group,
  mesh,
  box,
  axle,
  ring,
  blade,
  material,
  batch,
  seeded,
} from './geometry.js';
import { canvasTexture } from './livery.js';

// Procedural studio reflection map. High-luminance strips reflect in the lacquer and carbon.
function softboxes(renderer) {
  const W = 768,
    H = 384,
    texels = new Float32Array(4 * W * H);
  const sources = [
    [[-1.1, 4, 1.94], 5.1, 0.39, 10.9, [1, 0.979, 0.946]],
    [[0.96, 3.82, -1.98], 4.8, 0.36, 8, [0.88, 0.936, 1]],
    [[0.01, 3.8, -0.72], 3.84, 0.115, 6, [0.95, 0.971, 1]],
    [[0.8, 3.8, 0.78], 3.84, 0.095, 5, [1, 0.986, 0.958]],
    [[-0.6, 1.93, -4.8], 5, 0.15, 6, [0.54, 0.76, 1]],
    [[2, 0.83, 4.1], 4.9, 0.08, 3.3, [0.78, 0.87, 1]],
    [[-4.6, 0.7, 0.01], 2.8, 1.32, 1.8, [0.97, 0.98, 1]],
    [[4.7, 0.95, 0.031], 3.9, 0.19, 3, [0.76, 0.91, 1]],
    [[4.1, 0.032, -1.36], 0.1, 1.31, 4, [0.94, 0.91, 0.82]],
    [[-4, 0.7, 1.86], 0.26, 1.207, 3.2, [0.93, 0.96, 1]],
  ];
  for (let j = 0; j < H; j++)
    for (let i = 0; i < W; i++) {
      const phi = (j / H - 0.5) * pi,
        a = (i / W - 0.5) * tau,
        x = Math.cos(a) * Math.cos(phi),
        y = Math.sin(phi),
        z = Math.sin(a) * Math.cos(phi);
      const base = 0.021 + 0.195 * Math.max(y, 0) + 0.027 * Math.abs(z);
      let r = base * 0.923,
        g = base,
        b = base * 1.133;
      for (let [[cx, cy, cz], w, h, k, col] of sources) {
        let d, u, m;
        if (Math.abs(cy) > 3) {
          d = cy / y;
          u = x * d - cx;
          m = z * d - cz;
        } else if (Math.abs(cz) > 3) {
          d = cz / z;
          u = x * d - cx;
          m = y * d - cy;
        } else {
          d = cx / x;
          u = z * d - cz;
          m = y * d - cy;
        }
        if (!Number.isFinite(d) || d <= 0 || d > 80) continue;
        let f = k * ease(w + 0.076, w - 0.076, Math.abs(u)) * ease(h + 0.072, h - 0.072, Math.abs(m));
        r += f * col[0];
        g += f * col[1];
        b += f * col[2];
      }
      let k = (j * W + i) * 4;
      texels[k] = r;
      texels[k + 1] = g;
      texels[k + 2] = b;
      texels[k + 3] = 1;
    }
  let t = new T.DataTexture(texels, W, H, T.RGBAFormat, T.FloatType);
  t.mapping = T.EquirectangularReflectionMapping;
  t.needsUpdate = true;
  let pm = new T.PMREMGenerator(renderer),
    rt = pm.fromEquirectangular(t);
  pm.dispose();
  t.dispose();
  return rt;
}

const vert = `varying vec3 wp;
void main(){wp=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);}`;
const ground = `
varying vec3 wp;
uniform sampler2D mirror,contact;
uniform mat4 projection;
uniform vec2 resolution;
uniform float reflectStrength, rearAxle;
float line(float x,float w){
  float d=fwidth(x);
  return 1.-smoothstep(max(0.,w-d*.58),w+d*.58,abs(x));
}
float repeatLine(float x,float stepSize,float w){
  float dist=(fract(x/stepSize+.5)-.5)*stepSize;
  float aa=fwidth(x);
  return (1.-smoothstep(max(0.,w-.6*aa),w+.6*aa,abs(dist)))*(1.-smoothstep(stepSize*.12,stepSize*.7,aa));
}
float hash(vec2 p){ vec3 p3=fract(p.xyx*vec3(.1031,.1030,.0973));p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
void main(){
  float x=wp.x,z=wp.z;
  float a=abs(z),d=length(vec2((x-1.45)*.48,z));
  float near=exp(-.27*d*d);
  vec3 c=vec3(.031,.047,.071)+vec3(.075,.099,.128)*near;
  float gx=repeatLine(x,.5,.00125),gz=repeatLine(z,.5,.00125);
  float fineX=repeatLine(x,.1,.00052),fineZ=repeatLine(z,.1,.00052);
  float grid=max(gx,gz)*.035+.008*max(fineX,fineZ);
  grid+=.135*max(gx*repeatLine(z,.5,.013),gz*repeatLine(x,.5,.013));
  c+=vec3(.52,.82,1.)*grid*(.55+.45*near);
  // Brushed metal running belt, guide lines and recessed measuring strips.
  float belt=1.-smoothstep(1.11,1.12,a);
  c+=vec3(.012,.017,.022)*belt*(.63+.37*near);
  c*=1.-.72*line(a-1.135,.012);
  c+=line(a-1.091,.0027)*vec3(.061,.141,.166);
  c+=line(a-1.193,.0024)*vec3(.051,.09,.125);
  float ticks=repeatLine(x,.5,.0032)*(1.-step(.083,abs(a-1.277)))+
    repeatLine(x,.1,.0027)*(1.-step(.033,abs(a-1.228)));
  c+=vec3(.09,.18,.22)*min(1.,ticks);
  c+=line(a-2.68,.007)*vec3(.065,.265,.35);
  c+=exp(-abs(a-2.68)*11.)*vec3(.0,.05,.079);
  c+=line(a-2.734,.0028)*vec3(.032,.094,.109);
  c+=vec3(.041,.071,.091)*line(z,.0034)*step(.5,fract(x*2.5));
  float marks=step(.1,rearAxle)*max(line(x,.004),line(x-rearAxle,.004))*step(1.14,a)*step(a,1.39);
  c+=vec3(.27,.51,.54)*marks;
  vec2 tc=(vec2(x-1.45,z)*vec2(.125,.25)+.5);
  float ao=texture2D(contact,tc).r;
  c*=1.-ao*.94;
  vec4 p=projection*vec4(wp,1.);
  vec2 uv=.5+.5*p.xy/p.w;
  if(p.w>0. && reflectStrength>.001 && min(uv.x,uv.y)>0. && max(uv.x,uv.y)<1.){
    float noise=hash(floor(wp.xz*vec2(680.,1400.)));
    uv.y+=.001*(noise-.5);
    vec3 m=texture2D(mirror,uv,2.25).rgb;
    m+=.26*texture2D(mirror,uv,3.78).rgb;
    c+=sqrt(max(m,vec3(0.)))*(.17+.045*noise)*(1.-.42*ao)*reflectStrength*smoothstep(.0,.095,min(min(uv.x,uv.y),min(1.-uv.x,1.-uv.y)));
  }
  c+=vec3((hash(gl_FragCoord.xy)-.5)*.013);
  float fog=smoothstep(3.8,12.,length(wp.xz-vec2(1.45,0.)));
  gl_FragColor=vec4(mix(c,vec3(.019,.038,.061),fog),1.);
}`;
function shadowTexture(packed, shape) {
  // Top-down lower envelope, including sparsely tessellated imported models.
  // A separable filter produces identical contact shadows in WebKit and Chromium.
  const W = 640,
    H = 320,
    N = W * H,
    scale = W / 8,
    mask = new Float32Array(N);
  for (let { pos, idx } of packed.meshes) {
    const count = pos.length / 3,
      uv = new Float32Array(pos.length);
    for (let i = 0; i < pos.length; i += 3) {
      const x = (pos[i] - 1.45) * scale + W * 0.5,
        y = pos[i + 2] * scale + H * 0.5;
      const occ = 0.12 + 0.86 * Math.exp(-2.55 * Math.max(0, pos[i + 1]));
      uv[i] = x;
      uv[i + 1] = y;
      uv[i + 2] = occ;
      const n = Math.floor(y) * W + Math.floor(x);
      mask[n] = Math.max(mask[n], occ);
    }
    const m = idx ? idx.length : count;
    for (let k = 0; k < m - 2; k += 3) {
      let i = 3 * (idx ? idx[k] : k),
        j = 3 * (idx ? idx[k + 1] : k + 1),
        l = 3 * (idx ? idx[k + 2] : k + 2);
      let x0 = uv[i],
        y0 = uv[i + 1],
        w0 = uv[i + 2],
        a = uv[j] - x0,
        b = uv[j + 1] - y0,
        c = uv[l] - x0,
        d = uv[l + 1] - y0;
      const det = a * d - b * c;
      if (Math.abs(det) < 0.56) continue;
      const xLo = Math.floor(Math.min(x0, uv[j], uv[l])),
        xHi = Math.ceil(Math.max(x0, uv[j], uv[l]));
      const yLo = Math.floor(Math.min(y0, uv[j + 1], uv[l + 1])),
        yHi = Math.ceil(Math.max(y0, uv[j + 1], uv[l + 1]));
      const ia = d / det,
        ib = -c / det,
        ic = -b / det,
        id = a / det;
      const e = uv[j + 2] - w0,
        f = uv[l + 2] - w0;
      for (let y = yLo; y < yHi; y++) {
        let u = ia * (xLo + 0.5 - x0) + ib * (y + 0.5 - y0),
          v = ic * (xLo + 0.5 - x0) + id * (y + 0.5 - y0);
        for (let x = xLo, n = W * y + xLo; x < xHi; x++, n++, u += ia, v += ic)
          if (u >= 0 && v >= 0 && u + v <= 1) mask[n] = Math.max(mask[n], w0 + u * e + v * f);
      }
    }
  }
  const scratch = new Float32Array(N);
  function smooth(radius) {
    let f = new Float32Array(N);
    function sweep(src, dst, rows, cols, s, t) {
      const q = 1 / (2 * radius + 1);
      for (let j = 0; j < rows; j++) {
        let total = 0,
          start = j * s;
        for (let x = -radius; x < cols; x++) {
          if (x + radius < cols) total += src[start + (x + radius) * t];
          if (x > radius) total -= src[start + (x - radius - 1) * t];
          if (x >= 0) dst[start + x * t] = total * q;
        }
      }
    }
    for (let n = 0; n < 3; n++) {
      sweep(n ? f : mask, scratch, H, W, W, 1);
      sweep(scratch, f, W, H, 1, W);
    }
    return f;
  }
  const soft = smooth(19),
    near = smooth(6),
    tight = smooth(2),
    a = new Uint8Array(N);
  for (let n = 0; n < N; n++)
    a[n] = Math.round(255 * clamp(1 - (1 - soft[n] * 0.88) * (1 - near[n] * 0.7) * (1 - tight[n] * 0.62)));
  if (shape.rig)
    for (let x of [0, shape.rig.base])
      for (let s of [-1, 1]) {
        const cx = (x - 1.45) * scale + W * 0.5,
          cy = H * 0.5 + scale * s * shape.rig.track[x ? 1 : 0];
        for (let j = -22; j <= 22; j++)
          for (let i = -17; i <= 17; i++) {
            let n = (Math.round(cy) + j) * W + Math.round(cx) + i;
            const q = Math.sqrt((i / 14) ** 2 + (j / (7 + shape.rig.tyres[x ? 1 : 0] * scale * 0.48)) ** 2);
            a[n] = Math.max(a[n], Math.round(ease(1, 0.42, q) * 255));
          }
      }
  const map = new T.DataTexture(a, W, H, T.RedFormat);
  map.generateMipmaps = true;
  map.minFilter = T.LinearMipmapLinearFilter;
  map.magFilter = T.LinearFilter;
  map.needsUpdate = true;
  return map;
}
function buildChamber(S) {
  let flat = (c, other = {}) => new T.MeshBasicMaterial({ color: c, toneMapped: false, ...other });
  const steel = flat(0x131e29),
    deep = flat(0x070e17),
    rib = flat(0x1d2c3c),
    glow = flat(0x66899b),
    bulb = flat(0x8bceeb),
    line = flat(0x264053);
  let sides = [],
    ends = [];
  const tex = canvasTexture(1536, 512, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h);
    for (let [t, col] of [
      [0, '#050912'],
      [0.28, '#0b1421'],
      [0.52, '#111e2c'],
      [0.8, '#18293a'],
      [1, '#0b1421'],
    ])
      g.addColorStop(t, col);
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    for (let k = 0; k < w; k += 64) {
      c.fillStyle = '#0007';
      c.fillRect(k, 0, 1, h);
      c.fillStyle = '#89ceff0a';
      c.fillRect(k + 1, 0, 2, h);
    }
    for (let k of [79, 227, 360, 472]) {
      c.fillStyle = '#0008';
      c.fillRect(0, k, w, 2);
      c.fillStyle = '#93c6da12';
      c.fillRect(0, k + 2, w, 1);
    }
    c.fillStyle = '#08121a';
    c.fillRect(0, 420, w, 21);
    for (let k = 0; k < w; k += 4) {
      c.fillStyle = '#a2c1ec14';
      c.fillRect(k, 421, 1, 18);
    }
    for (let k of [356, 471]) {
      const a = c.createLinearGradient(0, k - 27, 0, k + 25);
      a.addColorStop(0, '#0cf0');
      a.addColorStop(0.5, '#1685c524');
      a.addColorStop(1, '#0cf0');
      c.fillStyle = a;
      c.fillRect(0, k - 27, w, 54);
    }
  });
  const wallMat = flat(0xffffff, { map: tex, side: T.DoubleSide });
  for (let s of [1, -1]) {
    const g = group(S, 'Observation gallery');
    sides.push([s, g]);
    let plane = mesh(g, new T.PlaneGeometry(26, 7), wallMat);
    plane.position.set(1.45, 3.5, 4.8 * s);
    plane.rotation.y = 0;
    for (let k = -4; k < 5; k++) {
      let x = k * 2.88 + 1.45;
      box(g, deep, [x, 2.71, 4.762 * s], [0.154, 5.42, 0.128]);
      box(g, rib, [x - 0.061, 2.61, 4.687 * s], [0.014, 5.22, 0.073]);
      box(g, line, [x + 0.062, 2.61, 4.687 * s], [0.012, 5.22, 0.046]);
      box(g, steel, [x, 0.296, 4.592 * s], [0.21, 0.824, 0.351], 0, [s * -0.46, 0, 0]);
      box(g, steel, [x, 4.41, 4.17 * s], [0.148, 1.831, 0.154], 0, [-s * 0.82, 0, 0]);
      for (let y of [0.528, 2.116]) {
        box(g, deep, [x + 1.44, y, 4.735 * s], [2.68, 0.067, 0.031]);
        box(g, y > 2 ? glow : line, [x + 1.44, y, 4.698 * s], [2.58, 0.015, 0.017]);
        box(g, y > 2 ? line : glow, [x + 1.44, y - 0.051, 4.701 * s], [2.609, 0.009, 0.012]);
      }
      for (let j = 0; j < 4; j++)
        box(g, j ? line : bulb, [x + 0.19 + 0.042 * j, 1.831, 4.72 * s], [0.021, 0.028, 0.012]);
      if (k % 2 === 0) box(g, glow, [x + 0.061, 2.665, 4.642 * s], [0.023, 0.86, 0.022]);
    }
    for (let j = 0; j < 2; j++) box(g, steel, [1.45, 0.087 + j * 0.131, 4.42 * s], [25, 0.093, 0.39]);
    batch(g);
    let end = group(S, 'Flow straightener');
    ends.push([s, end]);
    let mat = flat(0x0c1722, { side: T.DoubleSide });
    box(end, mat, [1.45 + 10.76 * s, 3.12, 0], [0.28, 6.44, 11.8]);
    for (let k = -2; k <= 2; k++) {
      let z = k * 2.18;
      for (let y of [1.09, 3.26]) {
        for (let r of [0.97, 1.009, 0.344])
          ring(end, r === 1.009 ? line : deep, [1.45 + 10.59 * s, y, z], r, 0.018, 'x', 64, 6);
        axle(end, steel, [1.45 + 10.51 * s, y, z], [1.45 + 10.59 * s, y, z], 0.327, 0.338, 44);
        for (let j = 0; j < 13; j++) {
          const a = (tau * j) / 13;
          box(
            end,
            steel,
            [1.45 + 10.604 * s, y + 0.636 * Math.cos(a), z + 0.636 * Math.sin(a)],
            [0.029, 0.65, 0.177],
            0,
            [a + 0.171, 0, 0]
          );
        }
      }
      box(end, deep, [1.45 + 10.522 * s, 2.1, z - 1.06], [0.085, 4.2, 0.072]);
      box(end, line, [1.45 + 10.463 * s, 2.1, z - 1.06], [0.01, 2.71, 0.027]);
    }
    for (let j = -60; j <= 60; j++) box(end, deep, [1.45 + 10.389 * s, 2.32, j * 0.083], [0.02, 4.76, 0.013]);
    for (let j = 0; j < 56; j++) box(end, deep, [1.45 + 10.389 * s, j * 0.083, 0], [0.02, 0.013, 10.028]);
    batch(end);
  }
  for (let [, g] of [...sides, ...ends])
    g.traverse((o) => {
      o.castShadow = o.receiveShadow = false;
    });
  return (camera) => {
    for (let [s, g] of sides) g.visible = camera.position.z * s < 3.77;
    for (let [s, g] of ends) g.visible = (camera.position.x - 1.45) * s < 9.3;
  };
}
// Avoid leaving the previous car's colour textures in the shared depth pass.
// Cutout surfaces still use their alpha texture to cast the correct silhouette.
function prepareShadow(_renderer, _object, _camera, _shadowCamera, _geometry, depth) {
  if (!depth.alphaTest) {
    depth.map = null;
    depth.alphaMap = null;
  }
}

export class Tunnel {
  constructor(canvas) {
    const renderer = (this.r = new T.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: false,
    }));
    renderer.toneMapping = T.NeutralToneMapping;
    renderer.toneMappingExposure = 1.02;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFSoftShadowMap;
    renderer.shadowMap.autoUpdate = false;
    const scene = (this.scene = new T.Scene());
    scene.background = new T.Color(0x08111c);
    scene.fog = new T.FogExp2(0x070f1a, 0.052);
    this.env = softboxes(renderer);
    scene.environment = this.env.texture;
    scene.environmentIntensity = 0.78;
    const hemi = new T.HemisphereLight(0xd9ecff, 0x433d4b, 0.38);
    const key = (this.light = new T.DirectionalLight(0xfffaf7, 2.01));
    key.position.set(-1.46, 5.98, 3.48);
    key.target.position.set(1.45, 0.28, 0);
    scene.add(key.target);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    Object.assign(key.shadow.camera, {
      left: -3.47,
      right: 3.47,
      top: 3.18,
      bottom: -3.18,
      near: 0.15,
      far: 13.8,
    });
    key.shadow.camera.updateProjectionMatrix();
    key.shadow.bias = -0.00016;
    key.shadow.normalBias = 0.0029;
    let rim = new T.DirectionalLight(0xcfe5ff, 1.38);
    rim.position.set(2.8, 2.68, -4.5);
    let edge = new T.DirectionalLight(0xffece6, 0.68);
    edge.position.set(4.1, 1.4, 1.4);
    for (let o of [key, rim, hemi, edge]) {
      scene.add(o);
      o.layers.enable(1);
    }
    this.chamber = buildChamber(scene);
    this.mirror = new T.WebGLRenderTarget(1024, 576, {
      generateMipmaps: true,
      minFilter: T.LinearMipmapLinearFilter,
      depthBuffer: true,
    });
    this.virtual = new T.PerspectiveCamera();
    this.virtual.layers.set(1);
    this.groundUniforms = {
      mirror: { value: this.mirror.texture },
      contact: { value: null },
      projection: { value: new T.Matrix4() },
      resolution: { value: new T.Vector2() },
      reflectStrength: { value: 1 },
      rearAxle: { value: 0 },
    };
    this.floor = mesh(
      scene,
      new T.PlaneGeometry(40, 27),
      new T.ShaderMaterial({
        vertexShader: vert,
        fragmentShader: ground,
        uniforms: this.groundUniforms,
        toneMapped: false,
      })
    );
    this.floor.position.set(1.45, -0.004, 0);
    this.floor.rotation.x = -pi / 2;
    this.floor.castShadow = false;
    this.floor.receiveShadow = false;
    const camera = (this.camera = new T.PerspectiveCamera(30, 1, 0.025, 85));
    let control = (this.control = new OrbitControls(camera, canvas));
    control.enableDamping = true;
    control.dampingFactor = 0.12;
    control.zoomToCursor = true;
    control.screenSpacePanning = true;
    control.minDistance = 0.39;
    control.maxDistance = 22;
    control.maxPolarAngle = pi * 0.515;
    control.minPolarAngle = 0.002;
    control.rotateSpeed = 0.59;
    control.panSpeed = 0.78;
    control.addEventListener('change', () => {
      this.refresh = true;
      this.dirty = true;
    });
    control.addEventListener('start', () => {
      this.transition = null;
      this.fitted = null;
      this.onUser?.();
    });
    this.resize();
    this.preset('main', true);
    this.refresh = true;
    this.dirty = true;
  }
  mount(root, shape, packed) {
    this.shape = shape;
    this.groundUniforms.rearAxle.value = shape.rig?.base || 0;
    // Save a compact set of real vertices for perspective fitting before the
    // full buffers are transferred to the flow worker.
    let points = [];
    for (let { pos } of packed.meshes) {
      const stride = 3 * Math.max(1, Math.floor(pos.length / 20000));
      for (let i = 0; i < pos.length; i += stride) points.push(pos[i], pos[i + 1], pos[i + 2]);
    }
    this.positions = new Float32Array(points);
    root.traverse((o) => {
      o.layers.enable(1);
      if (o.isMesh) o.onBeforeShadow = prepareShadow;
    });
    if (this.root) this.scene.remove(this.root);
    this.root = root;
    this.scene.add(root);
    const t = this.groundUniforms.contact;
    t.value?.dispose();
    t.value = shadowTexture(packed, shape);
    this.relight();
  }
  relight() {
    this.r.shadowMap.needsUpdate = true;
    this.refresh = true;
    this.dirty = true;
  }
  resize() {
    const viewport = document.getElementById('viewport');
    const w = Math.max(1, viewport.clientWidth),
      h = Math.max(1, viewport.clientHeight);
    this.w = w;
    this.h = h;
    this.dpr = Math.min(devicePixelRatio || 1, 2, Math.sqrt(4096000 / (w * h)));
    this.r.setPixelRatio(this.dpr);
    this.r.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.fov = (2 * Math.atan(Math.max(3.28, (6.18 * h) / w) / (2 * 8.43)) * 180) / pi;
    this.camera.fov = this.fov;
    this.offset();
    if (this.root && this.fitted) this.preset(this.fitted, true);
    this.refresh = true;
    this.dirty = true;
  }
  offset() {
    let top = document.querySelector('.lab-header').offsetHeight || 72;
    let base = document.getElementById('deck').offsetTop || this.h - 140;
    const compact = this.h < 480,
      portrait = (this.w <= 680 && this.h >= 480) || this.w < 500;
    const avail = Math.max(this.h * 0.45, base - top);
    const height = Math.max(
      (2.08 * this.h) / (this.clean ? this.h * 0.91 : avail),
      (6.18 * this.h) / this.w,
      3.28
    );
    this.camera.fov = (2 * Math.atan(height / (2 * 8.43)) * 180) / pi;
    let delta = this.clean ? 0 : (this.h - base - top) * 0.39;
    if (portrait) delta -= 17;
    if (compact) delta -= 8;
    this.camera.setViewOffset(this.w, this.h, 0, this.clean ? 0 : delta, this.w, this.h);
    this.camera.updateProjectionMatrix();
    this.refresh = true;
    this.dirty = true;
  }
  frame(target, pose, view) {
    const p = this.positions;
    if (!p) return;
    const W = this.w,
      H = this.h,
      portrait = (W <= 680 && H >= 480) || W < 500;
    const top = document.querySelector('.lab-header').offsetHeight || 68;
    const deck = document.getElementById('deck').offsetTop || H - 138;
    let y1 = this.clean ? H * 0.072 : Math.max(H * 0.178, top + 16);
    let y2 = this.clean ? H * 0.92 : Math.min(H * 0.79, deck - 16);
    if (portrait && !this.clean) {
      y1 = top + (H < 615 ? 91 : 110);
      y2 = deck - 45;
    }
    if (!this.clean && !portrait && H >= 480 && view !== 'side')
      y1 = Math.max(
        y1,
        (document.querySelector('.views').getBoundingClientRect().bottom -
          this.r.domElement.getBoundingClientRect().top || 0) + 11
      );
    if (portrait && H < 565 && !this.clean) {
      y1 = top + (H < 460 ? 47 : 68);
      y2 = Math.max(y1 + 77, deck - 36);
    } else if (y2 - y1 < 0.275 * H) {
      y1 = top + 15;
      y2 = deck - 9;
    }
    const focal = H / (2 * Math.tan((this.camera.fov * pi) / 360));
    const yc = H / 2 - this.camera.view.offsetY;
    const kx = (W * (portrait ? 0.444 : this.clean ? 0.431 : 0.404)) / focal;
    const ku = (yc - y1) / focal,
      kd = (y2 - yc) / focal;
    const look = v().setFromSpherical(pose).normalize(),
      rt = v(0, 1, 0).cross(look).normalize(),
      up = look.clone().cross(rt);
    let xu = -Infinity,
      xl = Infinity,
      yu = -Infinity,
      yl = Infinity;
    for (let i = 0; i < p.length; i += 3) {
      const x = p[i] - target.x,
        y = p[i + 1] - target.y,
        z = p[i + 2] - target.z;
      const a = x * rt.x + z * rt.z,
        b = x * up.x + y * up.y + z * up.z,
        w = x * look.x + y * look.y + z * look.z;
      xu = Math.max(xu, a + kx * w);
      xl = Math.min(xl, a - kx * w);
      yu = Math.max(yu, b + ku * w);
      yl = Math.min(yl, b - kd * w);
    }
    // min and max constraints for the four off-axis frustum planes.
    const R = Math.max((xu - xl) / (2 * kx), (yu - yl) / (ku + kd), 1.37);
    pose.radius = R;
    target.addScaledVector(rt, (xu + xl) / 2).addScaledVector(up, (yu + yl + (kd - ku) * R) / 2);
  }
  preset(view, instant = false) {
    this.fitted = view;
    let sh = this.shape || { height: 1.1, width: 1.9, length: 5.29, maxX: 4.09 };
    const H = sh.height * 0.428,
      D = sh.rig ? 1 : Math.max(0.57, sh.length / 5.3, sh.height / 1.88, sh.width / 3.12);
    let presets = {
      main: [-34.5, 15.6, 8.71 * D, sh.rig ? 1.28 : 1.45, sh.rig ? 0.381 : H, 0],
      side: [0, 1.2, 8.79 * D, 1.45, H, 0],
      top: [0, 89.94, 8.89 * D, 1.45, H, 0],
      rear: [128, 14.8, 8.92 * D, sh.rig ? 1.873 : 1.45, H + 0.06, 0],
      front: [-90, 6.1, 5.82 * D, 1.07, H - 0.01, 0],
      wake: [97, 14, 8.69 * D, sh.maxX + 0.16, H + 0.07, 0],
      cockpit: [41, 43, 3.06, sh.rig?.seat ?? 1.307, sh.rig?.year < 2018 ? 0.636 : 0.701, 0],
      wing: [
        -56,
        23.8,
        (4.06 * (sh.rig?.frontSpan ?? 0.894)) / 0.894,
        (sh.rig?.tip ?? -1.198) + 0.499,
        0.217,
        0,
      ],
      tail: [53, 18, 3.93, (sh.rig?.base ?? 3.4) + 0.24, 0.589, 0],
    };
    let [theta, beta, r, x, y, z] = presets[view] || presets.main;
    if (((this.w <= 680 && this.h >= 480) || this.w < 500) && this.w / this.h < 0.87) {
      if (view === 'main') {
        theta = this.h < 565 ? -38 : -56;
        beta = this.h < 565 ? 19 : 32.5;
      }
      if (view === 'rear') {
        theta = 144;
        beta = 28;
      }
    }
    const target = v(x, y, z),
      pos = this.camera.position.clone().sub(this.control.target),
      prev = new T.Spherical().setFromVector3(pos),
      next = new T.Spherical(r, ((90 - beta) * pi) / 180, (theta * pi) / 180);
    if (['main', 'front', 'side', 'top', 'rear'].includes(view)) this.frame(target, next, view);
    while (next.theta - prev.theta > pi) next.theta -= tau;
    while (next.theta - prev.theta < -pi) next.theta += tau;
    this.transition = {
      prev,
      next,
      from: this.control.target.clone(),
      to: target,
      start: performance.now(),
      duration: instant ? 0 : 650,
    };
    this.animate(performance.now());
    this.refresh = true;
    this.dirty = true;
  }
  animate(time) {
    const a = this.transition;
    if (a) {
      const t = a.duration ? ease(0, 1, (time - a.start) / a.duration) : 1;
      let s = new T.Spherical(
        mix(a.prev.radius, a.next.radius, t),
        mix(a.prev.phi, a.next.phi, t),
        mix(a.prev.theta, a.next.theta, t)
      );
      this.control.target.lerpVectors(a.from, a.to, t);
      this.camera.position.setFromSpherical(s).add(this.control.target);
      if (t >= 1) this.transition = null;
    }
    this.control.update();
    const p = this.camera.position,
      t = this.control.target;
    const x = clamp(t.x, -1.55, 4.86) - t.x,
      y = clamp(t.y, 0.064, 2.35) - t.y,
      z = clamp(t.z, -2.32, 2.32) - t.z;
    if (x || y || z) {
      p.add(v(x, y, z));
      t.add(v(x, y, z));
      this.refresh = true;
    }
    if (p.y < 0.026) {
      p.y = 0.026;
      this.camera.lookAt(t);
      this.refresh = true;
    }
  }
  reflect() {
    const { virtual: c, camera, scene, control, r } = this;
    c.position.copy(camera.position);
    c.position.y = -c.position.y - 0.008;
    const target = control.target.clone();
    target.y = -target.y - 0.008;
    c.up.set(0, 1, 0);
    c.lookAt(target);
    c.projectionMatrix.copy(camera.projectionMatrix);
    c.updateMatrixWorld();
    const u = this.groundUniforms;
    u.projection.value.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse);
    const bg = scene.background,
      fog = scene.fog;
    scene.background = new T.Color(0x000000);
    scene.fog = null;
    r.setRenderTarget(this.mirror);
    r.render(scene, c);
    r.setRenderTarget(null);
    scene.background = bg;
    scene.fog = fog;
    u.reflectStrength.value =
      1 -
      0.69 *
        ease(
          0.3,
          0.95,
          Math.abs(c.position.y - control.target.y) / camera.position.distanceTo(control.target)
        );
  }
  render() {
    if (this.refresh) {
      this.chamber(this.camera);
      if (this.root) this.reflect();
      this.refresh = false;
    }
    this.r.render(this.scene, this.camera);
    this.dirty = false;
  }
}
