import * as T from '../../games/rooftop-reunion/vendor/three.module.min.js';
const fragment = `
uniform sampler2D col,depth;
uniform float front,back,span,ortho,tint,aoRadius,day;
uniform vec2 scale,stepUV;
varying vec2 st;
float distanceAt(vec2 q){float z=texture2D(depth,q).r;return mix(front*back/(back-z*(back-front)),mix(front,back,z),ortho);}
vec3 point(vec2 uv){float z=distanceAt(uv);return vec3((uv*2.-1.)*scale*mix(z,1.,ortho),-z);}
float hash(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711,.00584))));}
vec3 edge(vec3 p,vec2 t){vec3 a=point(st+t)-p,b=p-point(st-t);return dot(a,a)<dot(b,b)?a:b;}
float ao(float grain){
 vec3 p=point(st);
 if(-p.z>back*.995)return 0.;
 vec3 n=normalize(cross(edge(p,vec2(stepUV.x,0.)),edge(p,vec2(0.,stepUV.y))));
 vec2 ang=vec2(cos(grain*6.283),sin(grain*6.283));
 mat2 rot=mat2(-.73737,.67549,-.67549,-.73737);
 float result=0.;
 for(int j=0;j<18;j++){
   float r=(float(j)+grain+.36)/18.;
   vec2 d=ang*(.017+.86*r*r)*aoRadius/(2.*scale*mix(-p.z,1.,ortho));
   vec3 rel=point(st+d)-p;
   float len=length(rel)+.00001;
   float w=max(0.,1.-len/aoRadius);
   result+=clamp((dot(n,rel)-aoRadius*.0025)/len-.071,0.,1.)*w;
   ang=rot*ang;
 }
 return clamp(result*.279,0.,.75);
}
void main(){
 float seed=hash(gl_FragCoord.xy);
 vec2 q=(st-.5);
 vec3 C=textureLod(col,st,0.).rgb;
 float occ=ao(seed);
 C*=1.-occ*.865;
 vec3 sharp=textureLod(col,st,1.14).rgb;
 vec3 broad=textureLod(col,st,3.81).rgb;
 C+=clamp((C-sharp)*.147,vec3(-.024),vec3(.028));
 C+=max(vec3(0.),textureLod(col,st,2.08).rgb-.66)*.17;
 C+=max(vec3(0.),broad-.54)*.155+broad*.018;
 C=sRGBTransferOETF(vec4(max(vec3(0.),C),1.)).rgb;
 float y=dot(C,vec3(.2126,.7152,.0722));
 C=mix(vec3(y),C,1.03);
 C+=vec3(.003,.009,.018)*(1.-y)+vec3(.021,.011,-.006)*y*y;
 C=(C-.398)*1.06+.386;
 C*=1.046-dot(q,q)*(.433-.19*day);
 gl_FragColor=vec4(max(vec3(.011,.019,.031),C+(seed-.5)*.012),1.);
}`;
export function finish(r, scene, lite) {
  const raw = new T.WebGLRenderTarget(8, 8, {
    type: r.extensions.has('EXT_color_buffer_float') ? T.HalfFloatType : T.UnsignedByteType,
    depthTexture: new T.DepthTexture(8, 8, T.UnsignedIntType),
    samples: lite ? 0 : 4,
    minFilter: T.LinearMipMapLinearFilter,
    generateMipmaps: true,
    colorSpace: T.LinearSRGBColorSpace,
  });
  raw.isXRRenderTarget = true;
  const u = {
    col: { value: raw.texture },
    depth: { value: raw.depthTexture },
    stepUV: { value: new T.Vector2() },
    scale: { value: new T.Vector2() },
    ortho: { value: 1 },
    front: { value: 1 },
    back: { value: 300000 },
    day: { value: 0 },
    aoRadius: { value: 260 },
  };
  const f = new T.Scene(),
    cam = new T.Camera();
  const m = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms: u,
      vertexShader: 'varying vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: fragment,
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
    })
  );
  m.frustumCulled = false;
  f.add(m);
  return function draw(camera, span, q) {
    const w = r.domElement.width,
      h = r.domElement.height;
    if (raw.width !== w || raw.height !== h) raw.setSize(w, h);
    u.day.value = q.day ? 1 : 0;
    u.ortho.value = +!!camera.isOrthographicCamera;
    u.front.value = camera.near;
    u.back.value = camera.far;
    u.aoRadius.value = Math.max(16, Math.min(690, span * 0.042));
    u.scale.value.set(1 / camera.projectionMatrix.elements[0], 1 / camera.projectionMatrix.elements[5]);
    u.stepUV.value.set(1 / w, 1 / h);
    r.setRenderTarget(raw);
    r.render(scene, camera);
    const { triangles, calls } = r.info.render;
    r.setRenderTarget(null);
    r.render(f, cam);
    return { triangles, calls };
  };
}
