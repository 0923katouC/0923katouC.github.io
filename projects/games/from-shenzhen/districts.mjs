import {addInterior} from './interiors.mjs?v=6';
import {streetScenes,forecourt} from './street-scenes.mjs?v=6';
import {addElevation} from './elevations.mjs?v=6';
import {Quarter,concourse,ink,white,brass,red,teal,mint,steel,leaf,shade,sin,cos,PI,TAU,abs,max,min,hypot} from './mesh-kit.mjs?v=6';
import {themes} from './guide.mjs?v=6';
import {roadRadius,halfWidth,farLimit} from './route.mjs?v=6';

const timber=0x986143,concrete=0xb7b0a0,brick=0xbe6043,pearl=0xd5e5df,glass=0x498594;
const lantern=0xff6035,violet=0x795be6,cyan=0x72e9ff,pink=0xff558f;
const topNames=['沙县小吃','隆江猪脚饭','潮汕粿条','小巷士多','桂林米粉','生滚粥','湛江烧蚝','深夜糖水','旧物回收','广式烧腊','发记肠粉','一楼旺铺','配锁开门','老友理发','豆浆油条','惠民药房','照相馆','湘味小馆','今日特价','客家酿豆腐','鲜果行','梅州腌面'];
const marketNames=['手机急修','数码广场','内存批发','旧机回收','原装屏幕','焊接维修','一米柜台','无人机配件','手机贴膜','赛格电子','二手相机','缓存清理','显卡回收','电子元件','华强北路','通讯市场','芯片现货','复古音响'];
const hues=[0xd24a35,0x238475,0x355578,0xac3933,0xad7939,0x4d836e,0xaa4755];
const windows=['mosaic','balcony','ceramic'];
const fronts=['glass','stack','mirrors','lines'];

