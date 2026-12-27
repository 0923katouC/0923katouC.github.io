import * as T from '../../games/rooftop-reunion/vendor/three.module.min.js';
import { EffectComposer } from '../model-kit/render.js';
import { RenderPass } from '../model-kit/render.js';
import { OutputPass } from '../model-kit/render.js';
import { ShaderPass } from '../model-kit/render.js';
import { GTAOPass } from '../model-kit/render.js';
export function grade(r, s, c) {
  const target = new T.WebGLRenderTarget(4, 4, {
    type: r.extensions.has('EXT_color_buffer_float') ? T.HalfFloatType : T.UnsignedByteType,
    samples: matchMedia('(pointer:coarse)').matches ? 0 : 4,
  });
  const fx = new EffectComposer(r, target);
  const ao = new GTAOPass(s, c, 4, 4);
  // Ordinary depth for AO reconstruction. The main distant pass retains logarithmic depth.
  ao.normalMaterial.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <logdepthbuf_fragment>', '');
  };
  const old = ao.render.bind(ao);
  ao.render = (...args) => {
    const a = [];
    s.traverse((o) => {
      if (o.userData.noAO || o.isWater) a.push(o);
    });
    let vis = a.map((o) => o.visible);
    a.forEach((o) => (o.visible = false));
    old(...args);
    a.forEach((o, i) => (o.visible = vis[i]));
  };
  ao.updateGtaoMaterial({
    radius: 54,
    thickness: 66,
    scale: 1.98,
    distanceExponent: 1.43,
    distanceFallOff: 0.78,
    samples: 24,
  });
  ao.updatePdMaterial({ radius: 5, samples: 12 });
  ao.blendIntensity = 0.91;
  fx.addPass(new RenderPass(s, c));
  fx.addPass(ao);
  fx.addPass(new OutputPass());
  const film = new ShaderPass({
    uniforms: { tDiffuse: { value: null }, size: { value: new T.Vector2(1400, 800) } },
    vertexShader:
      'varying vec2 coord; void main(){coord=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform sampler2D tDiffuse;
 uniform vec2 size;
 varying vec2 coord;
 void main(){
 vec2 t=1./size;
 vec3 color=texture2D(tDiffuse,coord).rgb;
 vec3 blur=(texture2D(tDiffuse,coord+t*vec2(1.,0.)).rgb+texture2D(tDiffuse,coord-t*vec2(1.,0.)).rgb+texture2D(tDiffuse,coord+t*vec2(0.,1.)).rgb+texture2D(tDiffuse,coord-t*vec2(0.,1.)).rgb)*.25;
 color=color+(color-blur)*.21;
 float f=dot(color, vec3(.2126,.7152,.0722));
 color=mix(vec3(f),color,.88);
 color+=vec3(.001,.018,.032)*(1.-f)*.81+vec3(.033,.008,-.022)*f*f;
 vec2 uv=coord-.5;
 color*=1.035-.36*dot(uv,uv);
 float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));
 gl_FragColor=vec4(color+(grain-.5)*.013,1.);
 }`,
  });
  fx.addPass(film);
  return {
    size(w, h) {
      fx.setSize(w, h);
      film.uniforms.size.value.set(w, h);
    },
    frame(radius) {
      ao.gtaoMaterial.uniforms.radius.value = radius;
      ao.gtaoMaterial.uniforms.thickness.value = radius * 1.41;
      fx.render();
    },
  };
}
