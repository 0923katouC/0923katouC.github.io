import { compact } from './resources.js?v=20261230pe1';
import * as T from './three.mjs';
import { condensation } from './condensation.js?v=20261230pe1';
// The depth buffer is logarithmic. Reconstruct view-space positions, including the
// 1 added in the logarithmic projection, before estimating contact occlusion.
const look = `
 uniform sampler2D frame, depth;
 uniform float farLog,strength,low,focus,shutter;
 uniform vec3 travel;
 uniform vec2 metric,stepUV;
 varying vec2 st;
 float zAt(vec2 uv){return exp2(texture2D(depth,uv).r*farLog)-1.;}
 vec3 pointAt(vec2 uv){return vec3((uv*2.-1.)*metric,-1.)*zAt(uv);}
 float rand(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711,.00584))));}
 vec3 minor(vec3 p,vec2 dx){
  vec3 a=pointAt(st+dx)-p,b=p-pointAt(st-dx);
  return dot(a,a)<dot(b,b)?a:b;
 }
 float occlusion(float fuzz){
  vec3 p=pointAt(st);
  float d=-p.z;
  if(d>min(68000.,focus*15.+2600.)||d<.001)return 0.;
  vec3 N=normalize(cross(minor(p,vec2(stepUV.x,0.)),minor(p,vec2(0.,stepUV.y))));
  if(N.z<-.25)return 0.;
  float size=clamp(d*.063,.125,124.);
  float a=fuzz*6.2831853;
  vec2 spiral=vec2(cos(a),sin(a));
  mat2 turn=mat2(-.737369,.67549,-.67549,-.737369);
  float A=0.;
  for(int k=0;k<16;k++){
    float q=(float(k)+fuzz+.5)/16.;
    vec2 of=spiral*(.019+q*q*.94)*size/(2.*metric*d);
    vec3 df=pointAt(st+of)-p;
    float l=length(df)+.000002;
    float weight=max(0.,1.-l/size);
    float facing=clamp((dot(N,df)-.00013*d)/l-.065,0.,1.);
    A+=facing*weight;
    spiral=turn*spiral;
  }
  return min(.7,A*.258);
 }
 void main(){
  vec2 d=stepUV,q=st-.5;
  vec3 base=textureLod(frame,st,0.).rgb;
  float grain=rand(gl_FragCoord.xy);
  // Integrate a short exposure along the projected flight axis. Depth rejection
  // keeps the tracked vehicle sharp against the rushing tower and cloud deck.
  float depthHere=zAt(st);
  if(shutter>.001 && max(base.r,base.b)<.94 && (depthHere>focus+23. || depthHere<focus-34.)){
    float weight=1.;
    vec2 axis=travel.xy/(2.*metric)+q*travel.z;
    vec2 motion=axis*shutter*clamp(focus/max(depthHere,12.),.36,1.8);
    for(int i=0;i<9;i++){
      vec2 uv=st+motion*((float(i)+grain)/9.-.5);
      float z=zAt(uv);
      vec3 trail=textureLod(frame,uv,.85).rgb;
      float mask=smoothstep(20.,32.,abs(z-focus))*(1.-smoothstep(.9,1.45,max(trail.r,trail.b)));
      base+=trail*mask;
      weight+=mask;
    }
    base/=weight;
  }
  float ao=occlusion(grain);
  base*=1.-ao*strength;
  vec3 broad=textureLod(frame,st,1.445).rgb;
  base+=clamp((base-broad)*.11,vec3(-.025),vec3(.031));
  vec3 wide=textureLod(frame,st,3.63).rgb;
  vec3 small=textureLod(frame,st,2.35).rgb;
  vec3 glow=max(vec3(0.),small-.70)*.16+max(vec3(0.),wide-.43)*.156;
  base+=glow + wide*.019;
  vec3 C=sRGBTransferOETF(vec4(max(vec3(0.),base),1.)).rgb;
  float lum=dot(C,vec3(.2126,.7152,.0722));
  C=mix(vec3(lum),C,1.02);
  C+=vec3(.001,.014,.023)*(1.-clamp(lum,0.,1.))*mix(.335,.90,low);
  C+=vec3(.021,.001,-.014)*lum*lum;
  C=(C-.38)*1.043+.38+.004;
  C*=1.026-.365*dot(q,q);
  C+=(grain-.5)*.0085;
  gl_FragColor=vec4(max(C,vec3(.009,.014,.023)),1.);
 }`;
