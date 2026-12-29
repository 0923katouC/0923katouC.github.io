import * as T from './three.mjs';
import * as land from './earth/environment.js?v=20261230pe1';
import { front, east, south } from './earth/origin.mjs?v=20261230pe1';
import { R, OMEGA, clamp, smooth } from './flight.mjs?v=20261229d';
import { loadTexture, skyFX } from './resources.js?v=20261230pe1';
const V = (...v) => new T.Vector3(...v),
  Y = V(0, 1, 0);
const vs = 'varying vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,1.,1.);}';
function procedural() {
  let seed = 37674;
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  function rep(tex, noise = true) {
    tex.wrapS = tex.wrapT = T.RepeatWrapping;
    tex.magFilter = T.LinearFilter;
    tex.generateMipmaps = noise;
    tex.minFilter = noise ? T.LinearMipmapLinearFilter : T.LinearFilter;
    tex.needsUpdate = true;
    return tex;
  }
  const size = 64,
    volume = new T.Data3DTexture(
      Uint8Array.from({ length: size ** 3 }, () => rand() * 255),
      size,
      size,
      size
    );
  volume.format = T.RedFormat;
  volume.wrapR = T.RepeatWrapping;
  rep(volume);
  const n = 512,
    img = new Uint8Array(n * n * 4);
  const wave = new Float32Array(n * n);
  for (let [f, amp] of [
    [16, 0.45],
    [32, 0.318],
    [64, 0.197],
    [128, 0.147],
    [256, 0.128],
    [512, 0.064],
  ]) {
    let values = Float32Array.from({ length: f * f }, () => rand() - 0.5);
    for (let i = 0; i < n * n; i++) {
      let u = (((i % n) + ((i / n) | 0)) * f) / n,
        v = (((i / n) | 0) * f) / n;
      const x = Math.floor(u) % f,
        y = Math.floor(v) % f;
      let a = u % 1,
        b = v % 1;
      a *= a * (3 - 2 * a);
      b *= b * (3 - 2 * b);
      wave[i] +=
        amp *
        ((1 - b) * ((1 - a) * values[x + y * f] + a * values[((x + 1) % f) + y * f]) +
          b * ((1 - a) * values[x + ((y + 1) % f) * f] + a * values[((x + 1) % f) + ((y + 1) % f) * f]));
    }
  }
  for (let i = 0; i < n * n; i++) {
    let j = i * 4;
    img[j] = clamp(0.5 + (wave[i] - wave[(i + 1) % (n * n)]) * 3.2) * 255;
    img[j + 1] = clamp(0.5 + wave[i] * 1.67) * 255;
    img[j + 2] = clamp(0.5 + (wave[i] - wave[(i + n) % (n * n)]) * 2.6) * 255;
    img[j + 3] = 255;
  }
  let ocean = rep(new T.DataTexture(img, n, n, T.RGBAFormat));
  const W = 4096,
    H = 2048,
    pixels = new Uint8Array(W * H);
  for (let k = 0; k < 18600; k++) {
    const x = Math.floor(rand() * W),
      y = Math.min(H - 1, Math.floor((Math.acos(rand() * 2 - 1) * H) / Math.PI));
    const mag = 41 + rand() ** 7 * 190,
      wid = 0.25 + rand() * 0.51;
    for (let i = -1; i <= 1; i++)
      for (let j = -1; j <= 1; j++) {
        let q = x + i + W * (y + j);
        pixels[q] = Math.max(pixels[q], mag * Math.exp((-i * i - j * j) / (2 * wid * wid)));
      }
  }
  return { ocean, volume, flecks: rep(new T.DataTexture(pixels, W, H, T.RedFormat)) };
}
export async function backdrop(renderer, scene) {
  const [earth, cities, cover] = ['day', 'night', 'weather'].map((k) => loadTexture(T, k));
  for (const m of [earth, cities, cover]) {
    m.wrapS = T.RepeatWrapping;
    m.anisotropy = 2;
  }
  const fx = new T.Scene(),
    dummy = new T.Camera(),
    out = new T.WebGLRenderTarget(4, 4, { depthBuffer: false, stencilBuffer: false });
  const unis = {
    earth,
    cities,
    cover,
    sky: land.sky,
    coast: land.sea,
    ma: land.maskNear,
    mb: land.maskFar,
    localLand: land.high,
    coarse: land.low,
    ...procedural(),
    sunDir: V(),
    pos: V(),
    vehicle: V(),
    signY: 1,
    rightDir: V(),
    topDir: V(),
    frontDir: V(),
    sim: 0,
    density: 1,
    exposure: 1,
  };
  const uniforms = Object.fromEntries(Object.entries(unis).map(([k, value]) => [k, { value }]));
  const mat = new T.ShaderMaterial({
    uniforms,
    vertexShader: vs,
    fragmentShader: skyFX,
    depthWrite: false,
    depthTest: false,
    toneMapped: false,
  });
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2), mat);
  quad.frustumCulled = false;
  fx.add(quad);
  const display = new T.ShaderMaterial({
    uniforms: { bg: { value: out.texture } },
    vertexShader: vs,
    fragmentShader:
      'varying vec2 st; uniform sampler2D bg; void main(){ gl_FragColor=sRGBTransferEOTF(vec4(texture2D(bg,st).rgb,1.)); }',
    depthWrite: false,
    depthTest: false,
    toneMapped: false,
  });
  const plate = new T.Mesh(quad.geometry, display);
  plate.frustumCulled = false;
  plate.renderOrder = -10000;
  scene.add(plate);
  const viewport = { value: new T.Vector2() },
    air = { value: new T.Vector4() },
    bg = { value: out.texture };
  const sun = V(),
    siteEye = V();
  const seen = new Set();
  function fog(objects, plant = false) {
    objects.traverse((o) => {
      if (!o.isMesh || !o.material || seen.has(o.material)) return;
      const mat = o.material;
      if (!mat.isMeshStandardMaterial && !mat.isMeshBasicMaterial) return;
      seen.add(mat);
      const land = mat.name.endsWith(' Land Cover');
      const cast = plant || land;
      const previous = mat.onBeforeCompile,
        prevKey = mat.customProgramCacheKey();
      mat.onBeforeCompile = (shader, r) => {
        previous.call(mat, shader, r);
        if (cast) {
          shader.uniforms.siteSun = { value: sun };
          shader.uniforms.siteEye = { value: siteEye };
          shader.uniforms.canopy = uniforms.ocean;
        }
        shader.uniforms.air = air;
        shader.uniforms.skyLayer = bg;
        shader.uniforms.fullViewport = viewport;
        shader.vertexShader =
          'varying vec3 sight;\n' +
          shader.vertexShader.replace(
            '#include <project_vertex>',
            '#include <project_vertex>\nsight=mvPosition.xyz;'
          );
        shader.fragmentShader =
          (cast ? 'uniform vec3 siteSun,siteEye;uniform sampler2D canopy;\n' : '') +
          'uniform sampler2D skyLayer; uniform vec2 fullViewport; uniform vec4 air; varying vec3 sight;\n' +
          shader.fragmentShader.replace(
            '#include <fog_fragment>',
            `
         float distAir=length(sight);
         float veil=(1.-exp(-distAir*air.x*${plant ? '.39' : '1.'}))*.96;
         float mergeSky=smoothstep(air.y*.44,air.y,distAir);
         vec4 backdrop=texture2D(skyLayer,gl_FragCoord.xy/fullViewport);
         vec3 back=backdrop.rgb;
         ${
           cast
             ? `
         // Project the high cloud shelf down the sun vector onto the
         // plant and terrain. Distances are kilometres in the rebased frame.
         vec3 site=siteEye+(sight*mat3(viewMatrix))*.001;
         float gap=8.8-site.y;
         vec2 projected=site.xz+siteSun.xz*gap/max(.31,siteSun.y);
         float dist=length(projected);
         float mantle=texture2D(canopy,projected*.019+vec2(.27,.73)).g;
         float shadow=smoothstep(-.3,1.6,gap)*smoothstep(2.42,4.75,dist);
         shadow*=1.-smoothstep(6.8,11.2+mantle*2.8,dist);
         gl_FragColor.rgb*=1.-shadow*(.15+.42*mantle);
         ${
           land
             ? `gl_FragColor.rgb*=mix(.26,1.,smoothstep(14.93,15.8,length(site.xz)));`
             : `
         float spill=smoothstep(8.8,11.,site.y)*(1.-smoothstep(3.2,5.4,length(site.xz)));
         gl_FragColor.rgb+=vec3(.003,.031,.069)*spill*spill;`
         }
         `
             : ''
         }
         vec3 fogged=mix(sRGBTransferOETF(gl_FragColor).rgb,vec3(.647,.754,.831),veil);
         float cloud=air.z*smoothstep(23.,1260.,distAir)*${plant ? '(1.-.88*smoothstep(5400.,9000.,air.w))' : '1.'};
         // Carry the lower cloud deck continuously across land and sea.
         float altitude=air.w+dot(viewMatrix[1].xyz,sight);
         float deck=smoothstep(6000.,9100.,air.w)*(1.-smoothstep(2300.,6200.,altitude));
         cloud=max(cloud,deck*backdrop.a*smoothstep(4000.,9900.,distAir)*${plant ? '.23' : '.49'});
         gl_FragColor.rgb=sRGBTransferEOTF(vec4(mix(fogged,back,max(mergeSky,cloud)),1.)).rgb;
       `
          );
      };
      mat.customProgramCacheKey = () => prevKey + (plant ? '_Plant' : land ? '_Ground' : '_Aerial');
    });
  }
  function draw(cam, flight, cabin, anchor, quality = 1) {
    const t = flight.t;
    unis.vehicle.set(cabin.x, flight.alt, cabin.z).multiplyScalar(0.001).applyAxisAngle(Y, front);
    uniforms.signY.value = flight.down ? -1 : 1;
    const dim = renderer.getDrawingBufferSize(new T.Vector2());
    viewport.value.copy(dim);
    let w = Math.round(dim.x * quality),
      h = Math.round(dim.y * quality);
    if (out.width !== w || out.height !== h) out.setSize(w, h);
    // The scene uses a frame turned into bay 02. Transform all physical rays back to east/up/south.
    siteEye.set(cam.position.x - east, cam.position.y + anchor, cam.position.z - south).multiplyScalar(0.001);
    unis.pos.copy(cam.position);
    unis.pos.y += anchor;
    unis.pos.multiplyScalar(0.001);
    unis.pos.applyAxisAngle(Y, front);
    const ht = Math.max(0, unis.pos.y * 1000);
    const up = cam.matrixWorld.elements,
      k = 1 / cam.projectionMatrix.elements[5];
    unis.rightDir
      .fromArray(up, 0)
      .multiplyScalar(k * cam.aspect)
      .applyAxisAngle(Y, front);
    unis.topDir.fromArray(up, 4).multiplyScalar(k).applyAxisAngle(Y, front);
    unis.frontDir.fromArray(up, 8).negate().applyAxisAngle(Y, front);
    const a = 0.771 + t * OMEGA;
    unis.sunDir.set(-Math.sin(a), Math.cos(a), 0.284).normalize();
    sun.copy(unis.sunDir).applyAxisAngle(Y, -front);
    uniforms.sim.value = t;
    let maxRange = 78000 + smooth(4000, 36000, ht) * 83000;
    let fogDensity = 0.000043 / (1 + Math.max(0, ht - 2600) / 8800);
    let cloud = smooth(2600, 4000, ht) * (1 - smooth(5600, 15800, ht));
    air.value.set(fogDensity * (1 - smooth(5000, 39000, ht)), maxRange, 0.62 * cloud, ht);
    renderer.setRenderTarget(out);
    renderer.render(fx, dummy);
    renderer.setRenderTarget(null);
    return { sun, ht };
  }
  return { fog, draw, target: out, volume: unis.volume };
}
