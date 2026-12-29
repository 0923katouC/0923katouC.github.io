import * as T from './three.mjs';
import { coatingAt } from './flight.mjs?v=20261229d';
import { effect, seeds } from './air-effects.js?v=20261229d';
import { W, H, STEP, pads, FIRST, LAST } from './coolant.mjs?v=20261229d';

// R and G are the transported water and bound ice. B and A encode local
// evaporation and mechanical loss. This one evolving field supplies the
// visible skin, exposed grains, entrained spray and steam.
const layer = `
  uniform sampler2D coating;
  uniform highp sampler3D volume;
  uniform float time,heat,stress,reach,speed,spray,flowTime;
  vec4 stock(vec2 xz) {
    return texture2D(coating,xz/vec2(${W * STEP},${H * STEP})+.5);
  }
  float rim(vec2 p) {
    vec2 q=abs(p/vec2(18.1,15.25));
    return max(max(q.x,q.y),(q.x+q.y)/1.51);
  }
  float gridY(vec2 p) {
    // The two middle panels sit lower than the four inclined cooling wings.
    vec2 q=abs(p);
    float centre=max(smoothstep(2.7,9.3,q.x),smoothstep(6.45,9.4,q.y));
    float wing=max(smoothstep(9.3,17.95,q.x),smoothstep(7.8,15.2,q.y));
    return -15.81+1.47*centre+2.72*wing;
  }
  float coverage(vec4 s) {
    return 1.-exp(-3.1*(s.g+.76*s.r));
  }
  float surface(vec2 p,vec4 s) {
    float edge=smoothstep(.63,1.,rim(p));
    float depth=1.82*s.g+.39*s.r*reach;
    float skinNoise=textureLod(volume,vec3(.026*p,.019*time),.0).r-.5;
    return gridY(p)-coverage(s)*(.17+(1.-edge*.68)*depth*(1.-stress*.31))
      +skinNoise*(.19+.19*s.g)+edge*stress*s.r*1.75;
  }
  // Material follows the contoured underside to the lip. Only after it
  // clears the support does the approaching air sweep it back up the sides.
  vec3 swept(vec2 p, float age, float variation, float cloud){
    float r=max(.07,rim(p));
    vec2 unit=p/max(.25,length(p));
    vec2 perp=vec2(-unit.y,unit.x);
    float travel=age*(.89+.44*variation)*(.48+1.31*stress+.21*cloud);
    vec2 q=p/r*min(1.,r+travel);
    float exitAge=max(0.,r+travel-1.);
    float free=1.-exp(-exitAge*3.1);
    float drift=.38*sin(variation*51.+time*3.3-7.*travel);
    q+=perp*(drift+.43*(variation-.5))*age;
    float y=surface(q*.978,stock(q*.978))-.23;
    // Penetration of a droplet into the opposing gas is finite. As dynamic
    // pressure increases, both the stand-off and the lateral spread shrink.
    y-=reach*(.37+.69*variation)*sin(3.14159*min(1.,age*1.39))*(1.-free);
    float bend=stress*free;
    y+=exitAge*bend*(10.+.006*speed+cloud*8.)*(.58+.72*variation);
    q+=unit*free*(1.28+cloud*3.9+2.22*(1.-stress)+variation);
    q+=perp*(variation-.5)*free*(2.+.23*exitAge);
    return vec3(q.x,y,q.y);
  }
`;