export function cinema(renderer, scene, camera, cabin, cables) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const scene2 = new T.Scene(),
    fixed = new T.Camera();
  const raw = new T.WebGLRenderTarget(4, 4, {
    type: renderer.extensions.has('EXT_color_buffer_float') ? T.HalfFloatType : T.UnsignedByteType,
    depthTexture: new T.DepthTexture(4, 4, T.UnsignedIntType),
    samples: compact ? 0 : 4,
    generateMipmaps: true,
    minFilter: T.LinearMipmapLinearFilter,
    magFilter: T.LinearFilter,
    colorSpace: T.LinearSRGBColorSpace,
  });
  // Ask Three.js to apply its display tone mapper while keeping a linear transfer function.
  raw.isXRRenderTarget = true;
  const u = {
    frame: { value: raw.texture },
    depth: { value: raw.depthTexture },
    farLog: { value: 0 },
    strength: { value: 0.84 },
    low: { value: 0 },
    metric: { value: new T.Vector2() },
    stepUV: { value: new T.Vector2() },
    focus: { value: 0 },
    shutter: { value: 0 },
    travel: { value: new T.Vector3() },
  };
  const clouds = condensation(raw, camera, u, compact, scene);
  // Layer 1 contains just the near field and its lights. Keep layer 0 for
  // ordinary single-pass shots and for the raycaster used by diagnostics.
  for (const group of [cabin, cables]) group.traverse((o) => o.layers.enable(1));
  scene.traverse((o) => {
    if (o.isLight) o.layers.enable(1);
  });
  renderer.shadowMap.autoUpdate = false;
  let lastShadow = '';
  const mat = new T.ShaderMaterial({
    uniforms: u,
    vertexShader: 'varying vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: look,
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
  });
  const q = new T.Mesh(new T.PlaneGeometry(2, 2), mat);
  q.frustumCulled = false;
  scene2.add(q);
  function draw(pose, ht, f, sun, plantVisible) {
    const size = renderer.getDrawingBufferSize(new T.Vector2());
    if (raw.width !== size.x || raw.height !== size.y) raw.setSize(size.x, size.y);
    u.stepUV.value.set(1 / size.x, 1 / size.y);
    u.farLog.value = Math.log2(1 + camera.far);
    u.metric.value.set(1 / camera.projectionMatrix.elements[0], 1 / camera.projectionMatrix.elements[5]);
    u.low.value = 1 - T.MathUtils.smoothstep(ht, 10000, 89000);
    u.focus.value = pose.d;
    u.travel.value.set(0, 1, 0).transformDirection(camera.matrixWorldInverse);
    const speed = Math.abs(f.v);
    const altitude = f.down ? f.rem : f.h;
    const streak =
      T.MathUtils.smoothstep(speed, f.down ? 20 : 12, f.down ? 215 : 178) *
      (1 - T.MathUtils.smoothstep(altitude, f.down ? 520 : 2300, f.down ? 4800 : 11600));
    u.shutter.value = pose.id === 'film' && !reduced.matches ? (f.down ? 0.055 : 0.081) * streak : 0;
    const layered = clouds.prepare(pose, f, sun, plantVisible);
    const vehicle = cabin.visible,
      guides = cables.visible;
    const fixedSite = pose.id === 'planet' || pose.id === 'nozzle';
    const shadowKey = fixedSite ? [pose.id, Math.floor(f.t / 16), ...pose.target.toArray()].join('/') : null;
    if (layered) cabin.visible = cables.visible = false;
    renderer.shadowMap.needsUpdate = fixedSite ? lastShadow !== shadowKey : !layered;
    lastShadow = shadowKey;
    renderer.setRenderTarget(raw);
    renderer.render(scene, camera);
    let { calls, triangles } = renderer.info.render;
    if (layered) {
      clouds.draw(renderer);
      cabin.visible = vehicle;
      cables.visible = guides;
      renderer.setRenderTarget(raw);
      renderer.autoClear = false;
      camera.layers.set(1);
      renderer.shadowMap.needsUpdate = !fixedSite;
      renderer.render(scene, camera);
      camera.layers.set(0);
      renderer.autoClear = true;
      calls += renderer.info.render.calls + 1;
      triangles += renderer.info.render.triangles + 2;
    }
    renderer.setRenderTarget(null);
    renderer.render(scene2, fixed);
    return { calls, triangles };
  }
  return { raw, u, draw };
}
