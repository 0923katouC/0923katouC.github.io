import * as T from './three.mjs';
import { clamp, smooth } from './flight.mjs?v=20261229';
import { effect, seeds } from './air-effects.js';

// All surfaces are local to the car, in metres. The heat pulse comes from the
// trajectory. Material loss is an artistic exposure curve, not a thermal solve.
export function thermalShield(root, texture) {
  const u = {
    volume: { value: texture },
    time: { value: 0 },
    heat: { value: 0 },
    spray: { value: 0 },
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
      vec2 fracture=cracks(p.xz*.29+.23*band+.082*snow);
      float vein=1.-smoothstep(.005,.024,fracture.x);
      float fill=smoothstep(0.,1.,frost);
      if(radius>fill*1.32+(band-.5)*.24 || (wear>.45 && band+.36*snow<.53*wear)) discard;
      float glint=pow(max(.0,dot(n,normalize(vec3(-.4,.18,1.)))),17.);
      float blue=clamp(.18+.53*band+.18*snow+.24*fracture.y+.48*edge,0.,1.);
      vec3 ice=mix(vec3(.006,.088,.21),vec3(.48,1.05,1.25),blue*blue);
      ice+=vec3(.36,.71,.83)*vein*(.58+band)+vec3(.43,.56,.62)*glint;
      ice+=vec3(.30,.52,.58)*smoothstep(.67,.99,snow);
      float melt=heat*(.28+.78*radius*radius+.44*vein+.54*wear);
      ice=mix(ice,vec3(1.75,.21,.022),smoothstep(.45,1.4,melt));
      ice+=vec3(1.44,.62,.09)*heat*(.39*edge+.43*vein);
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
    uniform float heat,time;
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
  const spray = effect(
    root,
    'Cooling manifold spray',
    seeds(1410, 727),
    u,
    `
    attribute vec4 seed;
    uniform float time, spray, frost;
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
      gain=spray*(1.-.53*t)*(.47+seed.w*.44);`,
    `
    varying vec2 st;
    varying float gain;
    void main(){
      float a=(1.-abs(st.x*2.-1.))*sin(st.y*3.14159);
      gl_FragColor=vec4(.27,.81,1.62,gain*a);`,
    7,
    true
  );
  const vapor = effect(
    root,
    'Evaporating ice',
    seeds(242, 437),
    u,
    `
    attribute vec4 seed;
    uniform float time, vapor, heat;
    varying vec2 st;
    varying float layer, fog;
    void main(){
      float age=fract(seed.x+time*(.47+.68*seed.z));
      float a=6.283185*seed.y+age*.37;
      vec2 center=vec2(cos(a),sin(a))*(vec2(17.2,14.7)+sqrt(age)*(6.+10.*seed.w));
      vec3 p=vec3(center.x,-13.14+age*age*(18.+23.*heat),center.y);
      vec4 v=modelViewMatrix*vec4(p,1.);
      vec2 offset=position.xy*(2.7+age*(6.1+4.4*seed.z));
      v.xy+=offset;
      gl_Position=projectionMatrix*v;
      st=uv*2.-1.;
      layer=seed.w+time*.11;
      fog=vapor*smoothstep(.0,.24,age)*(1.-smoothstep(.26,1.,age));`,
    `
    uniform highp sampler3D volume;
    varying vec2 st;
    varying float layer, fog;
    void main(){
      float n=textureLod(volume,vec3(.078*st,layer),0.).r;
      float f=1.-smoothstep(.0,1.,dot(st,st));
      gl_FragColor=vec4(.57,.75,.86,fog*f*smoothstep(.18,.86,n)*.41);`,
    7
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
    u.wear.value = f.down ? smooth(4090, 4132, f.t) : 0;
    u.growth.value = f.down
      ? clamp(0.72 * f.heat + smooth(4120, 4129, f.t) * (1 - smooth(4129, 4139, f.t)))
      : 0;
    u.spray.value = f.down ? smooth(4043, 4049, f.t) * (1 - smooth(4068, 4077, f.t)) : 0;
    u.vapor.value = f.down
      ? 0.24 * f.heat + 0.88 * smooth(4110, 4125, f.t) * (1 - smooth(4129, 4141, f.t))
      : 0;
    spray.visible = u.spray.value > 0.003;
    vapor.visible = u.vapor.value > 0.003;
    cap.visible = z.frost > 0.02;
    bow.visible = streaks.visible = f.heat > 0.008;
    chips.visible = u.growth.value > 0.02;
  };
}