function plots(cb){
  for(let j=0;j<9;j++)for(let i=-6;i<6;i++){
    const x=(i<0?-4:4)+(i+.5)*48;
    cb(x,39+48*j,i,j);
  }
}
function reserve(x,d,centers) {
  return centers.some(([a,b,w,l])=>abs(x-a)<w*.5+20&&abs(d-b)<l*.5+20);
}
function lamp(b,x,d,h=5.1,c=0xffd079) {
  b.box(x,d,0,.135,.135,h,ink);
  b.box(x,d,h-.52,.47,.47,.58,c);
  b.box(x,d,h,.69,.69,.11,ink);
  b.light(x,d,h-.23,4.55,c);
  b.round(x,d,.15,h,0,'lamp');
}
function bench(b,x,d) {
  for(const k of [-1,1])b.trim(x+k,d,.21,.18,.58,.44,steel);
  for(let j=0;j<3;j++)b.trim(x,d-.23+j*.23,.64,2.58,.196,.1,timber);
  b.trim(x,d+.33,.72,2.58,.08,.51,timber);
  b.solid(x,d,2.6,.75,1.15,0,'bench');
}
function signPost(b,x,d,items,rot=0){
  b.box(x,d,.18,.14,.14,3.6,steel);
  b.round(x,d,.16,3.7,0,'lamp');
  items.forEach((name,j)=>b.panel(name,x,d-.21,3.54-j*.61,3.37,.48,0x114552,white,rot));
}
function banyan(b,x,d,h=12,y=0,variant=0){
  const c=b.pick(variant===2?[0xc95571,0xea987f,0xefbc92]:[0x267064,0x4a9954,0x488969,0x679852,0x568141,0x1d594a]);
  const r=h*(variant===1?.067:.034);
  b.post(x,d,y,r*1.45,h*.67,0x664840,7,r*.62);
  b.round(x,d,r*1.28,h*.65,y,'tree');
  const n=variant===1?7:3;
  for(let k=0;k<n;k++){
    const a=k/n*TAU+.2,rad=h*b.range(.17,.27);
    const px=x+rad*cos(a),pd=d+rad*sin(a),py=y+h*b.range(.6,.85),s=h*b.range(.17,.29);
    if(variant===1){
      b.bar([x,d,y+h*.32],[px,pd,py],r*.47,0x674034);
      b.bar([x,d,y+h*.18],[x+h*.144*cos(a),d+h*.144*sin(a),y],r*.51,0x68493a);
      const len=b.range(2,h*.56);
      b.trim(px,pd,py-len,.14,.16,len,0x5b7949);
      b.trim(px-.55,pd+.5,py-len*.82,.085,.08,len*.82,0xa3ac67);
    }
    b.post(px,pd,py-s*.46,s*.66,s*.47,shade(c,.82),6,s,s*.63);
    b.post(px,pd,py,s,s*.58,shade(c,1+k*.031),6,s*.45,s*.8);
  }
  b.post(x,d,y+h*.72,h*.29,h*.32,shade(c,1.13),7,h*.12);
}
function palm(b,x,d,h=10){
  const c=b.pick([0x398e62,0x5e9849,0x54995e]);
  b.post(x,d,0,.32,h,0x896046,7,.18);
  b.round(x,d,.33,h,0,'tree');
  for(let n=0;n<10;n++){
    const a=n/10*TAU,L=h*.37,v=[x+L*cos(a),d+L*sin(a),h-L*b.range(.07,.45)];
    b.tri([x,d,h],[x+L*.54*cos(a-.33),d+L*.54*sin(a-.33),h+L*.38],v,c);
    b.tri([x,d,h],v,[x+L*.55*cos(a+.28),d+L*.55*sin(a+.28),h+L*.33],shade(c,1.21));
  }
}
function streetGrid(b,night=false){
  for(let j=-5;j<=5;j++){
    const x=j===0?0:j*48+Math.sign(j)*4;
    if(!j)continue;
    b.road(x,246,7.1,405,night?0x283549:0x60707a);
    for(let k=0;k<8;k++) {
      const d=k*48+64;
      for(let s=-2;s<=2;s++)b.trim(x+s*1.2,d+.05,.27,.54,3.14,.048,white);
      if(k%2===0)lamp(b,x+3.75,d-5,5.1,night?cyan:0xfbe192);
    }
  }
  for(let j=0;j<8;j++)b.road(0,63+j*48,578,6.6,night?0x374356:0x657079);
}
function shutter(b,x,d,y,w,h,c,rot=0) {
  const s=sin(rot),v=cos(rot);
  b.box(x,d,y,w,.2,h,0x293945,rot);
  for(let j=-1;j<=1;j++){
    const u=j*w*.313;
    b.trim(x+u*v+.12*s,d+u*s-.12*v,y+.13,w*.29,.03,h-.26,c,rot);
  }
}
function stall(b,x,d,c,kind=0){
  b.wall(x,d,.21,3.1,1.06,.87,kind?0x3c5157:timber,'stall');
  b.box(x,d,1.07,3.28,1.17,.08,white);
  for(const k of [-1,1])b.trim(x+1.42*k,d,1.16,.062,.062,1.58,steel);
  for(let j=-4;j<=4;j++)b.trim(x+.38*j,d,2.64,.38,1.61,.11,j%2?white:c);
  for(let j=0;j<6;j++){
    const p=x-1.24+j*.49;
    if(kind){
      b.trim(p,d,1.19,.39,.64,.057,ink);
      b.trim(p,d,1.25,.32,.54,.021,b.pick([cyan,white,pink,violet,mint]));
    }else{
      b.trim(p,d,1.15,.46,.67,.32,timber);
      b.post(p,d,1.47,.175,.22,b.pick([brass,red,leaf]),5,.09);
    }
  }
}
function gate(b,x,d,w,label,c=brick,upside=false){
  for(const k of [-1,1]){
    b.post(x+k*w/2,d,.19,.42,7.06,c,10);
    b.post(x+k*w/2,d,.19,.67,1.15,concrete,8);
    b.round(x+k*w/2,d,.64,7,0,'gate');
    b.post(x+k*(w/2-1.22),d,4.31,.62,1.38,lantern,10,.43);
    b.light(x+k*(w/2-1.22),d,4.92,6,lantern);
  }
  for(let a=0;a<4;a++)b.box(x,d,6.28+.38*a,w+3.45-.74*a,2.96-.56*a,.38,a%2?0x465a59:0x365054);
  for(let k of [-1,1])b.panel(label,x,d+k*1.64,6.16,w*.68,1.67,c,white,k>0?PI:0,brass);
  if(upside)b.box(x,d,8,w+.54,.99,.53,brass);
}
function villageHouse(b,x,d,w,l,n,i,inverted=false) {
  const h=3.15*n,top=inverted?b.range(74,96):.21+h,base=top-h;
  const c=b.pick([0xe6bb9d,0x91b8b4,0xebcdac,0xb9b4a8,0xdef0e5,0xdcaa83,0xcc705e,0xa0b8c9]);
  const front=d-l/2;
  b.structures++;
  b.facade(b.pick(windows),x,d,base,w,l,h,6.5,6.3,c,inverted);
  b.solid(x,d,w,l,h,base);
  b.box(x,d,top-.48,w+.75,l+.63,.68,shade(c,.79));
  if(inverted){
    b.box(x,d,top,w*.45,l*.58,157-top,shade(steel,.63));
    for(const k of [-1,1]){
      b.box(x+k*w*.48,d,base+.34,.54,l+1,h,0x774a45);
      b.box(x+k*w*.45,d,base-5,.12,.12,5,brass);
      b.light(x+k*w*.45,d,base-5,5,lantern);
    }
    b.post(x-w*.18,d,base-3.1,2.12,3.18,0x69b3c5,10,2.12);
    b.box(x+w*.15,d,base-2.53,w*.33,l*.33,2.56,c);
    for(const k of [-1,1])b.box(x+k*w*.34,d,base-3,.24,.24,2.95,ink);
  } else {
    const signColor=b.pick(hues);
    const outlet=b.pick([0x3a6161,0x1e3b40,0x755d57,0x637586]);
    b.box(x,front-.13,.27,w-.45,.38,3.42,ink);
    shutter(b,x,front-.39,.25,w-.89,2.8,outlet);
    b.panel(b.pick(topNames),x,front-.47,3.52,w-.85,1.15,signColor,white);
    b.box(x,front-.82,2.86,w-.81,1.45,.12,signColor);
    for(let k=0;k<5;k++)b.trim(x-w*.42+k*w*.21,front-.8,2.98,.28,1.52,.05,0xf9c8a1);
    b.box(x-w*.16,d+1,top,w*.38,l*.41,2.29,shade(c,.85));
    if(i%3!==0){
      b.post(x+w*.23,d,top,.99,2.61,0x8dbecc,8);
      b.post(x+w*.23,d,top+2.54,1.1,.19,steel,8);
    }
    if(i%2===0){
      b.trim(x,d,top,.093,.092,4.71,steel);
      b.trim(x,d,top+4.09,3.48,.14,.11,steel);
    }
  }
  const sign=inverted?-1:1;
  const root=inverted?top:base;
  for(let j=1;j<n;j+=abs(i%2)+1){
    const y=root+sign*j*3.15;
    b.trim(x,front-.4,y,w*.87,1.11,.17,shade(c,1.15));
    for(const k of [-1,1])b.trim(x+w*.39*k,front-.76,y,.096,.11,1.1,ink);
    b.trim(x,front-.83,y+.97,w*.8,.066,.056,ink);
    if(j%2)b.trim(x+w*.31,front-.41,y+1.45,1.1,.64,.738,0xccc9b5);
  }
  b.trim(x+w*.46,front-.21,base,.16,.21,h,0x556370);
}
function village(b){
  b.pave('slate',0,234,.185,584,440,6,0xd6c59f);
  // The oldest alleys have narrow gaps, staggered setbacks and overhead laundry.
  plots((x,d,i,j)=>{
    if(reserve(x,d,[[0,225,204,93],[-165,150,55,54],[0,39,31,45]]))return;
    for(const k of [-1,1])for(const p of [-1,1]){
      const u=x+k*9.92+b.range(-.7,.7),v=d+p*10.43;
      const w=b.range(12.2,17.6),l=b.range(13,17.6);
      const n=4+Math.floor(b.rand()*6);
      if(i===0&&j===1&&k===-1&&p===-1)continue;
      villageHouse(b,u,v,w,l,n,i+j+k+p);
    }
    if((i+j)%3!==0){
      const y=b.range(6,13);
      b.wire([x-5,d-8,y],[x+5,d-8,y+.71],.83,.039,ink);
      for(let k=-2;k<=2;k++)b.box(x+k*1.34,d-8,y-1.5+k*.1+.08*k*k,1.08,.04,b.range(.83,1.54),b.pick([white,red,0x6886b3,0xd6a54f,0x387451]));
    }
  });
  for(let i=-5;i<=5;i++){
    const x=i*48+Math.sign(i)*4;
    b.pave('pavers',x,234,.23,i?6:10,430,3.6,0xc9c3a5);
  }
  for(let j=0;j<8;j++){
    const d=63+48*j;
    b.road(0,d,578,6.35,0x666762);
    for(let i=-4;i<=4;i++)if(i)lamp(b,i*48,d+3.41,4.4);
  }
  for(let j=0;j<8;j++){
    const y=6.5+j%2*1.33,d=75+j*12;
    b.wire([-10,d,y],[10,d,y+1.33],1.02,.064,ink);
    for(let i=-3;i<=3;i++){
      const py=y-.94+i*.17+.072*i*i;
      b.post(i*2.31,d,py,.32,.62,i%2?lantern:brass,7,.29);
      b.light(i*2.31,d,py+.2,2.85,i%2?lantern:brass);
    }
    if(j%2===0)stall(b,j%4===0?5.56:-5.56,d,red);
  }
  for(let s of [-1,1]){
    villageHouse(b,s*27,39,21,21,6,5);
    b.panel(s===1?'城中公寓':'民治小馆',s*16.22,37,3.44,9.32,1.21,s===1?teal:brick,white,-s*PI/2);
    stall(b,s*14.1,48,red);
    palm(b,s*11.9,57,8.3);
  }
  gate(b,0,68.14,13,'民 治 里');
  // Folded station roof over an open pedestrian concourse.
  const roof=(x,d)=>[x,d,17+3.48*cos(x*.059)+1.65*cos(d*.13)];
  for(let j=-20;j<20;j++){
    const x=j*4;
    b.quad(roof(x,195),roof(x+4,195),roof(x+4,256),roof(x,256),j%3?0xb3d6e4:0x729eb0);
    b.bar(roof(x,194),roof(x,256),.19,white);
    b.bar(roof(x,194),roof(x+4,194),.51,pearl);
    if(j%3===0)for(let d of [202,247]){
      const p=roof(x,d);
      b.post(x,d,.25,.76,p[2],0x7e989e,8,1.25);
      b.round(x,d,1.05,20,0,'station');
    }
  }
  b.panel('深 圳 北 站',0,193,18.4,36,5.91,white,red);
  b.box(0,223,0,160,64,.26,0xb4b6ad);
  for(let k of [-1,1]){
    b.wall(k*46,224,.3,64,23,10,0x35596b);
    b.facade('glass',k*46,224,.35,64.2,23.12,9.84,6.1,6.18,0x93cfce);
    b.panel(k<0?'西广场':'东广场',k*46,212,6.54,14.85,2.81,teal,white);
    const x=k*82;
    b.post(x,178,.24,.47,10,steel);b.round(x,178,.6,10);
    for(let j=0;j<16;j++){
      const a=j*TAU/16;
      b.box(x+3.72*sin(a),178+3.72*cos(a),10,1.34,4.64,.31,0x3b6d8f,-a);
    }
    b.post(x,178,10,2.28,.74,brass,16);
  }
  for(let j=0;j<22;j++){
    const a=TAU*j/22;banyan(b,-165+27*cos(a),151+26*sin(a),b.range(4,8),0,j%3?0:2);
  }
  b.post(-165,151,.24,18,.16,0x51b7bd,30);
  b.hoop(-165,151,.45,18,18,.18,white);
  b.hoop(-165,151,3.5,12,12,.48,0xe77d83);
  for(let j=0;j<8;j++)b.post(-165+12*cos(j*PI/4),151+12*sin(j*PI/4),0,.135,3.45,timber,6);
}


