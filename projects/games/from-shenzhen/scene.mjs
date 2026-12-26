import * as T from '../rooftop-reunion/vendor/three.module.min.js';
import {buildLayer, offsets, spacing} from './model.mjs';
import {layers} from './guide.mjs';

const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const mix=(a,b,t)=>a+(b-a)*t;
const xyz=(x,y,z)=>new T.Vector3(x,y,z);
const height=[.965,.91,1.065,.84,.633,.777,.674];
const bases=[.59,.63,.54,.49,.55,.55,1];
const vantage=[
  [[-.26,.68],[-.4,.46],[.16,.43],[.56,.46]],
  [[-.58,.57],[-.05,.61],[.08,.73],[.29,.32]],
  [[-.63,.51],[.09,1.025],[.21,.34],[.39,.55]],
  [[-.21,.44],[-.05,.83],[.47,.43],[.31,.31]],
  [[-2.17,.54],[-.31,.32],[2.98,.59],[.12,.49],[.31,.48]],
  [[-.39,.84],[.28,.36],[.07,.76],[.63,.53]],
  [[.29,.38],[.2,.77],[1.04,.63],[.38,.37]]
];
const overviewPoint = i=>xyz(offsets[i] + [-9.15,-8.42,-8.19,-7.98,-8.04,-7.61,-7.35][i], -spacing*i+.05, 3);
const ink = c => '#'+c.toString(16).padStart(6,'0');

function lanterns(points) {
  const geo=new T.BufferGeometry();
  const coords=[],colors=[],sizes=[];
  for(const [x,y,z,r,red,green,blue] of points) {
    coords.push(x,y,z); sizes.push(r); colors.push(red/255,green/255,blue/255);
  }
  geo.setAttribute('position',new T.Float32BufferAttribute(coords,3));
  geo.setAttribute('light',new T.Float32BufferAttribute(colors,3));
  geo.setAttribute('size',new T.Float32BufferAttribute(sizes,1));
  return new T.Points(geo,new T.ShaderMaterial({
    transparent:true, blending:T.AdditiveBlending, depthWrite:false,
    uniforms:{pixels:{value:1}},
    vertexShader:`
      uniform float pixels; attribute float size; attribute vec3 light;
      varying vec3 tint;
      void main(){
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        gl_PointSize=clamp(size*pixels,2.,320.); tint=light;
      }`,
    fragmentShader:`
      varying vec3 tint;
      void main(){
        float d=2.*length(gl_PointCoord-.5);
        float energy=.36*pow(max(1.-d,0.),4.)+.69*(1.-smoothstep(0.,.12,d));
        gl_FragColor=vec4(tint,energy);
      }`
  }));
}

// Typeset the little shopfronts once, so they remain legible at close range.
function boards(signs) {
  const canvas=document.createElement('canvas');
  canvas.width=512; canvas.height=128*signs.length;
  const ctx=canvas.getContext('2d'), positions=[],uv=[];
  signs.forEach(({x,y,z,w,h,ink:fg,bg,label},i)=>{
    ctx.fillStyle=ink(bg); ctx.fillRect(0,i*128,512,128);
    ctx.fillStyle=ink(fg);
    ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.save(); ctx.translate(256,128*i+69);
    ctx.scale(4*h/w,1);
    ctx.font='bold 99px "PingFang SC","Hiragino Sans GB","Microsoft YaHei",sans-serif';
    ctx.fillText(label,0,0,116*w/h);
    ctx.restore();
    for(const [a,b] of [[0,0],[0,1],[1,1],[1,1],[1,0],[0,0]]) {
      positions.push(x+(a-.5)*w,y+(.5-b)*h,z+.006);
      uv.push(a,1-(i+.012+.976*b)/signs.length);
    }
  });
  const texture=new T.CanvasTexture(canvas);
  texture.colorSpace=T.SRGBColorSpace;
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  return new T.Mesh(g,new T.MeshBasicMaterial({map:texture}));
}

// The geometry is static in local coordinates. Render sunlight once per
// district and reuse its depth texture even when the player orbits the coast.
function sunlight(painter,g) {
  const width=896,height=640;
  const target=new T.WebGLRenderTarget(width,height,{
    depthTexture:new T.DepthTexture(width,height,T.UnsignedIntType)
  });
  const camera=new T.OrthographicCamera(-11.5,11.5,8.25,-8.25,5,46);
  camera.position.set(-10,24,9); camera.lookAt(0,0,0);
  const caster=new T.Mesh(g,new T.MeshBasicMaterial({side:T.DoubleSide}));
  painter.setRenderTarget(target);
  painter.render(caster,camera);
  painter.setRenderTarget(null);
  caster.material.dispose();
  return {map:target.depthTexture,projection:new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)};
}

