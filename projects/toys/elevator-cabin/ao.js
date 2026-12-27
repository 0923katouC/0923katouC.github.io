import * as T from '../../games/rooftop-reunion/vendor/three.module.min.js';
import { EffectComposer } from '../model-kit/render.js';
import { OutputPass } from '../model-kit/render.js';
import { RenderPass } from '../model-kit/render.js';
import { GTAOPass } from '../model-kit/render.js';

export function makeAO(r, s, c) {
  const target = new T.WebGLRenderTarget(4, 4, {
    type: r.extensions.has('EXT_color_buffer_float') ? T.HalfFloatType : T.UnsignedByteType,
    samples: matchMedia('(pointer:coarse)').matches ? 0 : 4,
  });
  const fx = new EffectComposer(r, target);
  const ao = new GTAOPass(s, c, 4, 4);
  ao.updateGtaoMaterial({
    radius: 1.86,
    thickness: 2.5,
    scale: 1.55,
    distanceExponent: 1.6,
    distanceFallOff: 0.85,
    samples: 22,
  });
  ao.updatePdMaterial({ radius: 5, samples: 10 });
  ao.blendIntensity = 1;
  fx.addPass(new RenderPass(s, c));
  fx.addPass(ao);
  fx.addPass(new OutputPass());
  return fx;
}
