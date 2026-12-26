import * as T from '../rooftop-reunion/vendor/three.module.min.js';
import {buildWorld} from './world.mjs?v=3';
import {City} from './model.mjs?v=3';
import {layers,vistas} from './guide.mjs?v=3';
import {azimuth,clamp,depth,district,lerp,point,polar,routes,sections,smooth,turn,roadRadius} from './route.mjs?v=3';

const V=(...p)=>new T.Vector3(...p);
const TAU=2*Math.PI;
const ink=c=>'#'+c.toString(16).padStart(6,'0');
const unit=V(0,1,0);
export function geometry(data) {
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.BufferAttribute(data.positions,3));
  g.setAttribute('color',new T.BufferAttribute(data.colors,3,true));
  g.computeBoundingSphere();
  return g;
}

// Pack the gates, wayfinding panels, shops and platform names on one atlas.
export function signage(signs) {
  const size=2048,cols=8,rows=Math.max(32,Math.ceil(signs.length/cols)),w=size/cols,h=64;
  const atlas=document.createElement('canvas');
  atlas.width=size;atlas.height=rows*h;
  const c=atlas.getContext('2d'),positions=[],uv=[];
  signs.forEach(({label,ink:fg,bg,corners,aspect},i)=>{
    const x=i%cols*w,y=Math.floor(i/cols)*h;
    c.fillStyle=ink(bg);c.fillRect(x,y,w,h);
    c.fillStyle=ink(fg);c.save();
    c.textAlign='center';c.textBaseline='middle';
    c.translate(x+w*.5,y+34);c.scale(4/aspect,1);
    c.font='bold 47px "PingFang SC","Hiragino Sans GB","Microsoft YaHei",sans-serif';
    c.fillText(label,0,0,57*aspect);c.restore();
    for(const k of [0,1,2,2,3,0]) {
      positions.push(...corners[k]);
      uv.push((x+(k>=2?w-1:1))/size,1-(y+(k===0||k===3?1:h-1))/atlas.height);
    }
  });
  const map=new T.CanvasTexture(atlas);
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  const panel=new T.Mesh(g,new T.MeshBasicMaterial({map,side:T.DoubleSide,alphaTest:.1}));
  panel.name='站名与店招';
  return panel;
}

function lampField(lights,uniforms) {
  const coords=[],tint=[],sizes=[];
  for(const [x,y,z,r,a,b,c] of lights) {
    coords.push(x,y,z);tint.push(a/255,b/255,c/255);sizes.push(r);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(coords,3));
  g.setAttribute('light',new T.Float32BufferAttribute(tint,3));
  g.setAttribute('size',new T.Float32BufferAttribute(sizes,1));
  return new T.Points(g,new T.ShaderMaterial({
    uniforms,depthWrite:false,transparent:true,blending:T.AdditiveBlending,
    vertexShader:`
      attribute vec3 light; attribute float size; uniform float pixelHeight;
      uniform vec4 cut; varying vec3 rgb;
      void main(){
        vec4 eye=modelViewMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*eye;
        gl_PointSize=clamp(size*pixelHeight*projectionMatrix[1][1]/max(-eye.z,1.),2.,140.);
        rgb=dot(cut,vec4(position,1.))>0.?vec3(0.):light;
      }`,
    fragmentShader:`
      varying vec3 rgb;
      void main(){
        float d=2.*length(gl_PointCoord-.5);
        gl_FragColor=vec4(rgb,.52*pow(max(0.,1.-d),3.)+.66*(1.-smoothstep(0.,.13,d)));
      }`
  }));
}

