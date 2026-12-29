// Local, depth-terminated participating medium around PE–01. Distances in
// this pass are kilometres from the exhaust lip. Avoid subtracting orbital
// positions in the shader: the CPU has already rebased the eye at the plant.
import * as T from './three.mjs';
import { east, south, power } from './earth/origin.mjs?v=20261230pe1';
import { SIZE } from '../../toys/planetary-engine/scale.mjs?v=20261230pe1';

import { cloudCells } from './cloud-cells.js?v=20261230pe1';
const mist = `
  varying vec2 st;
  uniform highp sampler3D cells;
  uniform sampler2D depth;
  uniform float farLog,clockTime,throttle,visibility;
  uniform vec2 metric;
  uniform vec3 eye, sunAxis;
  uniform mat3 worldRay;
  float sat(float v){return clamp(v,0.,1.);}
  float hash(vec2 p){
    vec3 n=fract(p.xyx*vec3(.1031,.1030,.0973));
    n+=dot(n,n.yzx+33.33);
    return fract((n.x+n.y)*n.z);
  }

  // Advect the outer layer along the coast. Inside the ring, coordinates
  // follow an upward/inward characteristic, r + k*y = constant. This
  // keeps the flow continuous for long flights without stretching the cells.
  float density(vec3 p){
    float r=length(p.xz);
    if(r<2.45||r>14.7)return 0.;
    float angle=atan(p.z,p.x);
    float gap=sin(angle*3.+.4)*.37+sin(angle*5.-.8)*.32;
    float windward=dot(p.xz/r,vec2(.47,.88));
    float stem=4.43-.34*clamp(p.y,-2.1,1.8)+.47*gap;
    float lobe=sin(8.*angle+.54*sin(angle*3.)-.147*p.y);
    float cap=.98+.51*sin(5.*angle+.2)+.53*cos(3.*angle+.7)+.46*gap-.22*windward;
    float dr=(r-stem)*1.03;
    float head=max(0.,p.y-cap+.58);
    float shaft=1.01-sqrt(dr*dr+.97*lobe*lobe+head*head);
    shaft-=.56*max(0.,-p.y-1.72);
    float shelfY=-2.22-.15*(r-6.)+.7*gap+.38*sin(.77*p.x+.56*p.z);
    float shelf=.86-abs(p.y-shelfY)/1.33-.37*windward+.31*gap;
    shelf-=.196*max(0.,r-8.3)+.92*max(0.,4.94-r);
    float bank=max(shaft,shelf);
    if(bank<-.71)return 0.;
    float inner=1.-smoothstep(4.9,7.6,r);
    vec3 flow=vec3(p.x*(1.+.32*p.y/r),p.y-clockTime*(.16+.23*throttle),p.z*(1.+.32*p.y/r));
    vec3 drift=p-vec3(.053,.035,-.009)*clockTime;
    vec4 a=textureLod(cells,flow/5.36,0.);
    vec4 b=textureLod(cells,drift/9.05,0.);
    vec4 c=mix(b,a,inner);
    vec3 p2=p-vec3(.04,.16,-.022)*clockTime;
    float micro=textureLod(cells,p2/1.85,0.).g;
    float turb=.67*c.r+.43*c.g+.23*c.b+.096*c.a+.15*micro;
    float d=bank*.71+turb-.981;
    float vapour=.038*smoothstep(-.16,.21,d);
    float core=smoothstep(-.057,.43,d);
    return (core+vapour)*smoothstep(2.51,3.32,r)*(1.-smoothstep(11.7,14.49,r));
  }

  vec3 lighting(vec3 p,vec3 ray,float mass,float dist){
    float r=length(p.xz);
    float a=density(p+sunAxis*.29);
    float b=density(p+sunAxis*.98);
    float transmission=exp(-2.83*(.64*a+1.15*b));
    float edge=sat(.30+(mass-a)*1.38);
    float sky=smoothstep(-3.7,1.61,p.y);
    float cloudBase=smoothstep(-3.29,-.94,p.y+.15*(r-6.));
    float forward=pow(max(0.,dot(ray,sunAxis)),6.);
    vec3 ambient=mix(vec3(.028,.045,.071),vec3(.119,.176,.238),sky);
    float lit=(.069+.71*edge)*transmission;
    vec3 color=ambient+vec3(1.,.994,.97)*lit*(.28+cloudBase*.64+forward*.19);
    if(r<6.36){
      vec3 inward=normalize(vec3(-p.x,2.8-p.y,-p.z));
      float rim=exp(-3.4*density(p+inward*.48));
      float exposure=(1.-smoothstep(3.5,6.35,r))*smoothstep(-2.47,.58,p.y);
      float scatter=throttle*exposure;
      color*=1.-1.34*scatter;
      color+=scatter*(.19+.81*rim)*vec3(.00,.51,1.13);
    }
    return mix(color,vec3(.48,.614,.772),.25*smoothstep(14.,68.,dist));
  }
  void main(){
    vec3 local=vec3((st*2.-1.)*metric,-1.);
    vec3 d=normalize(worldRay*local);
    // Clip against the 3D box and opaque logarithmic depth. The car,
    // support cables and the front of the nozzle all interrupt the march.
    vec3 inv=mix(vec3(-1.),vec3(1.),step(vec3(0.),d))/max(abs(d),vec3(.00001));
    vec3 a=(vec3(-14.7,-6.9,-14.7)-eye)*inv;
    vec3 b=(vec3(14.7,4.0,14.7)-eye)*inv;
    vec3 lo=min(a,b),hi=max(a,b);
    float first=max(0.,max(lo.x,max(lo.y,lo.z)));
    float end=min(hi.x,min(hi.y,hi.z));
    float z=(exp2(texture2D(depth,st).r*farLog)-1.)*.001;
    end=min(end,z*length(local));
    gl_FragColor=vec4(0.);
    if(end<=first)return;
    // Steam on the rear wall must not darken the luminous near core.
    float closest=-dot(eye.xz,d.xz)/max(1.e-6,dot(d.xz,d.xz));
    vec3 rayAxis=eye+d*closest;
    float beam=(1.-smoothstep(.52,1.87,length(rayAxis.xz)))*smoothstep(-1.4,.25,rayAxis.y);
    float span=end-first;
    float stepKm=max(span/float(STEPS),min(span/14.,.175));
    float along=first+stepKm*(.015+.97*hash(gl_FragCoord.xy));
    vec3 color=vec3(0.);
    float trans=1.;
    for(int i=0;i<STEPS;i++){
      if(along>end||trans<.016)break;
      vec3 p=eye+d*along;
      float mass=density(p);
      if(mass>.012){
        float alpha=1.-exp(-mass*stepKm*4.8);
        alpha*=1.-beam*smoothstep(closest-.7,closest+.7,along);
        color+=lighting(p,d,mass,along)*(alpha*trans);
        trans*=1.-alpha;
      }
      along+=stepKm;
    }
    gl_FragColor=vec4(color,1.-trans)*visibility;
  }`;