function inverted(b){
  b.pave('stone',0,234,.18,584,440,7,0xa59a99);
  // Houses are built downwards from a truss grid. Roof tanks, aerials and
  // balcony edges are below their habitable floors. People use the lower deck.
  plots((x,d,i,j)=>{
    if(reserve(x,d,[[163,303,68,74],[0,42,23,37]]))return;
    const scale=b.range(21,32),n=b.range(11,19)|0;
    villageHouse(b,x,d,scale,b.range(24,35),n,i+j,true);
    if((i+j)%2===0){
      const h=b.range(10,24);
      for(const k of [-1,1]){
        const x0=x+scale*.4*k;
        b.bar([x0,d,0],[x0,d,70],.21,0x91624a);
        b.round(x0,d,.28,70,0,'pole');
        b.bar([x0,d,h],[x,d,h+10],.25,brass);
      }
      b.box(x,d,h-.55,scale,.51,.96,brass);
      for(let k=-2;k<=2;k++){
        b.box(x+k*4,d,h-4.51,.063,.063,4.26,white);
        b.post(x+k*4,d,h-5.61,.67,1.4,lantern,8,.63);
        b.light(x+k*4,d,h-4.8,5,lantern);
      }
    }
    // Lower-level arcade under each hanging street.
    if(b.rand()>.46&&!(i===-1&&j===1)){
      b.pave('timber',x,d,.24,34,31,4.2,0xc29274);
      for(let p of [-1,1])for(let q of [-1,1]){
        b.post(x+p*14,d+q*12,.19,.37,5.71,brick,7);
        b.round(x+p*14,d+q*12,.45,6,0,'pole');
      }
      b.box(x,d,5.8,32,28,.71,timber);
      b.box(x,d,6.53,28,22,.52,0x4c645f);
      b.box(x,d,7.06,22,18,.52,0x356164);
      for(let s of [-1,1])stall(b,x+8*s,d,b.pick(hues));
      b.panel(b.pick(['旧楼收租处','倒影茶馆','云上旅社','小巴黎','沙河公社','换锁修伞','握手邮局']),x,d-14.18,5.22,8.8,1.71,brick,white);
    }
  });
  for(let i=0;i<9;i++){
    const d=39+i*48;
    b.box(0,d,92,588,2.47,3.8,0x5c484f);
    b.box(0,d,91.36,588,.75,.88,brass);
  }
  for(let j=-5;j<=5;j++)b.box(j*48+24,226,94,2,447,5,0x5d5558);
  for(const k of [-1,1]){
    b.pave('timber',k*12,244,.22,6.3,380,4.1,0xb17e5b);
    b.pave('canal',k*18,249,.25,5.3,356,6.21,0x49868c);
    for(let j=0;j<9;j++){
      const d=78+38*j;
      b.pave('timber',k*18,d,.33,12,6,3.8,0xc89c74);
      lamp(b,k*14,d-4.6,3.1,lantern);
      b.box(k*18,d+2.11,.42,7.14,.21,.32,timber);
    }
  }
  // A suspended apartment court with a traversable elevated street.
  for(const s of [-1,1]){
    const x=s*29;
    b.box(x,142,24,30,31,83,s===1?0xa3664b:0x917276);
    b.facade('ceramic',x,142,11.84,29,30,69,6,6.4,0xeeb995,true);
    b.solid(x,142,29,30,69,11.84);
    b.box(x,142,10.87,29.7,30.7,1,0x725044);
    b.box(x,142,9.36,26.2,26.21,1.51,0x624045);
    for(let j=0;j<9;j++)b.box(x,126.6,13+j*6.4,29.7,1.32,.24,brass);
    b.post(x,137,6.8,2.3,2.56,0x91c3c2,9);
    b.path(s*8,93,5,42,.32,7.48,'d',timber,true);
    b.path(s*8,147,5.1,66,7.48,7.48,'d',timber,false);
    b.path(s*8,201,5,42,7.48,.32,'d',timber,true);
    for(let d=114;d<=180;d+=11){
      b.bar([s*10.44,d,7.38],[s*13,d,90],.095,0xcf7641,5);
      b.post(s*8,d,0,.29,7.3,timber);
      b.round(s*8,d,.31,7.4,0,'pole');
    }
  }
  for(let j=0;j<3;j++){
    const d=122+26*j;
    b.path(0,d,11.3,5,7.48,7.48,'x',timber,true);
  }
  for(let j=0;j<12;j++){
    const d=61+13.7*j;
    b.wire([-21,d,18],[21,d,19],4.7,.074,timber);
    for(let n=-4;n<=4;n++){
      const y=13.2+.26*n*n;
      b.post(n*4.7,d,y-.7,.54,1.16,lantern,8);
      b.light(n*4.7,d,y,4.61,0xff7441);
    }
  }
  signPost(b,-105,97,['沙河街  ↑','←  白石洲']);
  b.road(0,244,574,13,0x444056);
  gate(b,0,64.3,12,'白 石 洲',0xa7362a,true);
  // A miniature lattice tower hangs by its four feet.
  const tower=(u,x,d)=>[166+x*(.52+21*u*u),302+d*(.52+21*u*u),6+86*u];
  for(const x of [-1,1])for(const d of [-1,1]){
    for(let j=0;j<18;j++){
      const lo=tower(j/18,x,d),hi=tower((j+1)/18,x,d);
      b.bar(lo,hi,.58,brass,7);b.bar(lo,tower((j+1)/18,-x,d),.135,timber,4);
      b.bar(lo,tower((j+1)/18,x,-d),.15,brass,4);
    }
  }
  for(const h of [.3,.63,.81])b.box(166,302,6+86*h,4+44*h*h,4+44*h*h,1.11,0xca8c49);
  b.light(166,302,5.8,13,brass);
}
function pavilion(b,x,d,r){
  for(let k=0;k<8;k++){
    const a=k*PI/4,px=x+r*.75*cos(a),pd=d+r*.75*sin(a);
    b.post(px,pd,.25,.28,5.7,0x8d4532,8);
    b.round(px,pd,.32,6,0,'pole');
    b.light(px,pd,5,2.6,brass);
  }
  b.pave('timber',x,d,.32,r*1.46,r*1.46,5,0xa57852);
  b.post(x,d,5.81,r*1.17,.51,0x344d47,8,r*1.22);
  b.post(x,d,6.32,r*1.25,2.15,0x367268,8,r*.6);
  b.post(x,d,8.47,r*.78,2.47,0x25433c,8,.12);
  b.post(x,d,10.91,.19,.8,brass,8);
}
function forest(b){
  b.pave('moss',0,234,.19,584,440,5.8,0x9cad6e);
  // Winding paths branch off the trunk boardwalk. Understorey and old
  // banyans respect their corridors instead of growing across them.
  for(let i=-3;i<=3;i++) {
    const d=211+i*54;
    for(let j=-36;j<36;j++){
      const at=(x,s)=>[x,d+8.5*sin(x*.027)+s,.241+i*.003];
      const x=j*8;
      b.quad(at(x,-2.4),at(x+8,-2.4),at(x+8,2.4),at(x,2.4),j%2?0x97785a:0xaa8c63);
    }
  }
  for(const x of [-216,-108,0,96,216]) {
    b.pave('timber',x,244,.29,x===0?8.4:4.2,407,4.2,0x927253);
    for(let j=0;j<17;j++){
      const d=52+23*j;
      if(abs(x)<5&&d<60)continue;
      lamp(b,x+(x===0?4.6:2.6),d,1.04,0xffeda6);
      if(j%4===2)bench(b,x+6,d+3.4);
    }
  }
  const free=[[35,120,29,28],[0,205,65,59],[-119,126,24,25],[100,121,25,24],[96,321,27,27],[0,37,40,55],[-63,302,68,44]];
  const enough=(x,d,r)=>![0,96,-108,-216,216].some(v=>abs(v-x)<r+4.86)&&abs(Math.sin((d-211-8.5*sin(x*.027))*PI/54))*17>r+2.9&&!free.some(([a,e,w,l])=>abs(x-a)<w*.5+r&&abs(d-e)<l*.5+r);
  for(let j=0;j<1070;j++){
    const x=b.range(-279,279),d=b.range(24,445);
    const giant=j%16===0,h=giant?b.range(26,50):b.range(4.1,17);
    if(!enough(x,d,h*.137))continue;
    if(giant||j%4===0)banyan(b,x,d,h,0,giant?1:(j%7?0:2));
    else {
      b.post(x,d,.21,h*.043,h*.7,0x704839,6);
      b.round(x,d,h*.05,h*.7);
      b.post(x,d,h*.29,h*.24,h*.66,b.pick([0x286150,0x346a48,0x389768]),7,.16);
      b.post(x,d,h*.59,h*.21,h*.53,b.pick([0x428763,0x619957]),6,.08);
    }
  }
  for(const k of [-1,1]){
    banyan(b,k*16,54,27,0,1);banyan(b,k*12,92,37,0,1);banyan(b,k*31,158,42,0,1);
  }
  for(let j=0;j<4200;j++){
    const x=b.range(-287,287),d=b.range(19,451);
    if(!enough(x,d,0))continue;
    const a=b.rand()*PI;
    for(let k=0;k<3;k++)b.trim(x+.21*k,d,.13,.11,.51,b.range(.18,.72),b.pick([0x85b755,0x66983d,0x7bb464,0x488a52]),a+.7*k);
    if(j%16===0)b.light(x,d,b.range(.92,5),1.37,0xe5ff68);
  }
  pavilion(b,-119,126,11);
  pavilion(b,100,121,9);pavilion(b,96,321,10);
  b.panel('林 间 换 乘',-119,116.3,5,6,1.26,timber,white);
  // A spiral canopy and a pool of daylight under the eye.
  const rib=(t,a)=>[(4.2+31*t)*cos(a+1.38*t),208+(4.2+31*t)*sin(a+1.38*t),23-16*t*t];
  for(let j=0;j<72;j++){
    const a=TAU*j/72;
    for(let k=0;k<11;k++){
      const u=k/11,v=(k+1)/11;
      b.quad(rib(u,a),rib(v,a),rib(v,a+.071),rib(u,a+.071),j%3?0xfce49c:0xe7a45d);
      b.bar(rib(u,a),rib(v,a),.13,white,4);
    }
    if(j%9===0) {
      const [x,d,y]=rib(1,a);
      b.post(x,d,0,.45,y,0xdfba78);
      b.round(x,d,.47,y,0,'pole');
    }
  }
  b.hoop(0,208,23,4.2,4.2,.52,white);
  b.hoop(0,208,.31,8,8,.12,brass);
  b.post(0,208,.2,7.8,.13,0x45bbba,32);
  for(const k of [-1,1])b.light(k*2,208,19,6.71,white);
  // A lake, stones and a raised crossing on the western path.
  b.post(-63,302,.197,34,.09,0x2b8d87,48,34,21);
  b.path(-63,302,32,5,3.82,3.82,'x',timber,true);
  b.path(-89,302,20,5,.31,3.82,'x',timber,true);
  b.path(-37,302,20,5,3.82,.31,'x',timber,true);
  for(let j=0;j<13;j++){
    const px=-63+b.range(-25,25),pd=302+b.range(-13,13);
    if(abs(pd-302)>4)b.post(px,pd,.26,b.range(.4,1.4),.1,0x6eb241,7);
  }
  for(let j=0;j<16;j++){
    const x=-240+7*j;
    b.post(x,407,.18,9,b.range(18,39),0x537074,7,b.range(6,11));
  }
  for(let j=0;j<12;j++){
    const x=-202+j*2.3;
    b.quad([x,396,30],[x+2.35,396,30],[x+2.35,390,.31],[x,390,.31],b.pick([0x9ce6e0,0x51b7b6,0x8bcadd]));
    b.light(x,391,.73,6,cyan);
  }
  b.animated.push({kind:'fireflies',x:0,d:130,y:5});
}


