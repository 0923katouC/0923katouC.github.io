import {City,buildLayer} from './model.mjs?v=3';
import {layers} from './guide.mjs?v=3';
import {radius,period,interval,first,last,polar,point,depth,roadRadius,district,azimuth,turn,
  stopRange,tau,smooth,lerp,clamp,tunnelAt,nearPortal} from './route.mjs?v=3';

const {sin,cos,PI,abs,floor,max,min}=Math;
const mint=0x60ffe8, lamp=0xffdc82, ivory=0xfff6d6, mist=0xb4d7d7, rail=0x9bbdcc;
const coral=0xee6060, blue=0x16657a, steel=0x435e70, night=0x152c42;
const cliffs=[0x557170,0x695f5b,0x545974,0x454767,0x394868,0x323758,0x25365b];
const deck=[0x74ac86,0xa58566,0x7096a0,0x50677d,0x66778d,0x4a6080,0x297e90];
const deep=[0x2a5548,0x574d43,0x31455b,0x282f4d,0x283853,0x1e2950,0x172441];
const tone=(c,k)=>min(255,(c>>16)*k)<<16|min(255,(c>>8&255)*k)<<8|min(255,(c&255)*k);
const shift=(p,x,y,z)=>[p[0]+x,p[1]+y,p[2]+z];
const between=(p,q,k)=>p.map((v,j)=>lerp(v,q[j],k));
const rand=i=>{const u=sin(79.13*i+16.4)*1765.51;return u-floor(u)};
const index=t=>clamp(Math.round(t),0,6);
const cf=t=>clamp((stopRange(t)-.082)/.052,0,1);
const breadth=t=>lerp(128,65+12*sin(t*30)+7*cos(47*t),smooth(cf(t)));
const inside=t=>-10.6-1.34*sin(t*63)-.46*cos(t*96);

export function cityBlock(i) {
  const m=buildLayer(i),pos=m.positions;
  for(let j=0;j<pos.length;j+=3) pos.set(district(i,pos[j],pos[j+1],pos[j+2]),j);
  m.lights=m.lights.map(([x,y,z,s,...rgb])=>[...district(i,x,y,z),s*12,...rgb]);
  m.signs=m.signs.map(({label,x,y,z,w,h,ink,bg})=>({
    label,ink,bg,aspect:w/h,
    corners:[[-1,1],[-1,-1],[1,-1],[1,1]].map(([a,b])=>district(i,x+a*w*.5,y+b*h*.5,z+.016))
  }));
  return m;
}

// Signs and stripes are real 3D surfaces. Local +x follows the traffic.
function sign(m,p,angle,w,h,label,bg=0x195264,ink=ivory) {
  const corners=[[-1,1],[-1,-1],[1,-1],[1,1]].map(([a,b])=>shift(p,w*a*cos(angle)/2,b*h/2,w*a*sin(angle)/2));
  m.signs.push({corners,aspect:w/h,label,bg,ink});
}
function band(m,a,b,x,z,width,h,c) {
  m.quad(point(a,x,z),point(b,x,z),point(b,x+width,z+h),point(a,x+width,z+h),c);
}
function parapet(m,t,u,x,y,d,h,c) {
  band(m,t,u,x,y,0,h,tone(c,.82));
  band(m,t,u,x+d,y,0,h,c);
  band(m,t,u,x,y+h,d,0,tone(c,1.12));
}
function link(m,rows,colors) {
  for(let k=1;k<rows[0].length;k++) {
    m.quad(rows[0][k-1],rows[0][k],rows[1][k],rows[1][k-1],colors[k-1]);
  }
}
function arch(m,a,b,offset,base,rx,ry,c,n=12) {
  const arc=t=>Array.from({length:n+1},(_,j)=>point(t,offset+rx*cos(j*PI/n),base+ry*sin(j*PI/n)));
  const row=arc(a);
  link(m,[row,arc(b)],Array.from({length:n},(_,j)=>tone(c,.82+.18*sin(j*PI/n))));
  return row;
}

