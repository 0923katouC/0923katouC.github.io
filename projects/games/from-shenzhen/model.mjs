// Low-poly city pieces. One vertex-coloured mesh per district, even for the
// window panes, guardrails and trees. Distances are in local diorama units.
const {sin, cos, PI, max, min, sqrt} = Math;
const tau = PI * 2;
export const spacing = 4.75;
export const offsets = [0, -.56, .43, -.6, .35, -.32, .16];
const radii = [10.6, 9.74, 9.5, 9.08, 9.25, 8.7, 8.47];
const soil = [
  [0x79b991, 0x477d6e, 0x284858, 0x172e40],
  [0xc89460, 0x885447, 0x573942, 0x2d2736],
  [0x84b6c7, 0x45668c, 0x283d5a, 0x132336],
  [0x547e9b, 0x524d78, 0x292b55, 0x181739],
  [0x8d91b5, 0x4b547c, 0x343e64, 0x192139],
  [0x535fa7, 0x394177, 0x24274f, 0x121433],
  [0x208d98, 0x1b5675, 0x163451, 0x091933]
];
const cream = 0xffedd0, gold = 0xffbf58, ice = 0xc5faff, steel = 0x748998;
const lamp = 0xffeb98, red = 0xf5644b, dark = 0x172b41, aqua = 0x59fbef;
const mix = (a,b,t) => a.map((v,i)=>v+(b[i]-v)*t);
const plus = (a,b) => a.map((v,i)=>v+b[i]);
const minus = (a,b) => a.map((v,i)=>v-b[i]);
const scale = (a,s) => a.map(x=>x*s);
const norm = a => scale(a,1/Math.hypot(...a));
const cross = (a,b) => [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const perim = (x,y,z,w,d,n,phase=0) => Array.from({ length:n },(_,i)=>[x+w*cos(i*tau/n+phase),y,z+d*sin(i*tau/n+phase)]);
const shifted = ([x,y,z],dx,dy,dz) => [x+dx,y+dy,z+dz];
const choose = (a,t) => a[Math.floor(t*a.length)];
const tint = (color,k) => (min(255,(color>>16)*k)<<16) |
  (min(255,((color>>8)&255)*k)<<8) | min(255,(color&255)*k);
const rgb = c => [c>>16,(c>>8)&255,c&255];

class City {
  constructor(index) {
    this.index=index;
    this.r=radii[index];
    this.seed=5193+879*index;
    this.xyz=[]; this.colors=[]; this.lights=[]; this.signs=[];
  }
  rand() {
    this.seed = (Math.imul(this.seed,1664525)+1013904223)>>>0;
    return this.seed/4294967296;
  }
  pick(a) { return choose(a,this.rand()); }
  tri(a,b,c,col) {
    this.xyz.push(...a,...b,...c);
    const [r,g,blue]=rgb(col);
    this.colors.push(r,g,blue,r,g,blue,r,g,blue);
  }
  quad(a,b,c,d,col) { this.tri(a,b,c,col); this.tri(a,c,d,col); }
  box(x,y,z,w,h,d,c,rot=0) {
    const u=w*.5*cos(rot),v=-w*.5*sin(rot),p=d*.5*sin(rot),q=d*.5*cos(rot);
    const a=[x-u-p,y,z-v-q], b=[x+u-p,y,z+v-q], e=[x+u+p,y,z+v+q], f=[x-u+p,y,z-v+q];
    const A=[a[0],y+h,a[2]], B=[b[0],y+h,b[2]], E=[e[0],y+h,e[2]], F=[f[0],y+h,f[2]];
    this.quad(f,e,E,F,c); this.quad(e,b,B,E,tint(c,.69));
    this.quad(b,a,A,B,tint(c,.79)); this.quad(a,f,F,A,tint(c,.91));
    this.quad(A,B,E,F,tint(c,1.22)); this.quad(a,b,e,f,tint(c,.48));
  }
  join(a,b,col,variation=0) {
    for(let i=0;i<a.length;i++){
      const j=(i+1)%a.length;
      const k=.88-.22*cos((i+.5)*tau/a.length)+(variation?(this.rand()-.5)*variation:0);
      this.tri(a[i],b[i],b[j],tint(col,k));
      this.tri(a[i],a[j],b[j],tint(col,variation?k+variation*(this.rand()-.5):k));
    }
  }
  disc(ring,center,col) {
    for(let i=0;i<ring.length;i++) this.tri(center,ring[i],ring[(i+1)%ring.length],col);
  }
  cylinder(x,y,z,r,h,c,n=12,top=r,rz=r,phase=0) {
    const a=perim(x,y,z,r,rz,n,phase), b=perim(x,y+h,z,top,top*rz/r,n,phase);
    this.join(a,b,c);
    this.disc(b,[x,y+h,z],tint(c,1.16));
  }
  rod(a,b,r,c,n=5) {
    const v=norm(minus(b,a)), u=scale(norm(cross(v,Math.abs(v[1])>.95?[1,0,0]:[0,1,0])),r);
    const w=cross(v,u);
    const ring=Array.from({length:n},(_,i)=>plus(scale(u,cos(tau*i/n)),scale(w,sin(tau*i/n))));
    this.join(ring.map(p=>plus(a,p)),ring.map(p=>plus(b,p)),c);
  }
  path(pts,r,c,n=4) {
    for(let i=1;i<pts.length;i++) this.rod(pts[i-1],pts[i],r,c,n);
  }
  ring(x,y,z,r,d,t,c,n=32) {
    const a=perim(x,y,z,r,d,n);
    this.path([...a,a[0]],t,c);
  }
  glow(x,y,z,size,col=lamp) { this.lights.push([x,y,z,size,...rgb(col)]); }
  sign(label,x,y,z,w,h,ink=cream,bg=dark) {
    this.box(x,y-h*.52,z-.04,w+.045,h*1.04,.07,bg);
    this.signs.push({label,x,y,z,w,h,ink,bg});
  }
  finish() {
    return { positions:new Float32Array(this.xyz), colors:new Uint8Array(this.colors),
      lights:this.lights, signs:this.signs };
  }
  // Angular cliffs, overhanging shelves and mineral fragments form a cutaway.
  island() {
    const [grass,cliff,rock,night]=soil[this.index], n=64,r=this.r;
    const rim=perim(0,0,0,1,1,n).map(([x,y,z])=>{
      const jitter=.975+.05*this.rand();
      return [r*Math.sign(x)*Math.abs(x)**.79*jitter,y,4.6*Math.sign(z)*Math.abs(z)**.81*jitter];
    });
    this.disc(rim,[0,0,0],grass);
    let last=rim;
    for(const [height,noise,inset,col] of [[-.12,.12,1,grass],[-.37,.25,.99,cliff],[-.76,.46,.95,rock],[-1.24,.69,.74,night],[-1.58,.55,.49,night]]){
      const ring=rim.map(([x,,z])=>[x*inset+.17*(this.rand()-.5),height-noise*this.rand(),z*inset+.1*this.rand()]);
      this.join(last,ring,col,.4);
      last=ring;
    }
    this.disc(last,[0,-2.38,0],tint(night,.82));
    for(let i=0;i<48;i++){
      const a=this.rand()*tau, d=.99+this.rand()*.16, x=cos(a)*r*d, z=sin(a)*4.55*d;
      const b=.038+this.rand()**2*.28, y=-.22-this.rand()*1.5;
      this.cylinder(x,y,z,b,b*1.22,this.pick([cliff,rock,night]),5,.58*b);
      if(i%4===0) this.glow(x,y+.1,z,.45,this.index>2?aqua:gold);
    }
    for(let i=0;i<27;i++) {
      const j=1+Math.floor(this.rand()*(n/2-2)), [x,,z]=rim[j];
      const len=.1+this.rand()**2*1.3;
      const c=this.index<2?this.pick([0x265956,0x649661,0x488972]):this.pick([0x556288,0x314161,0x246074]);
      this.tri([x-.15,.02,z],[x+.12,.03,z],[x*.99,-len,z+.17],c);
      if(i%3===0) this.rod([x,.02,z],[x+.07,-len*.8,z+.23],.017,tint(c,1.75));
    }
  }
  tree(x,z,s=1,y=0,floral=false) {
    const i=this.index, t=this.rand();
    const c=floral?this.pick([0xff8fa3,0xf97f88,0xf675aa]):this.pick(i<2?[0x39976b,0x91bf62,0x267971,0x58ac7b]:[0x29867a,0x12827d,0x366c6e,0x4fa77f]);
    this.cylinder(x,y+.012,z,.27*s,.007,i<2?0x50765c:0x1c4850,7);
    this.box(x,y,z,.06*s,.43*s,.06*s,0x604740);
    this.cylinder(x,y+.23*s,z,.2*s,(.24+t*.15)*s,c,7,.28*s);
    this.cylinder(x,y+(.47+t*.15)*s,z,.28*s,.29*s,tint(c,1.13),7,.067*s);
  }
  grove(x,z,rx,rz,count,s=1) {
    for(let j=0;j<count;j++){
      const a=this.rand()*tau,d=sqrt(this.rand());
      this.tree(x+rx*d*cos(a),z+rz*d*sin(a),s*(.44+this.rand()*.7),.02,j%9===0);
    }
  }
  hill(x,z,w,h,d,c) {
    const n=13;
    let prev=perim(x,0,z,w,d,n);
    for (let i=1;i<=3;i++){
      const next=perim(x+w*.1*i,h*i*.31,z-.12*i,w*(1-i*.28),d*(1-i*.29),n,.13*i).map(([x,y,z])=>[x,y+h*(this.rand()-.5)*.23,z]);
      this.join(prev,next,tint(c,1+i*.068),.35); prev=next;
    }
    this.disc(prev,[x+w*.31,h,z],tint(c,1.2));
  }
  street(x,z,w,d,n=8,vertical=false,y=.016) {
    const road=this.index<2?0x455868:0x303653, across=vertical?d:w;
    const at=(dx,dy,dz,l,h,b,col)=>vertical?this.box(x+dz,y+dy,z+dx,b,h,l,col):this.box(x+dx,y+dy,z+dz,l,h,b,col);
    at(0,0,0,w,.04,d,road);
    for(const k of [-1,1]) at(0,.041,k*(d/2-.035),w,.015,.038,0xc1c3b4);
    for(let j=-w*.49;j<w*.49;j+=.4) at(j,.043,0,.17,.009,.026,cream);
    for(let j=0;j<n;j++){
      const dir=j%2?1:-1, dx=w*((j+.23+this.rand()*.5)/n-.5), dz=d*.225*dir;
      const body=this.pick([cream,0x48b7bc,red,0xa9d1d0,0x7c8cad,0xffad55,0x54c499]);
      const length=min(.33,across*.49,w/n*.78);
      at(dx,.067,dz,length,.09,.146,body);
      at(dx,.154,dz,length*.6,.055,.127,0x263d54);
      at(dx,.206,dz,length*.48,.016,.115,body);
      at(dx+dir*length*.5,.1,dz,.018,.034,.12,lamp);
      if(j%2===0)this.glow(x+(vertical?dz:dx),y+.14,z+(vertical?dx:dz),.57,j%4?red:lamp);
    }
  }
  // Panelled facades and roof plant. Styles range from old residential blocks
  // with awnings and A/C units to sports-lit glass office towers.
  building(x,z,w,h,d,c,style='office',y=.05) {
    this.box(x,y-.021,z,w+.12,.032,d+.1,0x344753);
    this.box(x,y,z,w,h,d,c);
    const home=style==='home',night=this.index>=3;
    const rows=max(2,Math.floor(h/(home?.36:.24))),cols=max(2,Math.floor(w/(home?.27:.19)));
    const floor=(h-.08)/rows;
    const bright=night?[0xffca7c,0xffedb6,0x71e6fb,0x9bdde9]:[0xffd389,0xffedcd,0xd4fbff];
    for(let j=0;j<rows;j++) {
      const py=y+(j+.25)*floor, lit=this.rand()>.72;
      for(let k=0;k<cols;k++) {
        const px=x-w*.5+(k+.5)*w/cols;
        const col=this.rand()<(lit?.82:night?.4:.23)?this.pick(bright):tint(c,home?.42:.6);
        this.box(px,py,z+d*.5,w/cols*(home?.63:.78),floor*(home?.52:.42),.022,col);
      }
      if (!home) {
        this.box(x,py,z-d*.5,w*.84,floor*.4,.016,lit?0xf4c38a:tint(c,.6));
        if (w>.63) this.box(x,py,z-d*.5-.008,.042,floor*.4,.018,c);
      }
      if(home) {
        this.box(x,py-.048,z+d*.5+.02,w+.04,.044,.14,tint(c,1.12));
        if(j%2===0)this.box(x+w*.31,py,z+d*.5+.07,.12,.107,.073,0xb5beb4);
      } else this.box(x,py,z,d*.001+w+.03,floor*.25,d-.04,lit?0x8aafbc:tint(c,.81));
      for(const dir of [-1,1]) {
        this.box(x+dir*w*.5,py,z,.016,floor*.39,d*.83,lit?this.pick(bright):tint(c,.58));
      }
    }
    this.box(x,y+h,z,w+.045,.056,d+.04,tint(c,1.15));
    this.box(x-w*.17,y+h+.045,z-.05,w*.42,.15,d*.41,home?0x9e7766:tint(c,.75));
    if(home) {
      this.cylinder(x+w*.21,y+h+.048,z+.08,.118,.25,0xade1de,8);
      this.cylinder(x+w*.21,y+h+.29,z+.08,.128,.03,steel,8);
      this.box(x,y+.32,z+d*.5+.11,w*.94,.065,.24,this.pick([red,0x258d8b,gold,0x478895]));
    } else if(h>1.9) {
      this.box(x-w*.26,y+h+.16,z,.026,.24,.026,steel);
      this.glow(x-w*.26,y+h+.4,z,.35,red);
    }
  }
  people(x,z,w,d,num,y=.06) {
    for(let i=0;i<num;i++){
      const u=x+(this.rand()-.5)*w, v=z+(this.rand()-.5)*d, h=this.rand()*.05+.12;
      this.box(u,y,v,.054,h,.05,this.pick([0xf57b57,dark,0x6ed1e4,cream,0xffac4c,0xb59edd]));
      this.box(u,y+h,v,.057,.06,.056,0x573330);
    }
  }
  viaduct(x,y,z,w,angle=0,trainColor=0x297994,count=5) {
    const turn=(dx,h,dz)=>[x+dx*cos(angle)+dz*sin(angle),y+h,z-dx*sin(angle)+dz*cos(angle)];
    const b=(dx,h,dz,l,r,d,c)=>this.box(...turn(dx,h,dz),l,r,d,c,angle);
    for(let dx=-w/2+.32;dx<w/2;dx+=1.54) b(dx,-y,0,.14,y,.36,steel);
    b(0,0,0,w,.12,.72,0x98b4c4);
    for(const dz of [-.18,.18]) b(0,.12,dz,w,.033,.044,dark);
    for(let j=0;j<count;j++){
      const dx=(j-(count-1)/2)*1.41;
      b(dx,.16,0,1.385,.42,.48,0xe0e6dd);
      b(dx,.235,0,1.39,.056,.49,trainColor);
      b(dx,.565,0,1,.065,.32,0xa1bec5);
      for(let l=-2;l<=2;l++) b(dx+l*.249,.33,0,.193,.157,.49,0x153852);
      if(j===0||j===count-1) {
        const k=j===0?-1:1;
        for(let i=0;i<6;i++) b(dx+k*(.715+.051*i),.16,0,.06,.38-.045*i,.479-.042*i,i<2?dark:cream);
        this.glow(...turn(dx+k*.97,.28,0),.78,lamp);
      }
    }
  }
}


function north(m) {
  // High-speed rail, the planted western plaza and the elevated city line.
  m.hill(-5.5,-2.39,3.3,1.96,1.36,0x3f8373);
  m.hill(4.55,-2.61,3.9,1.23,1.33,0x449378);
  m.grove(-7.7,.4,1.7,2,34,1.26); m.grove(7.42,-.15,1.74,2.16,31,1.3);
  m.cylinder(-6.24,.022,-.55,1.5,.03,0x51bac1,28,1.5,1.13);
  m.ring(-6.26,.29,-.58,1.14,.78,.105,0xffd7ae);
  for(let j=0;j<24;j++){
    const a=tau*j/24;
    m.tree(-6.26+1.14*cos(a),-.58+.78*sin(a),.33,.29,j%2===0);
  }
  for(let j=0;j<3;j++)m.building(4.34+1.1*j,-2.2,.86,1.42+m.rand()*1.24,.83,0x72a0b4);
  m.box(.46,.024,0,9.23,.095,5.4,0xcdd1bd);
  for(let j=0;j<11;j++) {
    const x=-2.03+j*.46;
    m.box(x,.12,0,.32,.018,8.36,steel);
    for(const k of [-1,1])m.box(x+.091*k,.14,0,.024,.02,8.36,0x2a4050);
    if(j%3===1) {
      m.box(x,.16,-.66,.32,.24,5.95,cream);
      m.box(x,.17,2.29,.28,.135,.36,0x486179);
    }
  }
  for(const k of [-1,1]) {
    const x=k<0?-3.39:4.59;
    m.street(x+k*.82,0,6.72,.63,7,true);
    m.cylinder(x,.12,.63,.061,1.06,0xddeae3,8);
    for(let j=0;j<11;j++) {
      const a=j*tau/11;
      m.box(x+.4*sin(a),1.21,.63+.4*cos(a),.205,.07,.47,0x395689,a);
    }
    m.cylinder(x,1.19,.63,.23,.14,gold);
    m.people(x,1.18,.81,2.65,22,.12);
  }
  m.box(.28,.16,-.34,5.62,1.25,3.85,0x528899);
  for(let j=0;j<22;j++) {
    const x=-2.46+j*.26;
    m.box(x,.18,1.595,.042,1.22,.055,ice);
    m.box(x,.24,1.635,.193,.44,.048,0x21384e);
    if(j%3===0)m.rod([x,.12,1.89],[x+.19,1.52,1.9],.052,cream);
  }
  for(let j=0;j<4;j++) {
    const z=-1.91+j*1.07;
    m.box(.28,1.41,z,6.11,.17,1.05,0xe3eef0);
    for(let k=0;k<12;k++)m.box(-2.37+.48*k,1.584,z,.42,.03,.78,0x7295ad);
    for(const k of [-1,1]) {
      const x=.28+k*3.04;
      m.rod([x-k*.52,1.49,z],[x,1.91,z],.106,cream);
    }
  }
  m.sign('深圳北站',.28,1.66,1.91,2.4,.55,0xff4638,0xf6f1dc);
  m.people(.43,2.25,5.22,.59,39,.13);
  m.viaduct(4.23,.39,.12,7.45,1.46,0x37a5ac,4);
  m.street(-4.77,3.28,4.18,.8,5); m.street(4.91,3.28,3.91,.8,5);
  for(let j=0;j<17;j++)m.tree(-5.9+j*.74,3.8-.28*Math.abs(j-8)/8,.61,.02,j%3===0);
  for(let j=0;j<4;j++)m.tree(-5.35+j*.48,2.42,.97,.04);
  m.viaduct(-.58,.22,-3.12,13.5,-.045,0x297994,6);
}
function village(m) {
  m.street(-5.78,-.23,6.27,.96,7,true);
  m.street(0,2.35,16.6,.86,17);
  m.street(0,-.34,16.42,.44,9);
  for(let i=0;i<12;i++) {
    const x=-7.29+i*1.27;
    if(i===1) continue;
    for(let j=0;j<3;j++) {
      if((i===0||i===11)&&j===0)continue;
      const z=[-2.36,-1.12,.86][j]+m.rand()*.23;
      const h=(2-j)*.48+.77+m.rand()*.99;
      m.building(x,z,.88+.29*m.rand(),h,1.02,m.pick([0xcb8f66,0xe5bf8b,0x8eb0b1,0xcb765c,0xe4ae88,0xb6af89]),'home');
    }
  }
  for(let j=0;j<8;j++){
    const x=-4.7+j*1.31,y=1.92+m.rand()*.88;
    m.path([[x,y,-.51],[x+.42,y-.235,-.03],[x+1.15,y,.57]],.014,dark);
    for(let k=0;k<4;k++)m.box(x+.21+.18*k,y-.39+.08*Math.abs(k-1.5),-.25+k*.174,.135,.19,.055,m.pick([red,ice,gold,cream,0x379395]));
  }
  ['猪脚饭','便利店','招租','肠粉','理发','快修','烧腊'].forEach((s,i)=>{
    m.sign(s,-4.77+i*1.27,.62,1.65,.98,.29,cream,[0xb23c2b,0x14847c,0xff9843][i%3]);
  });
  m.people(-.71,1.77,12,.23,29);
  m.people(-2,-.36,6,.3,13);
  m.grove(-6.1,3.1,1.2,.34,10,.82);
  m.grove(-.19,3.63,3.32,.37,19,.91);
  // Lattice replica across Shennan Road.
  const x=5.54,z=2.15;
  m.cylinder(x,.07,z,1.06,.13,0xbba478,10);
  for(const a of [-1,1])for(const b of [-1,1]){
    const foot=[x+a*.52,.13,z+b*.515], waist=[x+a*.18,1.34,z+b*.18], tip=[x+.05*a,2.56,z+.05*b];
    m.path([foot,waist,tip],.073,0xbd7440);
    for(let j=0;j<7;j++){
      const p=mix(foot,waist,j/7),q=mix(foot,waist,(j+1)/7);
      m.rod(p,[2*x-q[0],q[1],q[2]],.026,0xf3c178);
    }
  }
  for(const [y,w] of [[.91,.95],[1.47,.58],[2.42,.2]])m.box(x,y,z,w,.095,w,0xf7b054);
  m.rod([x,2.47,z],[x,2.92,z],.029,cream);
  m.glow(x,2.92,z,1.14,gold);
  m.grove(7.84,.28,.8,1.28,11,.85);
}
function interchange(m) {
  // A cut through the concourse. The spiral ribs curve from the perimeter
  // up towards the oculus and wrap around a real opening.
  m.box(0,0,0,14.2,.145,5.31,0x526579);
  m.box(0,.14,-.23,12.5,.125,4.11,0xacc2cb);
  for(let i=0;i<37;i++)m.box(-6+i*.335,.266,-.26,.015,.008,3.96,steel);
  for(let i=0;i<11;i++)m.box(0,.267,-1.97+i*.338,12.42,.012,.018,steel);
  for(const k of [-1,1]){
    m.viaduct(k*5.61,.34,0,7.13,k*1.29,k<0?0xd98638:0xc84f78,4);
    for(let j=0;j<5;j++) {
      const x=k*(3.8+.85*j);
      m.cylinder(x,.14,-1.14,.124,1.13,0x8faabc,8,.23);
      m.box(x,1.26,-1.1,.84,.18,1.21,0xd9e7e9);
      m.box(x,1.3,-.47,.82,.059,.06,j%2?lamp:aqua);
    }
    for(let j=0;j<12;j++){
      m.box(k*(2.85+j*.12),.25+j*.055,.78,.13,.082,.69,0x465d70);
    }
    for(const z of [.42,1.12])m.rod([k*2.8,.58,z],[k*4.25,1.25,z],.036,cream);
    m.people(k*2,.1,3.8,1.42,52,.29);
  }
  const rib=(t,a)=>[(.58+3.21*t)*cos(a+t*1.15),2.08-.9*t*t,-.27+(.57+1.74*t)*sin(a+t*1.15)];
  for(let i=0;i<52;i++) {
    const a=i*tau/52;
    for(let j=0;j<12;j++) {
      const t=j/12,u=(j+1)/12;
      m.quad(rib(t,a),rib(u,a),rib(u,a+.108),rib(t,a+.108),j%3===0?0xe4a462:0xffcf87);
      m.rod(rib(t,a),rib(u,a),.022,0xffedbe,4);
    }
    if(i%4===0)m.rod(rib(0,a),rib(.08,a),.046,ice);
  }
  for(let j=0;j<4;j++)m.ring(0,2.06-j*.035,-.27,.56+j*.064,.55+j*.064,.036,ice,44);
  m.glow(0,2.02,-.27,3.1,lamp);
  m.cylinder(0,.277,-.27,1.01,.044,0x378898,32);
  m.ring(0,.33,-.27,1,1,.056,ice);
  m.people(.2,1.45,6.18,.41,56,.28);
  m.viaduct(0,.12,2.65,15.4,.012,0x6a3977,7);
  m.viaduct(-.39,.14,-2.78,14.5,.043,0xefbd4a,6);
  m.sign('岗厦北',-4.38,1.27,1.24,1.45,.42,cream,0x233347);
  [2,10,11,14].forEach((l,i)=>m.sign(String(l),3.82+i*.47,1.26,1.28,.434,.412,cream,[0xcb7444,0xe54f81,0x602e60,0xcc972e][i]));
  for(let i=0;i<25;i++)m.box(-5.5+i*.46,.023,3.43,.27,.08,.38,steel);
  for(const i of [-1,1])m.box(0,.1,3.43+.113*i,11.2,.042,.044,cream);
}
function market(m) {
  m.street(0,2.96,14.34,.87,14);
  m.box(0,.014,-.5,2.13,.069,6.32,0xbd928d);
  for(let j=0;j<22;j++)m.box(0,.084,-3.5+j*.27,1.86,.015,.028,0xe2b6ac);
  for(let j=-1;j<=1;j++) {
    const z=j*1.72;
    m.tree(-.72,z,.96,.085); m.tree(.72,z,.96,.085,true);
    m.people(0,z,1.64,1.37,17,.11);
  }
  for(const k of [-1,1])for(let j=0;j<7;j++){
    const x=k*(1.44+j*.94);
    m.building(x,-2.25,.8,.74+m.rand()*1.8,.93,m.pick([0x365377,0x63649f,0x288388,0x526587]));
    if(j%2===0)m.sign(m.pick(['数码','通讯','电子','维修']),x,1.079,-1.724,.67,.27,0xfecbc3,0xb44271);
  }
  m.building(-4.61,-.23,4.15,1.84,1.91,0x4666a0);
  m.building(-1.85,.36,1.41,1.31,2.74,0x734e82);
  m.sign('华强电子世界',-4.57,1.37,.836,3.94,.48,0xffebac,0xae3654);
  m.sign('华强北',-1.9,1.14,1.86,1.32,.47,0x54fdf7,0x223377);
  m.building(4.78,-.54,3.43,1.76,1.85,0x3b547d);
  m.sign('手机电脑城',4.88,1.22,.504,2.79,.49,cream,0x097d98);
  // SEG Plaza has clipped corners, a low market podium and metallic bands.
  m.box(2.05,.018,.95,1.94,.79,2.11,0x42648d);
  m.cylinder(2.05,.77,.95,.75,2.76,0x497e9a,8,.72,.75,PI/8);
  for(let j=0;j<17;j++)m.cylinder(2.05,.91+j*.155,.95,.755,.047,[ice,0x74a6d0,0x265478][j%3],8,.756,.755,PI/8);
  m.cylinder(2.05,3.54,.95,.7,.21,0x2a4c65,8,.5);
  m.ring(2.05,3.76,.95,.5,.5,.037,aqua,12);
  m.sign('赛格广场',2.05,.55,2.063,1.83,.41,cream,0xd44446);
  for(const k of [-1,1])for(let j=0;j<6;j++){
    const x=k*(3.28+j*.66);
    m.box(x,.08,1.48,.618,.39,.78,0x333657);
    const c=m.pick([red,0xe074bf,gold,0x9eeeff,aqua]);
    m.box(x,.48,1.48,.63,.09,.8,c);
    m.box(x,.58,1.26,.58,.38,.074,tint(c,.73));
    for(let i=0;i<3;i++)m.box(x-.174+i*.18,.58,1.61,.136,.04,.24,dark);
    m.glow(x,.62,1.85,1.7,c);
  }
  for(const x of [-7.32,7.16]){
    m.building(x,.16,1.01,1.63,1.03,0x36536e);
    m.sign('LED',x,1.45,.718,.94,.34,ice,0xbe3695);
  }
  m.people(-4,.96,5,.32,28); m.people(4,.93,4,.33,19);
  for(let j=0;j<16;j++){
    const x=-5.63+j*.75;
    m.box(x,.012,3.78,.11,.043,.358,gold);
    m.glow(x,.03,3.87,.64,0xff82c6);
  }
}


function pingAn(m,x,z) {
  const profile=[[0,.93],[.62,.8],[4.36,.598],[4.96,.49],[5.65,.048]];
  const edge=(i,r)=>[[-1,-.68],[-.68,-1],[.68,-1],[1,-.68],[1,.68],[.68,1],[-.68,1],[-1,.68]][i].map(v=>v*r);
  const plumb=([y,r])=>Array.from({length:8},(_,i)=>[x+edge(i,r)[0],y,z+edge(i,r)[1]]);
  for(let k=1;k<profile.length;k++){
    const a=plumb(profile[k-1]),b=plumb(profile[k]);
    m.join(a,b,k===4?0xbeced4:0x38607d);
    for(let i=0;i<a.length;i++){
      m.rod(a[i],b[i],k===4?.023:.044,0xc5d9e7);
      if(i%2) {
        for(const f of [.25,.5,.75])m.rod(mix(a[i],a[(i+1)%8],f),mix(b[i],b[(i+1)%8],f),.012,0x97c8d7);
        if(k===2)for(let j=0;j<19;j++){
          const p=mix(a[i],b[i],j/19),q=mix(a[(i+1)%8],b[(i+1)%8],j/19);
          m.rod(p,q,.018,j%3===0?0xffdc98:0x7da7c7);
        }
      }
    }
  }
  m.glow(x,5.61,z,1.63,ice);
  m.box(x,.04,z,2.29,.31,1.98,0x739ab6);
}
function civic(m) {
  m.hill(-.45,-3.49,3,1.36,.92,0x257865);
  m.grove(2.05,-3.27,1.07,.56,12,.9);
  m.grove(-2.38,-3.06,1.32,.55,16,.96);
  m.street(0,-.37,16.7,.665,21);
  m.street(-1.95,-.76,5.28,.34,6,true);
  m.street(2.17,-.28,6.45,.45,8,true);
  m.box(.12,.02,.18,3.04,.065,4.18,0x85959b);
  for(const k of [-1,1]){
    m.box(.1+1.21*k,.095,1.07,.57,.04,1.85,0x299378);
    m.box(.1+.62*k,.098,.86,.347,.03,1.24,0x5daab8);
    for(let j=0;j<10;j++) {
      m.tree(.11+1.18*k,.16+j*.204,.37,.137);
      m.box(.1+.32*k,.11,.22+j*.196,.064,.017,.1,cream);
    }
    m.box(.12+1.52*k,.077,-1.69,1.71,.51,1.26,0x6093ad);
    for(let j=0;j<12;j++)m.box(.12+k*(.73+j*.14),.09,-1.03,.035,.48,.077,cream);
  }
  m.box(-.49,.036,-1.69,.54,1.1,.72,0xf45639);
  m.cylinder(.73,.036,-1.69,.35,1.1,0xffc341,20);
  // The dip at the ends of the great blue roof is modelled strip by strip.
  const roof=(t,z)=>[.11+t*3.16,1.04+.19*cos(PI*t*1.5)+.155*t*t,-1.66+z*(.75+.28*t*t)];
  for(let j=0;j<38;j++){
    const a=2*j/38-1,b=2*(j+1)/38-1;
    m.quad(roof(a,-1),roof(a,1),roof(b,1),roof(b,-1),j%3?0x3397c6:0x4aa3dd);
    for(const k of [-1,1])m.rod(roof(a,k),roof(b,k),.048,ice);
    m.rod(roof(a,-1),roof(a,1),.014,0x6fbdec);
  }
  for(let j=0;j<8;j++){
    const x=-1.84+j*.61;
    m.box(x,.07,3.12,.564,.41,1.31,0x6f95b1);
    const strip=Array.from({length:11},(_,i)=>[x,.51+.32*sin(i*PI/10),2.39+.146*i]);
    for(let i=0;i<10;i++){
      const a=strip[i],b=strip[i+1];
      m.quad(shifted(a,-.272,0,0),shifted(b,-.272,0,0),shifted(b,.272,0,0),shifted(a,.272,0,0),0xa2c8de);
      m.rod(shifted(a,-.282,.02,0),shifted(b,-.282,.02,0),.035,cream);
    }
    m.box(x,.14,3.795,.493,.245,.066,0xffc15f);
  }
  m.box(.3,.446,3.1,5.41,.38,.44,0x839fbe);
  m.box(.3,.824,3.1,5.49,.065,.46,0xc1edff);
  m.people(.16,1.13,1.75,1.35,31,.12);
}
function futian(m) {
  civic(m);
  // SZSE: project the cantilevered podium far outside its square shaft.
  m.building(-5.33,-.88,1.13,2.87,1.04,0x728598);
  m.box(-5.33,.68,-.88,2.46,.5,1.85,0x8c9ba8);
  for(let j=0;j<12;j++)m.box(-6.45+j*.205,.71,.058,.034,.445,.046,0xffb662);
  m.box(-5.33,1.19,-.88,2.3,.028,1.61,0x3a9278);
  for(let i=0;i<3;i++){
    m.building(-7.34+i*.99,1.13,.85,1.07+m.rand()*1.18,.76,0x466181);
    m.building(-6.18+i*1.14,-2.34,.79,1.4+m.rand()*1.01,.61,0x45697b);
  }
  pingAn(m,-3.05,1.45);
  m.building(-4.72,1.23,.83,2.21,.88,0x486e95);
  m.box(-3.94,.91,1.23,1.7,.34,.57,0x7b8fac);
  for(let i=0;i<4;i++)for(let j=0;j<3;j++){
    const x=3.19+i*1.25,z=-1.95+1.57*j;
    const h=[[2.4,3.1,1.63],[1.87,2.68,1.1],[1.95,1.48,2.52],[1.33,1.94,1.25]][i][j];
    const c=m.pick([0x425d99,0x355778,0x85869d,0x336b93]);
    m.building(x,z,.9,h,1,c);
    for(const k of [-1,1])m.box(x+k*.44,.12,z+.517,.03,h-.05,.042,j%2?0xf9a4a0:aqua);
    m.glow(x,h,z+.54,.96,j%2?0xf78997:ice);
  }
  m.street(4.59,2.31,4.21,.53,5);
  m.grove(-4.49,2.98,1.52,.31,9,.53);
  m.grove(4.15,3.11,1.53,.35,9,.72);
}
function park(m) {
  m.street(0,2.7,13.85,.91,19);
  m.street(-3.76,-.18,5.98,.55,7,true);
  m.street(.09,0,7.51,.45,9,true);
  m.street(2.53,.02,5.27,.69,8);
  m.cylinder(-5.55,.036,-.37,1.5,.05,0xcc7559,34,1.5,.93);
  m.cylinder(-5.55,.091,-.37,1.26,.01,0x3da685,34,1.26,.73);
  for(let j=0;j<3;j++)m.ring(-5.55,.104,-.37,1.31+j*.08,.77+j*.074,.012,0xffcf96);
  m.box(-5.55,.115,-.37,.021,.01,1.16,cream);
  m.ring(-5.55,.119,-.37,.23,.23,.016,cream);
  m.grove(-5.4,-1.722,1.68,.41,14,.83);
  m.grove(-5.56,1.32,1.6,.41,16,.74);
  for(let j=0;j<3;j++)m.box(-6.45+j*.8,.13,1.88,.64,.42,.49,0xcc8f69);
  // Tapered, stepped office pair with three copper-clad skybridges.
  for(const [x,z,w,h] of [[-2.94,1.42,1.13,4.16],[-1.12,.59,1.23,3.35]]) {
    m.building(x,z,w,h,1.03,0x366594);
    for(let i=0;i<=6;i++)m.box(x-w*.5+w*i/6,.21,z+.541,.027,h-.1,.03,0x8dbde1);
    for(let j=0;j<4;j++)m.box(x-w/2+.161+j*.26,h+.1,z,.17,.071,.94,0x4598bc);
  }
  for(const h of [.41,1.63,2.83]){
    m.box(-2.04,h,1.02,2.29,.43,.96,0xd57947,.38);
    for(const k of [-1,1])m.box(-2.04+k*.184,h+.09,1.02+k*.45,2.35,.22,.092,0xffb656,.38);
    m.glow(-2.02,h+.22,1.54,1.27,0xff8835);
  }
  for(let j=0;j<5;j++){
    const x=-2.53+j*1.29;
    m.building(x,-2.26,1.05,1.87+m.rand()*.82,1.06,0x395589);
    m.box(x,.85,-2.25,1.35,.14,1.31,0xd98271);
    m.box(x,1.58,-2.25,1.35,.14,1.31,0xa9bbd6);
  }
  for(let i=0;i<4;i++){
    const x=1.14+1.46*i;
    m.building(x,1.07,1.04,1.16+[.25,.52,1.25,.8][i],1.15,0x343e76);
    if(i>1)m.building(x,-1.06,1.1,2.21+m.rand()*1.03,1.09,0x53558b);
    if(i!==0)m.box(x-.7,.86,1.22,.83,.19,.49,0x8186ab);
    m.glow(x,1.37,1.76,1.31,i%2?0x86aaff:0xff687e);
  }
  m.grove(1.24,-.94,.75,.57,8,.75);
  m.grove(6.76,.06,.6,1.43,17,.85);
  m.people(.2,2.01,9.21,.28,48);
  for(let j=0;j<17;j++){
    const x=-3.6+j*.46; m.tree(x,3.45,.54);
    m.box(x+.17,.065,3.26,.09,.12,.24,j%2?gold:aqua);
    m.box(x+.17,.18,3.19,.12,.124,.115,dark);
  }
}
function bamboo(m,x,z) {
  const profile=[[0,.99],[.81,1.04],[2.35,.85],[3.7,.56],[4.14,.43],[4.59,.186],[4.76,.038]];
  const rings=profile.map(([y,r])=>perim(x,y,z,r,r,24));
  for(let j=0;j<rings.length-1;j++){
    const a=rings[j], b=rings[j+1];
    m.join(a,b,j>3?0x89def5:0x428eae);
    for(let i=0;i<24;i++) {
      m.rod(a[i],b[i],.02,i%2?0x96d5f2:ice);
      if(j===0||j>=3)m.rod(a[i],b[(i+3)%24],.02,cream);
    }
    if(j<4)for(let l=1;l<=4;l++) {
      const f=l/5;
      const y=(1-f)*profile[j][0]+f*profile[j+1][0],r=(1-f)*profile[j][1]+f*profile[j+1][1];
      m.ring(x,y,z,r,r,.014,l%2?0x286696:0xb3e3da,24);
    }
  }
  m.glow(x,4.53,z,1.55,ice);
}
function bay(m) {
  m.cylinder(-2.02,.01,-1.14,5.81,.072,0x32746f,40,5.81,2.98);
  m.cylinder(-.2,.09,.28,1.77,.021,0x217594,30,1.77,1.22);
  m.ring(-.2,.13,.28,1.81,1.26,.046,gold);
  m.path([[-1.6,.17,1.13],[-.91,.24,.53],[.27,.21,.31],[1.31,.19,.99]],.051,cream);
  m.grove(-1.34,1.36,1.09,.23,12,.51);m.grove(-1.34,-1.02,.57,.41,14,.6);
  for(let i=0;i<6;i++)m.building(-5.91+i*.96,-2.43,.78,1.16+m.rand()*1.53,.76,0x245583);
  m.building(-4.94,-.57,1.08,2.91,.84,0x296786);
  m.building(-6.23,-.39,.94,2.17,1.04,0x3e7d9f);
  bamboo(m,-3.2,-.85);
  m.grove(-4.24,.86,1.91,.37,18,.55);
  // The stadium's two diagonal families of ribs leave an elliptical opening.
  const p=(t,a)=>[1.57+(2.13-.98*t)*cos(a),.13+.96*sin(t*1.74),-2+(1.21-.64*t)*sin(a)];
  m.cylinder(1.57,.092,-2,1.46,.035,0x299185,30,1.46,.79);
  for(let i=0;i<36;i++){
    const a=i*tau/36;
    for(let j=0;j<6;j++){
      const t=j/6,u=(j+1)/6;
      m.quad(p(t,a),p(u,a),p(u,a+tau/36),p(t,a+tau/36),0x568baa);
      for(const k of [-1,1])m.rod(p(t,a+k*t*.77),p(u,a+k*u*.77),.024,ice,4);
    }
  }
  m.ring(1.57,1.08,-2,1.15,.57,.04,cream,36);
  m.glow(1.57,1.16,-2,2.63,ice);
  // Swept bridge deck, pairs of inclined pylons and radiating stays.
  const curve=t=>[6.28-5.08*t,.31+.27*sin(PI*t),-2.33+6.36*t+.77*sin(t*PI)];
  for(let i=0;i<30;i++){
    const a=curve(i/30),b=curve((i+1)/30);
    m.quad(shifted(a,-.33,0,-.28),shifted(a,.33,0,.28),shifted(b,.33,0,.28),shifted(b,-.33,0,-.28),0x315276);
    for(const k of [-1,1])m.rod(shifted(a,k*.33,0,k*.28),shifted(b,k*.33,0,k*.28),.036,0xffdd9c);
    if(i%3===0)m.cylinder(a[0],0,a[2],.1,a[1],steel,6);
  }
  for(const [t,dir] of [[.36,1],[.73,-1]]){
    const a=curve(t), peak=shifted(a,dir*.29,1.61,-dir*.32);
    m.rod(a,peak,.093,ice);
    for(let i=-5;i<=5;i++)if(i)m.rod(peak,curve(t+.038*i),.018,cream,4);
    m.glow(...peak,.93,red);
  }
  for(let j=0;j<126;j++){
    const x=(m.rand()-.5)*14.26,z=(1.19+3.23*m.rand())*sqrt(1-(x/8.24)**2);
    m.box(x,.033,z,m.rand()*.51+.034,.014,.038,m.pick([0x43b8be,0x1f758b,0x8ce6e2,0x1c7581]));
  }
  for(const [x,z] of [[-5.8,2.19],[-3.48,3.04],[-2.29,3.66],[5.84,.19]]){
    m.box(x,.049,z,.61,.11,.212,cream);
    m.tri([x-.21,.18,z],[x+.021,.82,z],[x+.021,.18,z],0xfee4bf);
    m.tri([x+.09,.2,z],[x+.09,.71,z],[x+.27,.21,z],0xff8d76);
    m.glow(x,.16,z+.1,.85,gold);
  }
}

export function buildLayer(i) {
  const city=new City(i);
  city.island();
  [north,village,interchange,market,futian,park,bay][i](city);
  streetLife(city,i);
  return city.finish();
}


function streetLife(m,i) {
  const streetlamp=(x,z,y=.04,h=.51)=>{
    m.rod([x,y,z],[x,y+h,z],.014,0x5d6d7f,4);
    m.box(x+.048,y+h,z,.139,.037,.06,0xfdf4cc);
    m.glow(x+.094,y+h,z,.58,i>2?gold:lamp);
  };
  const crossing=(x,z,d,y=.078)=>{
    for(let j=-2;j<=2;j++)m.box(x+.078*j,y,z,.044,.012,d,0xf4ebd6);
  };
  const median=(x,z,w,n)=>{
    m.box(x,.007,z,w,.072,.23,0x428175);
    for(let j=0;j<n;j++){
      const u=x-w/2+w*(j+.45)/n;
      m.tree(u,z,.36+m.rand()*.35,.08,j%6===0);
      if(j%4===0)streetlamp(u+.13,z,.08);
    }
  };
  const shelter=(x,z,w,tone=0x279b93)=>{
    m.box(x,.02,z,w,.06,.34,steel);
    m.box(x,.06,z-.14,w-.06,.32,.039,tone);
    m.box(x,.41,z,w+.07,.058,.47,ice);
    for(let j=-1;j<=1;j++){
      m.box(x+w*.462*j,.04,z+.12,.029,.41,.028,steel);
      m.box(x+w*.28*j,.155,z-.093,w*.214,.147,.03,j===0?gold:cream);
    }
  };
  const bus=(x,z,tone)=>{
    m.box(x,.086,z,.89,.277,.24,tone);
    m.box(x,.199,z,.902,.134,.251,dark);
    m.box(x,.347,z,.893,.043,.26,cream);
    for(let j=0;j<6;j++)m.box(x-.39+j*.143,.192,z,.021,.145,.257,steel);
    for(const k of [-1,1])m.box(x+k*.295,.06,z,.114,.106,.255,dark);
  };
  const quay=(x,z,l)=>{
    m.box(x,.06,z,l,.045,.33,0xc4ada6);
    for(let k=0;k<l/.19;k++)m.box(x-l*.5+.19*k,.11,z,.03,.16,.03,0xffc27d);
    m.box(x,.267,z,l,.023,.028,cream);
  };
  const towerCrane=(x,z,y)=>{
    const c=0xffae42;
    m.box(x,0,z,.107,y,.107,c);
    m.box(x+.38,y-.07,z,2.02,.09,.11,c);
    m.box(x-.46,y-.19,z,.27,.22,.23,steel);
    m.box(x,y,z,.054,.36,.04,c);
    for(const dx of [-.52,.93,1.36])m.rod([x,y+.36,z],[x+dx,y,z],.014,cream,4);
    m.box(x+.91,y-.84,z,.018,.83,.019,steel);
    m.box(x+.91,y-.85,z,.1,.095,.081,gold);
    m.glow(x,y+.36,z,.37,red);
  };
  if(i===0) {
    crossing(-4.13,3.27,.71);crossing(5.3,3.27,.71);
    shelter(-3.16,2.59,1.18);shelter(3.04,2.57,1.46);
    bus(3.17,3.06,0x21938e);
    for(const k of [-1,1]) {
      for(let j=0;j<8;j++)streetlamp(k*(2.73+j*.46),3.83-.032*j,.06,.39);
      m.grove(k*8.87,.26,.62,1.3,13,.71);
      m.people(k*3.19,2.81,1.24,.21,10,.1);
    }
    m.path([[-9,.11,1],[-7.76,.11,2.3],[-6.32,.1,2.89],[-5.83,.1,3.1]],.083,0xe1b591);
    for(let j=0;j<7;j++)m.box(-4.86,.13,-1.94+j*.28,.29,.038,.165,0xf9d8a8);
    for(const x of [-2.64,2.81]) {
      m.box(x,.021,3.28,.16,.16,.9,steel);
      m.box(x,.17,3.28,.17,.04,.78,cream);
    }
    m.sign('西广场',-3.96,.82,1.53,.77,.26,cream,0x167f8f);
    m.sign('东广场',5.62,.73,1.68,.78,.26,cream,0x167f8f);
  }
  if(i===1) {
    for(let j=0;j<8;j++){
      const x=-5.32+j*1.5;
      m.rod([x,.06,1.74],[x,1.44,1.74],.02,0x38424a);
      m.path([[x,1.42,1.74],[x+.64,1.22,1.71],[x+1.5,1.42,1.74]],.014,dark);
      m.glow(x,1.411,1.74,.66,gold);
    }
    crossing(-5.83,2.35,.77);crossing(1.24,2.35,.77);
    m.grove(-8.32,.06,.53,1.53,14,.75);
    m.grove(7.94,-.76,.62,1.04,14,.69);
    shelter(-3.02,3.17,1.41,0xb85931);
    bus(-1.66,2.56,0x27a094);
    for(const x of [-5.11,-1.64,1.4,3.65,6.31])streetlamp(x,2.93);
    for(const x of [-6.31,-5.24])m.box(x,.13,1.54,.11,1.04,.135,0xcf563c);
    m.sign('白石洲',-5.77,1.23,1.644,1.4,.36,0xffdb81,0x8d3b26);
    for(let j=0;j<3;j++)m.box(-5.77,1.42+j*.06,1.54,1.79-.2*j,.059,.28,0x4e6976);
  }
  if(i===2) {
    const shades=[0xc87035,0xe4567f,0x662364,0xd5a33c];
    for(const k of [-1,1]) {
      m.cylinder(k*8.21,.02,0,.72,.47,0x62768d,12);
      m.cylinder(k*8.21,.49,0,.63,.19,0x29334b,12);
      for(let j=0;j<4;j++) {
        const x=k*(7.71+.153*j);
        m.path([[k*(6.32+.153*j),.05,2.21],[x,.15,1.91],[x,.25,.62]],.045,shades[j]);
      }
      m.box(k*5.73,.075,2.12,1.3,.85,.16,0x426174);
      m.sign(k===-1?'11 号线':'14 号线',k*5.73,.69,2.259,1.16,.32,cream,k<0?shades[2]:shades[3]);
      for(let j=0;j<6;j++) {
        m.box(k*(3.84+j*.23),.256,1.5,.109,.27,.29,0x50707a);
        m.box(k*(3.84+j*.23),.53,1.5,.101,.043,.25,aqua);
      }
      for(let j=0;j<3;j++)m.cylinder(k*(4.71+j*.94),.044,-1.97,.34,.61,0x55788a,8,.24);
    }
    const line=[[-6.66,.09,3.24],[-5.6,.098,3.94],[5.6,.098,3.94],[6.66,.09,3.24]];
    m.path(line,.049,0x75407b);
    for(let j=0;j<4;j++) {
      const x=-3.67+2.44*j;
      m.cylinder(x,.093,3.94,.124,.075,shades[j],12);
      m.glow(x,.18,3.94,.53,ice);
    }
  }
  if(i===3) {
    for(const k of [-1,1]){
      for(let j=0;j<4;j++){
        m.tree(k*(6.65+j*.37),2.09-j*.19,.77,.024);
        streetlamp(k*(1.82+j*1.31),2.35);
      }
      m.grove(k*7.96,-.52,.39,1.4,10,.72);
      m.people(k*4.31,2.13,4.41,.3,21);
    }
    crossing(0,2.96,.81);
    for(let j=0;j<8;j++){
      const x=-5.94+j*.42;
      m.box(x,1.95,-.46,.22,.15,.31,0x637a99);
      m.box(x,2.1,-.46,.16,.02,.21,0x233763);
    }
    m.sign('配件',-6.96,.76,1.26,.66,.25,cream,0xf0724e);
    m.sign('二手',6.87,.76,1.23,.72,.27,lamp,0xb03967);
    for(let j=0;j<6;j++)m.box(-.56+.226*j,.116,1.99,.115,.128,.101,0xf7cf94);
  }
  if(i===4) {
    // The east and west service roads frame the open civic axis.
    m.street(-5.09,2.36,5.19,.52,7);
    m.street(-7.92,.06,3.48,.47,4,true);
    m.street(7.45,.22,3.72,.43,4,true);
    for(const k of [-1,1]){
      median(k*4.72,2.82,4.37,13);
      m.grove(k*7.92,.21,.48,1.41,16,.65);
      m.grove(k*3.65,-2.91,.73,.38,7,.78);
      crossing(k*2.75,2.33,.44);
      for(let j=0;j<6;j++)streetlamp(.12+k*.868,.14+j*.35,.1,.25);
      m.box(.09+k*2.58,.05,3.59,.47,.16,.61,0x8793ad);
      for(let j=0;j<5;j++)m.box(.08+k*(2.61+j*.27),.05,3.36,.061,.277,.061,0xf6b365);
    }
    // The flared shopping podium, a staggered crown and an illuminated facade.
    m.box(-3.94,.046,1.91,.91,.31,.65,0x426382);
    m.sign('购物公园',-4.03,.39,2.275,.92,.244,cream,0x426689);
    m.box(4.42,1.88,-1.94,.72,.512,.78,0x36537e);
    for(let j=0;j<5;j++)m.box(4.09+j*.17,2.26,-1.94,.031,.325+j*.071,.67,0x8fa7c3);
    m.cylinder(6.96,.05,-.96,.44,1.91,0x527496,16,.38);
    for(let j=0;j<11;j++)m.ring(6.96,.17+j*.16,-.96,.443-.005*j,.443-.005*j,.02,j%3?0x7daee3:gold,16);
    m.sign('会展中心',.32,.67,3.86,1.22,.245,cream,0x3083a2);
    m.people(.16,4.01,4.61,.22,27);
    for(let i=0;i<3;i++){
      const x=.28+i*.35,y=1.51+i*.19,z=-3.74;
      m.path([[.17,.97,-3.06],[x-.1,y-.21,z+.09],[x,y,z]],.01,cream);
      m.quad([x-.13,y,z],[x,y+.18,z],[x+.13,y,z],[x,y-.2,z],i===1?gold:red);
    }
  }
  if(i===5) {
    // University stands, glass-covered pedestrian links, lit food stalls.
    m.building(-6.82,-.79,.51,1.12,.66,0xb07663);
    m.building(-6.83,.21,.53,.79,.86,0xcc8a6f);
    m.box(-6.45,.36,1.89,2.06,.14,.55,0xca724c);
    m.sign('深圳大学',-5.71,.565,2.17,1.48,.303,cream,0x8f4430);
    median(1.22,3.85,6.01,17);
    m.grove(-7.36,.22,.63,1.4,20,.8);
    m.grove(7.36,-.22,.62,1.81,14,.75);
    towerCrane(5.7,-2.07,2.51);
    m.people(-5.66,-.32,1.76,.92,20,.14);
    m.box(.13,.67,.52,2.01,.142,.35,0xb98756);
    m.box(.13,.98,.52,2.04,.073,.38,0x98acc4);
    for(let j=0;j<9;j++)m.box(-.84+j*.236,.804,.66,.033,.19,.03,gold);
    for(let j=0;j<5;j++)m.box(-.8+j*.35,.045,-3.46,.24,.91,.31,0x424872);
    crossing(-3.79,2.68,.79);crossing(.09,2.69,.79);
    bus(2.63,2.92,0x218e9c);
    shelter(4.55,3.15,1.23,0x35789f);
    m.sign('夜宵',-1.26,.49,2.06,.61,.28,cream,0xc64b45);
    m.box(-1.26,.01,1.91,.63,.37,.36,0xcf865a);
  }
  if(i===6) {
    quay(-3.12,1.38,1.93);
    m.grove(-3.28,.91,.96,.36,12,.62);
    for(let j=0;j<32;j++){
      const t=j/32,x=6.28-5.08*t,z=-2.33+6.36*t+.77*sin(t*PI),y=.31+.27*sin(PI*t),s=j%2?1:-1;
      if(j%3===1) {
        m.box(x+.106*s,y+.015,z+.089*s,.071,.061,.153,j%2?cream:red,-.72);
        m.glow(x+.106*s,y+.088,z+.089*s,.36,j%2?red:lamp);
      }
      if(j%2===1)m.box(x,y+.014,z,.022,.012,.105,cream,-.71);
    }
    for(let j=0;j<7;j++){
      const x=-5.96+j*.93;
      for(let k=0;k<7;k++)m.box(x+m.rand()*.39,.051,1.72+(m.rand()*1.6+.23)*sqrt(1-x*x/49),.05+.12*m.rand(),.01,.044,m.pick([0x9edfcc,0xeeba81,0x74bbb9]));
    }
    m.people(-2.97,1.38,1.57,.13,11,.12);
    for(let i=0;i<5;i++){
      const p=[4.34+i*.43,1.26+i*.117,-.77+m.rand()];
      m.path([shifted(p,-.21,.066,0),p,shifted(p,.21,.116,0)],.021,cream,4);
    }
  }
}