function rockMaterial(uniforms) {
  return new T.ShaderMaterial({
    uniforms,side:T.DoubleSide,vertexColors:true,
    vertexShader:`
      varying vec3 albedo,p;
      void main(){
        albedo=color;
        vec4 world=modelMatrix*vec4(position,1.);
        p=world.xyz;
        gl_Position=projectionMatrix*viewMatrix*world;
      }`,
    fragmentShader:`
      varying vec3 albedo,p;
      uniform vec4 cut;
      uniform float mapView;
      void main(){
        if(dot(cut,vec4(p,1.))>0.)discard;
        float d=distance(cameraPosition,p);
        float deep=clamp(-p.y/830.,0.,1.);
        vec3 n=normalize(cross(dFdx(p),dFdy(p)));
        float light=.86+.22*max(0.,dot(n,normalize(vec3(-.64,1.,.43))));
        float emissive=smoothstep(.77,1.,max(albedo.r,max(albedo.g,albedo.b)));
        vec3 tint=albedo*mix(light,1.13,emissive);
        float sky=smoothstep(-60.,68.,p.y);
        tint*=mix(vec3(.95,.99,1.05),vec3(1.08,1.04,.98),sky);
        tint*=1.-(.26*deep+.055)*(1.-emissive);
        // Stronger aerial perspective inside the shaft than on the section plate.
        vec3 mist=mix(vec3(.037,.129,.23),vec3(.58,.794,.816),smoothstep(-170.,130.,p.y));
        float haze=mix(smoothstep(32.,840.,d)*.9,smoothstep(640.,2150.,d)*.66,mapView);
        float well=1.-smoothstep(610.,1080.,length(p.xz));
        haze*=mix(1.,.69,well*mapView);
        tint=mix(tint,mist,haze);
        tint=mix(tint,vec3(.024,.076,.146),mapView*(1.-smoothstep(-840.,-32.,p.y))*.45);
        gl_FragColor=vec4(tint,1.);
      }`
  });
}