// Each section rises from its own terrace to the exact inner edge of the
// preceding revolution. End faces close the seam at the rim and reservoir.
function profile(j,lid) {
  const t=j/interval,u=(j-period)/interval, low=-depth(t),high=lid?0:-depth(u);
  const r=roadRadius(t), back=r+breadth(t), roof=lid?radius:roadRadius(u)+inside(u);
  const a=azimuth(t),D=high-low;
  const P=(q,y)=>polar(a,q,low+D*y);
  const edge=k=>rand(j*59+k)-.5;
  return [
    P(r+inside(t),0),P(r+7,0),P(back,0),P(back+5+edge(1)*6,.09),
    P(back+7+edge(2)*9,.19+edge(3)*.06),
    P(back+3+edge(4)*11,.47+edge(5)*.12),
    P(back+edge(6)*7,.79+edge(7)*.05),
    P(lerp(back,roof,.26)+edge(9)*5,.86+edge(10)*.03),
    P(lerp(back,roof,.76)+edge(11)*4,.91),
    P(roof+3+edge(12)*3,.94),P(roof,1)
  ];
}
function cliff(m,j) {
  const t=j/interval,u=(j+1)/interval,i=index(t),lid=j<first+period;
  const a=profile(j,lid), b=profile(j+1,lid);
  const rock=cliffs[i],face=deep[i];
  const colors=[face,deck[i],tone(rock,.8),rock,tone(rock,.83),tone(rock,1.09),tone(rock,.72),face,tone(face,.85),deck[max(0,i-1)]];
  for(let k=0;k<a.length-1;k++) {
    const col=colors[k];
    if(k<2)m.quad(a[k],a[k+1],b[k+1],b[k],col);
    else {
      m.tri(a[k],a[k+1],b[k],tone(col,.85+.28*m.rand()));
      m.tri(a[k+1],b[k+1],b[k],tone(col,.84+.36*m.rand()));
    }
  }
  if(j===first+period) {
    const old=profile(j,true);
    link(m,[a,old],colors);
    const cap=profile(first,true);
    for(let k=1;k<cap.length-1;k++)m.tri(cap[0],cap[k],cap[k+1],face);
  }
  if(j>=last-period) {
    const base=(t,k)=>polar(azimuth(t),221+9*cos(19*azimuth(t)),k);
    m.quad(a[0],b[0],base(u,-813),base(t,-813),0x164059);
    if(j===last-period){
      const cap=profile(last,false);
      for(let k=1;k<cap.length-1;k++)m.tri(cap[0],cap[k],cap[k+1],0x1b344c);
    }
  }
  // Hanging roots, plants, service pipes and occasional luminous seams.
  if(!lid) {
    const off=(j-period)/interval;
    for(let k=0;k<2;k++) {
      const x=off+m.rand()/interval, len=(2+m.rand()**2*26)*(i>3?.74:1);
      const c=m.pick(i<3?[0x428465,0x478770,0x81ad65,0x275649]:[0x358285,0x2b5372,0x267970]);
      const tip=point(x,inside(x)-.65,-len);
      m.tri(point(x-.001,inside(x)-.32,.1),point(x+.001,inside(x)-.32,.1),tip,c);
      if(k===0&&j%3===0)m.tri(point(x,inside(x)-1,-.3),point(x+.011/interval,inside(x)-2,-3),tip,tone(c,1.4));
    }
  }
  if(j%5===0&&cf(t)>.75) {
    const p=point(t,breadth(t)-1,0);
    m.cylinder(...p,2.25,16+rand(j)*20,tone(rock,.87),5,3.52);
  }
}

