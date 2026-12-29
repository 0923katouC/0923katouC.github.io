// Seamless, linear data map. R = paint weathering, G = runoff streaks,
// B = replaced cladding / seams, A = small illuminated maintenance bays.
// Each octave tiles, including the anisotropic runoff. The GPU mip chain
// integrates the detail as a 30 km structure recedes to a few hundred pixels.
function patina(T) {
  const n = 1024,
    size = n * n,
    data = new Uint8Array(size * 4);
  let seed = 35149;
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  function fractal(channel, octaves) {
    const out = new Float32Array(size);
    for (const [nx, ny, amplitude] of octaves) {
      const values = Float32Array.from({ length: nx * ny }, () => amplitude * (rand() - 0.5));
      for (let y = 0, i = 0; y < n; y++) {
        const v = (y * ny) / n,
          j = v | 0,
          f = v - j,
          t = f * f * (3 - 2 * f);
        const r = j * nx,
          b = ((j + 1) % ny) * nx;
        for (let x = 0; x < n; x++, i++) {
          const u = (x * nx) / n,
            k = u | 0,
            l = (k + 1) % nx,
            g = u - k,
            a = g * g * (3 - 2 * g);
          const left = values[r + k] * (1 - t) + values[b + k] * t;
          const right = values[r + l] * (1 - t) + values[b + l] * t;
          out[i] += left + a * (right - left);
        }
      }
    }
    for (let i = 0; i < size; i++) data[i * 4 + channel] = Math.max(0, Math.min(255, 128 + out[i] * 255));
  }
  fractal(0, [
    [5, 5, 0.61],
    [13, 13, 0.46],
    [32, 32, 0.37],
    [72, 72, 0.29],
    [158, 158, 0.23],
    [322, 322, 0.18],
    [651, 651, 0.17],
    [1024, 1024, 0.15],
  ]);
  fractal(1, [
    [17, 3, 0.49],
    [49, 8, 0.4],
    [127, 14, 0.37],
    [281, 21, 0.37],
    [542, 37, 0.31],
    [1024, 57, 0.28],
  ]);
  for (let y = 0; y < n;) {
    const h = Math.min(n - y, 8 * (1 + ((rand() * 6) | 0)));
    for (let x = 0; x < n;) {
      const w = Math.min(n - x, 8 * (2 + ((rand() * 11) | 0)));
      const val = 78 + rand() * 107,
        patch = rand() < 0.41,
        lamp = patch && rand() < 0.36;
      for (let j = 0; j < h; j++)
        for (let i = 0; i < w; i++) {
          const a = (x + i + (y + j) * n) * 4;
          const joint = j === 0 || i === 0,
            lip = j === h - 1 || i === 1;
          const vent = patch && j >= h - 10 && j < h - 3 && i > 5 && i < w * 0.68;
          data[a + 2] = joint ? 24 : lip ? 208 : vent ? (j % 2 ? 46 : 96) : val;
          data[a + 3] = lamp && vent && j === h - 6 && i % 6 < 4 ? 255 : 0;
        }
      x += w;
    }
    y += h;
  }
  const tex = new T.DataTexture(data, n, n);
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.magFilter = T.LinearFilter;
  tex.minFilter = T.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.anisotropy = 1;
  tex.needsUpdate = true;
  return tex;
}

const varyings = `
varying vec3 steelPoint,steelFace;
varying vec2 sectorSeed;
`;
const vertex = `
  steelPoint=position;
  steelFace=normal;
  // The instance number is stable through all view, flap and split changes.
  // Sample in part space so moving hardware carries its own scratches.
  float id=1.;
  #ifdef USE_INSTANCING
    id+=float(gl_InstanceID);
  #endif
  sectorSeed=fract(id*vec2(.754877666,.56984029));
  #ifdef USE_MAP
    vMapUv+=sectorSeed;
  #endif
  #ifdef USE_BUMPMAP
    vBumpMapUv+=sectorSeed;
  #endif
`;
const weather = `
  uniform sampler2D steelWeather;
  vec4 coat(vec2 p,vec2 shift){return texture2D(steelWeather,p+shift);}
`;
const paint = `
  vec3 w=abs(normalize(steelFace));
  w*=w;w*=w;w/=max(.0001,w.x+w.y+w.z);
  vec2 coords=w.x>w.y&&w.x>w.z?steelPoint.zy:w.y>w.z?steelPoint.xz:steelPoint.xy;
  vec4 broad=coat(coords/5700.,sectorSeed);
  vec4 detail=coat(coords/1460.,sectorSeed.yx+.37);
  float rain=mix(broad.g,detail.g,.41);
  float soil=smoothstep(.38,.78,rain+.36*(broad.r-.5))*(1.-.87*w.y);
  float bleach=smoothstep(.16,.81,.66*broad.r+.34*detail.r);
  float soot=(1.-smoothstep(2590.,3590.,length(steelPoint.xz)))*
             smoothstep(9150.,10600.,steelPoint.y+500.*(detail.r-.5));
  float sheet=clamp(.97+.87*(broad.b-.48)+.64*(detail.b-.45),.36,1.73);
  float value=sheet*mix(.59,1.97,bleach)*mix(.87,1.15,sectorSeed.x);
  vec3 tint=mix(vec3(.86,.93,1.03),vec3(1.06,1.025,.96),smoothstep(.29,.82,broad.g));
  diffuseColor.rgb*=value*tint*mix(vec3(1.),vec3(.53,.49,.45),soil);
  diffuseColor.rgb*=1.-.58*soot;
  float salt=w.y*smoothstep(.51,.89,detail.r+.34*(broad.r-.5));
  diffuseColor.rgb+=salt*vec3(.042,.046,.048);
`;
export function weatherize(T, materials) {
  const atlas = patina(T);
  for (const key of [
    'metal',
    'plate',
    'floor',
    'armour',
    'bronze',
    'brushed',
    'alloy',
    'enamel',
    'basalt',
    'black',
  ]) {
    const mat = materials[key];
    mat.customProgramCacheKey = () => 'pe01-weather';
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.steelWeather = { value: atlas };
      shader.vertexShader =
        varyings + shader.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\n' + vertex);
      shader.fragmentShader =
        varyings +
        weather +
        shader.fragmentShader
          .replace('#include <color_fragment>', '#include <color_fragment>\n' + paint)
          .replace(
            '#include <roughnessmap_fragment>',
            `
          #include <roughnessmap_fragment>
          roughnessFactor=clamp(roughnessFactor+.16*(rain-.5)+.17*soot+.18*(detail.r-.5),.31,.97);
        `
          )
          .replace(
            '#include <metalnessmap_fragment>',
            `
          #include <metalnessmap_fragment>
          metalnessFactor*=1.-.51*soil-.32*soot;
          totalEmissiveRadiance+=vec3(.89,.57,.3)*detail.a*(1.-w.y)*(1.-soot);
        `
          );
    };
  }
}