export function condensation(raw, camera, values, compact, world) {
  const out = new T.WebGLRenderTarget(2, 2, { depthBuffer: false, stencilBuffer: false });
  const scene = new T.Scene(),
    fixed = new T.Camera();
  const centre = new T.Vector3(east, SIZE, south);
  const u = {
    cells: { value: cloudCells() },
    depth: values.depth,
    farLog: values.farLog,
    metric: values.metric,
    eye: { value: new T.Vector3() },
    worldRay: { value: new T.Matrix3() },
    sunAxis: { value: new T.Vector3() },
    clockTime: { value: 0 },
    throttle: { value: power },
    visibility: { value: 1 },
  };
  // Draw the resolved medium before the cabin and the thin guide bundles.
  // Premultiplied blending preserves the MSAA depth of the coastal scene.
  const layer = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms: { drift: { value: out.texture } },
      blending: T.CustomBlending,
      blendSrc: T.OneFactor,
      blendDst: T.OneMinusSrcAlphaFactor,
      vertexShader: 'varying vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: `
      varying vec2 st;
      uniform sampler2D drift;
      void main(){
        vec2 d=.84/vec2(textureSize(drift,0));
        vec4 c=texture2D(drift,st)*.28;
        c+=.18*(texture2D(drift,st+d)+texture2D(drift,st-d));
        c+=.18*(texture2D(drift,st+vec2(d.x,-d.y))+texture2D(drift,st-vec2(d.x,-d.y)));
        gl_FragColor=c;
      }`,
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
    })
  );
  layer.layers.set(1);
  layer.renderOrder = -10050;
  layer.frustumCulled = false;
  world.add(layer);
  const plane = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms: u,
      defines: { STEPS: compact ? 36 : 58 },
      vertexShader: 'varying vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: mist,
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
    })
  );
  plane.frustumCulled = false;
  scene.add(plane);
  const frustum = new T.Frustum(),
    vp = new T.Matrix4(),
    box = new T.Box3();
  function prepare(pose, f, sun, visible) {
    if (!visible) return false;
    centre.y = SIZE - pose.anchor;
    const eye = u.eye.value.copy(camera.position).sub(centre).multiplyScalar(0.001);
    if (eye.length() > 130) return false;
    box.min.set(-14700, -6900, -14700).add(centre);
    box.max.set(14700, 4000, 14700).add(centre);
    frustum.setFromProjectionMatrix(vp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    if (!frustum.intersectsBox(box)) return;
    const detail = pose.id === 'nozzle' || pose.id === 'planet';
    const scale = Math.min(
      detail ? 0.78 : 0.53,
      Math.sqrt((compact ? 120000 : detail ? 480000 : 259000) / (raw.width * raw.height))
    );
    const w = Math.max(1, Math.round(raw.width * scale)),
      h = Math.max(1, Math.round(raw.height * scale));
    if (out.width !== w || out.height !== h) out.setSize(w, h);
    u.visibility.value = 1 - T.MathUtils.smoothstep(eye.length(), 72, 130);
    u.worldRay.value.setFromMatrix4(camera.matrixWorld);
    u.sunAxis.value.copy(sun);
    u.clockTime.value = f.flow.seconds;
    return true;
  }
  return {
    prepare,
    draw(renderer) {
      renderer.setRenderTarget(out);
      renderer.render(scene, fixed);
    },
  };
}