function tunnel(m,t,u,section,j) {
  // Two independent illuminated bores inside one outcrop. Portals are open.
  const entry=Math.abs(t-section.a)<1e-6,exit=Math.abs(u-section.b)<1e-6;
  for(const [x,y,w,h] of [[0,.24,9.28,11.6],[-16.3,5,6.14,9.52]]) {
    const glow=x===0?lamp:mint;
    const floorY=x===0?.22:4.67;
    band(m,t,u,x-w,floorY,w*2,0,0x435261);
    for(const k of [-1,1])band(m,t,u,x+k*w,floorY,0,y-floorY+.04,steel);
    const skin=arch(m,t,u,x,y,w,h,j%3===0?0x354659:0x485563);
    for(const k of [-1,1]) {
      band(m,t,u,x+k*w*.855,y+.45*h,0,.29,glow);
      band(m,t,u,x+k*w*.45,y+.87*h,k*.36,0,ivory);
    }
    if(j%3===0) {
      m.glow(...point(t,x,y+h-.7),7,glow);
      m.path(skin,.175,0x849ca7,4);
    }
    if(entry||exit) {
      const p=entry?t:u, outside=entry?-.00048:.00048;
      const rim=arch(m,p,p+outside,x,y,w+.52,h+.58,0xb8c4bd);
      m.path(rim,.66,mist);
      const archEdge=arch(m,p+outside,p+outside*1.3,x,y,w,h,glow);
      m.path(archEdge,.21,glow);
      for(let k=0;k<rim.length-1;k++){
        const upper=[rim[k],rim[k+1]].map(q=>[q[0],-depth(p)+21.5,q[2]]);
        m.quad(rim[k],rim[k+1],upper[1],upper[0],0x66797d);
      }
      sign(m,point(p+outside*1.6,x,y+h+3.29),azimuth(p)+(entry?1:-1)*PI/2,11.4,2.44,section.name,0x214454);
    }
  }
  const rock=cliffs[index(t)];
  // Planted top over each bore with a stone buttress at each portal.
  const peak=33.4+5*cos(93*t);
  if(j%2===0){
    m.cylinder(...point(t,-3,peak-2.7),6.9,4.48,index(t)<2?0x418363:0x3e6371,7,4.91);
    foliage(m,point(t,0,peak-1),8+m.rand()*5,false,j%8===0);
    foliage(m,point(t,14,peak-6),8+m.rand()*4);
  }
  if(entry||exit) {
    const p=entry?t:u;
    for(const dx of [17,26,35]){
      m.cylinder(...point(p,dx,-1),6,14+m.rand()*9,rock,7,4.4);
      foliage(m,point(p,dx,13),8.7);
    }
  }
  const roof=v=>[point(v,-23.2,5.3),point(v,-23.4,21.5),point(v,-20,23.8+4*rand(Math.round(v*interval))),point(v,-3,33.4+5*cos(93*v)),point(v,21,24.2+sin(v*54)*4),point(v,breadth(v)+4,32)];
  link(m,[roof(t),roof(u)],[0x435262,rock,tone(rock,1.24),rock,deep[index(t)]]);
  band(m,t,u,9.29,.25,0,21,0x526476);
  if(entry||exit) {
    const p=entry?t:u,row=roof(p);
    for(let k=2;k<row.length;k++){
      const b=row[k-1],c=row[k],toFloor=q=>[q[0],-depth(p)+21.5,q[2]];
      m.quad(b,c,toFloor(c),toFloor(b),rock);
    }
    m.quad(point(p,9.3,.1),point(p,9.3,21.5),point(p,breadth(p)+4,21.5),point(p,breadth(p)+4,0),rock);
  }
}
function transport(m,j) {
  const t=j/interval,u=(j+1)/interval,f=(t+u)/2,i=index(f);
  const section=tunnelAt(f),portal=nearPortal(f),station=stopRange(f)<.038;
  // Asphalt, dashed lanes, guard rails, and climbing flowers.
  band(m,t,u,-7.3,.31,14.6,0,0x313e50);
  for(const k of [-1,1]) {
    band(m,t,u,k*6.55,.343,.16,0,ivory);
    band(m,t,u,k*.17,.34,.085,0,lamp);
    if(j%2===0)band(m,t,f,k*3.6,.345,.135,0,0xebedef);
    parapet(m,t,u,k*7.18,.28,.31,.82,section?0x7f8483:0xadc1bf);
    if(!section&&!portal&&j%4===0){
      const at=(x,y)=>point(t,k*x,y);
      m.rod(at(7.29,.9),at(7.29,6.8),.092,steel,4);
      m.rod(at(7.29,6.8),at(5.74,7.22),.105,rail,4);
      m.box(...at(5.74,7.02),.84,.19,.44,lamp,-azimuth(t));
      m.glow(...at(5.74,7.02),6.3,lamp);
    }
    if(!section&&i<5&&sin(48*t)>-.44) {
      band(m,t,u,k*7.08,1.14,.55,0,0x418366);
      const color=m.pick([0xd84976,0xec5489,0xe284ae,0xf27d98]);
      band(m,t,u,k*7.01,1.17,.15,.52,color);
      m.tri(point(t,k*7.14,1.48),point(u,k*7.14,1.42),point(f,k*7.56,.37),color);
    }
  }
  // Continuous concrete viaduct for two tracks, with projecting brackets.
  parapet(m,t,u,-22,3.57,11.38,1.13,0x879da9);
  band(m,t,u,-22.08,3.93,.04,.36,mint);
  band(m,t,u,-22,3.54,11.39,0,0x324555);
  for(const x of [-18.5,-14.05]) {
    band(m,t,u,x-1.7,4.72,3.4,0,0x435265);
    for(const d of [-.74,.74])parapet(m,t,u,x+d,4.77,.14,.27,0xd3d7d5);
    for(let k=0;k<4;k++){
      const q=lerp(t,u,k/4);
      band(m,q,q+.000116,x-1.24,4.76,2.48,0,0x93a0a4);
    }
  }
  if(j%3===0) {
    m.rod(point(t,-17,3.5),point(t,-8,-8.4),.87,0x708799,5);
    m.rod(point(t,-21,3.63),point(t,-9,-2.4),.65,steel,5);
    if(!section) {
      m.rod(point(t,-21.72,4.63),point(t,-21.72,5.85),.11,steel,4);
      m.glow(...point(t,-21.72,5.83),4.24,mint);
    }
  }
  if(!section) {
    band(m,t,u,-21.82,5.79,.15,.15,ivory);
    if(j%7===0&&!portal&&!station)car(m,t,4.86);
  } else tunnel(m,t,u,section,j);
}
function car(m,t,x) {
  const a=azimuth(t),c=m.pick([0xf4eacd,0x3eaabc,0x489cbc,coral,0x5ee6b1,0xffbd54]);
  const bus=m.rand()<.09,l=bus?8.6:4.14;
  const box=(dx,dy,dz,w,h,d,col)=>m.box(...shift(point(t,x+dz,dy),dx*cos(a),0,dx*sin(a)),w,h,d,col,-a);
  box(0,.49,0,l,bus?2.54:.74,1.9,c);
  box(0,bus?1.64:1.21,0,bus?l+.02:2.46,bus?1.17:.57,bus?1.93:1.71,0x21384a);
  box(0,bus?3:1.78,0,bus?l:2.23,.145,1.76,c);
  for(const d of [-1,1]){
    box(-l*.5,.82,d*.58,.11,.24,.41,ivory);
    box(l*.5,.82,d*.58,.09,.19,.41,coral);
    box(d*l*.31,.32,0,.65,.61,1.96,0x182334);
  }
}

