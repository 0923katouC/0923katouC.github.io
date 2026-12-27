import {PI,TAU,sin,cos,brass,white,red,mint,steel,ink,teal} from './mesh-kit.mjs?v=5';

// Doorways face the cross streets. The map leads past the jambs to a
// reachable position in the middle of the room, not into the service counter.
export const rooms=[
  {name:'阿婆糖水铺',x:18,d:76.7,w:14.2,l:14.2,h:4.9,c:0xad4930,action:'看小票',
   line:'小票背面写着「第一次来，少收两块。等你出人头地，再来帮我修一下收款机。」'},
  {name:'倒置公寓',x:-31,d:88,w:15.6,l:13.4,h:6.2,c:0x70425b,action:'看招租单',
   line:'「房间朝南，独立卫浴，带家具。床在上铺。」我问下铺租给了谁，房东说是上一个深圳。'},
  {name:'林间书吧',x:35,d:120,w:20,l:17,h:6,c:0x296453,action:'翻借阅簿',
   line:'《论如何准时下班》已经逾期三年了。最后一个借书的人拿它垫了显示器。'},
  {name:'凌晨维修站',x:-31,d:105,w:16,l:17,h:5.4,c:0x475497,action:'看检测结果',
   line:'「屏幕没坏，是你眼睛花了。」老板把我的工牌倒过来看了看，说这个也可以换个新电池。'},
  {name:'证券交易大厅',x:-157,d:158,w:30,l:25,h:9.5,c:0x274068,action:'查成交记录',
   line:'今日最后一笔成交，有人拿十年的头发换了一个总监头衔。买卖双方签的是同一个名字。'},
  {name:'无人机实验室',x:32,d:107,w:19,l:16,h:6.8,c:0x3a5265,action:'读试飞报告',
   line:'样机连续悬停十二个小时，电量只剩百分之三。负责人说它已经初步具备留在南山工作的能力。'},
  {name:'水下样板间',x:-45,d:181,w:19,l:16,h:5.7,c:0x166372,action:'读交付清单',
   line:'南北通透，一线海景，拎包入住。清单上最后一项是「鱼」，旁边写着「原住户，请勿清退」。'}
];
const wood=0x8c583c,stone=0xb4b6af,navy=0x243748,rose=0xd36343;

