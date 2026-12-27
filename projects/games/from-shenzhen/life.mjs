import * as T from '../rooftop-reunion/vendor/three.module.min.js';
import {City} from './model.mjs?v=6';
import {geometry} from './geometry.mjs?v=6';

const {sin,cos,PI}=Math;
function groupPart(g,m,material){
  const part=new T.Mesh(geometry(m.finish()),material);
  g.add(part);return part;
}

// The wings are articulated about six longitudinal rays, with the trailing
// edge lagging the leading edge. Body and eyes stay rigid.
function makeRay(material) {
  const body=new T.Group(),m=new City(6);
  m.cylinder(0,-.39,0,1.42,.58,0x8ac8d4,12,1.61,2.73);
  m.cylinder(0,.17,0,1.66,.51,0x194466,12,.58,2.61);
  for(let k of [-1,1]){
    m.rod([.59*k,.22,-1.59],[.81*k,.16,-3.2],.19,0x44738b,6);
    m.box(k*1.23,.08,-.98,.28,.25,.21,0x18313d);
    m.box(k*1.265,.11,-1.083,.21,.15,.16,0xf8dc8a);
  }
  m.path([[0,0,1.58],[0,-.1,4],[0,-.58,6.7],[0,-.1,8.2]],.077,0x23465d,5);
  groupPart(body,m,material);
  const wings=[];
  for(let k of [-1,1]) {
    let parent=body;
    for(let j=0;j<6;j++){
      const fin=new City(6),r=j/6,t=(j+1)/6,w=.89*k;
      const p=[0,0,-1.77+r*.89],q=[0,0,2.04-3.02*r],a=[w,0,-1.77+t*.89],b=[w,0,2.04-3.02*t];
      fin.quad(p,a,b,q,j===5?0x448094:0x1d4769);
      fin.quad([0,-.076,p[2]],[w,-.076,a[2]],[w,-.076,b[2]],[0,-.076,q[2]],0x92cbd0);
      for(let n=0;n<4;n++)fin.box(w*(.21+.16*n),.006,p[2]+.25+n*.15,.073,.022,.13,0xb9e9dd);
      const wing=groupPart(parent,fin,material);
      wing.position.x=j?w:.8*k;
      wings.push({wing,k,j});parent=wing;
    }
  }
  return {body,wings};
}
function school(material,n){
  const fish=new City(n%7);
  for(let j=0;j<18;j++){
    const x=fish.rand()*8,d=fish.rand()*7,h=fish.rand()*5,s=.23+.26*fish.rand();
    const col=[0xffcc5f,0x55e5eb,0x93d9fb,0xf8aa78][n%4];
    const a=[x-s,h,d],b=[x+s,h,d],u=[x,h+s*.49,d],v=[x,h-s*.49,d];
    for(const k of [-1,1]){
      const e=[x,h,d+k*s*.29];
      fish.tri(a,u,e,col);fish.tri(a,e,v,0xd5eae0);fish.tri(e,u,b,0x4caeab);fish.tri(e,b,v,col);
      fish.tri(b,[x+1.44*s,h+s*.38,d],[x+1.44*s,h-s*.38,d],col);
    }
  }
  return new T.Mesh(geometry(fish.finish()),material);
}
function sparks(n,seed,c){
  const pos=[],m=new City(seed);
  for(let j=0;j<n;j++)pos.push((m.rand()-.5)*120,m.rand()*40-7,(m.rand()-.5)*120);
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  const mat=new T.PointsMaterial({color:c,size:.076,transparent:true,opacity:.8,depthWrite:false,blending:T.AdditiveBlending});
  return new T.Points(g,mat);
}
function seaLife(area,material){
  const scene=new T.Group(),ray=makeRay(material);
  scene.add(ray.body);
  const swarms=area.animated.filter(a=>a.kind==='school').map((p,j)=>{
    const mesh=school(material,j);
    scene.add(mesh);
    return {p,mesh};
  });
  const bubbles=sparks(1100,6,0x9efbff);scene.add(bubbles);
  const surface=new T.Mesh(new T.PlaneGeometry(714,533),new T.ShaderMaterial({
    side:T.DoubleSide,transparent:true,depthWrite:false,uniforms:{time:{value:0}},
    vertexShader:`varying vec2 p;void main(){
      p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
    fragmentShader:`uniform float time;varying vec2 p;
    void main(){
      vec2 q=p*.38;
      float u=sin(q.x+time*.72+cos(q.y))+sin(q.y*2.+time*.46+sin(q.x*.41));
      vec3 tint=mix(vec3(.036,.357,.513),vec3(.45,.91,.88),.45+.28*u);
      gl_FragColor=vec4(tint,.43+.11*u);
    }`
  }));
  surface.rotation.x=-PI/2;surface.position.set(0,35,-265);scene.add(surface);
  const beams=new T.Group();
  for(let j=0;j<27;j++){
    const g=new T.CylinderGeometry(1.7,6.4,38,9,1,true);
    const b=new T.Mesh(g,new T.MeshBasicMaterial({color:0xaaf8ee,transparent:true,opacity:.041,depthWrite:false,blending:T.AdditiveBlending}));
    b.rotation.z=.34;b.position.set(sin(j*3.71)*72,17,-61-j*12);beams.add(b);
  }
  scene.add(beams);
  return {scene,move(t,x,d){
    ray.body.position.set(17*sin(.24*t),11.5+1.23*sin(t*.5),-88-14*cos(.24*t));
    ray.body.rotation.y=-1.55-.24*t;
    ray.body.rotation.z=.07*sin(t);
    for(const {wing,k,j} of ray.wings)wing.rotation.z=k*(.147*sin(1.91*t-j*.38)-.019);
    for(let j=0;j<swarms.length;j++){
      const {mesh,p}=swarms[j];
      mesh.position.set((j<3?0:p.x)+sin(.33*t+j)*14,p.y+.69*sin(j+t),-(j<3?70+j*35:p.d)+cos(.33*t+j)*9);
      mesh.rotation.y=PI-.33*t-j;
    }
    bubbles.position.set(x,t*1.2%12,-d);
    beams.rotation.y=.019*sin(t*.23);
    surface.material.uniforms.time.value=t;
  }};
}

// Small articulated figures give shop fronts and station gates a human scale.
function people(){
  const g=new T.Group(),figures=[];
  const unit=new T.BoxGeometry(1,1,1),sphere=new T.SphereGeometry(.132,8,6);
  const paints=new Map();
  function mat(c) {
    if(!paints.has(c))paints.set(c,new T.MeshBasicMaterial({color:c}));
    return paints.get(c);
  }
  const block=(parent,x,y,z,w,h,l,c)=>{
    const cube=new T.Mesh(unit,mat(c));cube.position.set(x,y,z);cube.scale.set(w,h,l);parent.add(cube);
    return cube;
  };
  for(let j=0;j<26;j++){
    const person=new T.Group(),limbs=[];
    const coat=[0x31618d,0xffcc6b,0x306d67,0xf6e9d1,0xb8595d,0x738f9e,0xa1b4b0][j%7],trousers=[0x3f464f,0x1c3441,0x5a7284][j%3];
    block(person,0,1.138,0,.391,.573,.227,coat);
    block(person,0,1.424,0,.137,.139,.136,0xd9ad8f);
    const head=new T.Mesh(sphere,mat(0xefbf98));
    head.scale.set(.91,1.16,1);head.position.y=1.595;person.add(head);
    block(person,0,1.682,-.02,.251,.141,.235,0x292834);
    for(const k of [-1,1]){
      block(person,.055*k,1.60,.115,.026,.025,.014,0x232630);
      block(person,.112*k,1.65,-.01,.028,.104,.19,0x362932);
    }
    if(j%3===0)block(person,0,1.16,-.155,.353,.45,.162,0x503f3e);
    if(j%4===1)block(person,0,1.73,.066,.29,.043,.31,coat);
    if(j%3===1)block(person,0,1.537,.118,.18,.092,.042,0xa8d9de);
    if(j%4===0)block(person,0,1.56,-.111,.25,.29,.068,0x30282d);
    for(const k of [-1,1]){
      const arm=new T.Group(),leg=new T.Group();
      arm.position.set(.243*k,1.36,0);leg.position.set(.102*k,.89,0);
      block(arm,0,-.181,0,.111,.392,.165,coat);
      block(arm,0,-.483,.05,.089,.296,.095,0xe4b294);
      block(leg,0,-.393,0,.152,.81,.158,trousers);
      block(leg,0,-.825,.033,.163,.105,.283,0x192c38);
      person.add(arm,leg);limbs.push({arm,leg,k});
    }
    person.scale.setScalar(.92+.075*(j%4));g.add(person);figures.push({person,limbs});
  }
  // Fold the animated skeletons into two instance buffers after posing them.
  // Individual submeshes are not submitted to the renderer.
  const crowd=new T.Group();
  const shapes=new Map();
  for(const [part,count] of [[unit,620],[sphere,26]]){
    const batch=new T.InstancedMesh(part,new T.MeshBasicMaterial(),count);
    batch.instanceMatrix.setUsage(T.DynamicDrawUsage);
    batch.frustumCulled=false;batch.userData.unlit=true;
    shapes.set(part,batch);crowd.add(batch);
  }
  return {scene:crowd,move(i,t,x,d){
    for(let j=0;j<figures.length;j++){
      const {person,limbs}=figures[j];
      const k=j%2?1:-1,phase=j*13+t*(1.06+.13*(j%5));
      const X=(j%3===1?3.53:2.16)*k+.13*sin(phase*.26),D=59+Math.abs((phase%150)-75);
      person.visible=i!==6&&Math.hypot(x-X,d-D)<66;
      if(!person.visible)continue;
      person.position.set(X,.29+.025*Math.sin(phase*5),-D);
      person.rotation.y=phase%150>75?PI:0;
      for(const {arm,leg,k} of limbs){leg.rotation.x=.42*sin(phase*2.5)*k;arm.rotation.x=-leg.rotation.x*.8;}
    }
    for(const m of shapes.values())m.count=0;
    g.updateMatrixWorld(true);
    g.traverseVisible(v=>{
      if(!v.isMesh)return;
      const batch=shapes.get(v.geometry);
      batch.setMatrixAt(batch.count,v.matrixWorld);batch.setColorAt(batch.count,v.material.color);
      batch.count++;
    });
    for(const m of shapes.values()){
      m.instanceMatrix.needsUpdate=true;
      if(m.instanceColor)m.instanceColor.needsUpdate=true;
    }
  }};
}
function quadcopter(material){
  const rig=new T.Group(),m=new City(5),rotors=[];
  m.box(0,.03,0,1.27,.33,1.53,0xe1edef);
  m.box(0,.08,-.79,.77,.17,.14,0x183341);
  m.box(0,-.29,-.62,.43,.34,.39,0x1d3145);
  for(const k of [-1,1])for(const s of [-1,1]){
    m.rod([.37*k,.16,s*.63],[k*1.54,.23,s*1.41],.121,0x577589,6);
    m.cylinder(k*1.54,.16,s*1.41,.27,.34,0x213544,9);
    m.cylinder(k*1.54,.12,s*1.41,.23,.08,s===-1?0xfa605a:0x60eae8,8);
    m.rod([k*.43,.16,s*.35],[k*.77,-.62,s*.69],.061,0x406177,5);
    const prop=new City(6);
    prop.box(0,0,0,2.12,.042,.146,0x101a2a);
    prop.box(0,0,0,.155,.04,1.87,0x122e3a);
    const wheel=groupPart(rig,prop,material);
    wheel.position.set(k*1.54,.52,1.41*s);rotors.push(wheel);
  }
  groupPart(rig,m,material);
  return {rig,animate(t){
    rig.position.set(7*cos(.246*t),55+2*sin(.39*t),-126+6*sin(.21*t));
    rig.rotation.set(.076*sin(t),.6*sin(.8*t),-.07*cos(t));
    rotors.forEach((r,i)=>r.rotation.y=t*37*(i%2?1:-1));
  }};
}
export function life(groups,quarters,material){
  const sea=seaLife(quarters[6],material),visitors=people(),flies=sparks(860,2,0xe3ff74);
  const drone=quadcopter(material);groups[5].add(drone.rig);
  const testUnit=quadcopter(material),testStand=quarters[5].animated.find(a=>a.kind==='test');
  testUnit.rig.scale.setScalar(.42);groups[5].add(testUnit.rig);
  const tenants=school(material,1),flat=quarters[6].animated.find(a=>a.kind==='home');
  tenants.scale.setScalar(.47);groups[6].add(tenants);
  groups[6].add(sea.scene);groups[2].add(flies);
  const relics=[];
  for(const data of quarters){
    const item=data.animated.find(x=>x.kind==='keepsake');
    const gem=new T.Mesh(new T.OctahedronGeometry(.43),new T.MeshBasicMaterial({color:0xffdc71}));
    const edge=new T.LineSegments(new T.EdgesGeometry(gem.geometry),new T.LineBasicMaterial({color:0xfff9d3}));
    gem.add(edge);gem.position.set(item.x,item.y,-item.d);groups[data.i].add(gem);
    relics.push(gem);
  }
  return (st,now)=>{
    const t=st?.elapsed??now/1000;
    const i=st?.i;
    const x=st?.x||0,d=st?.d||0;
    visitors.scene.visible=st?.kind==='foot'&&i!==6;
    testUnit.rig.visible=i===5;tenants.visible=i===6;
    if(visitors.scene.visible){
      if(visitors.scene.parent!==groups[i])groups[i].add(visitors.scene);
      visitors.move(i,t,x,d);
    }
    drone.rig.visible=i===5;
    if(drone.rig.visible){
      drone.animate(t);
      testUnit.animate(t);
      const lift=Math.sin(Math.PI*Math.min(1,(st?.readFor||10)/5.7));
      testUnit.rig.position.set(testStand.x,1.91+lift*2.1,-testStand.d);
    }
    if(i===6)tenants.position.set(flat.x-1.9+Math.sin(t*.45)*2.69,1.61,-flat.d-4.55);
    sea.scene.visible=i===6;
    if(i===6)sea.move(t,x,d);
    flies.visible=i===2;
    if(i===2)flies.position.set(x,3*sin(t*.37),-d);
    for(let n=0;n<7;n++){
      const gem=relics[n];gem.visible=i===n&&!st?.found;
      if(gem.visible){gem.rotation.y=t*1.6;gem.position.y=1.79+.16*sin(t*2)}
    }
  };
}
