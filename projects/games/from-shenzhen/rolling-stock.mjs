import * as T from '../rooftop-reunion/vendor/three.module.min.js';
import {City} from './model.mjs?v=4';
import {point,turn,roadRadius,lanes} from './route.mjs?v=4';
import {tangent,cabinPose} from './explore.mjs?v=4';

const black=0x14202a,dark=0x2d4152,pearl=0xe0e8df,mint=0x40eac1,
  teal=0x159e8f,sky=0x86c9da,white=0xfff5dc,orange=0xffae48,red=0xec534b;
function mesh(builder,material){
  const data=builder.finish(),g=new T.BufferGeometry();
  g.setAttribute('position',new T.BufferAttribute(data.positions,3));
  g.setAttribute('color',new T.BufferAttribute(data.colors,3,true));
  return new T.Mesh(g,material);
}
function pedestal(x,y,z,rx,ry,rz){
  return [[-1,-.8],[-.85,-1],[.85,-1],[1,-.8],[1,.8],[.85,1],[-.85,1],[-1,.8]].map(([a,b])=>[x+a*rx,y+ry,z+b*rz]);
}
function wheelAt(m,x,y,z,r,c) {
  const ring=(u,size)=>Array.from({length:18},(_,k)=>[x+size*Math.cos(k*Math.PI/9),y+size*Math.sin(k*Math.PI/9),u]);
  const a=ring(z-.121,r),b=ring(z+.121,r);
  m.join(a,b,black);m.disc(a,[x,y,z-.121],black);m.disc(b,[x,y,z+.121],black);
  for(const k of [-1,1]){
    const v=z+k*.126;
    m.disc(ring(v,r*.69),[x,y,v],c);
    const band=ring(v+.002*k,r*.45);
    for(let j=0;j<18;j+=3)m.tri([x,y,v+.002*k],band[j],band[j+1],dark);
  }
}
function makeTaxi(material){
  const m=new City(0),car=new T.Group();
  const body=pedestal(0,.19,0,2.21,0,.927),mid=pedestal(0,.72,0,2.29,0,.963),hood=pedestal(0,.98,0,2.14,0,.941);
  m.join(body,mid,teal);m.join(mid,hood,0x26c2ad);
  m.disc(body,[0,.19,0],black);m.disc(hood,[0,.98,0],0x2f4349);
  m.box(1.66,.96,0,1.04,.079,1.66,0x27b9a0);
  m.box(-1.91,.953,0,.56,.083,1.65,0x28beac);
  m.box(2.215,.283,0,.12,.28,1.19,black);
  m.box(-2.235,.45,0,.1,.19,.47,0x67ce88);
  m.box(-.43,1.75,0,2.05,.096,1.69,pearl);
  m.box(-.43,1.735,0,2.06,.025,1.665,dark);
  m.box(-.52,1.857,0,.39,.18,.71,orange);
  m.box(-.511,1.903,0,.416,.078,.45,teal);
  for(const s of [-1,1]){
    m.box(2.222,.7,.691*s,.08,.176,.41,white);
    m.box(-2.213,.67,.691*s,.095,.21,.404,red);
    m.box(0,.773,.965*s,3.47,.104,.024,pearl);
    m.box(0,.42,.96*s,3.7,.054,.037,black);
    m.rod([1.37,.95,.897*s],[.56,1.788,.816*s],.061,dark,6);
    m.rod([-1.78,.95,.885*s],[-1.4,1.8,.817*s],.089,teal);
    m.box(-.476,.97,.86*s,.095,.816,.105,dark);
    m.box(.72,.917,1.036*s,.23,.16,.32,teal);
    m.box(.60,.948,1.051*s,.031,.11,.25,0x95becd);
    m.box(-.54,.959,.41*s,.29,.406,.61,dark);
    m.box(-.56,1.333,.41*s,.21,.228,.363,black);
    for(const k of [-1,1]){
      wheelAt(m,1.449*k,.343,.88*s,.348,pearl);
      m.box(.83*k-.29,.882,.955*s,.24,.065,.041,pearl);
      m.box(.82*k+.03,.925,.902*s,1.139,.073,.109,black);
    }
  }
  m.box(-1.5,1.02,0,.21,.201,1.5,dark);
  m.box(.68,.798,0,.63,.193,1.72,black);
  m.box(.477,.949,0,.19,.091,1.72,dark);
  m.box(.495,1.021,-.05,.174,.073,.73,black);
  m.box(.391,.961,.52,.056,.27,.395,black);
  m.box(.352,.983,.52,.017,.225,.36,0x547d83);
  for(let j=0;j<4;j++)m.box(.34,1.02+j*.038,.5,.009,.011,.16+.035*j,mint);
  m.box(.541,1.59,.092,.066,.089,.262,black);
  m.box(.505,1.601,.092,.011,.061,.24,0x638596);
  m.box(.536,1.66,.094,.025,.086,.027,dark);
  car.add(mesh(m,material));
  const ring=new City(0),path=[];
  for(let j=0;j<=28;j++){
    const a=j*Math.PI/14;
    path.push([.062*Math.sin(a),.211*Math.sin(a),.212*Math.cos(a)]);
  }
  ring.path(path,.022,black,6);
  for(const k of [-1,1])ring.rod([0,0,0],[.014,.033,.183*k],.024,dark);
  ring.rod([0,0,0],[-.055,-.19,0],.025,dark);
  ring.box(0,-.052,0,.047,.104,.14,black);
  ring.box(-.006,-.023,0,.008,.046,.05,mint);
  const wheel=mesh(ring,material);wheel.position.set(.34,1.03,-.11);
  car.add(wheel);
  return {car,wheel};
}