export function thermalShield(root, texture) {
  const pixels = new Uint8Array(W * H * 4);
  const field = new T.DataTexture(pixels, W, H, T.RGBAFormat);
  field.magFilter = field.minFilter = T.LinearFilter;
  field.needsUpdate = true;
  const u = {
    coating: { value: field },
    volume: { value: texture },
    time: { value: 0 },
    flowTime: { value: 0 },
    heat: { value: 0 },
    spray: { value: 0 },
    vapor: { value: 0 },
    stress: { value: 0 },
    reach: { value: 0 },
    speed: { value: 0 },
    travel: { value: 0 },
  };
  // A supported water/ice mixture only exists where the grid contains mass.
  // A dry cell exposes the metal below. No circular cap or radial emitters.
  const skin = effect(
    root,
    'Wetted cooling grids',
    new T.PlaneGeometry((W - 1) * STEP, (H - 1) * STEP, 2 * (W - 1), 2 * (H - 1)).rotateX(-Math.PI / 2),
    u,
    `
    ${layer}
    varying vec3 body, eye;
    void main(){
      vec2 p=position.xz;
      vec4 s=stock(p);
      body=vec3(p.x,surface(p,s),p.y);
      vec4 v=modelViewMatrix*vec4(body,1.);
      eye=v.xyz;
      gl_Position=projectionMatrix*v;`,
    `
    ${layer}
    varying vec3 body, eye;
    void main(){
      vec2 xz=body.xz;
      vec4 s=stock(xz);
      if(s.r+s.g<.008)discard;
      float r=rim(xz);
      vec3 n=normalize(cross(dFdx(eye),dFdy(eye)));
      float grazing=pow(1.-abs(dot(n,normalize(eye))),2.);
      float light=.5+.5*dot(n,normalize(vec3(.44,.61,.4)));
      float t=time*.64+flowTime*4.92;
      float a=atan(xz.y,xz.x+.0001);
      // Axial detail moves along the wet substrate. Angular waves have
      // periodic coordinates, keeping the underside seamless on a full orbit.
      vec2 axis=vec2(sin(a),cos(a));
      float coarse=textureLod(volume,body*.0077,0.).r;
      float fine=textureLod(volume,body*.033,0.).r;
      float grit=textureLod(volume,body*.082,0.).r;
      vec3 uvw=vec3(axis*.17+.02*coarse,(length(xz)-t)*.013);
      float sheet=textureLod(volume,uvw,.0).r;
      float wash=textureLod(volume,uvw*vec3(2.8,2.8,1.7)+.019*fine,.0).r;
      float textureFlow=textureLod(volume,uvw*vec3(5.7,5.7,1.32)+.02*wash,.0).r;
      float snow=.52*coarse+.34*fine+.14*grit;
      float ice=smoothstep(.08,.77,s.g+.14*(snow-.5));
      float wet=clamp(.82*s.r+.34*sheet+.11*wash,0.,1.);
      float froth=.32*wash+.29*sheet+.39*textureFlow;
      float glint=pow(smoothstep(.54,1.07,light+.22*(froth-.5)),11.);
      float streak=pow(smoothstep(.33,.88,froth),2.5);
      // Wet glassy highlights run over anchored translucent blue ice.
      vec3 water=mix(vec3(.004,.028,.055),vec3(.033,.245,.391),wet);
      water+=vec3(.18,.38,.55)*(streak+.39*glint+.38*grazing);
      float veil=smoothstep(.24,.87,snow);
      vec3 frozen=mix(vec3(.014,.084,.154),vec3(.47,.82,.912),veil);
      frozen+=vec3(.11,.21,.28)*(grazing+.37*glint);
      vec3 c=mix(water,frozen,ice*.83);
      c*=.62+.48*light+.09*(grit-.5);      float steam=s.b*heat;
      float hot=smoothstep(.66,1.,r)*heat;
      c+=vec3(.52,.34,.056)*(hot+.21*steam)*(1.-.6*ice);
      c+=vec3(.39,.62,.70)*streak*min(1.,2.2*s.r);
      float film=exp(-abs(.62-(sheet*.52+wash*.28+.20*fine))*54.);
      c+=vec3(.23,.53,.66)*film*s.r;
      float density=coverage(s);
      float foam=smoothstep(.012,.15,density+.13*(froth-.5));
      float opacity=foam*(.27+.69*density+.25*steam+.12*grazing);
      gl_FragColor=vec4(c,clamp(opacity,0.,.974));`,
    8
  );

  // Very short pressure-fed curtains normal to the underside deposit water
  // directly on the six grids. They never radiate from the edge of the car.
  const feedSeeds = seeds(4608, 91635);
  const sites = new Float32Array(feedSeeds.instanceCount * 4);
  for (let i = 0; i < feedSeeds.instanceCount; i++) sites.set(pads[i % pads.length], 4 * i);
  feedSeeds.setAttribute('site', new T.InstancedBufferAttribute(sites, 4));
  const feed = effect(
    root,
    'Grid water supply',
    feedSeeds,
    u,
    `
    ${layer}
    attribute vec4 seed,site;
    varying vec2 st;
    varying float opacity,ice,glint;
    void main(){
      vec2 xz=site.xy+site.zw*(seed.xy*2.-1.);
      vec4 s=stock(xz);
      float age=fract(seed.z+time*(2.6+1.6*seed.w)+flowTime*4.);
      float dep=surface(xz,s);
      vec3 p=vec3(xz.x,mix(gridY(xz)+.71,dep,age),xz.y);
      p.y-=reach*(.15+.31*seed.w)*age*age;
      vec2 slide=normalize(xz+vec2(.01))*stress*age*age*(.39+seed.w);
      p.xz+=slide;
      vec4 v=modelViewMatrix*vec4(p,1.);
      vec3 direction=normalize(mat3(modelViewMatrix)*vec3(slide.x,-(.26+reach),slide.y));
      float size=.064+.17*seed.w;
      v.xyz+=direction*position.y*size*(1.+reach*.65);
      v.xy+=vec2(-direction.y,direction.x)*size*position.x+position.xy*.038;
      st=uv*2.-1.;
      glint=seed.w;
      ice=s.g;
      opacity=spray*smoothstep(.04,.5,age)*(1.-smoothstep(.86,1.,age));
      gl_Position=projectionMatrix*v;`,
    `
    varying vec2 st;
    varying float opacity,ice,glint;
    void main(){
      float q=max(.0,1.-dot(st,st));
      vec3 c=mix(vec3(.16,.49,.67),vec3(1.28,1.57,1.62),.64*glint+.36*ice);
      gl_FragColor=vec4(c,q*opacity*.84);`,
    9
  );

  // Advect the plasma over the curved shoulders into the wake. Use a
  // fraction of the incident speed for structures in the shocked gas.
  // The shock stands off the ice while luminosity travels through it.
  const bow = effect(
    root,
    'Bow shock and plasma sheath',
    new T.CylinderGeometry(1, 1, 1, 128, 96, true),
    u,
    `
    uniform float heat, travel, stress, reach;
    uniform highp sampler3D volume;
    varying vec3 p;
    varying float a, s, front, along;
    void main(){
      s=1.-uv.y; a=uv.x*6.2831853;
      vec2 dir=vec2(sin(a),cos(a));
      float base=min(1.,s/.32);
      float tail=max(0.,(s-.32)/.68);
      float r=sin(1.570796*base);
      float gap=18.08+1.42*reach;
      float y=-gap+(1.-cos(1.570796*base))*(gap-6.7)+tail*(29.+48.*heat+15.*stress);
      along=base*31.8+max(0.,y+6.7);
      float drift=along-.205*travel;
      float streak=along-.25*travel;
      float ripple=textureLod(volume,vec3(dir*.23,drift*.00137),0.).r-.5;
      float eddy=sin(8.*a-.107*drift)+.48*sin(17.*a-.095*streak)+.31*cos(25.*a+.14*drift);
      float bend=tail*(6.8-2.6*stress+1.85*eddy)+ripple*(.31+5.7*tail)+.41*eddy*r;
      vec2 rad=vec2(26.7,22.3)*r*(1.-.073*stress)+bend;
      p=vec3(dir.x*rad.x,y,dir.y*rad.y);
      vec4 v=modelViewMatrix*vec4(p,1.);
      front=dot(normalize(normalMatrix*vec3(dir.x,0.,dir.y)),normalize(-v.xyz));
      gl_Position=projectionMatrix*v;`,
    `
    uniform highp sampler3D volume;
    uniform float heat,travel,vapor,speed;
    varying vec3 p;
    varying float a,s,front,along;
    void main(){
      float tail=max(.0,(s-.32)/.68);
      // Long, correlated parcels remain trackable at 30 and 60 fps. Short
      // filaments integrate over a small exposure along the same streamline.
      vec2 dir=vec2(sin(a),cos(a));
      float mainPath=along-.25*travel;
      float fastPath=along-.34*travel;
      float drift=along-.205*travel;
      vec2 tangent=vec2(dir.y,-dir.x);
      float wide=textureLod(volume,vec3(dir*.175,drift*.00103),0.).r;
      vec3 curlUV=vec3(dir*.255,mainPath*.00275);
      float curl=textureLod(volume,curlUV,0.).r-.5;
      float shear=textureLod(volume,curlUV+vec3(.16,.71,.234),0.).r-.5;
      // Distort in material coordinates to keep small whorls attached to
      // the advancing tongue, rather than sliding through a static column.
      vec2 axis=dir+tangent*(.092*curl+.044*shear)+dir*.042*shear;
      float lobes=textureLod(volume,vec3(axis*.31,mainPath*.00182+.007*curl),0.).r;
      float body=textureLod(volume,vec3(axis*.56,mainPath*.00358+.038*curl),0.).r;
      vec3 q=vec3(axis*.86,mainPath*.0053+.049*shear);
      vec3 shutter=vec3(.0,.0,speed*.25*.0053/235.);
      float fine=.46*textureLod(volume,q,0.).r+.27*textureLod(volume,q-shutter,0.).r
                  +.27*textureLod(volume,q+shutter,0.).r;
      float flicker=textureLod(volume,vec3(axis*1.18,fastPath*.00113),0.).r;
      float curls=textureLod(volume,vec3(axis*.99,mainPath*.0067+.021*lobes),0.).r;
      float n=.115*wide+.35*lobes+.23*body+.15*fine+.085*flicker+.07*curls;
      float rib=.5+.5*sin(21.*a+.143*mainPath+4.3*lobes+2.7*shear+1.46*curls);
      float column=smoothstep(.323,.726,n+.105*rib);
      float glint=smoothstep(.61,.82,body*.34+fine*.34+flicker*.32);
      float crest=exp(-abs(s-.214-.056*(n-.5))*19.);
      float bow=1.-smoothstep(.20,.41,s);
      float veil=(1.-smoothstep(.11,.67,front)*smoothstep(.25,.46,s)*.86);
      float tongue=1.-smoothstep(.08,1.,tail*(1.63-1.02*column));
      float flux=(.22+1.02*column+.61*crest+.17*bow+.34*glint)*(.54+.55*heat)*(1.-.61*tail);
      vec3 c=mix(vec3(.52,.147,.009),vec3(2.15,.87,.021),smoothstep(.16,.83,flux));
      c=mix(c,vec3(3.13,2.11,.17),smoothstep(.84,1.46,flux));
      c=mix(c,vec3(3.48,3.06,1.24),smoothstep(1.35,1.86,flux));
      float opacity=(.082+.37*column+.14*crest+.046*bow+.12*glint)*veil*tongue*heat;
      opacity*=1.-.77*vapor*bow;
      opacity*=1.-.62*vapor*smoothstep(.02,.65,front)*(1.-smoothstep(.24,.53,s));
      opacity*=1.-smoothstep(.68,.98,tail);
      gl_FragColor=vec4(c,opacity);`,
    6,
    true
  );

  const streaks = effect(
    root,
    'Ablation sparks',
    seeds(536, 5301),
    u,
    `
    attribute vec4 seed;
    uniform float heat, travel, speed;
    varying vec2 st;
    varying float age, intensity;
    void main() {
      float span=54.+63.*seed.w;
      float entrainment=.38+.34*seed.z;
      age=fract(seed.x+travel*entrainment/span);
      float a=6.283185*seed.y+age*(seed.z-.47)*.34;
      float radius=21.+seed.w*4.+age*(3.+seed.z*8.)+1.8*age*sin(seed.x*34.+age*3.);
      vec3 p=vec3(cos(a)*radius*1.12,-13.+age*span,sin(a)*radius*.91);
      float slope=(3.+seed.z*8.)/span;
      vec3 dir=vec3(slope*cos(a),1.,slope*sin(a));
      vec4 v=modelViewMatrix*vec4(p,1.);
      vec3 axis=mat3(modelViewMatrix)*dir;
      float lengthM=1.44+.0105*speed*entrainment*(.43+.75*seed.y);
      v.xyz+=axis*position.y*min(21.,lengthM)*(.61+.53*age);
      v.xy+=vec2(axis.y,-axis.x)*position.x*(.23+seed.w*.23)*(.59+uv.y*.66);
      st=uv;
      intensity=heat*heat*(.084+.31*seed.w)*smoothstep(.0,.085,age)*(1.-smoothstep(.34,.93,age));
      gl_Position=projectionMatrix*v;`,
    `
    varying vec2 st;
    varying float age, intensity;
    void main(){
      float alpha=(1.-abs(st.x*2.-1.))*sin(3.14159*st.y)*(.42+.75*st.y)*(1.-age);
      gl_FragColor=vec4(mix(vec3(4.,3.31,.83),vec3(2.32,.93,.033),age),alpha*intensity);`,
    7,
    true
  );

  // Start droplets and vapour in cells that really lost material. The
  // trajectory is attached to the curved face, then unfolds into the wake.
  const spray = effect(
    root,
    'Entrained coolant',
    seeds(6680, 17831),
    u,
    `
    ${layer}
    attribute vec4 seed;
    varying vec2 st;
    varying float gain,glint;
    void main(){
      vec2 start=(seed.xy*2.-1.)*vec2(18.2,15.3);
      vec4 s=stock(start);
      float age=fract(seed.z+time*(.86+seed.w*.77)+flowTime*2.9);
      vec3 point=swept(start,age,seed.w,.0);
      vec3 next=swept(start,age+.013,seed.w,.0);
      vec4 v=modelViewMatrix*vec4(point,1.);
      vec3 d=normalize(mat3(modelViewMatrix)*(next-point+vec3(.0,.0001,.0)));
      float width=.095+.215*seed.w;
      float length=clamp(distance(point,next)*2.25,.19,2.85);
      v.xyz+=d*length*position.y;
      v.xy+=(vec2(d.y,-d.x)*position.x+position.xy*.28)*width;
      st=uv*2.-1.;
      glint=.51+.49*cos(83.*seed.z+13.*time);
      gain=(1.-smoothstep(.39,.98,age))*smoothstep(.0,.078,age)
        *clamp(2.1*s.a+.73*s.r,0.,1.)*(.08+stress*.93)*(.77+.23*glint);
      gl_Position=projectionMatrix*v;`,
    `
    varying vec2 st;
    varying float gain,glint;
    void main(){
      float alpha=max(0.,1.-abs(st.x))*(1.-abs(st.y));
      gl_FragColor=vec4(mix(vec3(.31,.69,.88),vec3(1.71,1.98,2.16),glint),gain*alpha);`,
    10
  );

  const mist = effect(
    root,
    'Steam from the wetted face',
    seeds(1090, 822),
    u,
    `
    ${layer}
    attribute vec4 seed;
    varying vec2 st;
    varying vec3 uvw;
    varying float alpha,age,lit;
    void main(){
      vec2 start=(seed.xy*2.-1.)*vec2(18.,15.);
      vec4 s=stock(start);
      age=fract(seed.z+time*(.55+seed.w*.73)+flowTime*1.27);
      vec3 point=swept(start,age,seed.w,1.);
      vec4 v=modelViewMatrix*vec4(point,1.);
      float width=(1.25+2.25*seed.w)+sqrt(age)*(4.7+seed.y*6.4);
      float turn=seed.x*27.+age*(2.8+4.27*seed.w);
      vec2 off=mat2(cos(turn),sin(turn),-sin(turn),cos(turn))*position.xy;
      v.xy+=off*width*vec2(1.,.76+.42*stress);
      st=off*2.;
      uvw=vec3(off*.086+seed.xy,seed.z+time*.074);
      lit=clamp(.35+.39*seed.w+.26*heat,.0,1.);
      alpha=clamp(1.88*s.b+.62*stress*s.a,0.,1.)*(1.-smoothstep(.45,1.,age))
        *(.23+.77*smoothstep(.0,.38,age))*(.125+.056*stress);
      gl_Position=projectionMatrix*v;`,
    `
    uniform highp sampler3D volume;
    varying vec2 st;
    varying vec3 uvw;
    varying float alpha,age,lit;
    void main(){
      float r=dot(st,st);
      if(alpha<.001 || r>1.)discard;
      float f=.56*textureLod(volume,uvw,0.).r+.29*textureLod(volume,uvw*2.07,0.).r+.15*textureLod(volume,uvw*5.28,0.).r;
      float mass=smoothstep(.13,.86,f)*(1.-smoothstep(.0,1.,r+.36*(.5-f)));
      vec3 c=mix(vec3(.25,.37,.49),vec3(.88,1.08,1.17),f*1.08);
      c=mix(c,vec3(1.33,1.28,1.05),lit*exp(-age*4.71));
      gl_FragColor=vec4(c,mass*alpha);`,
    11
  );
  return (f, z) => {
    const active = f.down && f.t >= FIRST && f.t < LAST;
    const layerPresent = active && z.stock.ice + z.stock.liquid > 0.0001;
    skin.visible = layerPresent;
    feed.visible = active && z.spray > 0.003;
    spray.visible = layerPresent && z.stress > 0.004;
    mist.visible = active && (z.stock.vapor > 0.001 || z.stress * z.stock.shed > 0.003);
    bow.visible = streaks.visible = f.heat > 0.008;
    if (!active && !bow.visible) return;
    if (active) {
      coatingAt(f.t, pixels);
      field.needsUpdate = true;
    }
    u.time.value = f.t - FIRST;
    u.flowTime.value = z.stock.flowTime;
    u.heat.value = f.heat;
    u.spray.value = z.spray;
    u.reach.value = z.reach;
    u.vapor.value = z.vapor;
    u.speed.value = Math.abs(f.v);
    u.travel.value = f.flow.metres;
    u.stress.value = z.stress;
  };
}
