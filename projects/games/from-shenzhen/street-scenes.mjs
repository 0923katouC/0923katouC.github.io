import {ink,white,teal,red,steel,brass,mint,shade,PI,TAU,cos,sin,abs} from './mesh-kit.mjs?v=6';

function scooter(b,x,d,a,c) {
  const at=(u,v,y)=>[x+u*cos(a)-v*sin(a),d+u*sin(a)+v*cos(a),y];
  for(const k of [-1,1]){
    const ring=[];
    for(let j=0;j<=9;j++)ring.push(at(k*.57+.224*cos(j*TAU/9),0,.51+.224*sin(j*TAU/9)));
    for(let j=0;j<9;j++)b.bar(ring[j],ring[j+1],.048,ink,4);
  }
  b.bar(at(-.59,0,.52),at(.48,0,.56),.09,c);
  b.bar(at(.55,0,.51),at(.34,0,1.45),.065,steel);
  b.bar(at(.34,-.32,1.45),at(.34,.32,1.45),.04,ink);
  b.box(...at(-.31,0,.58),.58,.41,.43,c,a);
  b.box(...at(-.31,0,1),.61,.41,.12,ink,a);
  b.box(...at(.45,0,1.17),.26,.36,.22,c,a);
  b.box(...at(.61,0,1.18),.045,.18,.085,white,a);
  if(b.rand()>.44){
    b.box(...at(-.69,0,.96),.49,.54,.54,brass,a);
    b.trim(...at(-.69,0,1.33),.51,.56,.077,ink,a);
  }
  b.solid(x,d,1.56,.68,1,0,'scooter');
}
function awning(b,x,d,w,c,side=-1){
  for(let k=0;k<10;k++) {
    const x1=x-w*.5+w*.1*k,x2=x1+w*.1,col=k%2?c:white;
    b.quad([x1,d,3.66],[x2,d,3.66],[x2,d+side*1.6,2.88],[x1,d+side*1.6,2.88],col);
    b.box((x1+x2)/2,d+side*1.6,2.58,w/10,.08,.3,col);
  }
}
function urban(b){
  for(const k of [-1,1]){
    b.box(16*k,40,2.31,1.48,11.4,.21,0x33575a);
    for(let n=0;n<5;n++) {
      const d=35+n*2.44;
      b.box(15.76*k,d,.27,1,.17,2.08,steel);
      b.box(15.79*k,d+1.14,.35,1.14,2.04,.18,red);
      b.box(15.79*k,d+1.14,.54,.86,2,.48,b.pick([brass,teal,red]));
    }
    for(let j=0;j<3;j++)scooter(b,k*10.45,39+j*2.13,k*.37,[white,0xe99832,teal][j]);
    for(let j=0;j<5;j++){
      const z=77+20.67*j,u=k*(j%2?8.75:10.58);
      b.panel(k>0?['粉','茶','面','饭','粥'][j]:['药','果','水','饼','酒'][j],u,z,4.15,2.12,2.42,k>0?0x9f422d:0x13786a,white);
      b.bar([u,z,5.48],[k*16,z,5.48],.1,ink);
      b.light(u,z,4.28,3.76,0xffaf63);
      b.box(k*7.61,z+2,.2,1.16,2.74,.79,0x725037);
      b.solid(k*7.61,z+2,1.2,2.74,1,0,'stall');
      for(let n=0;n<10;n++) {
        const s=7.36+.52*(n%2);
        b.trim(k*s,z+.87+.51*Math.floor(n/2),1,.48,.47,.18,b.pick([brass,red,0x669645]));
      }
    }
  }
  for(let n=0;n<16;n++) {
    const x=-(27+4*n);
    b.box(x,176,.25,2.75,.46,.61,0xadbab6);
  }
  for(const k of [-1,1]){
    const x=19.2*k,d=28;
    awning(b,x,d,6.1,red);
    b.panel(k===1?'早餐供应':'民治老店',x,d-1.76,3.56,4.56,.94,teal,white);
  }
  // Overhead phone lines, clothes pegs, canvas canopies and hanging price signs.
  for(let j=0;j<9;j++){
    const d=79+j*10.1;
    b.wire([-14,d,8.42+j%3],[16,d+3.8,8.2+j%2],1.43,.04,ink);
    b.wire([-13.2,d+.6,8.94],[16,d+4.2,9.2],1.84,.036,0x45454b);
    if(j%3===2)for(let k=0;k<4;k++){
      const x=-7.1+k*1.12;
      b.trim(x,d+2.22,7.44-k*.11,.74,.06,.79,b.pick([teal,red,brass,0xd6dde6]));
    }
  }
}
function roof(b,x,d,y,w,l,c){
  const p=(k,v,t=0)=>[x+k*w,d+v*l,y+t];
  for(const s of [-1,1]){
    b.quad(p(s,-1),p(s,1),p(0,1,-.61*w),p(0,-1,-.61*w),c);
    b.tri(p(-1,s),p(1,s),p(0,s,-.61*w),shade(c,.57));
    for(let j=-4;j<=4;j++)b.bar(p(s,j*.244),p(0,j*.244,-.61*w),.112,shade(c,.73),4);
    b.bar(p(s,-1),p(s,1),.23,brass,5);
  }
  b.bar(p(0,-1,-.61*w),p(0,1,-.61*w),.26,0xe97844);
}
function upside(b){
  // Roof ridges point into the void. Their eaves carry cables, hanging
  // gardens and hanging arrays of warm lanterns over the pedestrian level.
  for(const k of [-1,1])for(let j=0;j<8;j++){
    const d=75+44*j,x=k*(j%2===0?38:52),y=14+6*(j%3);
    const w=j%2?12:9,l=j%2?13:10;
    b.facade('ceramic',x,d,y,w*1.69,l*1.77,73-y,6,6.31,0xddb18e,true);
    b.box(x,d,73,w*1.31,l*1.11,22,0x473450);
    b.solid(x,d,w*1.69,l*1.77,95-y,y);
    roof(b,x,d,y,w,l,j%2?0x5c9595:0xb95640);
    for(let q=-1;q<=1;q++){
      const u=x+k*(w+1);
      b.post(u,d+4*q,y-7,.28,7,0x734931,6);
      b.post(u,d+4*q,y-9.3,1.15,4.1,0x60835d,5,2.44);
    }
  }
  for(let j=0;j<9;j++){
    const d=78+j*16;
    for(const k of [-1,1]){
      const x=6.61*k;
      b.bar([x,d,11],[x,d,92],.07,brass,4);
      b.post(x,d,14.6,.64,1.61,0xff6a41,8,.4);
      b.post(x,d,38,.56,1.61,0xffb645,8,.74);
      b.light(x,d,15,4.5,0xff7845);b.light(x,d,39,5,0xfbad6b);
    }
  }
  // An upside-down clock can be read after the optional gravity lift.
  const x=0,d=196,y=46;
  b.box(x,d,y-7,14,2,15,0x814832);
  b.box(x,d,y+8,8,1.4,39,0x50445a);
  b.box(x,d-1.03,y-6,12,.14,12,0xd4bf97);
  for(let j=0;j<12;j++){
    const a=j*PI/6;
    b.box(x+5*sin(a),d-1.13,y+5*cos(a),.59,.12,.7,ink);
  }
  b.bar([x,d-1.22,y],[x+2.9,d-1.22,y+.2],.21,red);
  b.bar([x,d-1.28,y],[x,d-1.28,y-4],.16,ink);
}
function parkland(b){
  for(let k of [-1,1]){
    for(let j=0;j<42;j++) {
      const x=k*b.range(6,32),d=b.range(57,185);
      if(k===1&&Math.abs(x-7)<4&&Math.abs(d-112)<4)continue;
      for(let n=0;n<6;n++){
        const a=n*TAU/6;
        const h=b.range(.42,1.94);
        b.tri([x,d,.32],[x+cos(a)*1.5,d+sin(a)*1.5,h],[x+.55*cos(a+.8),d+.55*sin(a+.8),.75*h],b.pick([0x489645,0x76b554,0x358152]));
      }
      if(j%2===0){
        b.post(x,d,.26,.1,.66,0xf0d5a1,5);
        b.post(x,d,.93,.54,.28,k===1?0xc7342e:0xd1a353,7,.24);
      }
    }
  }
  // Tall arch of banyan branches drawing the eye to the main footpath.
  for(let j=0;j<7;j++){
    for(const k of [-1,1]){
      const x=k*(12+j%2*5.8),d=76+j*15.24,y=12+(j%3)*4;
      for(let n=0;n<4;n++){
        const u=x*(1-n/5),v=x*(1-(n+1)/5);
        b.bar([u,d,3+n*(y*.21)],[v,d+1,3+(n+1)*(y*.21)],.71-n*.12,0x64503b,7);
        b.post(v,d+2,3+(n+1)*y*.21,3.4,2.44,0x458954,7,1.4);
        b.box(v,d,1+(n+1)*y*.21,.086,.09,2,0xb9c158);
      }
    }
  }
  for(let j=0;j<14;j++){
    const x=91+j%3*3,d=311+j*1.62;
    b.post(x,d,.28,.18,2.3,0x79603f,6);
    b.box(x,d,2.64,1.51,.38,.78,0x138278);
  }
  b.panel('彩田林道',96,310.52,3.76,8.6,1.58,0x27775d,white);
  b.panel('早高峰茶亭',100,112.68,4.96,8.7,1.68,0x99652f,white);
}
function bazaar(b){
  for(let j=0;j<12;j++) {
    const d=75+j*10;
    for(const k of [-1,1]){
      const x=8.81*k;
      b.box(x,d,0,.31,.31,4.4,ink);
      b.box(x,d,3.88,5.3,4.06,.29,0x383666);
      b.box(x,d-2.08,3.87,5.34,.091,.32,j%2?0xff588c:mint);
      b.panel(k>0?['显卡','快修','耳机','贴膜'][j%4]:['配件','内存','回收','手机'][j%4],x,d-2.22,3.14,4.44,.89,0x252048,j%2?0xffb14e:mint);
      b.light(x,d-1.97,3.61,3.86,j%2?0xff679a:mint);
      b.solid(x,d,.41,.41,4,0,'pole');
      if(j%2){
        b.box(k*27,d,12,4.56,2.77,3.9,0x49496d);
        b.post(k*27,d,15.95,1.6,2.8,0x827c9f,8);
        b.hoop(k*27,d,18.71,1.62,1.62,.079,mint);
      }
    }
  }
  b.panel('华强北',0,195,17.6,21,4.56,0x2c2142,0xff5381);
}
function cbd(b){
  for(let i=0;i<20;i++){
    const d=202+i*1.88;
    b.box(-37,d,.255,15,.19,.066,brass);
  }
  for(const k of [-1,1]) {
    for(let j=0;j<8;j++){
      const d=66+19*j,x=8*k;
      b.box(x,d,.27,1.97,4.86,.48,0x758379);
      b.box(x,d,.71,1.81,4.62,.81,0x487e64);
      b.solid(x,d,1.97,4.86,1.6,0,'planter');
      b.trim(x,d-2.44,.39,1.62,.07,.089,white);
    }
    b.box(24*k,168,0,.31,.53,18,steel);
    b.box(24*k,168,12,1,.42,5.3,red);
    b.box(24*k,168,16,1.22,.67,1.38,brass);
  }
  b.panel('会展中心  →',10,89,3.47,7,1.53,ink,white);
  for(let j=0;j<4;j++){
    const x=145+j*27;
    b.box(x,75,44+j*2,42,8,3.24,0x4c667d);
    b.box(x,75,45+j*2,42.03,8.12,.95,0xc8e5fa);
  }
}
function research(b){
  // Stacked solar canopies, satellite arrays and open rotundas interrupt the
  // repeated office grid. A robotic sorting line runs along the east wing.
  for(let j=0;j<9;j++) {
    const x=j%2?172:-172,d=39+48*j;
    if(j%3===0){
      for(let k=0;k<3;k++){
        b.post(x,d,9+k*11,18-k*2,9.1,0x668ba4,18,20-2*k);
        b.hoop(x,d,18+k*11,20-k*2,20-k*2,.68,pearl,30);
        b.hoop(x,d,16.3+k*11,19.86-k*2,19.86-k*2,.21,mint,30);
      }
      b.post(x,d,0,6,30,0x435372,14);
      b.round(x,d,6.2,30,0,'building');
    } else {
      b.post(x,d,0,1.86,36,0x6d88a8,8);
      b.round(x,d,1.95,36,0,'pole');
      b.post(x,d,35,5.12,9.74,0x8cb4ca,14,15.86);
      b.post(x,d,44.72,15.88,.58,pearl,14);
      b.post(x,d,45,.48,8.6,brass,6);
      b.light(x,d,53.9,6.91,0xff7230);
    }
  }
  for(let j=0;j<12;j++){
    const x=24,d=194+j*2.52;
    b.box(x,d,.65,3.7,2.46,.44,steel);
    b.box(x,d,1.21,2.12,1.91,1.09,0xdbd9c3);
    b.trim(x,d,2.29,.29,1.93,.045,0xbe9a68);
    b.solid(x,d,3.8,2.52,2.38,0,'stall');
  }
  for(let j=0;j<14;j++)scooter(b,-25,71+2.15*j,.48,b.pick([teal,white,red]));
  b.panel('深 圳 大 学',-132,102,4.24,19.55,3.1,0xa44a31,white);
}
const pearl=0xe6f0f0;
function sea(b){
  for(let j=0;j<110;j++) {
    const k=j%2?1:-1;
    const x=k*b.range(9.5,33),d=b.range(52,211),h=b.range(2.7,17.2);
    for(let l=0;l<3;l++){
      const k1=sin(j+l),k2=cos(j+l);
      b.quad([x+l,d,.24],[x+l+.45,d,.24],[x+l+.4+k1,d+k2,h*.46],[x+l+k1,d+k2,h*.46],0x299d90);
      b.tri([x+l+k1,d+k2,h*.46],[x+l+.4+k1,d+k2,h*.46],[x+l-k1,d-k2,h],b.pick([0x378d83,0x4ab791,0x93df9c]));
    }
  }
  for(let j=0;j<24;j++){
    const k=j%2?1:-1,x=k*(9+2*cos(j)),d=59+5.34*j;
    b.post(x,d,.27,1.43,1.63,0x266c7a,7,.61);
    for(let p=0;p<6;p++){
      const c=b.pick([0xff8762,0xf8bf6d,0xb67aff]);
      b.bar([x,d,1.6],[x+k*sin(p*1.14),d+.67*cos(p),3.3+b.rand()*2],.139,c,4);
    }
    b.light(x,d,2.91,5.3,mint);
  }
}
export function streetScenes(b){
  [urban,upside,parkland,bazaar,cbd,research,sea][b.i](b);
}


