import * as T from './three.mjs';
import { clamp, smooth, mix } from './flight.mjs?v=20261229c';
import { effect, seeds } from './air-effects.js?v=20261229c';

// The liquid cores, droplets and vapour use the same outlets and impact
// curve in car coordinates. Flight time, not frame history, drives the flow.
const PORTS = 24;
const manifold = `
  uniform vec3 nozzle;
  uniform float time, heat, spray, evaporated, vapor;
  const float pitch=6.28318530718/${PORTS}.;
  vec3 rim(float a){
    return vec3(cos(a)*nozzle.x,nozzle.y,sin(a)*nozzle.z);
  }
  vec3 contact(float a){
    // Hot jets intercept the forebody of the bow shock. A cold spray travels
    // further before dispersing. The returning gas is carried aft from here.
    float r=.816+.016*sin(5.*a+time*3.1)+.011*cos(9.*a-time*5.);
    float y=-21.67+14.4*(1.-sqrt(1.-r*r));
    vec3 hot=vec3(26.7*r*cos(a),y,22.3*r*sin(a));
    float spread=.84+.066*sin(5.*a-time*3.2)+.052*cos(9.*a+time*2.49);
    vec3 cold=vec3(27.7*spread*cos(a),nozzle.y-4.7*spread,23.8*spread*sin(a));
    return mix(cold,hot,evaporated);
  }
  vec3 stream(float a,float s){
    vec3 p=mix(rim(a),contact(a),s);
    p.y-=s*(1.-s)*(6.4+1.7*heat);
    p+=vec3(-sin(a),0.,cos(a))*s*s*(.78+sin(a*4.+1.26*time));
    return p;
  }
`;