// A walkable platform and a real opening in each coach share a floor height.
// The outside doors slide into the pockets next to the windows at a stop.
function makeCoach(material){
  const train=new T.Group(),m=new City(1),l=6.57;
  m.box(0,.34,0,13.20,.59,2.9,dark);
  m.box(0,.93,0,13.25,.06,2.96,0xc3c9b7);
  m.box(0,3.85,0,13.11,.21,2.93,pearl);
  m.box(0,3.816,0,13.1,.046,2.846,0x93a6ae);
  m.box(0,4.03,0,10.67,.34,1.94,0x607786);
  for(let j=0;j<18;j++)m.box(j*.54-4.71,4.37,0,.26,.034,1.73,dark);
  for(const k of [-1,1]){
    m.box(k*l,.73,0,.14,1.16,2.96,teal);
    m.box(k*l,3.31,0,.14,.56,2.92,pearl);
    m.box(k*l,3.39,0,.16,.37,1.97,black);
    m.box(k*l,3.508,0,.177,.08,1.58,orange);
    for(const s of [-1,1]){
      m.box(k*l,1.84,s*1.37,.19,1.49,.224,black);
      m.box(k*l,1.37,s*1.21,.19,.22,.33,k===1?white:red);
      const x=k*3.84,z=s*1.443;
      m.box(x,.86,z,5.39,1.11,.117,pearl);
      m.box(x,1.11,z,5.39,.42,.154,teal);
      m.box(x,3.11,z,5.38,.73,.148,pearl);
      m.box(x,3.46,z,5.41,.115,.187,teal);
      for(const u of [1.24,3.43,5.89]){
        m.box(k*u,1.86,z,.211,1.32,.142,dark);
      }
      m.box(k*2.81,1.36,s*1.09,2.82,.19,.534,sky);
      m.box(k*2.81,1.51,s*1.34,2.82,.591,.13,teal);
      m.rod([k*1.26,1,s*.82],[k*1.26,3.85,s*.82],.041,orange);
      wheelAt(m,k*4.57,.39,s*.903,.375,steelBlue);
    }
    m.box(0,3.32,k*1.44,2.31,.52,.151,pearl);
    m.box(0,.996,k*1.26,2.15,.021,.33,orange);
    m.box(0,3.75,k*.77,12.31,.079,.16,white);
    m.box(k*6.14,1.63,0,.77,.351,2.55,0x33464e);
    m.box(k*5.87,1.962,0,.111,.21,2.5,dark);
    m.box(k*5.75,1.98,0,.09,.139,.86,black);
    for(let n=-2;n<=2;n++)m.box(k*5.69,2,n*.15,.078,.044,.1,n===0?orange:mint);
    m.rod([-5,3.5,k*.94],[5,3.5,k*.94],.059,orange,6);
    for(let n=0;n<9;n++){
      const x=-3.51+.92*n;
      m.rod([x,3.5,k*.94],[x,3.28,k*.94],.018,black,4);
      m.path([[x,3.28,k*.94],[x-.11,3.12,k*.94],[x+.11,3.12,k*.94],[x,3.28,k*.94]],.017,orange,4);
    }
  }
  train.add(mesh(m,material));
  const door=[];
  for(const k of [-1,1]){
    const d=new City(0);
    for(const s of [-1,1]){
      d.box(0,.994,1.513*s,1.16,2.382,.068,pearl);
      d.box(0,1.77,1.513*s,.876,1.168,.096,0x335165);
      d.box(0,1.21,1.513*s,1.15,.22,.09,teal);
      d.box(-.52*k,1.01,1.513*s,.044,2.23,.11,dark);
    }
    const leaf=mesh(d,material);train.add(leaf);door.push(leaf);
  }
  return {train,door};
}
const steelBlue=0x82939f;
function orient(object,pos,heading,slope){
  object.position.set(...pos);
  object.rotation.set(0,Math.PI/2-heading,slope,'YXZ');
}
export function rollingStock(scene,material){
  const {car,wheel}=makeTaxi(material);
  const coaches=[makeCoach(material),makeCoach(material),makeCoach(material)];
  const root=new T.Group();scene.add(root);root.add(car,...coaches.map(c=>c.train));root.visible=false;
  function update(st){
    root.visible=!!st?.car;
    if(!root.visible)return;
    const c=st.car,tr=st.train;
    const pose=cabinPose(c);
    orient(car,point(c.t,c.dr,.32),c.heading,pose.slope);
    wheel.rotation.x=-c.steer*3.9;
    const dir=tr.target<tr.from?-1:1;
    coaches.forEach(({train,door},j)=>{
      const t=tr.t-dir*13.54*j/((roadRadius(tr.t)+lanes.metro.offset)*turn);
      const p=point(t,lanes.metro.offset,5.13),q=point(t+dir*.00015,lanes.metro.offset,5.13);
      orient(train,p,tangent(t,lanes.metro.offset)+(dir<0?Math.PI:0),Math.atan2(q[1]-p[1],Math.hypot(q[0]-p[0],q[2]-p[2])));
      const open=tr.phase==='moving'?0:1;
      door[0].position.x=-(.58+open*1.08);door[1].position.x=.58+open*1.08;
    });
  }
  return update;
}
