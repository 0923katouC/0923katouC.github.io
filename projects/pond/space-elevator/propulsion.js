import * as T from './three.mjs';
import { parts } from './car/kit.js';
import { nacelles } from './car/pods.js?v=20261229d';
import { smooth } from './flight.mjs?v=20261229d';

// Two concentric surfaces per bell. A denser core gives the exhaust colour
// against a sunlit sky. A separate additive mixing layer lights its perimeter.
export const CELLS = 10;
const vertexShader = `
  #include <common>
  #include <logdepthbuf_pars_vertex>
  uniform float time, rocket, sheath, power;
  varying vec3 flow;
  varying float facing;
  void main() {
    float t = 1. - uv.y;
    float angle = uv.x * 6.2831853;
    float phase = t + .18*t*(1.-t);
    float cell = ${CELLS}. * phase + .038*sin(12.*time + 11.*t)*sin(3.14159*t);
    float compression = .5 - .5*cos(6.2831853*cell);
    // The cells are locked to the bell. Gas crosses them in a fraction
    // of a second. Keep azimuthal harmonics integral across the UV seam.
    float packet=t-4.75*time;
    float eddy = sin(angle*5.+10.7*packet)+.45*sin(9.*angle-14.8*packet);
    float pinch = 1. - (.22+.13*rocket) * compression * (1.-.63*t);
    float radius = .92 * (1. + .17*t) * pinch * (1. - .68*smoothstep(.63,1.,t));
    radius = mix(radius, 1.45+2.12*t+.26*t*eddy, sheath);
    radius *= 1. + (.018 + .075*t)*eddy;
    vec3 jet = position;
    jet.xz *= radius;
    jet.xz += t*t*vec2(.14*sin(11.2*packet), .17*cos(9.5*packet));
    vec4 view = modelViewMatrix*vec4(jet,1.);
    facing = abs(dot(normalize(-view.xyz), normalize(normalMatrix*normal)));
    flow = vec3(angle, t, cell);
    gl_Position = projectionMatrix*view;
    #include <logdepthbuf_vertex>
  }`;
const fragmentShader = `
  #include <common>
  #include <logdepthbuf_pars_fragment>
  uniform float time, rocket, sheath, power;
  varying vec3 flow;
  varying float facing;
  void main() {
    #include <logdepthbuf_fragment>
    float a = flow.x, t = flow.y, phase = fract(flow.z);
    float d = abs(phase-.5);
    float ring = 1. - smoothstep(.016,.117+min(.045,fwidth(flow.z)),d);
    float core = smoothstep(.1,1.,facing);
    float shock = 1.-smoothstep(.018,.131,abs(d-.42*(1.-core)));
    float adv=t-4.75*time;
    float strand=t-6.25*time;
    float envelope=.5+.5*cos(11.2*adv+1.47*sin(2.*a)+.38*cos(7.*a+6.*adv));
    float fibers=.48+.19*sin(5.*a+9.2*adv)+.17*cos(9.*a-12.*strand)+.14*sin(16.*a+7.8*strand);
    float stream=pow(envelope,2.)*(.41+.97*fibers);
    float flame = (1. - smoothstep(.935+.037*fibers,1.,t)) * (1. - .36*t);
    float pulse = (.98+.02*sin(18.2*time)) * (.56+.22*fibers+.88*stream);
    float axial = pow(core, 2.);
    vec3 edge = mix(vec3(.006,.19,1.19),vec3(.52,.19,.016),rocket);
    vec3 gas = mix(vec3(.024,.60,1.54),vec3(1.88,.89,.032),rocket);
    vec3 white = mix(vec3(.78,1.69,2.9),vec3(2.78,2.38,1.16),rocket);
    float diamond = ring*(.32+.38*core)+.51*shock*core+1.32*exp(-t*19.);
    vec3 color = mix(edge,gas,smoothstep(.07,.64,core)*(1.-smoothstep(.23,.98,t)));
    color *= .34+.33*fibers+.34*axial;
    color += gas*.64*stream;
    color += white * (diamond*(1.38-.53*t) + .31*axial*(1.-t));
    float alpha = (.16+.49*core+.26*ring+.14*stream) * flame;
    if (sheath>.5) {
      color = mix(edge,gas,.16+.76*axial*(1.-smoothstep(.33,.91,t))) + (.16*shock+.29*ring)*white;
      float fast=pow(max(0.,.5+.5*cos(10.3*strand+4.*a)),3.);
      color+=gas*(.18*fast+.51*stream);
      alpha = (.033+.36*axial)*flame*(.25+.35*fibers+.82*stream+.28*fast)*(.89-.47*t);
    }
    gl_FragColor = vec4(color*pulse,clamp(alpha*power,0.,1.));
  }`;

export function exhaust() {
  const jets = [],
    clock = { value: 0 },
    rocket = { value: 0 },
    power = { value: 0 };
  const geometry = new T.CylinderGeometry(1, 1, 1, 24, 160, true).translate(0, -0.5, 0);
  const materials = [0, 1].map(
    (layer) =>
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        toneMapped: false,
        blending: layer ? T.AdditiveBlending : T.NormalBlending,
        uniforms: { time: clock, rocket, power, sheath: { value: layer } },
        vertexShader,
        fragmentShader,
      })
  );
  for (const bell of parts.filter((o) => o.name.includes('_Ignition'))) {
    const group = new T.Group();
    group.name = 'Exhaust_' + bell.name;
    group.rotation.y = jets.length * 2.39996323;
    group.position.copy(bell.position);
    group.position.y -= 0.352;
    for (const [i, mat] of materials.entries()) {
      const layer = new T.Mesh(geometry, mat);
      layer.renderOrder = 4 + i;
      group.add(layer);
    }
    bell.parent.add(group);
    jets.push({ group, bell });
  }
  return (f, z) => {
    // Extend, roll on opposed journals, seat again. The bells are children of
    // the moving case, so both the mouths and the plumes reverse together.
    for (const { motor, axle, sign } of nacelles) {
      motor.position.x = z.extension;
      motor.rotation.x = sign * Math.PI * smooth(0.13, 0.87, z.flip);
      axle.scale.x = 0.1 + motor.position.x;
    }
    clock.value = f.flow.seconds;
    power.value = z.burn;
    rocket.value = z.rocket;
    // Power fixes the envelope. Short correlated pressure fluctuations give
    // the train a moving tip even during the two constant-acceleration burns.
    const pulse = 1 + 0.012 * Math.sin(clock.value * 4.7) + 0.006 * Math.sin(clock.value * 11.4);
    for (const [i, { group, bell }] of jets.entries()) {
      bell.visible = group.visible = z.burn > 0.002;
      group.scale.y = z.jetLength * (pulse + 0.007 * Math.sin(1.85 * i + clock.value * 16.7));
      group.scale.x = group.scale.z = 0.56 + 0.44 * z.burn;
    }
  };
}
