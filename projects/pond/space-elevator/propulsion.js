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
    float eddy = sin(angle*5. + 19.*t - time*13.) + .5*sin(9.*angle-35.*t+time*21.);
    float pinch = 1. - (.22+.13*rocket) * compression * (1.-.63*t);
    float radius = .92 * (1. + .17*t) * pinch * (1. - .68*smoothstep(.63,1.,t));
    radius = mix(radius, 1.45+2.12*t+.26*t*eddy, sheath);
    radius *= 1. + (.018 + .075*t)*eddy;
    vec3 jet = position;
    jet.xz *= radius;
    jet.xz += t*t*vec2(.16*sin(35.*t-17.*time), .21*cos(31.*t-21.*time));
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
    float s = time*38. - t*173.;
    float fibers = .53+.22*sin(7.*a+s)+.14*cos(11.*a-.61*s)+.1*sin(19.*a+2.1*s);
    float flame = (1. - smoothstep(.935+.037*fibers,1.,t)) * (1. - .36*t);
    float pulse = (.95+.05*sin(18.2*time)) * (.87+.26*fibers);
    float axial = pow(core, 2.);
    vec3 edge = mix(vec3(.006,.19,1.19),vec3(.52,.19,.016),rocket);
    vec3 gas = mix(vec3(.024,.60,1.54),vec3(1.88,.89,.032),rocket);
    vec3 white = mix(vec3(.78,1.69,2.9),vec3(2.78,2.38,1.16),rocket);
    float diamond = ring*(.32+.38*core)+.51*shock*core+1.32*exp(-t*19.);
    vec3 color = mix(edge,gas,smoothstep(.07,.64,core)*(1.-smoothstep(.23,.98,t)));
    color *= .41+.37*fibers+.45*axial;
    color += white * (diamond*(1.38-.53*t) + .31*axial*(1.-t));
    float alpha = (.17+.58*core+.24*ring) * flame;
    if (sheath>.5) {
      color = mix(edge,gas,.16+.76*axial*(1.-smoothstep(.33,.91,t))) + (.16*shock+.29*ring)*white;
      alpha = (.045+.41*axial)*flame*(.41+.68*fibers)*(.84-.45*t);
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
    clock.value = f.t;
    power.value = z.burn;
    rocket.value = z.rocket;
    // Power fixes the envelope. Short correlated pressure fluctuations give
    // the train a moving tip even during the two constant-acceleration burns.
    const pulse = 1 + 0.031 * Math.sin(f.t * 4.7) + 0.017 * Math.sin(f.t * 11.4);
    for (const [i, { group, bell }] of jets.entries()) {
      bell.visible = group.visible = z.burn > 0.002;
      group.scale.y = z.jetLength * (pulse + 0.016 * Math.sin(1.85 * i + f.t * 16.7));
      group.scale.x = group.scale.z = 0.56 + 0.44 * z.burn;
    }
  };
}