function lattice(b,x,d,w,l,h,top,c,steps=8,y=0){
  // Tapered octagonal shafts, rings and independently modelled vertical ribs.
  const P=(j,v)=>[x+cos(j*PI/4+PI/8)*w*(1+(top-1)*v),d+sin(j*PI/4+PI/8)*l*(1+(top-1)*v),y+h*v];
  for(let j=0;j<8;j++){
    b.face('stack',[P(j,0),P(j+1,0),P(j+1,1),P(j,1)],2,steps,c);
    b.bar(P(j,0),P(j,1),.28,pearl);
    for(let k=0;k<steps;k+=2)b.bar(P(j,k/steps),P(j+1,k/steps),.11,b.color,4);
    b.tri(P(j,1),P(j+1,1),[x,d,y+h],pearl);
  }
}
function truss(b,x,d,y,width,height,c){
  b.box(x,d,y,width,.53,.28,c);
  b.box(x,d,y+height,width,.53,.28,c);
  const n=Math.ceil(width/4);
  for(let j=0;j<n;j++){
    const left=x-width*.5+width*j/n;
    b.bar([left,d,y+height*(j%2)],[left+width/n,d,y+height*(1-j%2)],.14,c,4);
  }
}
function marketHall(b,x,d,w,l,h){
  // An open first floor with actual stalls, beams and access on all four sides.
  const sign=b.pick(marketNames);
  b.structures++;
  b.pave('circuit',x,d,.29,w,l,5.7,0x8894ac);
  b.box(x,d,5.3,w+2,l+2,.65,0x353863);
  b.facade(b.pick(['lines','stack','neon']),x,d,5.91,w,l,h-5.9,9.2,7.2,b.pick([0x9992b3,0x7183bc,0x4c7189,0x526c80]));
  b.box(x,d,h,w+1.4,l+1.2,.4,0x53576c);
  b.box(x+3,d,h+.49,w*.41,l*.51,b.range(3,9),0x364572);
  for(const a of [-1,1])for(const k of [-1,1]){
    b.wall(x+a*(w/2-1),d+k*(l/2-1),.13,1.13,1.13,5.29,0x788bbb,'pole');
    b.box(x+a*(w/2-1),d+k*(l/2-1),4.47,1.44,1.46,.31,b.color);
    if(a===1||k===1)stall(b,x+a*w*.31,d+k*l*.31,a===k?pink:cyan,1);
  }
  const face=d-l/2,c=b.pick([pink,cyan,brass,mint,violet]);
  b.wall(x,d,0,w*.26,l*.27,7,0x2d334c);
  b.solid(x,d,w,l,h-5.35,5.35);
  b.panel(sign,x,face-.37,7.61,w*.84,3.48,ink,c);
  b.box(x,face-.41,5.45,w+.65,.18,.26,c);
  b.box(x,d,h-.11,w+.54,l+.64,.32,c);
  b.panel(b.pick(['修','芯','屏','数','码']),x-w*.5-.6,face+.41,12.24,6,6,0x302b5a,pink,-PI/2);
  for(let j=0;j<4;j++)b.box(x-w*.4+j*w*.268,d+l*.51,7,.35,.36,h-7,c);
  b.light(x,face-1,6.21,8,c);
  b.light(x+w*.5,face,h,5,pink);
}
function electronics(b){
  b.pave('circuit',0,234,.184,584,440,7,0x645c82);
  streetGrid(b,true);
  plots((x,d,i,j)=>{
    if(abs(x)<43&&d<61||reserve(x,d,[[-99,117,57,48],[105,178,52,49],[0,157,45,155]]))return;
    if(i%3===0&&j%4===2){
      for(const k of [-1,1])marketHall(b,x+k*9.2,d,15,31,17+19*b.rand());
    }else marketHall(b,x,d,b.range(28,38),b.range(23,38),15+39*Math.pow(b.rand(),1.68));
  });
  for(let k of [-1,1]){
    const x=k*32;
    marketHall(b,x,36,26,23,27);
    b.panel(k<0?'档口直售':'深夜快修',k*18.4,36,7.13,18,3.4,0x312854,cyan,-k*PI/2);
    for(let j=0;j<9;j++){
      const d=76+j*12;
      stall(b,k*8,d,j%2?pink:mint,1);
      b.wall(k*15.9,d,0,.73,.73,14.7,0x4b5489,'pole');
      b.box(k*15.9,d,1,.8,.83,12.54,j%2?pink:cyan);
      b.light(k*15.9,d,6,8,j%2?pink:cyan);
      b.panel(b.pick(marketNames),k*12,d+.9,5.41,6.33,1.75,0x231c4d,j%2?mint:brass);
      for(const v of [-1,1]){
        b.box(k*15.9+v*2.94,d,10.81,.46,9,.46,pink);
        b.box(k*15.9+v*2.94,d,14.62,.46,9,.46,cyan);
      }
    }
  }
  for(let j=0;j<6;j++){
    const d=72+j*24;
    truss(b,0,d,13.3,37,2.66,0x596793);
    b.box(0,d,13.21,37,.38,.19,j%2?cyan:pink);
    b.wire([-19,d,11],[19,d,11],2.7,.081,ink);
    b.wire([-19,d+1,10],[19,d-1,12],3.25,.06,0xbc82de);
  }
  b.panel('华 强 北　电 子 街',0,71.3,13.6,28,4.06,0x29204c,mint);
  b.panel('⇠ 维修     售后 ⇢',0,143.2,12.1,17,2.76,0x82184a,white);
  b.panel('一米柜台',31,94,3.74,7.54,1.36,ink,brass);
  stall(b,31,98,pink,1);
  b.box(31,98,1.2,1.12,.6,.19,brass);
  marketHall(b,-99,117,55,40,38);
  b.panel('华 强 电 子 世 界',-99,96.31,18,44,7.25,0xac2453,white);
  b.facade('circuit',105,178,0,49,46,14,8.5,8.5,0x8184b4);
  b.solid(105,178,49,46,15);
  b.panel('赛 格 广 场',105,154,7.8,36,4.2,0xa54449,white);
  lattice(b,105,178,19,19,72,.81,0x59bac9,11,14);
  b.hoop(105,178,86.43,14.3,14.3,.77,mint);
  b.light(105,178,87,12,mint);
  b.path(-24,197,5,52,.31,10.8,'d',0x4f5486,true);
  b.path(0,225.5,53,5,10.8,10.8,'x',0x57889d,false);
  b.path(24,197,5,52,.31,10.8,'d',0x4f5486,true);
  b.box(0,225.5,10.41,54,5.3,.19,pink);
  for(let s of [-1,1])b.box(0,225.5+s*2.5,10.8,53,.16,1.08,glass);
}
function highrise(b,x,d,w,l,h,variant){
  const color=b.pick([0x6f96aa,0x6798aa,0xb9c8c4,0x909aa6,0x5586a6,0x96a9bf]);
  const tile=b.pick(fronts);
  b.structures++;
  // The public lobby is recessed. Only the service core is solid at street height.
  b.pave('marble',x,d,.26,w+2,l+2,5,0xcdd5d4);
  b.wall(x,d,.23,w*.53,l*.53,9.1,shade(color,.65));
  b.facade('lobby',x,d,.35,w*.54,l*.54,7.25,4.6,7,0xb1ced4);
  for(const a of [-1,1])for(const k of [-1,1]){
    b.wall(x+a*w*.43,d+k*l*.43,.16,1.27,1.27,8.34,pearl,'pole');
    b.box(x+a*w*.43,d+k*l*.43,1,1.39,1.39,.28,brass);
  }
  b.box(x,d,7.64,w+1,l+1,.7,0x46586b);
  b.solid(x,d,w,l,h-7.63,7.63);
  b.panel(b.pick(['招商大厦','国际金融','会展中心','福田中心','证券交易','保险大厦','商务中心','深南一号','市民服务','财富广场']),x,d-l*.276,4,w*.43,1.23,ink,brass);
  if(variant===0){
    lattice(b,x,d,w*.53,l*.54,h-8.24,.87,color,10,8.21);
    b.post(x,d,h,w*.34,2.4,steel,8,w*.26);
  }else if(variant===1){
    let bottom=8;
    for(let j=0;j<3;j++){
      const u=1-.14*j,H=(h-8)/3;
      b.facade(tile,x+j*1.24,d,bottom,w*u,l*u,H,7,8,color);
      b.box(x+j*1.24,d,bottom+H-.15,w*u+1,l*u+1,.79,pearl);
      bottom+=H;
    }
  }else if(variant===2){
    b.facade(tile,x-w*.19,d,8,w*.61,l,h-8,6.8,7.4,color);
    b.facade('mirrors',x+w*.3,d+2,8,w*.38,l*.86,h-18,6,6.7,shade(color,.93));
    b.box(x-w*.13,d,h,w*.27,l*.67,3.8,steel);
  }else{
    b.facade(tile,x,d,8,w,l,h-8,6.1,7.4,color);
    for(const k of [-1,1]){
      b.box(x+k*w*.5,d,8,.77,l+1,h-5,0x96b5be);
      b.box(x+k*w*.49,d-l*.52,8,.65,.74,h-8,white);
    }
    if(variant===3){
      for(let j=0;j<8;j++)b.box(x-w*.5+w*j/7,d,h,.53,l*.847,1+j*1.15,pearl);
      b.box(x,d,h,w*.73,l*.69,4,0x4a6879);
    }else{
      b.box(x,d,h,w+.53,l+.53,.86,0x84c7d0);
      b.box(x,d,h+.83,w*.87,l*.82,4.23,steel);
      b.hoop(x,d,h+5.24,w*.29,l*.29,.19,brass);
    }
  }
  b.light(x,d,h+4.3,6,lantern);
}
function finance(b){
  b.pave('marble',0,234,.181,584,440,7.75,0xb0b9bc);
  streetGrid(b);
  plots((x,d,i,j)=>{
    if(abs(x)<44||reserve(x,d,[[-157,158,49,40],[-89,92,44,78],[0,233,150,51],[46,97,55,38],[0,358,137,80]]))return;
    highrise(b,x,d,b.range(26,36),b.range(25,37),b.range(41,85),Math.floor(b.rand()*5));
  });
  for(let k of [-1,1]){
    for(let j=0;j<20;j++){
      const d=61+j*12;
      if(abs(d-97)<24&&k===1||abs(d-233)<29)continue;
      palm(b,k*11,d,8.6+sin(d)*2);
      if(j%2===0){bench(b,k*7,d);lamp(b,k*14,d,5.6)}
    }
    for(const d of [33,164,299]){
      const x=k*39;
      highrise(b,x,d,27,27,d===33?35:54,d%5);
    }
    b.pave('marble',k*5,166,.308,8,227,5,0xddd7c6);
    for(let j=0;j<5;j++) {
      const d=150+j*9;
      b.box(k*18,d,.29,6,7.5,.42,0x489190);
      b.box(k*18,d,.71,5.72,7.32,.09,0x72d1d5);
      b.solid(k*18,d,6,7.5,1,0,'pool');
    }
  }
  for(let j=-3;j<=3;j++){
    palm(b,-89+12*j,40,8.1);
    if(j%2===0)bench(b,-89+12*j,51);
  }
  // Ping An Finance Centre: chamfered footprint, eight silver ribs and a folded crown.
  const P=(j,y,r)=>[-89+r*[-1,-.67,.67,1,1,.67,-.67,-1][j%8],92+r*[-.67,-1,-1,-.67,.67,1,1,.67][j%8],y];
  const rings=[[.2,16],[13,13.5],[73,10],[86,8],[100,.21]];
  for(let j=0;j<8;j++)for(let k=0;k<4;k++){
    const a=P(j,...rings[k]),z=P(j,...rings[k+1]);
    b.face(k===3?'silver':'glass',[a,P(j+1,...rings[k]),P(j+1,...rings[k+1]),z],j%2?4:1,k===1?10:2,0x7b9db5);
    b.bar(a,z,k===3?.29:.57,0xe3ebef);
  }
  b.solid(-89,92,30,30,99);b.light(-89,92,100,7.4,white);
  b.panel('平安金融中心',-89,75.4,5.6,18,2.32,ink,brass);
  // Exchange's floating podium and recessed entry plaza.
  b.facade('stack',-157,158,10,26,26,47,6.5,6.5,0x899ca7);
  b.solid(-157,158,26,26,47,10);
  b.facade('lobby',-157,158,14,52,48,11,6.1,11,0xd9d3bf);
  b.box(-157,158,13.6,53,48,.53,steel);b.box(-157,158,25,53,48,.44,pearl);
  b.panel('深圳证券交易所',-157,133.6,17,24,2.93,ink,brass);
  // Municipal hall: a walkable atrium between the two cores and a sweeping blue roof.
  for(let k of [-1,1]) {
    b.facade('lobby',k*43,233,.2,45,30,9.7,5,5,0xa6c1cc);
    b.solid(k*43,233,45,30,9.7);
    for(let j=0;j<17;j++)b.box(k*(22+j*2.52),217,.21,.48,1.18,10.15,pearl);
  }
  b.wall(-12.9,233,.16,11,17,18.51,red);
  b.round(12.9,233,6.4,18,.19,'building');
  b.post(12.9,233,.23,6.4,17.7,brass,24);
  const arc=(t,p)=>[t*77,233+p*(16+7*t*t),17.3+3.98*cos(PI*t*1.5)+3.27*t*t];
  for(let i=0;i<84;i++){
    const a=i/42-1,v=(i+1)/42-1;
    b.quad(arc(a,-1),arc(v,-1),arc(v,1),arc(a,1),i%2?0x2299cd:0x378cbc);
    b.bar(arc(a,-1),arc(a,1),.163,pearl);b.bar(arc(a,-1),arc(v,-1),.47,white);
  }
  b.panel('市 民 中 心',0,215,18.7,21,2.53,0x174b67,white);
  // Exhibition hall entrance bays.
  for(let j=0;j<8;j++){
    const x=18+j*8;
    b.wall(x,97,.25,.44,32,8.31,pearl,'pole');
    for(let l=0;l<9;l++){
      const apex=t=>[x+8*t,97,8.57+3.52*sin(t*PI)];
      const a=apex(l/9),z=apex((l+1)/9);
      b.quad([a[0],80,a[2]],[z[0],80,z[2]],[z[0],114,z[2]],[a[0],114,a[2]],0x91b2cc);
      b.bar([a[0],80,a[2]],[z[0],80,z[2]],.21,pearl);
    }
  }
  b.panel('深 圳 会 展 中 心',48,79,9.4,31,2.72,blue,white);
  for(let j=0;j<80;j++) {
    const a=b.rand()*TAU;
    if(abs(cos(a))>.22)banyan(b,59*cos(a),358+31*sin(a),b.range(7,19),0,j%4===0?2:0);
  }
  for(let j=0;j<5;j++) {
    const top=[j*5.7-12,358,21+5*sin(j)];
    b.bar([0,357,.31],top,.079,white);
    b.quad([top[0]-2,358,top[2]], [top[0],358,top[2]+3], [top[0]+2,358,top[2]],[top[0],358,top[2]-3],j%2?lantern:brass);
  }
}
const blue=0x2a7093;


