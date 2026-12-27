const economy = document.getElementById('viewerRoot')?.dataset.render === 'compact';
import { T, PI, v, xz, mix, random, map, coast, geo } from './works.js';

import { Water } from '../model-kit/render.js';
export const sun = v(-0.77, 0.726, -0.34).normalize();
const media = new URL('../../pond/space-elevator/media/', import.meta.url);
const small =
  economy ||
  matchMedia('(pointer: coarse),(max-width:820px)').matches ||
  navigator.deviceMemory <= 4 ||
  navigator.connection?.saveData;
async function readTerrain() {
  const res = await fetch(new URL('terrain.bin', media));
  if (!res.ok) throw new Error('Terrain HTTP ' + res.status);
  const data = await res.arrayBuffer();
  const size = 401 ** 2,
    p = data.byteLength - 4 * size;
  if (p < 0 || p % 12) throw new Error('Unexpected terrain format');
  return {
    urban: new Float32Array(data, 0, p / 4),
    local: Float32Array.from(new Int16Array(data, p, size), (n) => n / 16),
    elev: Float32Array.from(new Int16Array(data, p + 2 * size, size), (n) => n / 16),
  };
}
const region = await readTerrain();
export const urban = region.urban;
let sky, sea, low, high, maskNear, maskFar;
async function load(key, color = false) {
  const dir = small && key !== 'coast.jpg' ? 'compact/' : '';
  const tex = await new T.TextureLoader().loadAsync(new URL(dir + key, media).href);
  tex.colorSpace = color ? T.SRGBColorSpace : T.NoColorSpace;
  tex.anisotropy = small ? 2 : 6;
  return tex;
}
export const ground = async () => {
  [sky, sea, low, high, maskNear, maskFar] = await Promise.all([
    load('sky.webp', true),
    load('coast.jpg'),
    load('far.webp', true),
    load('near.webp', true),
    load('near-land.png'),
    load('far-land.png'),
  ]);
  const { elev, local } = region;
  for (let i = 0; i <= 400; i++)
    for (let j = 0; j <= 400; j++) {
      let f = Math.min(i, j, 400 - i, 400 - j);
      if (f >= 9) continue;
      let u = 175 + i / 8,
        w = 175 + j / 8,
        idx = Math.floor(u) + 401 * Math.floor(w),
        a = u % 1,
        b = w % 1;
      let height = mix(mix(elev[idx], elev[idx + 1], a), mix(elev[idx + 401], elev[idx + 402], a), b);
      let k = i + j * 401;
      local[k] = mix(height, local[k], f / 9);
    }
  for (let [key, size, H, tx] of [
    ['Estuary', 40960, local, high],
    ['Ogooue', 327680, elev, low],
  ]) {
    const g = new T.PlaneGeometry(size, size, 400, 400).rotateX(-PI / 2),
      p = g.attributes.position,
      f = [];
    for (let i = 0; i < H.length; i++) p.setY(i, H[i]);
    for (let j = 0; j < 400; j++)
      for (let i = 0; i < 400; i++) {
        if (size > 50000 && i >= 175 && i < 225 && j >= 175 && j < 225) continue;
        let n = j * 401 + i;
        if (H[n] < -1 && H[n + 1] < -1 && H[n + 401] < -1 && H[n + 402] < -1) continue;
        f.push(n, n + 401, n + 1, n + 1, n + 401, n + 402);
      }
    g.setIndex(f);
    g.computeVertexNormals();
    let m = new T.MeshStandardMaterial({ map: tx, roughness: 1, metalness: 0, color: 0xdfe3e3 });
    m.name = key + ' Land Cover';
    m.customProgramCacheKey = () => key;
    m.onBeforeCompile = (shader) => {
      shader.uniforms.maskCoast = { value: size < 50000 ? maskNear : maskFar };
      shader.fragmentShader =
        'uniform sampler2D maskCoast;\n' +
        shader.fragmentShader.replace(
          '#include <map_fragment>',
          '#include <map_fragment>\nif(texture2D(maskCoast,vMapUv).r<.5) discard;'
        );
    };
    let terr = new T.Mesh(g, m);
    terr.name = key;
    terr.receiveShadow = true;
    geo.add(terr);
  }
  geo.userData = {
    attribution:
      '© ESA WorldCover project 2021 / Contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium. CC BY 4.0. Terrain Tiles by Mapzen and contributors.',
    longitude: 9.405,
    latitude: 0.394,
    extent: 327680,
  };
};
function noiseTexture() {
  const n = 512,
    buf = new Float32Array(n * n);
  for (let [size, amp] of [
    [8, 1.6],
    [16, 1.32],
    [32, 1],
    [64, 0.6],
    [128, 0.31],
    [256, 0.126],
    [512, 0.066],
  ]) {
    const a = Float32Array.from({ length: size * size }, () => random() - 0.5);
    for (let i = 0; i < n; i++)
      for (let j = 0; j < n; j++) {
        let x = ((j + i * 0.5) / n) * size,
          y = (i * size) / n,
          fx = x % 1,
          fy = y % 1;
        let l = Math.floor(x) % size,
          b = Math.floor(y) % size,
          r = (l + 1) % size,
          t = (b + 1) % size;
        fx = fx * fx * (3 - 2 * fx);
        fy = fy * fy * (3 - 2 * fy);
        buf[i * n + j] +=
          amp * mix(mix(a[b * size + l], a[b * size + r], fx), mix(a[t * size + l], a[t * size + r], fx), fy);
      }
  }
  const d = new Uint8Array(4 * buf.length);
  for (let i = 0; i < n; i++)
    for (let j = 0; j < n; j++) {
      let k = i * n + j;
      let norm = v(
        (buf[i * n + ((j + 1) % n)] - buf[i * n + ((j + n - 1) % n)]) * 1.51,
        (buf[((i + 1) % n) * n + j] - buf[((i + n - 1) % n) * n + j]) * 2.32,
        1
      ).normalize();
      for (let a = 0; a < 3; a++) d[4 * k + a] = 127.5 + 127 * norm.getComponent(a);
      d[4 * k + 3] = 255;
    }
  const tx = new T.DataTexture(d, n, n, T.RGBAFormat);
  tx.generateMipmaps = true;
  tx.minFilter = T.LinearMipmapLinearFilter;
  tx.magFilter = T.LinearFilter;
  tx.wrapS = tx.wrapT = T.RepeatWrapping;
  tx.needsUpdate = true;
  return tx;
}
export function world(scene, renderer) {
  sky.mapping = T.EquirectangularReflectionMapping;
  const dome = new T.Mesh(
    new T.SphereGeometry(1, 60, 28),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      depthTest: false,
      uniforms: { domeMap: { value: sky }, horizon: { value: new T.Color(0x9eb4c0) } },
      vertexShader:
        'varying vec3 ray; void main(){ray=position;gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position.z=.99*gl_Position.w;}',
      fragmentShader: `varying vec3 ray; uniform sampler2D domeMap; uniform vec3 horizon;
 void main(){
 vec3 d=normalize(ray);vec2 st=vec2(fract(.5+(atan(d.z,d.x)+3.354)/6.2831853),asin(clamp(d.y,-1.,1.))/3.14159265+.5);
 vec3 c=texture2D(domeMap,st).rgb;
 gl_FragColor=vec4(c*1.27,1.);
 #include <tonemapping_fragment>
 gl_FragColor.rgb=mix(horizon,gl_FragColor.rgb,smoothstep(-.006,.114,d.y));
 #include <colorspace_fragment>
 }`,
    })
  );
  dome.userData.noAO = true;
  dome.frustumCulled = false;
  dome.renderOrder = -100;
  scene.add(dome);
  scene.backgroundRotation.y = -1.33;
  scene.environment = sky;
  scene.environmentIntensity = 0.81;
  scene.environmentRotation.y = scene.backgroundRotation.y;
  scene.fog = new T.FogExp2(0x9eb4c0, 0.000053);
  const sunlamp = new T.DirectionalLight(0xffe4bb, 3.12);
  sunlamp.position.copy(sun).multiplyScalar(6000);
  scene.add(sunlamp, sunlamp.target);
  sunlamp.castShadow = true;
  sunlamp.shadow.mapSize.set(3072, 3072);
  Object.assign(sunlamp.shadow.camera, {
    left: -1830,
    right: 1830,
    top: 1830,
    bottom: -1830,
    near: 500,
    far: 12000,
  });
  sunlamp.shadow.camera.updateProjectionMatrix();
  sunlamp.shadow.bias = -0.000045;
  sunlamp.shadow.normalBias = 0.54;
  scene.add(new T.HemisphereLight(0xb1d3ef, 0x8fa8ab, 0.49));
  const wave = new Water(new T.PlaneGeometry(425000, 425000, 32, 32), {
    textureWidth: 896,
    textureHeight: 512,
    waterNormals: noiseTexture(),
    sunDirection: sun.clone(),
    sunColor: 0xffd799,
    waterColor: 0x15566b,
    distortionScale: 16,
    fog: true,
  });
  wave.material.uniforms.size.value = 0.78;
  wave.material.uniforms.shore = { value: sea };
  for (let [k, t] of Object.entries({ maskNear, maskFar, low, high }))
    wave.material.uniforms[k] = { value: t };
  wave.material.fragmentShader = wave.material.fragmentShader
    .replace(
      'uniform vec3 waterColor;',
      'uniform vec3 waterColor; uniform sampler2D shore,maskNear,maskFar,low,high;'
    )
    .replace('vec3( 1.5, 1.0, 1.5 )', 'vec3( .94, 1.0, .94 )')
    .replace('100.0, 2.0, 0.5', '145.0, 3.9, 0.5')
    .replace('float rf0 = 0.3;', 'float rf0 = .105;')
    .replace(
      'vec3 outgoingLight = albedo;',
      `
 vec2 q=worldPosition.xz;
 vec2 st=q*vec2(1.,-1.)/40960.+.5;
 float r=length(q);
 float nearBeach=texture2D(shore,st).r*(1.-smoothstep(16000.,20350.,r));
 float shoal=max(nearBeach,.64*exp(-abs(r-2920.)/370.));
 vec3 body=mix(vec3(.003,.029,.049),vec3(.006,.046,.061),1.-smoothstep(1450.,6300.,r));
 body=mix(body,vec3(.025,.103,.111),shoal);
 float diffuse=.93+surfaceNormal.z*.52+surfaceNormal.x*.36;
 float a=1.-smoothstep(1070.,1570.,r);
 float brightSpots=smoothstep(.82,.996,nearBeach)*.26;
 float glint=pow(max(0., dot(normalize(eyeDirection+sunDirection),surfaceNormal)),370.);
 float f=clamp(.048+.79*pow(1.-theta,4.4),.052,.86);
 vec3 outgoingLight=mix(body*diffuse,mix(reflectionSample,vec3(.64,.73,.75),.065),f);
 outgoingLight=outgoingLight*(1.-a*.52)*(.59+.41*getShadowMask())+
 (glint*3.3+.055*specularLight.r)*sunColor*getShadowMask()+vec3(brightSpots*(.65+noise.x));
 vec2 uv2=q*vec2(1.,-1.)/327680.+.5;
 vec2 bound=abs(uv2-.5);
 float useNear=1.-step(.0625,max(bound.x,bound.y));
 vec3 colorLand=mix(texture2D(low,uv2).rgb,texture2D(high,st).rgb,useNear);
 float coverage=mix(texture2D(maskFar,uv2).r,texture2D(maskNear,st).r,useNear);
 if(max(bound.x,bound.y)<.5)outgoingLight=mix(outgoingLight,colorLand*.76,smoothstep(.26,.76,coverage));
 `
    );
  wave.rotation.x = -PI / 2;
  wave.name = 'Gulf of Guinea';
  wave.receiveShadow = true;
  scene.add(wave);
  // A light-weight ocean proxy for exchange formats.
  const proxy = new T.Mesh(
    new T.PlaneGeometry(425000, 425000, 16, 16).rotateX(-PI / 2),
    new T.MeshStandardMaterial({ color: 0x17465a, metalness: 0.38, roughness: 0.24 })
  );
  proxy.name = 'Ocean surface';
  proxy.material.name = 'Atlantic';
  proxy.visible = false;
  geo.add(proxy);
  return { sunlamp, wave, proxy };
}
