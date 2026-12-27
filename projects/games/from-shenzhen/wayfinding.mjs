import {halfWidth,farLimit} from './route.mjs?v=4';
import {stationFloor} from './explore.mjs?v=4';
const {floor,round,abs,min,max,hypot}=Math;

// A walking survey uses the same 35 cm clearance as the player. The grid
// supplies directions, never constrains the position of the free camera.
export class Footpaths {
  constructor(area,step=2){
    this.area=area;
    this.step=step;this.left=-halfWidth;this.top=-16;
    const width=floor(halfWidth*2/step)+1,height=floor((farLimit+16)/step)+1;
    this.width=width;this.height=height;
    this.walkable=new Uint8Array(width*height);
    this.prev=new Int32Array(width*height);
    this.queue=new Int32Array(width*height);
    for(let v=0;v<height;v++)for(let u=0;u<width;u++){
      const x=u*step+this.left,d=v*step+this.top;
      if(area.canStand(x,d,stationFloor(area.i,x,d)??.27))this.walkable[v*width+u]=1;
    }
  }
  xy(k){return {x:(k%this.width)*this.step+this.left,d:floor(k/this.width)*this.step+this.top}}
  nearest(x,d,linked=false) {
    const u=round((x-this.left)/this.step),v=round((d-this.top)/this.step);
    let best=Infinity,at=-1;
    for(let r=0;r<24/this.step;r++) {
      for(let i=max(u-r,0);i<=min(u+r,this.width-1);i++)
        for(let j=max(0,v-r);j<=min(this.height-1,v+r);j++){
          if(abs(i-u)<r&&abs(j-v)<r)continue;
          const k=i+j*this.width;
          if(this.walkable[k]&&(!linked||this.prev[k]!==-1)){
            const q=this.xy(k);
            const dist=hypot(x-q.x,d-q.d);
            if(dist<best){best=dist;at=k}
          }
        }
      if(at!==-1&&best<this.step*(r+.5))break;
    }
    return at;
  }
  flood(x,d) {
    const {width,walkable,prev,queue,step}=this;
    const start=this.nearest(x,d);
    const offsets=[1,-1,width,-width];
    prev.fill(-1);
    if(start<0)return 0;
    let begin=0,end=1;
    queue[0]=start;prev[start]=start;
    while(begin<end){
      const q=queue[begin++];
      for(const offset of offsets){
        const z=q+offset;
        if(!walkable[z]||prev[z]!==-1)continue;
        if(step>1) {
          const x=(((q%width)+(z%width))/2)*step+this.left;
          const d=(floor(q/width)+floor(z/width))*.5*step+this.top;
          if(!this.area.canStand(x,d,stationFloor(this.area.i,x,d)??.27))continue;
        }
        prev[z]=q;queue[end++]=z;
      }
    }
    return end;
  }
  path(x,d,tx,td) {
    if(tx!==this.tx||td!==this.td){
      if(!this.flood(tx,td))return [];
      this.tx=tx;this.td=td;
    }
    let i=this.nearest(x,d,true);
    const pts=[];
    if(i===-1)return pts;
    let last=0;
    for(let j=0;j<this.walkable.length;j++){
      const k=this.prev[i];
      if(last!==k-i||k===i)pts.push(this.xy(i));
      if(k===i)break;
      last=k-i;i=k;
    }
    // Remove unnecessary corners, but never steer through a wall.
    const clear=(p,q)=>{
      const n=Math.ceil(hypot(q.x-p.x,q.d-p.d)*2.7);
      for(let j=1;j<n;j++){
        const x=p.x+(q.x-p.x)*j/n,d=p.d+(q.d-p.d)*j/n;
        if(!this.area.canStand(x,d,stationFloor(this.area.i,x,d)??.27))return false;
      }
      return true;
    };
    const line=[{x,d}];
    for(let j=0;j<pts.length;){
      let far=j;
      for(let k=pts.length-1;k>j;k--){
        if(clear(line[line.length-1],pts[k])){far=k;break}
      }
      line.push(pts[far]);j=far+1;
    }
    return line;
  }
}
