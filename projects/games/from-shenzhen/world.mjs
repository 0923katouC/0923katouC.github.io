import {City} from './model.mjs?v=4';
import {radius,period,interval,first,last,polar,point,depth,roadRadius,azimuth,turn,edgeWidth,halfWidth,farLimit,
  stopRange,tau,smooth,lerp,clamp,tunnelAt,nearPortal} from './route.mjs?v=4';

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
const cf=t=>clamp((stopRange(t)-.136)/.045,0,1);
// Cut rectangular chambers behind the station facades. The lower levels
// reach under the surface, so widening them doesn't change the 1 km rim.
const breadth=t=>{
  const r=roadRadius(t),a=stopRange(t)*turn;
  if(index(t)===0) return depth(t)===0?radius-r:lerp(radius-r,64,smooth(cf(t)));
  const back=65+12*sin(t*30)+7*cos(47*t);
  if(a>1.15)return back;
  const edge=Math.min((r+farLimit+26)/cos(a),(halfWidth+24)/Math.max(.001,sin(a)))-r;
  return Math.max(back,lerp(edge,back,smooth(cf(t))));
};
const inside=t=>-10.6-1.34*sin(t*63)-.46*cos(t*96);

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
  for(let k=0;k<(lid&&depth(u)===0?2:a.length-1);k++) {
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
  const out=t=>edgeWidth(t)+.4;
  const width=t=>nearPortal(t)||tunnelAt(t)?1.62:3.54;
  const A=out(t),B=out(u);
  m.quad(point(t,A,.4),point(t,A+width(t),.4),point(u,B+width(u),.4),point(u,B,.4),section?0x596876:0x97a9a9);
  m.quad(point(t,A,.36),point(t,A+.17,.36),point(u,B+.17,.36),point(u,B,.36),ivory);
  for(const k of [-1,1]) {
    band(m,t,u,k*6.55,.343,.16,0,ivory);
    band(m,t,u,k*.17,.34,.085,0,lamp);
    if(j%2===0)band(m,t,f,k*3.6,.345,.135,0,0xebedef);
    if(k<0||edgeWidth(t)<7.16&&edgeWidth(u)<7.16) {
      parapet(m,t,u,k*7.18,.28,.31,.82,section?0x7f8483:0xadc1bf);
    }else{
      m.quad(point(t,7,.303),point(u,7,.303),point(u,edgeWidth(u),.303),point(t,edgeWidth(t),.303),0x435265);
      if(j%2===0)band(m,t,u,8.12,.334,.12,0,ivory);
      if(edgeWidth(t)>14.8){
        band(m,t,u,14.79,.338,.2,0,0x64b39a);
        if(j%2===0)band(m,t,t+.000056,8.32,.34,6.55,0,0xbccebc);
      }
    }
    if(!section&&!portal&&j%4===0&&(!station||k<0)&&edgeWidth(f)<7.16){
      const at=(x,y)=>point(t,k*x,y);
      m.rod(at(7.29,.9),at(7.29,6.8),.092,steel,4);
      m.rod(at(7.29,6.8),at(5.74,7.22),.105,rail,4);
      m.box(...at(5.74,7.02),.84,.19,.44,lamp,-azimuth(t));
      m.glow(...at(5.74,7.02),6.3,lamp);
    }
    if(!section&&i<5&&sin(48*t)>-.44&&(k<0||edgeWidth(f)<7.16)) {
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

  } else tunnel(m,t,u,section,j);
}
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
  if(station)return;
  if(i===2&&cf(f)>.48) {
    for(let k=0;k<5;k++)foliage(m,point(f,15+8*k),6+m.rand()*22,k%3===0,k%4===0);
    if(j%8===0)m.cylinder(...point(t,36,0),2.1,54,0x455a44,6,1.3);
    return;
  }
  if(i===1&&cf(f)>.48) {
    const y=depth(f)-depth(f-period/interval);
    if(j%3===0) {
      block(m,point(f,26,26),a,16,14,y-29,i);
      m.rod(point(f,26,25),point(f,26,7),.15,lamp,4);
      m.glow(...point(f,26,7),6.3,lamp);
    }
    if(j%2===0)foliage(m,point(t,12),7.5,false,true);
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
    const p=polar(az,1116,0);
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
  const p=polar(1.02,1114,0);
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
    strip(radius,1550,0,0x718774);
    const angle=Math.abs(Math.atan2(sin(a-azimuth(0)),cos(a-azimuth(0))));
    if(angle<.64)continue;
    strip(517,547,.33,0x3b5363);strip(531,532,.38,0xe6c580);
    strip(517,518,.4,ivory);strip(546,547,.4,ivory);

    strip(500,506,.29,0xb7af91);
    if(j%2===0)strip(524,524.65,.42,ivory);
    const p=polar(a,501,.4),q=polar(b,501,.4);
    m.rod(p,shift(p,0,2,0),.22,steel,4);
    m.rod(shift(p,0,1.8,0),shift(q,0,1.8,0),.24,ivory,4);
    if(j%3===0)m.glow(...shift(p,0,2,0),6,gold);
    foliage(m,polar(a,511,0),4+m.rand()*7,j%3===0,j%5===0);
    if(j%2===0)m.box(...polar(a,522+m.rand()*20,.59),5,2.14,2.64,m.pick([ivory,mint,coral,gold]),-a);
    if(j%4===0) {
      const p=polar(a,1460,0);
      m.hill(p[0],p[2],153,103+202*m.rand(),155,0x346966);
      if(j%8===0){
        const d=polar(a,1352,.31);
        m.hill(d[0],d[2],101,66+77*m.rand(),103,0x35755f);
      }
    }
  }
  fringe(m);
  rimBlocks(m);
  skyTowers(m);
  // A multilevel interchange above the bougainvillea-lined expressway.
  const hub=polar(-1.41,1083,0);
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
const red=0xff5a37,cream=0xffefd5,gold=0xffc35b;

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
  for(let s=first;s<last;s+=36){
    const m=new City(index(s/interval));m.seed+=103*s;
    for(let j=s;j<Math.min(s+36,last);j++){
      cliff(m,j);transport(m,j);avenues(m,j);
    }
    add('环壁路段 '+(s-first)/36,m,'cliff');
  }
  return parts;
}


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
  falls(m,.837,6,18);
  falls(m,.399,6,10);
  // Planted viaduct and small parks around the exposed rim.
  for(let j=0;j<256;j++){
    const a=tau*j/256,b=tau*(j+1)/256;
    if(abs(Math.atan2(sin(a-azimuth(0)),cos(a-azimuth(0))))<.64)continue;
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

// Continue the low-rise urban villages around the edge of the shaft. The
// street plan is kept clear in the real, explorable forecourt at station 1.
function fringe(m){
  const insideTown=(a,r)=>{
    const q=a-azimuth(0),x=r*sin(q),d=r*cos(q)-roadRadius(0);
    return abs(x)<307&&d<478&&d>-27;
  };
  for(let j=0;j<256;j++) {
    const a=tau*j/256,b=tau*(j+1)/256;
    const band=(r,w,c)=>{
      if(insideTown(a,r))return;
      m.quad(polar(a,r,.33),polar(b,r,.33),polar(b,r+w,.33),polar(a,r+w,.33),c);
    };
    band(1070,26,0x415765);band(1082,.85,0xd2b472);
    band(1176,19,0x485669);band(1304,26,0x375060);
    if(j%2===0){
      m.box(...polar(a,1075,.38),6.2,2.21,2.67,m.pick([ivory,gold,coral,tealPaint]),-a);
      foliage(m,polar(a,1067,.31),9.6,true);
    }
    if(j%3===0) {
      for(const r of [1118,1213,1269]){
        if(abs(a-tau+.622)<.134&&r<1190||abs(a-1.02)<.113||abs(a-tau+1.41)<.08)continue;
        const p=polar(a+.008,r,.19);
        block(m,p,a,37+m.rand()*24,27+r%20,23+m.rand()*(r===1118?32:73),4,false);
      }
    }
  }
  // Petal-coloured elevated ramps crossing north-south bus lanes.
  const p=polar(-1.41,1083,.32);
  m.box(...p,23,.17,316,0x384e62,.14);
  for(let k=-12;k<=12;k++){
    m.box(...shift(p,1.47*k,.24,k*10.31),.67,.12,5,ivory,.14);
    m.box(...shift(p,1.47*k+(k%2?5.5:-5.5),.25,k*10.31),2.37,1.64,5.8,m.pick([coral,icePaint,ivory,mint]),.14);
  }
  for(let j=0;j<65;j++){
    const P=v=>shift(p,48*sin(v*.093),13+4*sin(v*.039),v*3.88-124);
    const a=P(j),b=P(j+1);
    m.quad(shift(a,-6,0,0),shift(b,-6,0,0),shift(b,6,0,0),shift(a,6,0,0),0x496070);
    for(const k of [-1,1])m.rod(shift(a,k*5.9,1,0),shift(b,k*5.9,1,0),1.11,0xe9618d,5);
    if(j%4===0){
      m.cylinder(a[0],0,a[2],1.31,a[1],steel,6);
      foliage(m,shift(a,9,-a[1],0),10);
    }
  }
}
const tealPaint=0x3fa6a1,icePaint=0xa3d9e1;

// A patchwork of former village streets from the rim to the ring expressway.
// Each block owns its alley grid, roof colours and building heights.
function rimBlocks(m) {
  const a0=azimuth(0),c0=cos(a0),s0=sin(a0);
  const free=(x,z)=>{
    const r=Math.hypot(x,z);
    const behind=x*s0-z*c0;
    return r>566&&r<1047&&!(abs(x*c0+z*s0)<321&&behind>380&&behind<968);
  };
  for(let u=-8;u<=8;u++)for(let v=-8;v<=8;v++){
    const x=126*u+23,z=126*v+9;
    if(Math.hypot(x,z)>1132||Math.hypot(x,z)<467)continue;
    const a=.06*sin(u*4+v)+.045*cos(x/177),roof=m.pick([0x8ba4a8,0xa4886f,0x9f9187,0xc4a08b,0xb67a59,0x588599]);
    const tall=11+18*m.rand(),row=1+Math.floor(m.rand()*3);
    const U=(i,j,y)=>[x+i*cos(a)+j*sin(a),y,z-i*sin(a)+j*cos(a)];
    for(let k=-1;k<=1;k++){
      const r=U(k*39,-61,.151),p=U(61,k*39,.149);
      if(free(r[0],r[2]))m.box(...r,42,.12,8.63,0x495d65,a);
      if(free(p[0],p[2]))m.box(...p,8.46,.134,42,0x455965,a);
    }
    for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){
      const p=U(i*23+m.rand()*2,j*23+m.rand()*2,0);
      if(!free(p[0],p[2]))continue;
      if((v+u)%7===0&&j<0&&i<1||m.rand()<.105){
        foliage(m,p,6+9*m.rand(),i%3===0,j===1);continue;
      }
      const w=13+m.rand()*6,l=12+m.rand()*7,h=8+tall*.53+m.rand()*13;
      const c=m.pick([0xa18a76,0xc18f75,0x86a4a3,0xadb7b2,0xb6a58e,0xdebe94]);
      m.box(...p,w,h,l,c,a);
      const at=(dx,y,dz)=>[p[0]+dx*cos(a)+dz*sin(a),y,p[2]-dx*sin(a)+dz*cos(a)];
      m.box(...at(0,h,0),w+.8,.61,l+.67,shadeRoof(roof,m.rand()),a);
      m.box(...at(-w*.28,h+.6,l*.17),w*.34,2.43,l*.44,shadeRoof(c,.8),a);
      if(row!==2&&m.rand()>.27)m.cylinder(...at(w*.25,h+.6,-l*.16),1.45,2.51,0x81bbca,6);
      if(row===2||j%3===0)m.box(...at(1,h+.85,-1),w*.47,.44,l*.68,0x32618a,a);
      for(let k=1;k<=5;k++){
        const t=k*h/6,c=k===3&&j===0?lamp:0x35505b;
        for(const s of [-1,1]){
          const q=at(-w*.39,t,l*.508*s),r=at(w*.39,t,l*.508*s);
          m.quad(q,r,shift(r,0,1.32,0),shift(q,0,1.32,0),c);
        }
      }
      for(const s of [-1,1]){
        const n=at(s*w*.51,h*.19,-l*.26),r=at(s*w*.51,h*.19,l*.26);
        m.quad(n,r,shift(r,0,h*.69,0),shift(n,0,h*.69,0),tone(c,.7));
      }
      if(i===2&&j===1)m.glow(...at(0,h+1,0),7,gold);
    }
  }
}
function shadeRoof(c,s){return tone(c,.78+s*.35)}
