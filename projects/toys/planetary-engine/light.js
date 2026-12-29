import { T, v, xz, group, PI, TAU, random, map } from './base.js?v=20261230pe1';
import { RoomEnvironment } from '../model-kit/render.js';
import { ENGINE_X, PEAK_X, EARTH_RADIUS, clamp, blend } from './scale.mjs?v=20261230pe1';
const V = (...q) => new T.Vector3(...q);
export function lighting(s, renderer, lite) {
  const world = new RoomEnvironment(),
    pm = new T.PMREMGenerator(renderer),
    env = pm.fromScene(world, 0.037);
  s.environment = env.texture;
  world.dispose();
  pm.dispose();
  s.environmentIntensity = 0.29;
  const hemi = new T.HemisphereLight(0xe3ecf4, 0x666967, 0.89);
  s.add(hemi);
  const lamps = [];
  function lamp(p, color, f, casts = false) {
    const lamp = new T.DirectionalLight(color, f);
    s.add(lamp, lamp.target);
    lamps.push(lamp);
    lamp.position.copy(V(...p).normalize()).multiplyScalar(82000);
    if (casts) {
      lamp.castShadow = true;
      const a = lite ? 1536 : 4096;
      lamp.shadow.mapSize.set(a, a);
      Object.assign(lamp.shadow.camera, {
        left: -32700,
        right: 32700,
        bottom: -32700,
        top: 32700,
        near: 100,
        far: 145000,
      });
      lamp.shadow.normalBias = 5;
      lamp.shadow.bias = -0.000018;
      lamp.shadow.camera.updateProjectionMatrix();
    }
    return lamp;
  }
  const main = lamp([-0.79, 0.815, 0.46], 0xfff1dc, 3.25, true),
    rim = lamp([0.55, 0.258, -0.75], 0xbad8ef, 1.43),
    fill = lamp([0.1, -0.11, 0.49], 0xe4ebf0, 0.431);
  const interior = new T.PointLight(0x46cffa, 24000000, 11400, 2);
  interior.position.set(ENGINE_X, 13014, 0);
  s.add(interior);
  const bg = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
      uniforms: { day: { value: 0 } },
      vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: `varying vec2 u;uniform float day;
   float hash(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711,.00584))));}
   void main(){
     vec3 a=mix(vec3(.010,.024,.045),vec3(.702,.781,.828),day);
     vec3 b=mix(vec3(.071,.102,.145),vec3(.399,.557,.682),day);
     float t=clamp(u.y+.095*cos(4.*u.x),0.,1.);
     vec3 col=mix(a,b,t);
     float h=1.-smoothstep(0.,.85,distance(u,vec2(.195,.45)));
     col+=vec3(.027,.038,.042)*h;
     col+=.0022*(hash(gl_FragCoord.xy)-.5);
     gl_FragColor=vec4(col,1.);
   }`,
    })
  );
  bg.frustumCulled = false;
  bg.renderOrder = -1000;
  s.add(bg);
  const grid = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      day: { value: 0 },
      earth: { value: 1 },
      radius: { value: 15000 },
      mach: { value: 1 },
      grid: { value: 1 },
      lit: { value: 0 },
    },
    vertexShader:
      'varying vec2 p;void main(){vec4 w=modelMatrix*vec4(position,1.);p=w.xz;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader: `
     varying vec2 p;uniform float radius,mach,earth,day,grid,lit;
     float wire(float q,float scale){return 1.-smoothstep(0.,scale,max(0.,abs(q))/max(.5,fwidth(q)));}
     float stepLine(vec2 t){
      vec2 c=abs(fract(t-.5)-.5)/max(fwidth(t),vec2(.00001));
      return 1.-min(1.,min(c.x,c.y));
     }
     void main(){
       vec2 a=p-vec2(${ENGINE_X}.0,0.),b=p-vec2(${PEAK_X}.0,0.);
       float r=length(a),e=length(b),ground=length(p);
       float cuts=grid*max(stepLine(p/1000.)*.34,stepLine(p/5000.)*.68);
       float halo=mach*wire(r-radius-330.,1.15)+earth*wire(e-${EARTH_RADIUS}.0-330.,1.15);
       float major=grid*max(mach*wire(r-radius-1000.,1.),earth*wire(e-${EARTH_RADIUS}.0-1000.,1.))*.58;
       float ao=mach*(1.-smoothstep(radius*.7,radius*1.61,r))+earth*(1.-smoothstep(11000.,19000.,e));
       float occ=clamp(mach*exp(-max(0.,r-radius)/750.)+earth*exp(-max(0.,e-${EARTH_RADIUS}.0)/540.),0.,1.);
       vec3 col=mix(vec3(.030,.050,.069),vec3(.398,.483,.55),day);
       col+=cuts*mix(vec3(.039,.048,.049),vec3(.112),day);
       col+=vec3(.061,.068,.083)*major;
       col*=max(.14,1.-.59*ao-.63*occ);
       col+=halo*mix(vec3(.193,.131,.061),vec3(.074,.081,.092),day);
       col+=mach*vec3(.0,.023,.064)*exp(-abs(r-radius)/4902.)*lit;
       float fade=1.-smoothstep(23240.,63500.,ground);
       gl_FragColor=vec4(col,fade);
     }`,
  });
  const base = new T.Mesh(new T.PlaneGeometry(153000, 153000).rotateX(-PI / 2), grid);
  base.position.y = -3;
  base.renderOrder = -24;
  s.add(base);
  const catcher = new T.Mesh(
    new T.PlaneGeometry(86000, 78000).rotateX(-PI / 2),
    new T.ShadowMaterial({ color: 0x000412, opacity: 0.34, transparent: true, depthWrite: false })
  );
  catcher.receiveShadow = true;
  catcher.position.y = -1;
  catcher.renderOrder = -10;
  s.add(catcher);
  function sync(q, d) {
    const light = q.day ? 1 : 0;
    interior.intensity = q.power * q.power * 8.1e7;
    interior.position.y = d.height + 1406;
    main.intensity = q.day ? 4.12 : 3.88;
    rim.intensity = q.day ? 1.06 : 1.81;
    hemi.intensity = q.day ? 1.13 : 0.94;
    fill.intensity = q.day ? 0.57 : 0.46;
    bg.material.uniforms.day.value = grid.uniforms.day.value = light;
    grid.uniforms.radius.value = d.diameter * 0.5;
    grid.uniforms.mach.value = Number(q.engine);
    grid.uniforms.earth.value = Number(q.peak);
    grid.uniforms.grid.value = q.grid ? 1 : 0;
    grid.uniforms.lit.value = q.power;
    catcher.visible = q.grid;
    return light;
  }
  return sync;
}
export function flame(scene) {
  const g = group(scene, 'Exhaust envelope', ENGINE_X);
  const params = { power: { value: 0 }, t: { value: 0 }, fade: { value: 1 } };
  const haze = `
 #include <common>
 #include <logdepthbuf_pars_fragment>
 uniform float t,power,mode,fade;varying vec2 tc;varying vec3 v,n;
 float hash(vec2 p){return fract(sin(dot(p,vec2(117.42,313.84)))*17495.147);}
 float ns(vec2 q){vec2 i=floor(q),k=fract(q);k=k*k*(3.-2.*k);
 return mix(mix(hash(i),hash(i+vec2(1.,0.)),k.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.)),k.x),k.y);}
 void main(){
  #include <logdepthbuf_fragment>
  float y=tc.y;
  float r=abs(dot(normalize(v),normalize(n)));
  float a=tc.x*6.2831853;
  float noise=.57*ns(vec2(cos(a)*21.+sin(a)*6.,y*12.-t*3.2))+.28*ns(vec2(cos(a)*47.-sin(a)*26.,y*27.-t*5.4))+.15*ns(vec2(cos(a)*151.+sin(a)*92.,y*55.-t*7.6));
  float strength=pow(r,max(.77,mode*1.38))*pow(1.-y,1.26+.224*mode);
  float column=pow(.48+.52*(.51+.49*cos(39.*a+.45*sin(t+y*7.))),2.8);
  vec3 col=mix(vec3(.006,.104,.58),vec3(.027,.578,1.22),noise);
  col=mix(col,vec3(.56,1.24,1.774),smoothstep(.412,.888,strength+noise*.35-.193*mode));
  float fall=mix(1.14,.25,mode*.5);
  float filament=ns(vec2(128.*sin(a)+46.*cos(a),y*9.8-t*4.68));
  float stream=pow(smoothstep(.42,.86,filament),2.)*(1.-smoothstep(.51,1.,y));
  float hot=(1.-smoothstep(.3,1.2,mode))*pow(r,3.1)*(.37+.36*stream);
  col+=vec3(.64,.61,.55)*hot;
  float alpha=(.21+column*.19+.76*noise+.36*stream)*strength*fall*power;
  gl_FragColor=vec4(col,max(0.,alpha*fade));
 }`;
  const vs = `
 #include <common>
 #include <logdepthbuf_pars_vertex>
 varying vec2 tc;varying vec3 v,n;uniform float t,power,mode;
 void main(){
  tc=uv;vec3 p=position;
  float phi=uv.x*6.2831853,h=uv.y;
  p.xz*=1.+.041*sin(12.*h-t)*cos(6.*phi)+.121*exp(-9.*h)+.033*sin(h*31.-t*2.)+.025*sin(15.*phi+h*7.-t*1.7);
  vec4 pos=modelViewMatrix*vec4(p,1.);v=pos.xyz;n=normalize(normalMatrix*normal);gl_Position=projectionMatrix*pos;
  #include <logdepthbuf_vertex>
 }`;
  for (let i = 0; i < 3; i++) {
    let mat = new T.ShaderMaterial({
      vertexShader: vs,
      fragmentShader: haze,
      uniforms: { ...params, mode: { value: i } },
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });
    const shape = new T.CylinderGeometry(
      [1303, 2291, 5130][i],
      [732, 1623, 2362][i],
      1,
      88,
      52,
      true
    ).translate(0, 0.5, 0);
    const m = new T.Mesh(shape, mat);
    m.renderOrder = 10 + i;
    g.add(m);
  }
  const dot = map(
    256,
    256,
    (c, w, h) => {
      const s = c.createRadialGradient(128, 128, 0.8, 128, 128, 128);
      s.addColorStop(0, '#dbf5ff');
      s.addColorStop(0.12, '#80dbffaf');
      s.addColorStop(0.35, '#3b8eff55');
      s.addColorStop(0.82, '#0052ff08');
      s.addColorStop(1, '#0052ff00');
      c.fillStyle = s;
      c.fillRect(0, 0, w, h);
    },
    false
  );
  const glow = new T.Sprite(
    new T.SpriteMaterial({ map: dot, transparent: true, blending: T.AdditiveBlending, depthWrite: false })
  );
  glow.renderOrder = 17;
  scene.add(glow);
  return (q, d, visible, visibility = 1) => {
    g.visible = glow.visible = visible && q.power > 0.004 && q.split < 0.03;
    g.position.y = 9620 * d.y;
    g.scale.set(d.x, 1400 + q.power * 47500, d.x);
    params.power.value = q.power;
    params.fade.value = visibility;
    params.t.value = q.time;
    glow.position.set(ENGINE_X, d.height + 430, 0);
    glow.scale.set(24200, 16600, 1);
    glow.material.opacity = q.power * 0.75 * visibility;
  };
}