export function addInterior(b){
  const {x,d,w,l,h,c,name}=rooms[b.i],front=d-l*.5,back=d+l*.5;
  const i=b.i,open=i===2||i===7;
  const frame=[wood,wood,0x64472e,ink,0x284252,0x76929f,0x3c686a][i];
  const surface=[0xf6d9a3,0xc49f86,0xaf845b,0x627bae,0xced6cd,0x95c5cb,0x96baa1][i];
  const tint=[brass,0xffab69,0xffe590,mint,0xffd38b,0x79efff,0xa4ebce][i];
  b.structures++;
  b.pave(['pavers','timber','timber','circuit','marble','slate','timber'][i],x,d,.382,w,l,4.73,surface);
  const rect=(X,D,y,W,L,H,m,kind='furniture')=>b.wall(x+X,d+D,y,W,L,H,m,kind);
  const piece=(X,D,y,W,L,H,m)=>b.box(x+X,d+D,y,W,L,H,m);
  const label=(s,X,D,y,W,H,bg=ink,fg=white)=>b.panel(s,x+X,d+D,y,W,H,bg,fg);
  const door=i===4?9:4.62;
  b.wall(x,back,.2,w,.44,h,frame,'building');
  b.box(x,d,h,w+.65,l+.72,.48,frame);
  b.solid(x,d,w+.5,l+.56,.5,h,'roof');
  b.box(x,d,h-.042,w-.35,l-.42,.058,surface);
  for(const s of [-1,1]){
    b.wall(x+(w+door)*s/4,front,.2,(w-door)/2,.49,h,frame,'building');
    const length=(w-door)*.5;
    const u=x+s*(door*.5+length*.5);
    b.box(u,front-.287,.64,length-.34,.095,h*.52,i===0?0x627977:0x406379);
    for(let k=0;k<5;k++)b.trim(u-length*.36+k*.18*length,front-.355,.74,.068,.067,h*.476,shadeFor(i));
    b.box(u,front-.34,1.25,length-.32,.11,.079,tint);
    b.box(u,front-.32,h-.89,length-.35,.11,.15,tint);
    if(open) {
      b.wall(x+w*.5*s,d,.18,.42,l,1.1,frame);
      for(let j=-2;j<=2;j++) {
        const v=d+j*l*.2;
        b.wall(x+s*w*.5,v,1.28,.32,.32,h-1.28,frame);
      }
      b.box(x+s*w*.5,d,h-.82,.41,l,.8,frame);
    } else {
      b.wall(x+w*.5*s,d,.19,.45,l,h,frame,'building');
      b.box(x+s*(w*.5-.26),d,.44,.085,l-.61,h-1,surface);
    }
    const u2=x+s*door*.51;
    b.box(u2,front-.42,.26,.16,.24,h-.18,tint);
    b.box(x+s*w*.26,d,h-.24,.21,l*.68,.14,tint);
    b.light(x+s*w*.26,d,h-.4,4.9,tint);
    b.light(x+s*2.6,front-.79,h-.82,5.62,tint);
  }
  b.box(x,front,h-1.02,door+.4,.61,1.1,frame);
  b.panel(name,x,front-.62,h-.29,Math.min(w-.36,14.2),1.63,c,white);
  b.box(x,front-.75,h+.72,w+1.14,1.67,.216,tint);
  // A gold label on the back wall is visible from the street.
  label('0'+(i+1)+'    '+name,0,l*.5-.47,i===6?h-.71:h*.68,Math.min(9,w*.66),i===6?1.06:1.25,c,tint);
  if(i===0){
    b.facade('balcony',x,d,h+.46,w,l,16.4,7,6,0xf4c997);
    b.solid(x,d,w,l,16.4,h+.46);
    b.post(x+3,d+1,h+16.93,1.2,2.61,0x8db7be,9);
    // Kitchen, food display, red stools and a hand-written price board.
    rect(0,3.42,.33,10,1.45,1.12,teal);
    piece(0,3.42,1.46,10.31,1.65,.094,0xeae2cc);
    for(let s of [-1,1]){
      for(let j=0;j<2;j++){
        const X=s*4.65,D=-3.77+3.39*j;
        rect(X,D,.4,1.79,1.41,.73,0x8b674a);
        piece(X,D,1.13,2,1.54,.13,0xffe29e);
        for(let side of [-1,1]){
          b.post(x+X+side*1.4,d+D,.39,.393,.61,red,8);
          b.post(x+X+side*.52,d+D,1.26,.19,.184,white,9,.32);
        }
        b.post(x+X,d+D,1.26,.067,.33,red,7);
      }
      b.post(x+s*4.1,d-6.89,2.78,.42,1.29,red,10);
      b.light(x+s*4.1,d-7.3,3.12,3.6,0xff7748);
    }
    for(let j=-4;j<=4;j++){
      b.post(x+j,d+3.39,1.57,.371,.42,steel,10);
      b.post(x+j,d+3.39,1.99,.33,.064,b.pick([rose,white,0xbf864a,0x542e2d]),10);
    }
    label('绿豆沙　·　双皮奶　·　芝麻糊',0,6.55,2.05,9.5,.68,0x722f28,white);
    b.sign('现金也收',x,d+2.66,1.02,2.99,.58,white,red);
  }else if(i===1||i===6) {
    // The second flat is mounted on its ceiling, including the bed and chair.
    const place=(X,D,Y,W,L,H,col)=>{
      const y=i===1?h-.08-Y-H:.37+Y;
      rect(X,D,y,W,L,H,col);
    };
    place(-4,1,0,4,5,.86,wood);place(-4,1,.86,3.8,4.85,.48,0xf5e5c6);
    place(-4,.34,1.34,3.77,3.5,.12,i===1?red:teal);
    place(-4,2.8,1.35,2.68,.86,.17,white);
    place(4.66,2,0,1.8,4.7,2.87,0x976c45);
    for(let n=-1;n<=1;n++)place(3.72,2+n*1.4,.1,.17,1.36,2.65,n?0x855335:0x689a9f);
    place(4.6,-3.8,.97,3,2,.17,white);
    for(const q of [-1,1])for(const k of [-1,1])place(4.6+q*1.32,-3.8+k*.81,0,.14,.14,1.07,wood);
    place(4.58,-4,1.15,1.31,.44,1,navy);
    place(4.58,-4.23,1.22,1.21,.046,.81,tint);
    for(const k of [-1,1]){
      place(3.9+k*.48,-2.3,0,.096,1.16,.96,wood);
      place(3.9,-2.3,.79,.95,1.03,.12,wood);
    }
    // A wall hung from the slab in the apartment, a porthole in the flat.
    for(let j=-6;j<=6;j++)piece(j*1.13,l*.5-.32,1.12,.035,.03,h-1.15,i===1?0x9a603f:teal);
    if(i===1){
      for(let k=-1;k<=1;k+=2) {
        place(k*1.45,3.85,.62,.12,1.69,.18,wood);
        place(k*1.45,3.85,0,.14,.14,.71,wood);
        place(k*1.45,3.85,1.08,.53,.82,.58,teal);
      }
      // A ceiling reading nook with an upside-down table and chairs.
      place(0,3.85,.74,3.62,1.82,.18,0xbe7348);
      place(0,3.58,1.08,1.33,.18,.81,navy);
      place(0,3.46,1.12,1.18,.054,.72,0x74aeae);
      for(let k=0;k<6;k++)place(-1.25+.54*k,4.21,1,.32,.42,.12,k%2?white:brass);
      for(let n=0;n<2;n++) {
        const X=-3.86+n*7.72;
        piece(X,4.96,.32,.084,.084,2.77,0x7b4527);
        b.post(x+X,d+4.96,2.94,.72,.86,brass,9,1.04);
        b.light(x+X,d+4.82,3.06,3,brass);
      }
      label('一房一厅　朝地心',0,4.6,1.83,5.06,.84,c,white);
    }
    if(i===6){
      const radial=(a,r,y)=>[x+r*cos(a),back-.48-y,2.51+1.39*r*sin(a)];
      for(let j=0;j<32;j++){
        const a=j*TAU/32,v=(j+1)*TAU/32;
        b.tri(radial(a,1.18,0),radial(v,1.18,0),radial(0,0,0),j%2?0x76cecb:0x59babd);
        b.bar(radial(a,1.27,.076),radial(v,1.27,.076),.094,brass,5);
      }
      label('一线海景　已交付',0,l/2-1.26,1.02,4.88,.57,c,white);
      for(const side of [-1,1]){
        for(let j=0;j<7;j++)b.bar([x+2.44*side,d+4,.38],[x+side*(2.2+.49*cos(j)),d+4+.32*sin(j),1.2+.235*j],.082,j%2?0xff7095:0xabefce,4);
      }
      for(let n=0;n<4;n++){
        const X=x+6.5+n*.36;
        b.post(X,d-1,.32,.15,2.1+.66*n,0x509877,6);
      }
      b.animated.push({kind:'home',x,d,y:3});
    }
  }else if(i===2){
    const colors=[rose,teal,brass,0xe7c995,0x656c92,0xd6c390];
    for(const s of [-1,1]){
      const X=s*6.42;
      rect(X,4.49,.38,4.33,1.26,3.39,wood);
      for(let k=0;k<5;k++){
        piece(X,3.72,.53+k*.66,4.61,.44,.103,0x674937);
        for(let j=0;j<21;j++){
          b.trim(x+X-2+j*.196,d+3.7,.643+k*.66,.161,.237,b.range(.3,.54),b.pick(colors));
        }
      }
      rect(s*4.6,-2.84,.33,2.61,3.2,1.08,wood);
      piece(s*4.6,-2.84,1.415,2.91,3.31,.12,0xd2a865);
      b.post(x+4.6*s,d-2.84,1.53,.039,.62,steel);
      b.post(x+4.6*s,d-2.84,2.15,.39,.3,brass,9,.17);
      b.light(x+4.6*s,d-2.84,2.11,3.37,brass);
    }
    for(let j=-4;j<=4;j++){
      piece(2.5*j,0,h-.49,.22,l,.41,wood);
      b.bar([x+j*2.5,front-.35,h+.66],[x+j*2.5,d,h+4.6],.23,wood,5);
    }
    rect(0,3.97,.32,4.16,1.81,1,0x805540);
    piece(0,3.7,1.36,1.54,1.12,.124,white);
    piece(0,3.7,1.49,.046,1.12,.03,0x603825);
    label('借  阅  处',0,3,1.02,2.7,.5,teal,white);
  }else if(i===3){
    // A repair bench, individual circuit boards, oscilloscopes and loose parts.
    for(let j=0;j<5;j++){
      piece(0,1+j*.29,h-.64,12,.132,.13,j%2?0xd777ec:mint);
    }
    rect(0,3.78,.27,12.4,2.51,1.05,0x2f3d68);
    piece(0,3.74,1.32,12.54,2.74,.1,steel);
    for(let j=-2;j<=2;j++){
      const X=j*2.27;
      piece(X,4.44,1.42,1.78,.89,1.38,navy);
      piece(X,3.95,1.5,1.52,.07,1.14,0x164951);
      for(let n=0;n<14;n++)piece(X-.68+n*.103,3.901,2+.301*sin(n*1.23+j),.104,.041,.061,mint);
      piece(X,3.09,1.44,1.61,.89,.069,teal);
      for(let k=0;k<6;k++){
        b.trim(x+X-.59+k*.23,d+3.09,1.52,.16,.49,.13,k%2?ink:brass);
      }
    }
    for(const s of [-1,1]){
      rect(s*6.6,-1,.34,1.94,6.34,3.11,navy);
      for(let j=0;j<7;j++)for(let k=0;k<6;k++)piece(s*5.59,-3.5+j*.82,.52+k*.43,.12,.76,.31,b.pick([brass,0x7185ec,0xe3758c]));
    }
    label('原厂配件　终身保修',0,2.45,.94,6.41,.56,ink,mint);
  }else if(i===4){
    for(let j=-3;j<=3;j++){
      const X=j*3.53;
      rect(X,5.4,.25,3.32,2.6,1.41,0x2b4957);
      piece(X,5.2,1.65,3.43,2.44,.124,0xd5c787);
      piece(X,5.39,1.8,2.12,.25,1.41,ink);
      label(['开市','双休','在岗','午休','加班','调休','收市'][j+3],X,5.165,2.55,1.89,.78,ink,j%2?mint:0xff7259);
    }
    for(const k of [-1,1]){
      for(let j=-2;j<=2;j++)b.post(x+12*k,d+j*4.17,.28,.71,h,stone,12);
      piece(k*6.3,0,h-.32,.25,20,.31,brass);
    }
    label('成 交 记 录',0,3.99,1.1,3.17,.71,0x1e3448,brass);
    label('09:30　　11:30　　13:00　　15:00',0,11.56,4.15,16,1.24,ink,mint);
  }else{
    rect(0,4,.3,6.4,4.2,1.1,pearl);
    piece(0,3.98,1.42,6.41,4.21,.11,0x356687);
    b.hoop(x,d+4,1.57,1.91,1.75,.065,mint,24);
    for(const k of [-1,1]){
      rect(k*7.61,.4,.33,2.17,11.42,4.25,navy);
      for(let j=0;j<10;j++){
        piece(k*6.45,.4,.61+j*.37,.14,11.1,.15,k>0?mint:0x68b8f4);
      }
      b.post(x+4.82*k,d+4,.33,.66,1.83,steel);
      b.bar([x+4.82*k,d+4,2.16],[x+4.12*k,d+4,4.15],.31,brass);
      b.bar([x+4.12*k,d+4,4.15],[x+2*k,d+4,3.55],.24,brass);
      b.post(x+2*k,d+4,2.87,.19,.71,ink);
    }
    b.animated.push({kind:'test',x,d:d+4,y:2.23});
    label('试 飞 平 台',0,1.82,1.05,3.3,.58,navy,mint);
  }
}
const pearl=0xdfeded;
const shadeFor=i=>[white,wood,wood,mint,brass,steel,teal][i];