// Vehicles are aligned with the sampled rail or road, including the grade.
function vehicle(kind,material) {
  const m=new City(0),train=kind==='metro',l=train?13.3:4.37;
  const paint=train?0xe6eee6:0x19c0a9,window=0x18324a;
  if(train) {
    m.box(0,.22,0,l,3.02,3.02,paint);
    m.box(0,.7,0,l+.02,.39,3.08,0x10ab99);
    m.box(0,1.4,0,l+.024,1.31,3.04,window);
    m.box(0,3.24,0,l-.4,.19,2.91,0xb4c9d0);
    for(const x of [-4.35,0,4.35]){
      m.box(x,3.42,0,2.37,.34,1.84,0x6f8797);
      for(let j=-2;j<=2;j++)m.box(x+j*.32,3.78,0,.16,.025,1.5,0x34465c);
      for(const k of [-1,1])m.box(x+k*1.52,1.37,0,.13,1.37,3.08,paint);
    }
    for(const k of [-1,1]){
      m.box(k*l/2,.29,0,.14,.24,2.43,window);
      m.box(k*l/2,2.8,0,.07,.31,1.68,0x252e34);
      m.box(k*l/2,2.9,0,.09,.067,1.12,0xffbf65);
      for(const s of [-1,1])m.box(k*l/2,1.16,s*1.17,.12,.24,.37,k>0?0xffe4b2:0xff5134);
    }
  } else {
    m.box(0,.21,0,l,.82,1.86,paint);m.box(-.18,1,0,2.74,.61,1.71,window);
    m.box(-.19,1.61,0,2.31,.13,1.68,0xcaf2ec);m.box(-.27,1.74,0,.4,.17,.75,0xffd487);
    m.box(-2.21,.51,0,.08,.25,.59,0x8fdb82);
    for(const k of [-1,1]){
      m.box(-2.19,.78,k*.61,.11,.21,.54,0xff4841);
      m.box(1.19*k,.01,0,.64,.62,1.96,0x1d2e3b);
    }
  }
  return new T.Mesh(geometry(m.finish()),material);
}
function align(mesh,t,offset,h,direction=1) {
  const p=V(...point(t,offset,h)),q=V(...point(t+.0002,offset,h));
  const x=q.sub(p).normalize().multiplyScalar(direction);
  const z=V().crossVectors(x,unit).normalize();
  mesh.position.copy(p);
  mesh.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(x,V().crossVectors(z,x),z));
}
const focusYaw=[
  [-.2,-.31,.05,.31],[-.52,-.05,.08,.36],[-.43,.05,.21,.4],
  [-.22,-.05,.46,.28],[.65,-.32,.08,.11,.32],[-.38,.28,.07,.61],[.31,.21,.52,.39]
];
export function createScene({canvas,markers,select,failure}) {
  const context=canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'high-performance'});
  if(!context)throw new Error('WebGL 2 unavailable');
  const renderer=new T.WebGLRenderer({canvas,context,alpha:true,antialias:true});
  renderer.setClearColor(0,0);
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(48,1,.32,4500);
  const uniforms={pixelHeight:{value:0},cut:{value:new T.Vector4(0,0,0,-1)},mapView:{value:1}};
  const material=rockMaterial(uniforms);
  const signs=[],lights=[],districts=[];
  const span=new T.Plane(V(0,0,-1),0);
  for(const part of buildWorld()){
    const mesh=new T.Mesh(geometry(part),material);
    mesh.name=part.name;
    mesh.userData.kind=part.kind;
    scene.add(mesh);
    if(part.kind==='district') { mesh.userData.i=part.i;districts.push(mesh); }
    signs.push(...part.signs);lights.push(...part.lights);
  }
  const panels=signage(signs);
  renderer.localClippingEnabled=true;
  panels.material.clippingPlanes=[span];
  scene.add(panels,lampField(lights,uniforms));
  const train=vehicle('metro',material),taxi=vehicle('road',material);
  const player=[train,train.clone(),train.clone(),taxi];
  scene.add(...player);
  const trains=Array.from({length:24},()=>train.clone());
  scene.add(...trains);
  function opposingService(t) {
    const line=routes.metro;
    for(let j=0;j<6;j++){
      const d=(line.length*(j+.49)/6-line.at(t)*.39+line.length)%line.length;
      for(let k=0;k<4;k++){
        const offset=d+13.71*k;
        const coach=trains[4*j+k];
        coach.visible=offset<line.length;
        align(coach,line.position(offset),-14.05,5.14,-1);
      }
    }
  }
  opposingService(0);
  const ray=new T.Raycaster(),motion=matchMedia('(prefers-reduced-motion:reduce)');
  let width=0,height=0,frame=0,broken=false,moved=false;
  let state={mode:'overview',i:0,poi:-1,t:0,transport:'metro',view:'chase',dir:1};
  let yaw=0,pitch=0,zoom=1,transition=null,initialized=false;
  function request(){if(!frame&&!broken)frame=requestAnimationFrame(draw)}
  function resize(){
    width=maxSize(canvas.clientWidth);height=maxSize(canvas.clientHeight);
    const dpr=Math.min(devicePixelRatio||1,1.75,2200/Math.max(width,height));
    renderer.setPixelRatio(dpr);renderer.setSize(width,height,false);
    uniforms.pixelHeight.value=dpr*height*.5;
    camera.aspect=width/height;request();
  }
  function maxSize(n){return Math.max(1,n)}
  function place(el,v){
    v.project(camera);
    el.hidden=v.z>1||v.z<0||Math.abs(v.x)>.965||Math.abs(v.y)>.95;
    el.style.left=((v.x+1)*width/2)+'px';el.style.top=((1-v.y)*height/2)+'px';
  }
  function stroll() {
    const {t,transport,view,dir}=state;
    const rail=transport==='metro',way=routes[transport],m=way.at(t);
    opposingService(t);
    const clearance=Math.min(...sections.map(s=>Math.max(0,way.at(s.a)-m,m-way.at(s.b))));
    const cover=smooth((clearance-10)/64);
    const cab=view==='cab',watch=view==='rim';
    const fall=rail?5.13:.32,x=rail?-18.5:-4.98;
    for(let k=0;k<4;k++) {
      const mesh=player[k];
      mesh.visible=!cab&&(rail?k<3:k===3);
      if(!mesh.visible)continue;
      const d=k===3?0:13.71*k;
      const u=t+dir*d/((roadRadius(t)+x)*turn);
      align(mesh,u,x,fall,dir);
    }
    if(watch){
      const pos=V(...point(t,-171,76));
      const target=V(...point(t,42,15));
      return {pos,target,fov:61};
    }
    const eye=cab?0:rail?-24:-14;
    const q=t+eye*dir/((roadRadius(t)+x)*turn);
    const base=rail?(cab?2.83:6.94+cover*6.56):(cab?1.93:4.42+cover*2.14);
    const shift=rail&&!cab?-5.4*cover*smooth((Math.abs(q-Math.round(q))-.051)/.031):0;
    const pos=V(...point(q,x+shift,fall+base));
    const look=t+dir*(rail?14:9.5)/((roadRadius(t)+x)*turn);
    const target=V(...point(look,x,fall+(cab?base:rail?2.68:1.1)));
    return {pos,target,fov:cab?74:67};
  }
  function pose(){
    const {mode,i,poi}=state;
    const aspect=width/height;
    if(mode==='ride') {
      const {pos,target,fov}=stroll();
      const ray=target.clone().sub(pos);
      const right=V().crossVectors(ray,unit).normalize();
      ray.applyAxisAngle(right,pitch).applyAxisAngle(unit,yaw);
      return {pos,target:pos.clone().add(ray),fov:clamp(fov/zoom,32,95)};
    }
    player.forEach(v=>v.visible=false);
    if(mode==='vista'){
      const [,eye,aim]=vistas[poi];
      const target=V(...aim),offset=V(...eye).sub(target);
      const spherical=new T.Spherical().setFromVector3(offset);
      spherical.theta+=yaw;
      spherical.phi=clamp(spherical.phi-pitch,.14,1.72);
      spherical.radius*=Math.max(1,Math.min(1.51,1/aspect))/zoom;
      const pos=V().setFromSpherical(spherical).add(target);
      return {pos,target,fov:clamp(52/Math.min(1,aspect+.24),52,80)};
    }
    if(mode==='overview'||mode==='section'){
      const section=mode==='section',fov=section?44:49;
      const theta=(section?.257:.985)+pitch;
      const anchor=V(0,section?-335:-110,0);
      const size=section?1260:1080;
      const range=Math.max(size*.93,size*.97/aspect)*(.5/Math.tan(fov*PI/360))/zoom;
      const pos=V(...polar(PI-yaw,range*cos(theta),range*sin(theta))).add(anchor);
      return {pos,target:anchor,fov};
    }
    const site=layers[i].sites[poi];
    const center=site?V(...district(i,site[1],site[2]*.51,site[3])):V(...district(i,0,.98,0));
    const a=azimuth(i),offset=yaw+(site?focusYaw[i][poi]:.14);
    const elevated=(i===2&&poi===1)||(i===4&&poi===2)||(i===5&&poi===2);
    const tilt=site?(elevated?.978:site[2]>3.2?.32:.55):.323;
    const angle=clamp(tilt+pitch,.03,1.28);
    const d=site?Math.max(site[2]>3.2?151:112,107/aspect):Math.max(248,(width>980&&width<1300?440:356)/aspect);
    const dist=Math.min(407,d/zoom),h=Math.min(i===0?43:88,dist*sin(angle));
    const pos=V(...polar(a+PI+offset,dist*cos(angle),h)).add(center);
    const fov=clamp((site?54:57)+Math.max(0,d/zoom-407)*.08,42,89);
    return {pos,target:center,fov};
  }
  const {sin,cos,PI}=Math;


  function draw(now){
    frame=0;
    if(broken)return;
    const {mode}=state,section=mode==='section',all=section||mode==='overview';
    const view=pose();
    camera.clearViewOffset();
    camera.aspect=width/height;
    if(transition){
      const {start,from,aim,fov}=transition;
      const s=smooth((now-start)/580);
      view.pos.lerp(from,1-s);view.target.lerp(aim,1-s);
      view.fov=lerp(fov,view.fov,s);
      if(s<1)request();else transition=null;
    }
    camera.position.copy(view.pos);camera.lookAt(view.target);
    camera.fov=view.fov;camera.near=all?3:.38;camera.updateProjectionMatrix();
    if(mode==='layer'||mode==='landmark'){
      const shift=width>980&&mode==='layer'?width*.048:0;
      const room=mode==='landmark'?.107:.051;
      camera.setViewOffset(width,height,shift,-height*room,width,height);
    }
    if(mode==='vista')camera.setViewOffset(width,height,0,-height*(width<680?.136:.075),width,height);
    span.normal.set(-sin(yaw),0,-cos(yaw));
    span.constant=section?59:9000;
    uniforms.cut.value.set(-span.normal.x,0,-span.normal.z,-span.constant);
    uniforms.mapView.value=all?1:0;
    renderer.render(scene,camera);
    initialized=true;
    const used=[];
    if(markers)for(const [i,b] of Array.from(markers.children).entries()){
      if(transition||mode==='ride'||mode==='landmark'){b.hidden=true;continue}
      if(all)place(b,V(...point(i,-42,14)));
      else{
        const [,x,y,z]=layers[state.i].sites[i];
        place(b,V(...district(state.i,x,y+.28,z)));
      }
      if(!b.hidden){
        let x=parseFloat(b.style.left),y=parseFloat(b.style.top);
        if(section&&span.distanceToPoint(V(...point(i,-42,14)))<0)b.hidden=true;
        if(mode==='overview'&&Math.abs(y-height/2)>height*.39)b.hidden=true;
        if(!all&&y<(width<680?214:131))b.hidden=true;
        if(width<680&&mode==='overview')y+=(i%2===0?-1:1)*10;
        for(const p of used)if(Math.hypot(x-p[0],y-p[1])<(width<680?33:38)){
          const distance=width<680?34:39;
          if(all)y=p[1]+distance;
          else x=p[0]+(i%2?distance:-distance);
        }
        if(!b.hidden){b.style.left=x+'px';used.push([x,y])}
      }
    }
  }
  function go(next,snap=false){
    const previous=state;
    state={...state,...next};
    const same=previous.mode===state.mode&&previous.i===state.i&&previous.poi===state.poi;
    const changingArea=previous.i!==state.i;
    const ride=state.mode==='ride';
    if(!same||snap||state.view!==previous.view){yaw=0;pitch=0;zoom=1}
    transition=null;
    // No camera interpolation through solid rock. Local moves stay in one chamber.
    if(!snap&&initialized&&!motion.matches&&!ride&&!changingArea&&
       [previous.mode,state.mode].every(v=>v==='layer'||v==='landmark')){
      const forward=V();camera.getWorldDirection(forward);
      transition={start:performance.now(),from:camera.position.clone(),aim:camera.position.clone().addScaledVector(forward,150),fov:camera.fov};
    }
    request();
  }
  function drive(t,dir) {state.t=t;state.dir=dir;request()}
  function rotate(dx,dy){
    transition=null;
    yaw-=dx*.006;pitch+=dy*.005;
    if(state.mode==='layer'||state.mode==='landmark')yaw=clamp(yaw,-1.04,1.04);
    const limit={overview:[-.53,.57],section:[-.38,.79],ride:[-.99,1.11]}[state.mode]||[-.3,.9];
    pitch=clamp(pitch,...limit);
    request();
  }
  function magnify(k) {
    const wide=state.mode==='section'||state.mode==='overview';
    zoom=clamp(zoom*k,wide?.68:.8,state.mode==='ride'?2.2:wide?2.16:state.mode==='vista'?2.15:3.8);
    transition=null;request();
  }
  function pick(e){
    if(state.mode!=='overview'&&state.mode!=='section')return;
    const b=canvas.getBoundingClientRect();
    ray.setFromCamera({x:2*(e.clientX-b.left)/width-1,y:1-2*(e.clientY-b.top)/height},camera);
    const hit=ray.intersectObjects(districts,false).find(v=>span.distanceToPoint(v.point)>0);
    if(hit)select(hit.object.userData.i);
  }
  const pointers=new Map();
  const gap=()=>{
    const [a,b]=pointers.values();return Math.hypot(a.x-b.x,a.y-b.y);
  };
  let pinch=0;
  canvas.addEventListener('pointerdown',e=>{
    if(e.button!==0||broken)return;
    canvas.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});moved=pointers.size>1;
    if(moved)pinch=gap();
  });
  canvas.addEventListener('pointermove',e=>{
    const p=pointers.get(e.pointerId);if(!p)return;
    const dx=e.clientX-p.x,dy=e.clientY-p.y;
    if(!moved&&Math.hypot(dx,dy)<4)return;
    moved=true;p.x=e.clientX;p.y=e.clientY;
    if(pointers.size>1){
      const r=gap();if(pinch>1&&r>1)magnify(r/pinch);pinch=r;
    }else rotate(dx,dy);
  });
  canvas.addEventListener('pointerup',e=>{if(pointers.delete(e.pointerId)&&!moved)pick(e)});
  canvas.addEventListener('lostpointercapture',e=>pointers.delete(e.pointerId));
  canvas.addEventListener('wheel',e=>{
    if(e.ctrlKey||e.metaKey)return;
    e.preventDefault();
    magnify(Math.exp(-.0018*clamp(e.deltaY,-170,170)));
  },{passive:false});
  const observer=new ResizeObserver(resize);
  observer.observe(canvas);
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();broken=true;observer.disconnect();failure()});
  resize();draw(performance.now());
  return {go,drive,rotate,magnify};
}