function platform(m,i) {
  const a=azimuth(i),r=roadRadius(i),len=68;
  const at=(x,y,z)=>point(i+x/(r*turn),z,y);
  for(let j=-8;j<8;j++) {
    const t=i+j*len/(8*r*turn),u=i+(j+1)*len/(8*r*turn);
    parapet(m,t,u,-28.3,3.22,7.56,2.98,0x748993);
    band(m,t,u,-21.63,6.22,.72,0,gold);
    parapet(m,t,u,-28.61,11.41,7.82,.49,0x759eaa);
    band(m,t,u,-28,11.93,5.82,0,0x3a7388);
    band(m,t,u,-23,11.96,.23,0,0xc4dcdf);
    band(m,t,u,-28.7,11.91,.15,.27,mint);
    if(j%2===0) {
      m.rod(point(t,-27,6),point(t,-27,11.9),.23,steel);
      m.rod(point(t,-27,3.27),point(t,-9,-10),.71,rail);
      m.glow(...point(t,-23.82,11.45),6.61,ivory);
      for(let l=0;l<5;l++){
        const p=point(t+m.rand()*(u-t),-26+m.rand()*3,6.26);
        m.box(...p,.45,1.29,.44,m.pick([coral,0xffab54,mist,blue]),-a);
        m.box(...shift(p,0,1.28,0),.35,.39,.36,0x503838,-a);
      }
    }
  }
  // Steps from the station platform, crossing above both road and tracks.
  for(let k=0;k<25;k++){
    m.box(...at(-40+k*.44,6.13+k*.233,-25.67),.54,.35,3.24,rail,-a);
    m.box(...at(-29.4,11.74-k*.467,12.3+k*.57),3.44,.54,.77,steel,-a);
  }
  const angle=azimuth(i-29.4/(r*turn));
  m.box(...at(-29.4,11.73,-6.97),4.11,.52,39.6,0x779497,-angle);
  for(const s of [-1,1])m.box(...at(-29.4+s*2,12.24,-6.97),.19,1.45,39.6,mint,-angle);
  const title='0'+(i+1)+'   '+layers[i].name;
  m.box(...at(0,11.95,-27.5),44,7.2,1.14,0x173648,-a);
  sign(m,at(0,15.52,-28.19),a,43.5,6.81,title,0x153847,0xffdc8a);
  sign(m,at(0,15.52,-26.87),a+PI,43.5,6.81,title,0x153847,0xffdc8a);
  sign(m,at(-29.4,12.63,0),angle+PI/2,11,2.87,title,blue);
  sign(m,at(29,11.06,-22.9),a+PI,21,4.1,layers[i].name,blue);
  m.box(...at(0,19.16,-27.5),44.3,.32,1.45,0xdfce92,-a);
}
const gold=0xffc35b;


