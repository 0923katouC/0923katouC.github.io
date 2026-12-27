import * as T from '../rooftop-reunion/vendor/three.module.min.js';
import {district} from './route.mjs?v=6';
import {stationFloor} from './explore.mjs?v=6';

// The trail follows the sloping entrance to each platform. Wall depth is
// tested as usual, so markers around a corner do not shine through buildings.
export function waymarks(scene){
  const vertices=new T.BufferAttribute(new Float32Array(20*12*3),3).setUsage(T.DynamicDrawUsage);
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',vertices);
  const mesh=new T.Mesh(geometry,new T.MeshBasicMaterial({
    color:0xffd274,side:T.DoubleSide,transparent:true,opacity:.92,depthWrite:false
  }));
  mesh.frustumCulled=false;scene.add(mesh);
  return st=>{
    const path=st?.path;
    mesh.visible=!!path&&path.length>1;
    if(!mesh.visible)return;
    let n=0,travelled=0;
    const put=(x,d)=>{
      const p=district(st.i,x,(stationFloor(st.i,x,d)??.39)+.049,d);
      vertices.setXYZ(n++,...p);
    };
    for(let j=path.length-1;j>0;j--){
      const a=path[j],b=path[j-1];
      const l=Math.hypot(a.x-b.x,a.d-b.d);
      if(l<.05)continue;
      const dx=(a.x-b.x)/l,dd=(a.d-b.d)/l;
      for(let s=1.6-travelled%3.75;s<l&&n<vertices.count;s+=3.75){
        if(s<.35)continue;
        const x=a.x-s*dx,d=a.d-s*dd,r=Math.hypot(st.x-x,st.d-d);
        if(r>44||r<1.2)continue;
        const v=(f,q)=>put(x+f*dx+q*dd,d+f*dd-q*dx);
        for(const k of [-1,1]){
          v(.53,0);v(.18,0);v(-.47,.56*k);
          v(.53,0);v(-.47,.56*k);v(-.12,.56*k);
        }
      }
      travelled+=l;
    }
    vertices.needsUpdate=true;
    geometry.setDrawRange(0,n);
  };
}