function makeCity(i,painter) {
  const {positions,colors,lights,signs}=buildLayer(i);
  const g=new T.BufferGeometry(), group=new T.Group();
  g.setAttribute('position',new T.BufferAttribute(positions,3));
  g.setAttribute('color',new T.BufferAttribute(colors,3,true));
  g.computeBoundingSphere();
  const sun=sunlight(painter,g);
  const material=new T.ShaderMaterial({
    side:T.DoubleSide,vertexColors:true,
    uniforms:{strength:{value:1},under:{value:1},sun:{value:sun.projection},shadow:{value:sun.map}},
    vertexShader:`
      varying vec3 albedo, lightSpace;
      uniform mat4 sun; uniform float under;
      void main(){
        albedo=color;
        lightSpace=(sun*vec4(position,1.)).xyz*.5+.5;
        vec3 p=position;
        if(p.y<0.) p.y*=under;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`
      varying vec3 albedo, lightSpace;
      uniform float strength;
      uniform sampler2D shadow;
      void main(){
        float shade=0.;
        for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++){
          float z=texture2D(shadow,lightSpace.xy+vec2(float(x)/896.,float(y)/640.)).x;
          shade+=smoothstep(.0008,.0035,lightSpace.z-z)/9.;
        }
        float emissive=smoothstep(.80,.99,max(albedo.r,albedo.b));
        vec3 lit=albedo*(1.-shade*(1.-.67*emissive)*vec3(.39,.31,.19));
        gl_FragColor=vec4(lit*strength,1.);
      }`
  });
  const mesh=new T.Mesh(g,material);
  mesh.userData.index=i;
  group.add(mesh,lanterns(lights));
  if(signs.length)group.add(boards(signs));
  return group;
}

// Thread an illuminated line between the seven shelves.
function cable() {
  const path=[];
  for(let i=0;i<7;i++){
    const p=overviewPoint(i);
    path.push(p);
    if(i===6)break;
    const mid=p.clone().lerp(overviewPoint(i+1),.47);
    mid.x-=.68; mid.z+=1.17;
    path.push(mid);
  }
  const curve=new T.CatmullRomCurve3(path);
  const line=new T.Mesh(new T.TubeGeometry(curve,120,.031,5,false),new T.MeshBasicMaterial({color:0xffd785}));
  line.add(lanterns(curve.getPoints(55).map(p=>[p.x,p.y,p.z,.67,244,166,77])));
  return line;
}

export function createScene({canvas,select,markers,lamp,failure}) {
  const context=canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'low-power'});
  if(!context) throw new Error('WebGL 2 unavailable');
  const painter=new T.WebGLRenderer({canvas,context,alpha:true,antialias:true});
  painter.setClearColor(0,0);
  const graph=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.1,170);
  const root=new T.Group(),route=cable(), ray=new T.Raycaster();
  const islands=layers.map((_,i)=>makeCity(i,painter));
  const lights=islands.map(g=>g.children[1]).concat(route.children[0]);
  graph.add(root);root.add(...islands,route);
  const reduced=matchMedia('(prefers-reduced-motion:reduce)');
  let width=1,h=1,dpr=1,index=0,solo=false,poi=-1,zoom=1,frame=0,transition,stopped=false;
  let pose={x:0,y:-spacing*3+.12,z:0,tilt:.146,yaw:.217,focus:0,spread:0,range:0};
  function view(){
    const target=layers[index].sites[poi], close=!!target;
    return {
      x:solo?offsets[index]+(close?target[1]:0):0,
      y:solo?-index*spacing+(close?target[2]*.61:.6):-spacing*3+.12,
      z:close?target[3]*1.21:0,
      tilt:close?vantage[index][poi][1]:solo?[.58,.44,.65,.46,.455,.49,.426][index]:.146,
      yaw:close?vantage[index][poi][0]:solo?.34:.217,
      focus:solo?1:0,spread:solo?1:0,range:close?1:0
    };
  }
  function project(el,p) {
    p.project(camera);
    el.style.left=((p.x+1)*width/2).toFixed(1)+'px';
    el.style.top=((1-p.y)*h/2).toFixed(1)+'px';
    el.hidden=Math.abs(p.x)>.97||Math.abs(p.y)>.98;
  }
  function paint() {
    if(stopped)return;
    const {tilt,yaw,x,y,z,focus,spread,range}=pose;
    const dy=Math.sin(tilt),dist=55*Math.cos(tilt);
    camera.position.set(x+Math.sin(yaw)*dist,y+55*dy,z+Math.cos(yaw)*dist);
    camera.lookAt(x,y,z);
    const all=Math.max(34.4,26.5*h/width);
    const one=Math.max(13.6,(index===0?23.6:21.7)*h/width);
    const span=mix(mix(all,one,focus),Math.max(layers[index].sites[poi]?.[2]>3.5?8.6:5.6,7.63*h/width),range)/zoom;
    camera.top=span*.5; camera.bottom=-camera.top;
    camera.right=span*width/h*.5; camera.left=-camera.right;
    camera.updateProjectionMatrix();
    // Expand vertically as the camera enters an individual diorama.
    islands.forEach((g,i)=>{
      g.position.set(offsets[i],-i*spacing+(index-i)*spread*12,0);
      g.visible=spread<.995||index===i;
      g.scale.set(mix(1.145,1,focus),mix(height[i],1.18,focus),mix(.95,1.21,focus));
      const uniforms=g.children[0].material.uniforms;
      uniforms.strength.value=index===i?1.025:1;
      uniforms.under.value=mix(bases[i],1,focus);
    });
    route.visible=spread<.035;
    route.scale.x=1.145;
    for(const g of lights)g.material.uniforms.pixels.value=h*dpr/span;
    painter.render(graph,camera);
    lamp.hidden=solo||!!transition;
    if(!lamp.hidden) {
      const p=overviewPoint(index);p.x*=1.145;
      project(lamp,p);
    }
    [...markers.children].forEach((el,i)=>{
      el.hidden=true;
      if(!solo||transition||poi>=0)return;
      const [,u,v,w]=layers[index].sites[i];
      project(el,islands[index].localToWorld(xyz(u,v+.19,w)));
    });
  }
  function draw(now) {
    frame=0;
    if(transition) {
      const {start,from,to}=transition;
      const f=clamp((now-start)/610,0,1),s=f*f*(3-2*f);
      for(const k in pose)pose[k]=mix(from[k],to[k],s);
      if(f<1)request();else transition=null;
    }
    paint();
  }
  function request(){ if(!frame&&!stopped)frame=requestAnimationFrame(draw); }
  function resize(){
    width=Math.max(1,canvas.clientWidth); h=Math.max(1,canvas.clientHeight);
    dpr=Math.min(devicePixelRatio||1,2,2050/Math.max(width,h));
    painter.setPixelRatio(dpr); painter.setSize(width,h,false);
    request();
  }
  const observer=new ResizeObserver(resize);
  observer.observe(canvas);
  function go(layer,focus,point=-1,immediate=false) {
    const change=solo&&focus&&layer!==index;
    index=layer;solo=focus;poi=point;zoom=1;
    const to=view();
    if(immediate||change||reduced.matches) {
      pose=to; transition=null;
    } else {
      const from={...pose};
      from.yaw-=Math.round((from.yaw-to.yaw)/(2*Math.PI))*2*Math.PI;
      transition={from,to,start:performance.now()};
    }
    request();
  }
  function settle(){
    if(transition){pose=transition.to;transition=null;}
  }
  function rotate(dx,dy){
    settle();
    pose.yaw-=dx*.009;
    pose.tilt=clamp(pose.tilt+dy*.006,solo?-.27:-.16,solo?1.48:.72);
    request();
  }
  function magnify(factor) {
    settle();
    zoom=clamp(zoom*factor,.74,solo?2.7:1.65);
    request();
  }
  function pick(e) {
    if(solo||transition)return;
    const b=canvas.getBoundingClientRect();
    ray.setFromCamera({x:2*(e.clientX-b.left)/width-1,y:1-2*(e.clientY-b.top)/h},camera);
    const hit=ray.intersectObjects(islands.map(g=>g.children[0]),false)[0];
    if(hit)select(hit.object.userData.index);
  }
  const fingers=new Map();
  const distance=()=>{
    const [a,b]=fingers.values();
    return Math.hypot(b.x-a.x,b.y-a.y);
  };
  let dragging=false,pinch=0;
  canvas.addEventListener('pointerdown',e=>{
    if(e.button!==0||stopped)return;
    canvas.setPointerCapture(e.pointerId);
    fingers.set(e.pointerId,{x:e.clientX,y:e.clientY});
    dragging=fingers.size>1;
    if(dragging)pinch=distance();
  });
  canvas.addEventListener('pointermove',e=>{
    if(!fingers.has(e.pointerId))return;
    const p=fingers.get(e.pointerId),dx=e.clientX-p.x,dy=e.clientY-p.y;
    if(!dragging&&Math.hypot(dx,dy)<4)return;
    dragging=true;
    p.x=e.clientX;p.y=e.clientY;
    if(fingers.size>=2) {
      const now=distance();
      if(pinch>1&&now>1)magnify(now/pinch);
      pinch=now;
    } else rotate(dx,dy);
  });
  canvas.addEventListener('pointerup',e=>{
    if(fingers.delete(e.pointerId)&&!dragging)pick(e);
  });
  canvas.addEventListener('lostpointercapture',e=>fingers.delete(e.pointerId));
  canvas.addEventListener('wheel',e=>{
    if(e.ctrlKey||e.metaKey)return;
    e.preventDefault();
    magnify(Math.exp(-.0017*clamp(e.deltaY,-185,185)));
  },{passive:false});
  canvas.addEventListener('webglcontextlost',e=>{
    e.preventDefault(); stopped=true;observer.disconnect();failure();
  });
  resize(); paint();
  return {go,rotate,magnify};
}