// Packed silhouettes around the cliff. Street fronts face the void and
// use individual light strips, balconies, shop signs and plant rooms.
const colors=[
  [0x6b9aa6,0x86b0ac,0xb4afa0,0x78979e],
  [0xbd9472,0xdea279,0xc6ab89,0x80a79c],
  [0x3d7595,0x78aab1,0x667e8c,0x628f9f],
  [0x465e8c,0x6468a0,0x3f8993,0x706ba1],
  [0x43718b,0x65859d,0x417590,0x797e9c],
  [0x455284,0x425c90,0x4b7890,0x525181],
  [0x31819c,0x385882,0x235079,0x507595]
];
function block(m,p,a,w,d,h,i,detail=true) {
  const c=m.pick(colors[i]),u=cos(a),v=sin(a);
  const at=(x,y,z)=>shift(p,x*u-z*v,y,x*v+z*u);
  const slab=(x,y,z,w,h,d,col)=>m.box(...at(x,y,z),w,h,d,col,-a);
  slab(0,0,0,w,h,d,c);
  const lampColor=m.pick([0xffd896,0xb1f7f0,0x73d1ef,0xffbe79,0xfee7bd]);
  const floors=min(17,max(2,floor(h/(detail?3.7:8))));
  for(let k=0;k<floors;k++) {
    const y=(k+.29)*h/floors,q=y+.35*h/floors;
    const col=m.rand()<(i<2?.18:.36)?lampColor:tone(c,.58);
    for(let j=0;j<(detail?3:1);j++) {
      const x=detail?w*(j-1)*.31:0,dx=w*(detail?.122:.425);
      m.quad(at(x-dx,y,d*.504),at(x+dx,y,d*.504),at(x+dx,q,d*.504),at(x-dx,q,d*.504),j===1&&k%3===0?0xfbc478:col);
    }
    for(const k of [-1,1]){
      const x=k*w*.505;
      m.quad(at(x,y,-d*.43),at(x,y,d*.43),at(x,q,d*.43),at(x,q,-d*.43),tone(col,.74));
    }
    if(detail&&i===1)slab(0,y-.7,d*.5,w+.25,.37,1.31,tone(c,1.15));
  }
  slab(-w*.12,h,0,w*.48,h*.07+.53,d*.5,tone(c,.75));
  if(detail) {
    slab(0,h-.23,0,w+.68,.57,d+.64,0x9eaeac);
    if(i===1||i===3)slab(0,3.2,d*.5+.76,w*.92,.52,2.42,m.pick([coral,blue,gold,0x6cdede]));
    if(h>32){
      slab(-w*.31,h,0,.35,4,.35,steel);
      m.glow(...at(-w*.31,h+4,0),3.74,coral);
    }
  }
}
function foliage(m,p,size,palm=false,blossom=false) {
  const [x,y,z]=p;
  if(palm) {
    const t=shift(p,.24*size,1.02*size,0);
    m.rod(p,t,.058*size,0x574e43,4);
    for(let j=0;j<9;j++){
      const a=tau*j/9,leaf=shift(t,size*cos(a)*.67,size*(j%2===0?-.16:.06),size*sin(a)*.67);
      m.tri(t,leaf,shift(t,.45*size*cos(a+.36),.26*size,.45*size*sin(a+.36)),j%3?0x459367:0x8fc562);
      m.tri(t,leaf,shift(t,.39*size*cos(a-.29),.18*size,.39*size*sin(a-.29)),0x2d6e59);
    }
  } else {
    const c=blossom?m.pick([0xe0738c,0xf09b8f,0xdb658e]):m.pick([0x439254,0x377861,0x4c9970,0x236e60,0x7ba65c]);
    m.box(x,y,z,size*.11,size*.62,size*.11,0x494235);
    m.cylinder(x,y+.26*size,z,size*.29,.49*size,c,5,.38*size);
    m.cylinder(x,y+.72*size,z,size*.42,.44*size,tone(c,1.06),5,.085*size);
  }
}
const stores=[
 ['民治','北站书屋','龙华有轨电车','红山','观澜'],
 ['潮汕砂锅粥','招租','猪脚饭','沙县小吃','肠粉','早茶'],
 ['岗厦北','往盐田路','福华路','市民中心','莲花村'],
 ['赛格','芯片','手机维修','一米柜台','华强北','电子世界'],
 ['福田','市民广场','益田路','购物公园','平安里'],
 ['科苑南路','深大','科技园','后海','深南大道'],
 ['人才公园','蛇口码头','深圳湾公园','海上世界','后海']
];
function avenues(m,j) {
  const t=j/interval,f=(j+.5)/interval,i=index(f),station=stopRange(f)<.086;
  if(tunnelAt(f)||nearPortal(f))return;
  const r=roadRadius(f),a=azimuth(f),back=breadth(f);
  if(station) {
    if(j%4===0)foliage(m,point(t,11.6),5.2,true);
    if(j%9===0)foliage(m,point(t,13.6),3.8,false,true);
    return;
  }
  if(cf(f)<.38)return;
  if(j%3===0) {
    const h=10+(i===1?14:37)*m.rand()**1.6;
    const w=min(18.5,r*.056),d=13.6;
    if(m.rand()>.24){
      block(m,point(f,25,-2.3),a,w,d,h+2,i);
      if(j%6===0)sign(m,point(f,17.65,4.7),a,w*.91,3.26,m.pick(stores[i]),m.pick([blue,0x912a51,0x9a4337,0x353e73]));
    }
    if(j%2===0&&back>52)block(m,point(f,back-14,-4),a,w*1.53,18,24+m.rand()*44,i,false);
  }
  if(j%2===0)foliage(m,point(t,12.1),3.36+4.28*m.rand(),j%8===0,j%10===0);
  if(j%3===0&&m.rand()>.5)foliage(m,point(f,15),7+m.rand()*5);
  // Terraced retaining gardens and stair flights between alley levels.
  if(j%12===0){
    for(let k=0;k<8;k++)m.box(...point(t,13+k*.6,k*.32-.3),3.16,.48,.7,steel,-a);
  }
}
function skyTowers(m) {
  // Shun Hing's twin antennae and the curved shoulders of KK100.
  const a=-.66;
  for(const [az,h,w,c] of [[a,154,36,0x277280],[a+.114,187,40,0x487f97]]) {
    const p=polar(az,628,0);
    const at=(x,y,z)=>shift(p,x*cos(az)-z*sin(az),y,x*sin(az)+z*cos(az));
    if(az===a){
      for(const q of [-1,1]){
        m.box(...at(q*9,0,0),16,h,29,c,-az);
        m.box(...at(q*9,h,0),9,9,11,0x7fc3ac,-az);
        m.rod(at(q*9,h,0),at(q*9,h+23,0),.82,ivory);
        m.glow(...at(q*9,h+23,0),8,coral);
        for(let j=1;j<31;j++)m.box(...at(q*9,j*4.9,0),16.4,.84,29.8,j%7===0?lamp:0x569b9e,-az);
      }
    } else {
      m.box(...p,w,h-32,34,c,-az);
      for(let j=0;j<15;j++){
        const d=cos(PI*j/30);
        m.box(...at(0,h-32+j*2.15,0),w*d,2.19,34*d,tone(c,1+j*.026),-az);
      }
      for(let k=0;k<12;k++)m.box(...at(-18+k*3.23,0,17),.78,h-31,1.15,0xb2dbe1,-az);
      for(let k=0;k<26;k++)m.box(...at(0,3+k*5.7,0),w+.2,.44,34.3,k%4?0x3b6684:ivory,-az);
    }
  }
  // Suspended glass volumes reminiscent of the sky bridges of Xili.
  const p=polar(1.02,626,0);
  for(const k of [-1,1]){
    const q=shift(p,k*33,0,0);
    m.box(...q,14,119+k*8,17,0x4e6477);
    for(let j=0;j<3;j++) {
      const c=shift(q,(j%2?-1:1)*k*12,23+32*j,0);
      m.box(...c,44,23,31,0x527b89);
      for(const s of [-1,1])m.rod(shift(c,18*s,0,16),shift(c,-18*s,23,16),.84,mist);
      for(let h=0;h<5;h++)m.box(...shift(c,2,(h+1)*3.34,0),40,.63,31.34,0x84b6cb);
    }
  }
  m.box(...shift(p,0,61,0),71,3.56,8,ivory);
}
function surface(m) {
  // The first shared edge is a 500 m circle. Beyond it the city continues
  // from a planted rim road into short residential blocks and distant hills.
  for(let j=0;j<period;j++) {
    const a=tau*j/period,b=tau*(j+1)/period;
    const strip=(r,s,y,c)=>m.quad(polar(a,r,y),polar(b,r,y),polar(b,s,y),polar(a,s,y),c);
    strip(radius,1500,0,0x59917a);
    strip(517,547,.33,0x3b5363);strip(531,532,.38,0xe6c580);
    strip(517,518,.4,ivory);strip(546,547,.4,ivory);
    strip(703,721,.33,0x405261);
    strip(500,506,.29,0xb7af91);
    if(j%2===0)strip(524,524.65,.42,ivory);
    const p=polar(a,501,.4),q=polar(b,501,.4);
    m.rod(p,shift(p,0,2,0),.22,steel,4);
    m.rod(shift(p,0,1.8,0),shift(q,0,1.8,0),.24,ivory,4);
    if(j%3===0)m.glow(...shift(p,0,2,0),6,gold);
    foliage(m,polar(a,511,0),4+m.rand()*7,j%3===0,j%5===0);
    if(j%2===0)m.box(...polar(a,522+m.rand()*20,.59),5,2.14,2.64,m.pick([ivory,mint,coral,gold]),-a);
    if(j%6===0) {
      const c=polar(a,550,.32),d=polar(a,1100,.32);
      m.quad(c,d,polar(a+.016,1100,.32),polar(a+.016,550,.32),0x43596a);
    }
    if(j%2===0) {
      for(const [k,r] of [574,653,756,863,1014].entries()){
        const v=a+.027,low=r<700;
        if((abs(v-1.02)<.134||abs(v-tau+.61)<.13||abs(v-tau+1.41)<.171)&&low)continue;
        const h=(14+m.rand()**2*(low?68:152))*(cos(a)<-.4?.61:1);
        if(m.rand()>.23)block(m,polar(v,r,.36),v,min(r*.033,36),24+m.rand()*18,h,k%3===0?0:4,false);
        else if(low)foliage(m,polar(v,r,0),15,j%8===0);
      }
    }
    if(j%4===0) {
      const p=polar(a,1270,0);
      m.hill(p[0],p[2],153,103+202*m.rand(),155,0x346966);
      if(j%8===0){
        const d=polar(a,961,.31);
        m.hill(d[0],d[2],101,66+77*m.rand(),103,0x35755f);
      }
    }
  }
  skyTowers(m);
  // A multilevel interchange above the bougainvillea-lined expressway.
  const hub=polar(-1.41,595,0);
  for(let j=0;j<88;j++){
    const a=j*tau/88,b=(j+1)*tau/88;
    const E=(v,r,y)=>shift(hub,r*cos(v),y+10+4*sin(v),1.4*r*sin(v));
    m.quad(E(a,41,0),E(a,56,0),E(b,56,0),E(b,41,0),0x485976);
    m.quad(E(a,40,0),E(a,42,1),E(b,42,1),E(b,40,0),0xd75e8d);
    m.quad(E(a,55,0),E(a,56,1),E(b,56,1),E(b,55,0),0xf781ae);
    if(j%4===0)m.cylinder(...E(a,49,-14),1.3,14,rail,7);
  }
}

