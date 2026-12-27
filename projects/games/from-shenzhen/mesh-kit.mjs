import {City} from './model.mjs?v=6';
import {halfWidth,farLimit,platformY,roadRadius} from './route.mjs?v=6';
import {layers,themes} from './guide.mjs?v=6';

export const {sin,cos,PI,abs,min,max,hypot}=Math;
export const TAU=PI*2;
export const ink=0x152b3d, white=0xfff4d9, brass=0xfdb955, mint=0x53f9dc,
  red=0xdd493e, steel=0x657989, leaf=0x428461, teal=0x167f82;
export const point3=([x,d,y])=>[x,y,-d];
export const shade=(c,f)=>min(255,(c>>16)*f)<<16|min(255,((c>>8)&255)*f)<<8|min(255,(c&255)*f);
const pairs=[[0,1,2],[2,3,0]];

// District coordinates use metres: x along the street, d away from the pit,
// y above the platform datum. The renderer only rotates and translates them.
// Building footprints, navigation and the minimap share the same builder.
export class Quarter {
  constructor(i){
    this.i=i;
    this.color=themes[i].color;
    this.mesh=new City(i);
    this.boxes=[];
    this.details=new Map();
    this.tiles=new Map();
    this.signs=[];
    this.solids=[];
    this.surfaces=[];
    this.streets=[];
    this.animated=[];
    this.water=[];
    this.lifts=[];
    this.structures=0;
  }
  rand(){return this.mesh.rand()}
  pick(options){return this.mesh.pick(options)}
  range(a,b){return a+(b-a)*this.rand()}
  solid(x,d,w,l,h,base=0,kind='building'){
    this.solids.push({x,d,w,l,lo:base,hi:base+h,kind});
  }
  round(x,d,r,h,base=0,kind='tree'){
    this.solids.push({x,d,w:2*r,l:2*r,r,lo:base,hi:base+h,kind});
  }
  // Instances keep railings, window ledges and small equipment inexpensive.
  box(x,d,y,w,l,h,c,a=0,near=false) {
    let items=this.boxes;
    if(near){
      const tile=(Math.floor(x/76)+8)*100+Math.floor(d/76);
      if(!this.details.has(tile))this.details.set(tile,[]);
      items=this.details.get(tile);
    }
    items.push(x,y+h*.5,-d,w,h,l,a,c);
  }
  trim(...args){
    const [x,d,y,w,l,h,c,a=0]=args; this.box(x,d,y,w,l,h,c,a,true);
  }
  wall(x,d,y,w,l,h,c,kind='building'){
    this.box(x,d,y,w,l,h,c);this.solid(x,d,w,l,h,y,kind);
  }
  post(x,d,y,r,h,c,n=9,top=r,rz=r){
    this.mesh.cylinder(x,y,-d,r,h,c,n,top,rz);
    if(y<=1.71&&y+h>.96&&r>.166&&r<16)this.round(x,d,r,h,y,'post');
  }
  bar(p,q,r,c,n=5){
    this.mesh.rod(point3(p),point3(q),r,c,n);
  }
  wire(p,q,sag,r,c,n=8){
    let a=p;
    for(let k=1;k<=n;k++){
      const t=k/n;
      const b=p.map((v,j)=>v+(q[j]-v)*t-(j===2?4*sag*t*(1-t):0));
      this.bar(a,b,r,c,3);a=b;
    }
  }
  hoop(x,d,y,w,l,r,c,n=32){this.mesh.ring(x,y,-d,w,l,r,c,n)}
  light(x,d,y,s,c){this.mesh.glow(x,y,-d,s,c)}
  tri(a,b,c,col){this.mesh.tri(point3(a),point3(b),point3(c),col)}
  quad(a,b,c,d,col){this.mesh.quad(point3(a),point3(b),point3(c),point3(d),col)}
  sign(text,x,d,y,w,h,bg=ink,fg=white,rot=0){
    const corners=[[-1,1],[-1,-1],[1,-1],[1,1]].map(([a,b])=>point3([x+a*w*cos(rot)/2,d+a*w*sin(rot)/2,y+b*h/2]));
    this.signs.push({label:text,corners,bg,ink:fg,aspect:w/h});
  }
  panel(text,x,d,y,w,h,bg=ink,fg=white,rot=0,frame=ink){
    this.box(x,d,y-h*.5-.11,w+.22,.22,h+.22,frame,rot);
    this.sign(text,x+.128*sin(rot),d-.128*cos(rot),y,w,h,bg,fg,rot);
  }
  face(key,corners,u,v,tint=0xffffff,flip=false){
    if(!this.tiles.has(key))this.tiles.set(key,{position:[],uv:[],color:[]});
    const t=this.tiles.get(key);
    const coords=[[0,0],[u,0],[u,v],[0,v]];
    for(const tri of pairs)for(const j of tri){
      t.position.push(...point3(corners[j]));
      t.uv.push(coords[j][0],flip?-coords[j][1]:coords[j][1]);
      t.color.push(tint>>16,(tint>>8)&255,tint&255);
    }
  }
  pave(tile,x,d,y,w,l,size,col=0xffffff) {
    this.face(tile,[[x-w/2,d-l/2,y],[x+w/2,d-l/2,y],[x+w/2,d+l/2,y],[x-w/2,d+l/2,y]],w/size,l/size,col);
  }
  // Actual four-sided facades, with architectural modules at street scale.
  facade(key,x,d,y,w,l,h,tileW,tileH,col=0xffffff,flip=false){
    const a=x-w/2,b=x+w/2,e=d-l/2,f=d+l/2;
    const side=(x0,d0,x1,d1,dx,light)=>{
      this.face(key,[[x0,d0,y],[x1,d1,y],[x1,d1,y+h],[x0,d0,y+h]],max(1,Math.round(dx/tileW)),max(1,Math.round(h/tileH)),shade(col,light),flip);
    };
    side(a,e,b,e,w,1);side(b,e,b,f,l,.88);
    side(b,f,a,f,w,.89);side(a,f,a,e,l,.96);
    this.box(x,d,y+h-.12,w+.08,l+.08,.15,shade(col,.73));
    if(y>.55)this.box(x,d,y-.07,w,l,.1,shade(col,.49));
  }
  // A floor can be passed under. Ramps and platforms register the same corners
  // for drawing and collision, including a preferred direction for the slope.
  path(x,d,w,l,low,high,axis='d',col=0xb2c2c6,rails=false){
    const y=(a,b)=>low+((axis==='x'?a:b)+1)*.5*(high-low);
    const p=(a,b,z=0)=>[x+w*.5*a,d+l*.5*b,y(a,b)+z];
    this.surfaces.push({x,d,w,l,low,high,axis});
    this.quad(p(-1,-1),p(1,-1),p(1,1),p(-1,1),col);
    this.quad(p(-1,-1,-.24),p(1,-1,-.24),p(1,1,-.24),p(-1,1,-.24),shade(col,.57));
    for(const k of [-1,1]){
      const q=(t,z)=>axis==='x'?p(t,k,z):p(k,t,z);
      this.quad(q(-1,0),q(1,0),q(1,-.24),q(-1,-.24),shade(col,.69));
      if(rails){
        const n=Math.ceil((axis==='x'?w:l)/3);
        for(let j=0;j<=n;j++){
          const t=j/n*2-1;this.bar(q(t,0),q(t,1.1),.054,steel,4);
        }
        this.bar(q(-1,1.1),q(1,1.1),.07,white);
        this.bar(q(-1,.57),q(1,.57),.038,this.color);
        // Resist lateral movement at handrail height only. A full-height
        // box reaching the foot of the ramp would seal the street beneath.
        const pieces=low===high?1:Math.ceil(abs(high-low)/.18);
        for(let j=0;j<pieces;j++){
          const center=q(2*(j+.5)/pieces-1,0),dy=abs(high-low)/pieces;
          this.solid(center[0],center[1],axis==='x'?w/pieces:.12,axis==='x'?.12:l/pieces,
            dy+1.22,center[2]-.1-dy/2,'rail');
        }
      }
    }
  }
  surface(x,d,w,l,y){this.surfaces.push({x,d,w,l,low:y,high:y,axis:'d'})}
  road(x,d,w,l,c=0x536270){
    const vertical=w<l, width=vertical?w:l, length=vertical?l:w;
    this.streets.push({x,d,w,l});
    const along=(p,v,y,a,b,h,col)=>this.box(x+(vertical?v:p),d+(vertical?p:v),y,vertical?b:a,vertical?a:b,h,col);
    along(0,0,.16,length,width,.063,c);
    for(const k of [-1,1])along(0,k*(width*.5-.24),.228,length,.13,.019,0xf4ddaa);
    for(let a=-length/2+3;a<length/2;a+=6)along(a,0,.232,2.9,.11,.021,ivory);
  }
  finish(){
    // Keep the collision envelope of low fixtures even when their trim is
    // culled at a distance. Only parts intersecting the body need this pass.
    for(const batch of [this.boxes,...this.details.values()]){
      for(let k=0;k<batch.length;k+=8) {
        const [x,mid,z,w,h,l,a]=batch.slice(k,k+7),y=mid-h/2;
        if(y>=1.91||y+h<.91||w*l<.15||w>64||l>64||(-z<36&&abs(x)<4.4))continue;
        const u=abs(cos(a)),v=abs(sin(a));
        this.solid(x,-z,w*u+l*v,l*u+w*v,h,y,'fixture');
      }
    }
    const data=this.mesh.finish();
    const tiles=[];
    for(const [key,t] of this.tiles)tiles.push({key,positions:new Float32Array(t.position),uv:new Float32Array(t.uv),colors:new Uint8Array(t.color)});
    return {i:this.i,kind:'district',name:layers[this.i].name,...data,signs:this.signs,
      boxes:new Float32Array(this.boxes),details:[...this.details.values()].map(v=>new Float32Array(v)),tiles,
      solids:this.solids,surfaces:this.surfaces,streets:this.streets,
      animated:this.animated,water:this.water,lifts:this.lifts,structures:this.structures};
  }
}
const ivory=0xfff3ca;