export function forecourt(b,R) {
  // Continuing the built districts into the curved space between the
  // rectangular street network and the approach to each station.
  const edge=x=>Math.min(14,Math.max(Math.sqrt(Math.max(0,(R+12)**2-x*x))-R,x/1.115-R));
  const plaza=[0x999483,0x8d6054,0x437457,0x403453,0x838f9b,0x4b6083,0x348389][b.i];
  for(const s of [-1,1]){
    const p=(u,d,y)=>[s*u,d,y];
    for(let j=0;j<71;j++){
      const x=25+j*3.7,y=x+3.7;
      const a=edge(x),q=edge(y);
      b.quad(p(x,a,.14),p(y,q,.14),p(y,15,.14),p(x,15,.14),plaza);
      b.quad(p(x,a,.173),p(y,q,.173),p(y,q+2,.173),p(x,a+2,.173),shade(plaza,1.13));
      if(j%3===0){
        const z=p(x,a+2.68,0);
        b.post(...z,.136,3.89,steel,6);
        b.light(z[0],z[1],3.91,3.63,b.color);
      }
    }
    for(let n=0;n<14;n++){
      const x=65+n*16,u=x*s;
      const low=Math.max(edge(x-8),edge(x+8))+5;
      const span=10-low;
      if(span<4)continue;
      const d=(low+10)*.5;
      if(b.i===2||b.i===0&&n%3===0||b.i===6){
        for(let j=0;j<5;j++){
          const a=x*s+b.range(-6,6),z=b.range(low,10);
          const h=b.i===6?3.5:b.range(4,18);
          b.post(a,z,.24,.39,h,timber,6);
          b.round(a,z,.41,h);
          b.post(a,z,h*.44,h*.28,h*.64,b.pick([0x358c64,0x35976d,0x73ad62]),7,h*.18);
          b.post(a,z,h,h*.24,h*.53,b.i===6?mint:0x66a361,7,.27);
        }
      }else if(b.i===1){
        if(n%3===2)continue;
        const lower=b.range(9.2,41),tone=b.pick([0xa7b8b4,0xeab17c,0xc07460,0xc7c8a4]);
        b.box(u,d,80,5.62,6,68,0x655066);
        b.facade(b.pick(['balcony','ceramic']),u,d,lower,12.9,14,82-lower,5.51,6.21,tone,true);
        roof(b,u,d,lower,7.21,7.76,b.pick([0xc14926,0x3a675e,0x935736]));
        for(let k of [-1,1])b.post(u+4.5*k,d,lower-8.5,.38,7.66,0x6f7140,5);
        b.light(u,d,lower-5,7,brass);
        b.solid(u,d,13,14,85,lower);
      }else{
        const w=11.4,l=Math.min(19,span*.9),h=b.range(6,14)+2;
        b.facade(b.i===0?'balcony':b.i===4?'glass':'neon',u,d,.19,w,l,h,5.6,5.5,b.i===4?0x83bace:0xbfa897);
        b.solid(u,d,w,l,h);
        b.box(u,d,h,w+.6,l+.76,.52,0x536573);
        if(b.i===3||b.i===5)b.box(u,d,h+.56,w+.61,l+.78,.26,b.color);
        if(n%2===1)b.post(u,d,h+.6,2.8,1.7,steel,10);
        if(span>29){
          const z=low+4;
          b.box(u,z,0,11,6,2.61,0x354355);
          b.box(u,z,2.61,13,6.53,.49,b.color);
          b.solid(u,z,11,6,2.9);
        }
      }
    }
  }
}
const timber=0x684c3f;