function waterfront(m) {
  // The pool receives all six turns of the viaduct. Separate quays lead
  // to the container port, the wheel and the promenade below Houhai.
  m.cylinder(0,-820,0,244,7,0x177182,128);
  for(let j=0;j<183;j++) {
    const p=polar(m.rand()*tau,222*Math.sqrt(m.rand()),-812.75);
    m.box(...p,1.6+m.rand()*9,.09,.69,m.pick([0x71d1d6,0x3695ab,0x388391]));
  }
  m.box(-124,-816,-28,66,6,166,0x677983);
  for(let k=0;k<3;k++){
    const x=-113,z=-88+k*55,y=-810;
    for(const dx of [-9,9]){
      m.box(x+dx,y,z,1.9,37,2.1,coral);
      m.rod([x+dx,y+3,z],[x-dx,y+24,z],.84,0xffb051);
      m.rod([x+dx,y+36,z],[x+42,y+27,z],.37,cream);
    }
    m.box(x+11,y+25,z,74,2.1,3.8,coral);
    m.box(x,y+35,z,21,1.26,3,coral);
    m.box(x+30,y+11,z,.46,14,.45,cream);
    m.box(x+30,y+8,z,6.9,3.14,3.19,gold);
    m.glow(x-9,y+37,z,6,red);
  }
  for(let j=0;j<14;j++)for(let k=0;k<5;k++){
    const l=1+floor(m.rand()*4);
    m.box(-150+k*5.1,-810,-96+j*10,4.75,3.1*l,9.02,m.pick([0xcb5c4a,0x3d83a5,0xd79450,0x7ac7be]));
  }
  m.box(-64,-815,-32,20,5.63,99,0x1e3748);
  m.box(-64,-809.4,3,17,12,14,ivory);
  for(let k=0;k<6;k++)for(let j=0;j<3;j++)m.box(-70+j*6,-809,-74+k*11,5.69,6.03,10.55,m.pick([gold,coral,blue]));
  // Ferris wheel with 28 cabins, beside a curved waterside walk.
  const o=[121,-762,-39],R=45;
  const W=(a,d)=>shift(o,R*cos(a),R*sin(a),d);
  m.cylinder(121,-815,-39,63,4.68,0x529879,48,63,43);
  for(let i=0;i<56;i++){
    const v=i*tau/56,b=(i+1)*tau/56;
    for(const d of [-2,2]) {
      m.rod(W(v,d),W(b,d),.72,ivory,5);
      if(i%2===0)m.rod(W(v,d),shift(o,0,0,d),.16,mist,4);
    }
    if(i%2===0){
      m.box(...W(v,0),3.2,2.8,4.5,mint);
      m.glow(...W(v,0),7,lamp);
    }
  }
  for(const d of [-1,1]) {
    m.rod(o,shift(o,23*d,-48,7),1.43,ivory);
    m.rod(o,shift(o,21*d,-48,-7),1.43,ivory);
  }
  // Walkway out from the terminal.
  m.quad(point(6,-28,6.3),point(6.005,-28,6.3),[188.6,-801,-117],[181,-801,-117],0xb8ac85);
  for(let j=0;j<64;j++){
    const T=s=>[181+19*sin(7*s),-801-7*s,-117+161*s];
    const p=T(j/64),q=T((j+1)/64);
    m.quad(p,q,shift(q,7.6,0,0),shift(p,7.6,0,0),0xbd9575);
    if(j%4===0){
      m.box(...shift(p,3,-13,0),1.2,13,1.2,steel);
      m.glow(...shift(p,0,1,0),6,gold);
    }
  }
  for(let i=0;i<14;i++){
    const p=polar(PI*.38+i*.21,44+64*m.rand(),-812.75);
    m.box(...p,10,1.71,3,ivory);
    m.tri(shift(p,0,2,0),shift(p,0,14,0),shift(p,-5,2,0),i%2?coral:cream);
  }
}
const red=0xff5a37,cream=0xffefd5;

