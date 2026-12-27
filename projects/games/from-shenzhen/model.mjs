// Low-poly city pieces. One vertex-coloured mesh per district, even for the
// window panes, guardrails and trees. Distances are in local street-block units.
const {sin, cos, PI, max, min, sqrt} = Math;
const tau = PI * 2;
const cream = 0xffedd0, gold = 0xffbf58, ice = 0xc5faff, steel = 0x748998;
const lamp = 0xffeb98, red = 0xf5644b, dark = 0x172b41, aqua = 0x59fbef;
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

export class City {
  constructor(index) {
    this.index=index;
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
}