function lab(b,x,d,w,h,v){
  b.structures++;
  b.wall(x,d,.1,8.5,12,h+1.57,shade(steel,.75));
  const n=v===1?4:3;
  const step=(h-9)/n;
  for(let j=0;j<n;j++) {
    const k=j%2?1:-1;
    const u=x+k*w*.106,base=8+j*step,width=w*(j%2?.91:.8);
    const l=22+k*4;
    b.facade(v===1?'lobby':'lines',u,d,base,width,l,step-2,6.27,6,0x849bc3);
    b.box(u,d,base-.677,width+1,l+.71,1.21,v===1?0xa0dfdd:pearl);
    b.box(u,d,base+step-2.26,width+1,l+.71,.66,0x5b6591);
    b.box(u,d-l*.5-.31,base-.69,width+.85,.25,.31,(v+j)%2?mint:violet);
    for(let s of [-1,1]){
      const a=u+width*.44*s;
      if(j===0){
        b.post(a,d+5,0,.49,7.68,pearl);
        b.round(a,d+5,.52,8,0,'pole');
      }
      b.bar([a,d-l*.5-.61,base],[2*u-a,d-l*.5-.61,base+step-2],.29,0xc8dbe7,4);
    }
  }
  b.box(x,d,h,17,14,1.81,leaf);
  b.hoop(x,d,h+2,7,6,.14,white,18);
  b.post(x,d,h,.38,4,steel);
  b.post(x,d,h+4,1.2,2.51,pearl,10,4);
  b.light(x,d,h+6.65,6.43,pink);
  b.solid(x,d,w,26,h,7);
}
function campus(b){
  b.pave('slate',0,234,.183,584,440,8.25,0x7c8da0);
  // An elevated research park, with exposed copper links, labs and sky gardens.
  plots((x,d,i,j)=>{
    if((Math.abs(Math.abs(x)-172)<18&&Math.sign(x)===(j%2?1:-1))||abs(x)<45||reserve(x,d,[[-132,138,87,91],[0,163,144,112],[129,152,68,83],[90,310,73,65]]))return;
    if((i+j)%5===1){
      for(let s of [-1,1])banyan(b,x+s*6,d,13,0,2);
      b.post(x,d,0,9,.41,0x69a393,20);
      b.hoop(x,d,.64,9.12,9.12,.24,mint);
    }else lab(b,x,d,33,b.range(29,66),j%3);
  });
  for(let s of [-1,1]){
    b.pave('pavers',s*11,256,.24,8,385,5.13,0xc3ddde);
    for(let j=0;j<17;j++){
      const d=65+j*22;
      if(abs(d-156)<38||abs(d-240)<9)continue;
      palm(b,s*17,d,8);lamp(b,s*6,d,4.2,cyan);
      b.box(s*21,d,.23,5,10,.19,0x568674);
    }
    lab(b,s*43,46,32,49,1);
    const x=s*32,h=s===1?68:86;
    b.facade('stack',x,156,.3,29,35,h,8,6.8,0x6c90ab);
    b.solid(x,156,29,35,h);
    for(let j=0;j<=9;j++)b.box(x-14+j*3.1,138.39,1,.33,.3,h,0x86afc3);
    b.box(x,156,h,29,35,1.23,0x94a989);
    b.box(x,156,h+.98,22,20,4.5,glass);
  }
  for(const y of [11,34,55]){
    b.facade('lobby',0,156,y,39,15,7.81,4.6,7.4,0xce855e);
    b.box(0,156,y-.31,40,15.4,1.26,0xec9045);
    b.box(0,156,y+7.8,40,15.4,1.06,0xefab64);
    b.light(0,147,y+4,11.1,0xff954b);
  }
  b.panel('滨 海 大 厦',0,147,14.9,21,4,0xa35d33,white);
  // Ramps form a real walkable pedestrian loop above the plaza.
  for(let s of [-1,1]){
    b.path(s*10,89,5.31,54,.34,9.21,'d',0x688995,true);
    b.path(s*10,177,5.31,122,9.21,9.21,'d',0x628194,false);
    b.path(s*10,265,5.31,54,9.21,.34,'d',0x688995,true);
    for(let j=0;j<8;j++){
      const d=120+j*16;
      b.post(s*10,d,.24,.51,8.79,0x6e7e8e);
      b.round(s*10,d,.54,9,0,'pole');
    }
    b.box(s*12.5,177,9.28,.12,122,.56,steel);
    b.box(s*12.5,177,9.83,.17,122,.11,mint);
  }
  for(const d of [119,143,178,212,235]){
    b.path(0,d,14.84,5.31,9.21,9.21,'x',0x738d97,true);
    b.box(0,d-2.65,9.03,21.1,.19,.21,mint);
  }
  // Shenzhen University athletics track.
  b.post(-132,138,.16,49,.17,0xba6041,40,49,33);
  b.post(-132,138,.32,39,.15,0x399074,40,39,24);
  for(let j=0;j<5;j++)b.hoop(-132,138,.415,41+j*1.69,25.5+j*1.51,.097,white,48);
  b.hoop(-132,138,.54,8,8,.099,white);b.box(-132,138,.51,.15,46,.04,white);
  for(let j=0;j<12;j++){
    const p=TAU*j/12;
    banyan(b,-132+54*cos(p),138+38*sin(p),8.3);
  }
  for(let j=0;j<3;j++){
    const x=99+j*32;
    lab(b,x,152,26,32+j*7,1);
    b.panel(j===1?'科兴科学园':'研发中心',x,135,11.4,13,2.5,0x33476a,white);
    lab(b,x,306,26,51-j*6,0);
  }
  for(let j=0;j<7;j++){
    const d=230+j*22;b.box(-39,d,0,23,11,2.26,0x889dab);
    b.solid(-39,d,23,11,2.26);
    for(let k=0;k<7;k++)b.box(-48+k*3,d,2.33,2.8,10.65,.14,0x365477);
  }
}
function coralFan(b,x,d,h,col){
  const fork=(p,l,a,k)=>{
    const q=[p[0]+cos(a)*l,p[1]+.16*l*sin(a*2),p[2]+sin(a)*l];
    b.bar(p,q,.106*l,col,4);
    if(k>0){
      fork(q,l*.68,a-.53,k-1);fork(q,l*.71,a+.62,k-1);
    }
  };
  fork([x,d,.17],h*.45,PI*.48,2);
}
function dome(b,x,d,r,h){
  const P=(a,t)=>[x+cos(a)*r*cos(t),d+sin(a)*r*cos(t),.26+h*sin(t)];
  for(let j=0;j<24;j++){
    const a=j*PI/12;
    for(let k=0;k<6;k++){
      if(k===0&&j%6===0)continue;
      b.bar(P(a,k*PI/12),P(a,(k+1)*PI/12),.16,pearl,5);
      if(k%2===1)b.bar(P(a,k*PI/12),P(a+PI/12,(k+1)*PI/12),.079,cyan,4);
    }
    if(j%6!==0)b.round(x+r*cos(a),d+r*sin(a),.21,4,0,'pole');
  }
  for(let k=1;k<=5;k++){
    const a=k*PI/12;
    b.hoop(x,d,.26+h*sin(a),r*cos(a),r*cos(a),.17,k%2?glass:mint);
  }
  b.light(x,d,h,9,cyan);
}
function undersea(b){
  b.pave('sand',0,234,.174,584,440,6,0x96b5ad);
  b.water.push({x:0,d:240,y:35,w:704,l:540});
  // Cross-braced flood gates, glass pressure halls and a submerged causeway.
  plots((x,d,i,j)=>{
    if(abs(x)<41||reserve(x,d,[[-91,139,44,57],[113,147,73,72],[0,226,86,64],[0,310,258,23]]))return;
    if((i+j)%3===0){
      const r=b.range(8,18);
      dome(b,x,d,r,1.14*r);
      b.post(x,d,0,r*.93,.27,0x33777d,16);
      b.hoop(x,d,.47,r*.86,r*.86,.14,mint,24);
    }else{
      const col=b.pick([0x386f87,0x436c79,0x295776]);
      for(let k=0;k<6;k++){
        const px=x+b.range(-14,14),pd=d+b.range(-12,12),r=b.range(1.8,5.4),h=b.range(3,18);
        b.post(px,pd,.11,r,h,col,6,r*.52);
        b.round(px,pd,r,h,0,'reef');
        b.post(px,pd,h,r*.61,.36,b.pick([0x33b79e,0x40969b,0x97dc8b]),6);
      }
    }
  });
  for(let j=0;j<790;j++){
    const x=b.range(-285,285),d=b.range(26,450);
    if(abs(x)<15||d<59&&abs(x)<38||abs(x+45)<13&&abs(d-181)<11)continue;
    if(j%3===0)coralFan(b,x,d,b.range(1.1,6),b.pick([0xfc8367,0xf45b8d,0xffc562,0x49ddc9]));
    else for(let k=0;k<6;k++){
      const h=b.range(1.4,5.7);
      b.tri([x+k*.28,d,.24],[x+k*.28+.47,d+.38,.24],[x+k*.28+sin(h),d+.34,h],b.pick([0x378975,0x35c19c,0x5db899]));
    }
  }
  for(let k of [-1,1])for(let i=0;i<21;i++){
    const d=65+17*i;
    b.post(k*8.51,d,.17,.26,2.37,0xb2e3df);
    b.post(k*8.51,d,2.51,.34,.4,mint);
    b.light(k*8.51,d,2.74,3.64,cyan);
  }
  b.pave('pavers',0,244,.25,12.6,422,5,0x7bb3bf);
  for(let d of [68,119,176,375]){
    b.hoop(0,d,.4,9,3,.17,cyan,32);
    for(let j=0;j<22;j++) {
      const arc=t=>[11*cos(t),d,15.13*sin(t)];
      b.bar(arc(PI*j/22),arc(PI*(j+1)/22),.36,0x70dbdd,7);
    }
  }
  // China Resources Tower and the open oval of the sports centre.
  const shoot=(a,t)=>[-91+18*(1-t**1.65)*cos(a),139+18*(1-t**1.65)*sin(a),.26+t*77];
  for(let j=0;j<26;j++){
    const a=TAU*j/26,n=a+TAU/26;
    for(let k=0;k<13;k++){
      const p=k/13,q=(k+1)/13;
      b.quad(shoot(a,p),shoot(n,p),shoot(n,q),shoot(a,q),k%2?0x3b8db2:0x3b7798);
      b.bar(shoot(a,p),shoot(a,q),.26,pearl,5);
      if(k>8||k<2)b.bar(shoot(a,p),shoot(n,q),.11,white,4);
    }
  }
  b.round(-91,139,18,73,0,'building');b.light(-91,139,77,15,white);
  const arc=(a,t)=>[113+(38-17*t)*cos(a),147+(26-11*t)*sin(a),4.2+17*sin(t*PI*.61)];
  for(let j=0;j<60;j++) {
    const a=TAU*j/60;
    for(let k=0;k<7;k++){
      const t=k/7,u=(k+1)/7;
      b.quad(arc(a,t),arc(a+TAU/60,t),arc(a+TAU/60,u),arc(a,u),0x337192);
      for(let dir of [-1,1])b.bar(arc(a+dir*.45*t,t),arc(a+dir*.45*u,u),.2,white,4);
    }
    if(j%3===1){
      const [x,d,y]=arc(a,0);b.post(x,d,0,.55,y,pearl);b.round(x,d,.56,5,0,'pole');
    }
  }
  dome(b,0,226,34,22);
  b.path(0,310,182,10,6.6,6.6,'x',0x66989a,true);
  for(let s of [-1,1]){
    b.path(108*s,310,34,10,s<0?.33:6.6,s<0?6.6:.33,'x',pearl,true);
    const x=s*51;
    for(let k of [-1,1]){
      b.bar([x,310+k*5,.3],[x-s*8,310+k*5,36],.85,white);
      for(let j=-4;j<=4;j++)b.bar([x+9*j,310+k*5,6.66],[x-s*8,310+k*5,36],.09,brass,4);
    }
  }
  for(let i=0;i<16;i++)b.animated.push({kind:'school',x:b.range(-232,232),d:b.range(46,423),y:b.range(4,27)});
  b.animated.push({kind:'ray',x:0,d:100,y:11.3});
}
function boundaries(b){
  // Back walls and side alleys end at a physical retaining structure.
  const c=[0xaf8b6b,0x563c41,0x34715c,0x524873,0x5d7685,0x526187,0x326685][b.i];
  for(const k of [-1,1]){
    b.box(k*halfWidth,234,0,.84,448,2.71,c);
    for(let j=0;j<18;j++){
      const d=22+25*j;
      b.box(k*halfWidth,d,0,2.01,2,6.2,ink);
      b.light(k*(halfWidth-1),d,5.1,4.41,b.color);
    }
  }
  b.box(0,farLimit,0,halfWidth*2,1.1,3.78,c);
  b.box(0,farLimit,3.77,halfWidth*2,1.21,.18,b.color);
  for(let k=-5;k<=5;k++) {
    if(!k)continue;
    signPost(b,k*48,67,['←  站前广场  →','深环线   M']);
  }
}

export function buildQuarter(i){
  const b=new Quarter(i);
  [village,inverted,forest,electronics,finance,campus,undersea][i](b);
  forecourt(b,roadRadius(i));streetScenes(b);boundaries(b);concourse(b);addElevation(b);addInterior(b);
  const t=themes[i];
  const [x,d]=t.at;
  // A hollow golden marker on a plinth at each walk-only discovery.
  b.post(x,d,.25,.54,.83,0x334b56,8);
  b.hoop(x,d,1.1,.6,.6,.057,brass,16);
  b.light(x,d,1.64,3.75,brass);
  b.animated.push({kind:'keepsake',x,d,y:1.68});
  return b.finish();
}