export function buildWorld() {
  const parts=[];
  function add(name,m,kind) {
    parts.push({name,kind,...m.finish()});
  }
  const top=new City(0);
  surface(top);add('地表 · 鹏城',top,'rim');
  const green=new City(3);
  landscape(green);add('山海连廊 · 花桥与瀑布',green,'gardens');
  const bay=new City(6);
  waterfront(bay);add('海湾 · 港口与摩天轮',bay,'bay');
  for(let i=0;i<7;i++){
    parts.push({name:layers[i].name,kind:'district',i,...cityBlock(i)});
    const station=new City(i);
    platform(station,i);add('车站 · '+layers[i].name,station,'station');
  }
  for(let s=first;s<last;s+=36){
    const m=new City(index(s/interval));m.seed+=103*s;
    for(let j=s;j<Math.min(s+36,last);j++){
      cliff(m,j);transport(m,j);avenues(m,j);
    }
    add('环壁路段 '+(s-first)/36,m,'cliff');
  }
  return parts;
}


// Side streets and steep retaining gardens occupy the shoulders of each landing.
function neighborhood(m,i){
  const R=roadRadius(i),center=R+64,blockEdge=[162,120,119,111,119,109,98][i];
  const C=(x,r,y=0)=>polar(azimuth(i)+x/center,R+r,-depth(i)+y);
  const angle=x=>azimuth(i)+x/center;
  for(const k of [-1,1]){
    const reach=.1*turn*center;
    const start=blockEdge+13;
    for(let x=start;x<reach;x+=22){
      const a=angle(k*x);
      const b=angle(k*(x+21.97));
      const pavement=(lo,hi,h,c)=>m.quad(C(k*x,lo,h),C(k*x,hi,h),C(k*(x+22.1),hi,h),C(k*(x+22.1),lo,h),c);
      pavement(32,41,.25,steel);pavement(33,33.45,.31,ivory);
      pavement(80,87,.24,steel);
      for(let l=0;l<4;l++) {
        const d=k*(x+l*5);
        m.box(...C(d,37,.32),2.45,.08,.24,ivory,-angle(d));
        foliage(m,C(d,31),3+4*m.rand(),l===0,l===2);
        if(l===1&&i!==6)m.box(...C(d,39,.53),3.9,1.8,2.1,m.pick([iceBlue,ivory,coral]),-a);
      }
      if(i===0||i===2||i===6) {
        m.cylinder(...C(x*k,58),15,3.4,0x387560,8,13);
        for(let n=0;n<9;n++)foliage(m,C(k*(x+m.rand()*15),49+m.rand()*23,1.41),6+m.rand()*10,n%4===0,n===2);
      }else{
        block(m,C(k*x,59),a,17,22,12+26*m.rand(),i);
        sign(m,C(k*x,47.37,5.36),a,15.2,3.75,m.pick(stores[i]),i===1?0xb74c33:0x135676,ivory);
      }
      if(x<reach-26) {
        block(m,C(k*x,99),a,19,21,(i?19:14)+m.rand()*(i?34:19),i,false);
        m.glow(...C(k*x,89,4.6),7.51,lamp);
      }
      m.rod(polar(a,R+24,-depth(i)+.24),polar(b,R+24,-depth(i)+.24),1.18,0x7f927c,4);
    }
    for(let j=0;j<16;j++){
      const x=k*(3+j*9);
      if(Math.abs(x+30)<7)continue;
      foliage(m,C(x,15.4),2.67+m.rand()*3.81,j%6===1,j%4===0);
      if(j%2===1){
        m.box(...C(x,12.84,.3),3.7,.77,1.44,0x606e72,-angle(x));
        m.box(...C(x,12.84,1.09),3.42,.39,1.28,0xd55481,-angle(x));
      }
    }
  }
  // Neighbouring hills, high-rise estates and roof equipment behind the core.
  for(let j=-8;j<=8;j++) {
    const x=j*17.57;
    if(i===6&&j<1)continue;
    if(i===1||i===4||i===5) {
      if(i===4&&Math.abs(j)<3)continue;
      block(m,C(x,118),angle(x),14.9,10.4,18+m.rand()*(i===1?19:37),i,false);
    } else {
      m.cylinder(...C(x,111),15,7+11*m.rand(),i===2?0x668094:0x337566,8,8);
      for(let n=0;n<7;n++)foliage(m,C(x+m.rand()*12,106+14*m.rand(),7),5+12*m.rand(),false,n===2);
    }
  }
  const y=-depth(i)+.23;
  for(let j=-55;j<55;j+=5){
    const a=angle(j);
    m.quad(C(j,9,.17),C(j+5,9,.17),C(j+5,17,.17),C(j,17,.17),i===6?0xbb8e70:0x839899);
    if(j%10===0)m.box(...polar(a,R+10,y),3.5,.17,.41,gold,-a);
  }
}
const iceBlue=0x94cdde;