// Accessible, shallow approach on the street side of the two tracks. A person
// walking straight through the central gate reaches the actual train doors.
export function concourse(b){
  const {i}=b,c=b.color,R=roadRadius(i),h=platformY;
  const edge=(x,r)=>Math.sqrt((R+r)**2-x*x)-R;
  for(let j=-8;j<8;j++){
    const x=j*4,a=x+4;
    const p=(s,r,y)=>[s,edge(s,r),y];
    const span=(r,l,y)=>b.quad(p(x,r,y),p(a,r,y),p(a,l,y),p(x,l,y),y<h?steel:0x92afb4);
    span(-12.36,-7.41,h);span(-12.36,-7.41,h-.5);
    for(const d of [-12.36,-7.41]){
      b.quad(p(x,d,h),p(a,d,h),p(a,d,h-.5),p(x,d,h-.5),0x6b8590);
    }
    b.quad(p(x,-12.23,h+.014),p(a,-12.23,h+.014),p(a,-11.71,h+.014),p(x,-11.71,h+.014),brass);
    if(abs(x)>4) {
      b.bar(p(x,-7.62,h),p(x,-7.62,h+3.82),.14,0x4a6872);
      b.bar(p(x,-7.62,h+1.12),p(a,-7.62,h+1.12),.061,white);
    }
    const roof=11.22;
    b.quad(p(x,-12.8,roof),p(a,-12.8,roof),p(a,-6.6,roof+.66),p(x,-6.6,roof+.66),0x5a8591);
    b.bar(p(x,-12.8,roof),p(x,-6.6,roof+.66),.13,steel);
    b.bar(p(x,-11,roof-.21),p(a,-11,roof-.21),.077,white);
    if(j%2===0) {
      b.light(x,edge(x,-11),roof-.27,2.7,white);
      b.post(x,edge(x,-9.15),-.1,.44,h,0x687886,8);
    }
    if(abs(j)===5) {
      b.panel(layers[i].name,x,edge(x,-8.33),h+2.54,6.2,1.12,ink,c,0);
      b.box(x,edge(x,-8.62),h,3.11,.56,.45,teal);
    }
  }
  for(const k of [-1,1]){
    b.box(k*31.86,edge(32,-9.7),h,.18,4.94,1.23,steel);
    b.box(k*3.81,5,h-.55,.32,26,.69,steel);
    for(let j=-1;j<=4;j++){
      const d=j*4;
      b.post(k*3.71,d,h,.105,4.65,steel,6);
      b.box(k*3.56,d,h,.09,3.95,.9,shade(c,.53));
    }
  }
  b.path(0,4.64,7.66,26.88,h,h,'d',0xb5c1bc);
  b.path(0,27.05,7.63,18.1,h,.27,'d',0xa5a99f,true);
  for(let k=0;k<39;k++){
    const d=18.1+18*k/39,y=h-(d-18)*(h-.27)/18.1;
    b.box(0,d,y-.013,7.56,.068,.044,0x5f707a);
  }
  b.box(0,4.8,h+4.65,8.4,25.8,.32,0x3c6972);
  for(const k of [-1,1])b.box(1.98*k,4.8,h+4.59,.13,25,.09,white);
  for(const k of [-1,1]){
    const base=[k*3.71,18,h+4.68],tip=[k*3.71,36,.27+4.68];
    b.bar(base,tip,.135,steel);
    for(let n=0;n<=3;n++){
      const d=18+6*n,y=h-6*n*(h-.27)/18.1;
      b.post(k*3.71,d,y,.129,4.8,steel,6);
    }
    b.bar([k*2,18,h+4.44],[k*2,36,4.7],.069,white);
  }
  b.quad([-4.1,18,h+4.72],[4.1,18,h+4.72],[4.1,36,4.98],[-4.1,36,4.98],0x3c6972);
  b.wall(-5,40,0,.68,8.6,5.84,ink,'station');
  b.wall(5,40,0,.68,8.6,5.84,ink,'station');
  b.box(0,40,5.67,11.43,9.4,.53,0x41727e);
  b.box(0,40,6.2,11.7,9.65,.11,c);
  for(const x of [-3.4,-1,1,3.4]){
    b.wall(x,39.5,.2,.44,1.67,1.13,steel,'gate');
    b.box(x,39.5,1.32,.45,1.63,.12,ink);
    b.box(x,40.1,1.44,.32,.32,.02,mint);
    b.box(x,40.36,.75,.27,.03,.28,mint);
  }
  for(const k of [-1,1]){
    b.box(k*3.22,40,5.59,.18,7.93,.09,white);
    b.box(k*4.54,42.6,.21,.36,.48,3.65,c);
    b.box(k*1.3,39.5,.274,.087,9,.019,brass);
  }
  const name='深环线   '+layers[i].name+'站';
  b.panel(name,0,44.94,4.24,10.55,1.81,0x055554,white,PI);
  b.panel('出站   '+themes[i].name+'   ↑',0,36.4,3.59,8.43,1.12,ink,brass);
  b.panel('站台   ↑     PLATFORM',0,17.6,h+3.16,6.45,.81,ink,c,PI);
  b.panel('01  站台    乘车处',0,-6.68,h+3.24,7.18,.88,ink,white,PI);
  b.panel('出站    EXIT  ↑',0,-1.65,h+3.33,5.8,.87,ink,brass);
  b.panel('0'+(i+1)+'   '+layers[i].name,0,-12.58,13.31,26.6,4.16,ink,c);
  b.panel('P    自驾停车位',12,16.91,3.15,5.47,1.18,blue,white,PI);
  b.post(15,16.9,0,.091,3.72,steel,6);
  b.box(12,16.91,3.79,6.23,.16,.18,brass);
  b.light(12,16.76,3.7,5,brass);
  for(const k of [-1,1]){
    const tx=k*25;
    b.post(tx,18,0,.19,6.41,steel);
    b.panel('0'+(i+1)+'  '+themes[i].name,tx,18,5.75,11.44,1.89,ink,c);
  }
}
const blue=0x216d8b;