// All surfaces are local to the car, in metres. The heat pulse comes from the
// trajectory. Material loss is an artistic exposure curve, not a thermal solve.
export function thermalShield(root, texture) {
  const u = {
    volume: { value: texture },
    time: { value: 0 },
    heat: { value: 0 },
    nozzle: { value: new T.Vector3() },
    prime: { value: 0 },
    spray: { value: 0 },
    evaporated: { value: 0 },
    vapor: { value: 0 },
    frost: { value: 0 },
    wear: { value: 0 },
    growth: { value: 0 },
  };
  // A shallow, faceted convex cap freezes onto the deployed grid. The raised
  // perimeter and the centre are one connected surface, visible in silhouette.
  const cap = effect(
    root,
    'Ablative ice mantle',
    new T.RingGeometry(0.0001, 1, 144, 46),
    u,
    `
    uniform float frost, wear;
    uniform highp sampler3D volume;
    varying vec3 p, v;
    varying float radius;
    void main() {
      radius=length(position.xy);
      vec2 axis=position.xy*vec2(18.4,15.8);
      float rad2=radius*radius;
      float facet=textureLod(volume, vec3(axis*.018,.43),0.).r-.5;
      float thickness=frost*(1.-wear*.75);
      float y=-15.19-4.42*thickness+rad2*(2.21+2.54*thickness)+2.85*rad2*rad2*rad2;
      p=vec3(axis.x,y,axis.y)+vec3(.13*axis.x,1.,.15*axis.y)*facet*(.32+.66*wear);
      p.xz*=.88+.12*frost;
      vec4 view=modelViewMatrix*vec4(p,1.);
      v=view.xyz;
      gl_Position=projectionMatrix*view;`,
    `
    uniform highp sampler3D volume;
    uniform float frost, wear, heat, time;
    varying vec3 p, v;
    varying float radius;
    vec2 site(vec2 p) {
      vec3 q=fract(vec3(p.xyx)*vec3(.1031,.11369,.13787));
      q+=dot(q,q.yzx+19.19);
      return .16+.68*fract((q.xx+q.yz)*q.zy);
    }
    vec2 cracks(vec2 p) {
      vec2 st=floor(p), uv=fract(p);
      vec2 d=vec2(8.);
      for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++) {
        vec2 q=vec2(float(x),float(y));
        vec2 r=q+site(st+q)-uv;
        float a=dot(r,r);
        d=vec2(min(d.x,a),min(d.y,max(d.x,a)));
      }
      return vec2(sqrt(d.y)-sqrt(d.x),d.x);
    }
    void main(){
      vec3 n=normalize(cross(dFdx(v),dFdy(v)));
      float edge=pow(1.-abs(dot(n,normalize(v))),2.);
      float band=textureLod(volume,p*.028,.0).r;
      float snow=textureLod(volume,p*.097,.0).r;
      // Wet ice keeps flowing over the exposed surface between the outlets.
      float wet=textureLod(volume,vec3(p.xz*.04, .041*time),.0).r;
      float wash=.5+.5*sin(3.9*length(p.xz)-16.*time+6.*wet);
      snow=mix(snow,.55*wet+.45*wash,.55*heat);
      vec2 fracture=cracks(p.xz*.29+.23*band+.082*snow);
      float vein=1.-smoothstep(.005,.024,fracture.x);
      float fill=smoothstep(0.,1.,frost);
      if(radius>fill*1.32+(band-.5)*.24 || (wear>.45 && band+.36*snow<.53*wear)) discard;
      float glint=pow(max(.0,dot(n,normalize(vec3(-.4,.18,1.)))),17.);
      float blue=clamp(.18+.53*band+.18*snow+.24*fracture.y+.48*edge,0.,1.);
      vec3 ice=mix(vec3(.008,.046,.114),vec3(.18,.52,.76),blue*blue);
      ice+=vec3(.34,.72,.9)*vein*(.42+band)+vec3(.26,.39,.48)*glint;
      ice+=vec3(.22,.37,.46)*smoothstep(.69,.99,snow);
      float melt=heat*(.21+.49*radius*radius+.33*vein+.36*wear-.21*wash);
      ice=mix(ice,vec3(1.1,.17,.024),smoothstep(.55,1.35,melt));
      ice+=vec3(1.24,.54,.05)*heat*(.23*edge+.36*vein);
      ice+=vec3(.03,.21,.34)*wash*heat*wet;
      gl_FragColor=vec4(ice,1.);`,
    0,
    false,
    true
  );

  // A curved stagnation zone continues into a turbulent annular shear layer.
  // Blend forward and rear portions separately so the hull stays legible.
  const bow = effect(
    root,
    'Bow shock and plasma sheath',
    new T.CylinderGeometry(1, 1, 1, 128, 96, true),
    u,
    `
    uniform float heat, time;
    uniform highp sampler3D volume;
    varying vec3 p;
    varying float a, s, front;
    void main(){
      s=1.-uv.y; a=uv.x*6.2831853;
      vec2 dir=vec2(sin(a),cos(a));
      float base=min(1.,s/.32);
      float tail=max(0.,(s-.32)/.68);
      float r=sin(1.570796*base);
      float y=-21.67+(1.-cos(1.570796*base))*14.4+tail*(31.+56.*heat);
      float ripple=textureLod(volume, vec3(dir*.23,.006*y-.36*time),0.).r-.5;
      float eddy=sin(8.*a-.14*y+.84*time)+.46*sin(19.*a-.1*y-1.6*time)+.35*cos(27.*a+.12*y+.87*time);
      vec2 rad=vec2(26.7,22.3)*r+tail*(7.+3.7*eddy)+ripple*(.33+4.*tail)+.62*eddy*r;
      p=vec3(dir.x*rad.x,y,dir.y*rad.y);
      vec4 v=modelViewMatrix*vec4(p,1.);
      front=dot(normalize(normalMatrix*vec3(dir.x,0.,dir.y)),normalize(-v.xyz));
      gl_Position=projectionMatrix*v;`,
    `
    uniform highp sampler3D volume;
    uniform float heat,time,vapor;
    varying vec3 p;
    varying float a,s,front;
    void main(){
      float tail=max(.0,(s-.32)/.68);
      vec3 q=vec3(.022*p.x,.0037*p.y-.24*time,.022*p.z);
      float n=.51*textureLod(volume,q,0.).r+.27*textureLod(volume,q*2.09,0.).r+
        .15*textureLod(volume,q*4.24,0.).r+.07*textureLod(volume,q*8.65,0.).r;
      float rib=.5+.5*sin(21.*a+.173*p.y-2.6*time+4.*n);
      float column=smoothstep(.25,.73,n+.09*rib);
      float crest=exp(-abs(s-.214-.056*(n-.5))*19.);
      float bow=1.-smoothstep(.20,.41,s);
      float veil=(1.-smoothstep(.11,.67,front)*smoothstep(.25,.46,s)*.86);
      float tongue=1.-smoothstep(.08,1.,tail*(1.63-1.02*column));
      float flux=(.26+1.03*column+.61*crest+.17*bow)*(.54+.55*heat)*(1.-.61*tail);
      vec3 c=mix(vec3(.45,.009,.005),vec3(2.25,.19,.012),smoothstep(.16,.83,flux));
      c=mix(c,vec3(3.18,1.12,.11),smoothstep(.84,1.46,flux));
      c=mix(c,vec3(3.52,2.51,1.19),smoothstep(1.35,1.86,flux));
      float opacity=(.095+.34*column+.14*crest+.046*bow)*veil*tongue*heat;
      float contactBand=exp(-abs(s-.196)*20.);
      float plume=.5+.5*cos(16.*a);
      opacity*=1.-.90*vapor*bow;
      opacity*=1.-.35*vapor*contactBand*plume;
      opacity*=1.-.50*vapor*smoothstep(.02,.69,front)*(1.-smoothstep(.22,.42,s));
      opacity*=1.-smoothstep(.68,.98,tail);
      gl_FragColor=vec4(c,opacity);`,
    8,
    true
  );

  const streaks = effect(
    root,
    'Ablation sparks',
    seeds(990, 5301),
    u,
    `
    attribute vec4 seed;
    uniform float heat, time;
    varying vec2 st;
    varying float age, intensity;
    void main() {
      age=fract(seed.x+time*(1.75+2.07*seed.z));
      float a=6.283185*seed.y+.084*age;
      float radius=22.+seed.w*4.+age*(7.+seed.z*12.);
      vec3 p=vec3(cos(a)*radius*1.12,-13.+age*(30.+seed.w*71.),sin(a)*radius*.91);
      vec3 dir=vec3(.26*cos(a),1.,.26*sin(a));
      vec4 v=modelViewMatrix*vec4(p,1.);
      vec3 axis=mat3(modelViewMatrix)*dir;
      v.xyz+=axis*position.y*(1.24+seed.z*11.)*(.48+.71*age);
      v.xy+=vec2(axis.y,-axis.x)*position.x*(.14+seed.w*.17);
      st=uv;
      intensity=heat*heat*(.24+.67*seed.w);
      gl_Position=projectionMatrix*v;`,
    `
    varying vec2 st;
    varying float age, intensity;
    void main(){
      float alpha=(1.-abs(st.x*2.-1.))*sin(3.14159*st.y)*(1.-age);
      gl_FragColor=vec4(mix(vec3(4.,2.32,.48),vec3(2.1,.064,.008),age),alpha*intensity);`,
    9,
    true
  );

  // Four opposing pairs of jets sweep the freezing front. The partial
  // parabolic arcs leave the deployed truss and meet the growing cap.
  const prime = effect(
    root,
    'Cooling manifold spray',
    seeds(1410, 727),
    u,
    `
    attribute vec4 seed;
    uniform float time, prime, frost;
    varying vec2 st;
    varying float gain;
    void main(){
      float t=fract(1.58*time+seed.x+.23*seed.y);
      float a=floor(seed.z*8.)*.78539816;
      float angle=a+(seed.w-.5)*.94;
      vec2 start=vec2(cos(a),sin(a))*vec2(12.28,9.48);
      float edge=clamp(smoothstep(.0,1.,frost)*1.32,.034,1.);
      vec2 goal=(edge+.13*(seed.y-.5))*vec2(18.4*cos(angle),15.8*sin(angle));
      vec2 xz=mix(start,goal,t)+t*(seed.y-.5)*vec2(-sin(angle),cos(angle));
      float hit=-15.32-4.42*frost+edge*edge*(2.21+2.54*frost)+2.85*pow(edge,6.);
      float y=mix(-13.02,hit,t)-3.65*t*(1.-t);
      vec3 velocity=vec3(goal.x-start.x,hit+13.02-3.65*(1.-2.*t),goal.y-start.y);
      vec4 v=modelViewMatrix*vec4(xz.x,y,xz.y,1.);
      vec3 axis=normalize(mat3(modelViewMatrix)*velocity);
      v.xyz+=axis*position.y*(.16+.63*seed.y);
      v.xy+=vec2(axis.y,-axis.x)*position.x*(.05+.15*seed.w);
      gl_Position=projectionMatrix*v;
      st=uv;
      gain=prime*(1.-.53*t)*(.47+seed.w*.44);`,
    `
    varying vec2 st;
    varying float gain;
    void main(){
      float a=(1.-abs(st.x*2.-1.))*sin(st.y*3.14159);
      gl_FragColor=vec4(.27,.81,1.62,gain*a);`,
    7,
    true
  );
  // The outward phase runs continuously from shield formation to recovery.
  const ports = new T.InstancedBufferGeometry().copy(new T.CylinderGeometry(1, 1, 1, 14, 26, true));
  ports.setAttribute(
    'port',
    new T.InstancedBufferAttribute(
      Float32Array.from({ length: PORTS }, (_, i) => i),
      1
    )
  );
  ports.instanceCount = PORTS;
  const streams = effect(
    root,
    'Radial slurry streams',
    ports,
    u,
    `
    ${manifold}
    attribute float port;
    varying vec3 flow;
    varying float facing;
    void main(){
      float a=port*pitch, s=1.-uv.y;
      vec3 tangent=vec3(-sin(a),0.,cos(a));
      vec3 p=stream(a,s);
      float roll=uv.x*6.283185;
      float phase=36.*s-26.*time+1.71*port;
      float swell=1.+.17*sin(phase+roll*3.)+.10*cos(15.*s+time*14.+5.*roll);
      float width=(.23+.32*s+2.82*s*s)*swell*(.91+.24*spray);
      vec3 radial=tangent*sin(roll)+vec3(0.,(.24+.52*(1.-s))*cos(roll),0.);
      p+=radial*width;
      vec4 view=modelViewMatrix*vec4(p,1.);
      facing=abs(dot(normalize(view.xyz),normalize(normalMatrix*radial)));
      flow=vec3(s,roll,phase);
      gl_Position=projectionMatrix*view;`,
    `
    ${manifold}
    varying vec3 flow;
    varying float facing;
    void main(){
      float s=flow.x;
      float band=.51+.29*sin(flow.z+4.*flow.y)+.15*cos(flow.z*1.72-flow.y*7.);
      float glint=pow(max(0.,1.-facing),2.)+smoothstep(.71,.93,band);
      vec3 water=mix(vec3(.006,.157,.43),vec3(.11,.67,1.16),band);
      water+=vec3(.43,.67,.81)*glint;
      water=mix(water,vec3(1.5,1.64,1.61),evaporated*smoothstep(.72,.99,s));
      float alpha=(.39+.30*band+.14*glint)*smoothstep(.0,.7,spray)*(1.-smoothstep(.49,1.,s));
      gl_FragColor=vec4(water,alpha);`,
    10
  );
  // Slender droplets and bright faceted fragments follow the pressurised jet.
  // The liquid and ice disappear at the interaction front as heat rises.
  const slurry = effect(
    root,
    'Water droplets and suspended ice',
    seeds(4200, 19967),
    u,
    `
    ${manifold}
    attribute vec4 seed;
    varying vec2 st;
    varying float life, grain, glint, phase;
    void main(){
      float a=floor(seed.x*${PORTS}.)*pitch;
      float s=fract(seed.y+time*(2.82+seed.z*.72));
      phase=s;
      grain=step(.72,seed.w);
      float angle=6.283185*seed.z+seed.w*14.7;
      float spread=(.29+4.25*s*s)*(.21+.99*seed.w);
      vec3 tangent=vec3(-sin(a),0.,cos(a));
      vec3 p=stream(a,s)+spread*(tangent*cos(angle)+vec3(0.,.57*sin(angle),0.));
      vec3 axis=normalize(mat3(modelViewMatrix)*(stream(a,s+.012)-stream(a,s)));
      vec4 v=modelViewMatrix*vec4(p,1.);
      float size=.076+.17*seed.w;
      float spin=angle+time*8.;
      vec2 fall=mat2(cos(spin),sin(spin),-sin(spin),cos(spin))*position.xy;
      v.xyz+=mix(axis*position.y*(.45+.77*seed.w)+vec3(axis.y,-axis.x,0.)*position.x*size,
                 vec3(fall,0.)*size*(.88+seed.w),grain);
      st=uv*2.-1.;
      glint=.5+.5*sin(2.*spin);
      life=clamp(spray*1.60,.0,1.)*smoothstep(.0,.11,s)*(1.-smoothstep(mix(.41,.78,evaporated),1.,s));
      gl_Position=projectionMatrix*v;`,
    `
    varying vec2 st;
    varying float life, grain, glint, phase;
    void main(){
      float r=mix(abs(st.x)*.9+abs(st.y)*.4,.65*abs(st.x)+abs(st.y),grain);
      if(r>1.)discard;
      float facet=step(.0,st.x+.32*st.y);
      vec3 color=mix(vec3(.018,.34,.89),vec3(1.18,1.48,1.76),.16+.42*glint+.28*facet+.12*phase);
      gl_FragColor=vec4(color,life*(1.-r*.61));`,
    11
  );

  // Flash evaporation at the jet tips, then a rapidly widening cloud of
  // condensate turning upward around the car in the relative wind.
  const vapor = effect(
    root,
    'Flash evaporation at the shock',
    seeds(672, 437),
    u,
    `
    ${manifold}
    attribute vec4 seed;
    varying vec2 st;
    varying vec3 noiseP;
    varying float fog, age, front;
    void main(){
      float a=floor(seed.x*${PORTS}.)*pitch;
      age=fract(seed.y+time*(.84+seed.z*.54));
      float spread=sqrt(age);
      vec3 point=contact(a);
      vec3 radial=vec3(cos(a),0.,sin(a));
      vec3 tangent=vec3(-sin(a),0.,cos(a));
      float roll=seed.w*6.283185+5.85*age;
      point+=radial*(spread*(6.7+seed.z*5.1)+cos(roll)*(1.+2.4*age));
      point+=tangent*((seed.w-.5)*(1.35+9.*spread)+sin(roll)*age*1.45);
      point.y+=age*(2.+age*(15.+27.*heat))+.83*sin(roll);
      vec4 v=modelViewMatrix*vec4(point,1.);
      float width=(1.92+2.1*seed.w)+spread*(4.7+seed.z*7.);
      vec2 plane=mat2(cos(roll),sin(roll),-sin(roll),cos(roll))*position.xy;
      v.xy+=width*plane;
      st=plane*2.;
      noiseP=vec3(plane*.089+seed.xz,seed.y+.148*time);
      front=dot(normalize(normalMatrix*radial),normalize(-v.xyz));
      fog=vapor*(1.-smoothstep(.31,1.,age))*(.68+seed.z*.48);
      gl_Position=projectionMatrix*v;`,
    `
    uniform highp sampler3D volume;
    varying vec2 st;
    varying vec3 noiseP;
    varying float fog,age,front;
    void main(){
      float r=dot(st,st);
      if(r>1.) discard;
      float n=.59*textureLod(volume,noiseP,0.).r+.27*textureLod(volume,noiseP*2.35,0.).r
        +.14*textureLod(volume,noiseP*5.26,0.).r;
      float d=smoothstep(.23,.69,n)*(1.-smoothstep(.0,1.,r+.31*(.46-n)));
      float flash=exp(-age*18.);
      vec3 fogCol=mix(vec3(.24,.36,.48),vec3(.89,1.05,1.17),smoothstep(.27,.84,n));
      fogCol=mix(fogCol,vec3(1.64,1.51,1.29),flash);
      float veil=1.-.68*smoothstep(.12,.82,front)*smoothstep(.17,.65,age);
      gl_FragColor=vec4(fogCol,fog*d*(.112+.27*flash)*veil);`,
    12
  );

  const chips = effect(
    root,
    'Ice spall',
    seeds(430, 7103),
    u,
    `
    attribute vec4 seed;
    uniform float heat, time, growth;
    varying vec2 st;
    varying float age, amount, shine;
    void main(){
      age=fract(seed.x+time*(.68+seed.w*1.45));
      float a=seed.y*6.283185;
      float radius=16.4+seed.w*2.+sqrt(age)*(9.+11.*seed.z);
      vec3 p=vec3(cos(a)*radius*1.07,-13.5+age*age*(31.+38.*seed.w),sin(a)*radius*.93);
      float turn=seed.z*43.7+age*14.07;
      vec2 plane=mat2(cos(turn),sin(turn),-sin(turn),cos(turn))*vec2(position.x,position.y*.46);
      vec4 v=modelViewMatrix*vec4(p,1.);
      v.xy+=plane*(.29+seed.z*1.27)*(1.-.69*age);
      st=uv;
      amount=growth*(1.-age);
      shine=.5+.5*sin(turn*2.);
      gl_Position=projectionMatrix*v;`,
    `
    varying vec2 st;
    varying float age, amount, shine;
    void main(){
      if(abs(st.x-.53)+.74*abs(st.y-.5)>.49) discard;
      float facet=step(st.x,st.y);
      gl_FragColor=vec4(mix(vec3(.09,.44,.76),vec3(1.53,2.11,2.23),.63*shine+.37*facet),amount);`,
    10
  );
  return (f, z) => {
    u.time.value = f.t - 4070;
    u.heat.value = f.heat;
    u.frost.value = z.frost;
    // Continuous replenishment slows the retreat of the freezing front.
    const wear = f.down ? smooth(4090, 4132, f.t) * (1 - 0.33 * z.spray) : 0;
    u.wear.value = wear;
    u.growth.value = f.down
      ? clamp(0.6 * f.heat + smooth(4120, 4129, f.t) * (1 - smooth(4129, 4139, f.t)))
      : 0;
    u.prime.value = f.down ? smooth(4043, 4049, f.t) * (1 - smooth(4067, 4077, f.t)) : 0;
    u.spray.value = z.spray * smooth(4053, 4066, f.t);
    u.vapor.value = z.vapor;
    u.evaporated.value = z.evaporated;
    const r = 0.73,
      thickness = z.frost * (1 - 0.75 * wear);
    const skin = -15.19 - 4.42 * thickness + r * r * (2.21 + 2.54 * thickness) + 2.85 * r ** 6;
    u.nozzle.value.set(18.4 * r, mix(-13.82, skin - 0.34, z.frost), 15.8 * r);
    prime.visible = u.prime.value > 0.003;
    streams.visible = slurry.visible = u.spray.value > 0.003;
    vapor.visible = z.vapor > 0.003;
    cap.visible = z.frost > 0.02;
    bow.visible = streaks.visible = f.heat > 0.008;
    chips.visible = u.growth.value > 0.02;
  };
}