// Drainage galleries spill into a chain of projecting catch basins. The
// ribbons turn with the changing shaft radius and stay clear of both tracks.
function falls(m,t,count,width) {
  for(let i=0;i<count;i++) {
    const next=t+period/interval;
    const a=azimuth(t),r=roadRadius(t)-37,h=-depth(t)-3;
    const end=i===count-1?polar(a,Math.min(r-38,182),-812.54):point(next,-37,-2.97);
    m.box(...polar(a,r+15,h-3),width+11,3.21,40,steel,-a);
    m.box(...polar(a,r+15,h+.26),width+1,.47,39,0x59c4c7,-a);
    m.box(...polar(a,r+12,h-4.1),width+4,1.18,30,0x153851,-a);
    for(const k of [-1,1]){
      const q=polar(a,r,h-3);
      m.rod(shift(q,k*width/2*cos(a),0,k*width/2*sin(a)),point(t,-6,-16),.87,steel);
      m.glow(...shift(q,k*width*.5*cos(a),3.58,k*width*.5*sin(a)),12.21,mint);
    }
    const edge=(u,o)=>{
      const p=between(polar(a,r-3,h),end,u*u);
      const travel=14*sin(u*PI);
      return shift(p,cos(a)*o-sin(a)*travel,0,sin(a)*o+cos(a)*travel);
    };
    for(let j=0;j<9;j++){
      const x=(j/9-.5)*width;
      const color=m.pick([0x2ca5bc,0x57bcca,0x4396b7,0x6dd8e0,0x83d8db]);
      for(let k=0;k<9;k++){
        const u=k/9,v=u+1/9;
        m.quad(edge(u,x),edge(v,x),edge(v,x+width/9),edge(u,x+width/9),tone(color,.93+rand(k*j)*.18));
      }
      m.glow(...edge(.99,x),15,0xabf6ff);
    }
    t=next;
  }
}
function landscape(m){
  for(let i=0;i<7;i++)neighborhood(m,i);
  falls(m,.837,6,18);
  falls(m,.399,6,10);
  // Planted viaduct and small parks around the exposed rim.
  for(let j=0;j<256;j++){
    const a=tau*j/256,b=tau*(j+1)/256;
    const A=(v,x,y)=>polar(v,559+x+3.3*sin(12*v),y+9+2*cos(v*8));
    m.quad(A(a,-5,0),A(a,5,0),A(b,5,0),A(b,-5,0),0x455970);
    for(const k of [-5,5]){
      m.quad(A(a,k,-.7),A(a,k,1),A(b,k,1),A(b,k,-.7),0xc9557a);
    }
    if(j%2===0){
      m.cylinder(...A(a,0,-11),1,11,rail,6);
      m.box(...A(a,j%4?-2:2,0),4.6,1.79,2,ivory,-a);
    }
    if(j%3!==0) {
      for(let k=0;k<3;k++)foliage(m,polar(a+k*.006,593+rand(j*4+k)*31,.28),7+9*m.rand(),false,k===1&&j%4===0);
    }
    if(j%4===0){
      const p=polar(a,796,0);
      m.cylinder(...p,43,10.1,0x347560,8,18);
      for(let k=0;k<7;k++)foliage(m,polar(a-.045+k*.012,785+19*rand(j*k),6),15+7*m.rand());
    }
  }
  for(let j=first;j<last;j+=3){
    const t=j/interval;
    if(tunnelAt(t)||nearPortal(t))continue;
    const r=roadRadius(t);
    const i=index(t);
    if(cf(t)>.82&&j%2===0){
      const a=azimuth(t);
      m.box(...point(t,13.6,-.26),12,.52,9.11,i<3?0x83a58d:0x5b7d86,-a);
      for(let k=0;k<5;k++){
        const p=point(t+(m.rand()-.5)*.004,11.3+4*m.rand(),.35);
        m.box(...p,.49,1.4,.46,m.pick([ivory,coral,gold,blue]),-a);
        m.box(...shift(p,0,1.45,0),.38,.37,.34,0x603b31,-a);
      }
    }
    if(i<4&&j%6===0) {
      const a=azimuth(t);
      for(let k=0;k<5;k++){
        const q=a+.037*m.rand(),y=-depth(t)-5-m.rand()*5;
        m.cylinder(...polar(q,r-10,y),4,3.7,m.pick([0x58905c,0x3b855b,0x448271,0x72a673]),5,1.4);
      }
    }
  }
}
