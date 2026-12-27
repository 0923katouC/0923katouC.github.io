import {white,brass,steel,ink,mint,teal,red,PI,TAU,abs,sin,cos} from './mesh-kit.mjs?v=6';

// Second storeys are built from the same rectangles used by the walk solver.
// The projected square is the lift cabin. The rest is an open terrace.
export const upper=[
  {name:'城中村晒台',x:6,d:111,y:39,rects:[[0,111,23,10],[-8,136,6,46],[15,157,51,10],[36,150,12,24]]},
  {name:'倒悬步廊',x:0,d:94,y:34,invert:true,rects:[[0,96,10,11],[0,141,6,88],[0,155,20,7],[0,184,18,12]]},
  {name:'榕树冠层',x:7,d:112,y:25,rects:[[6,112,12,12],[0,135,6,52],[0,161,28,10],[0,176,7,31]]},
  {name:'夜市天街',x:22,d:127,y:27,rects:[[15,127,24,11],[-11,127,32,5],[-24,164,6,76],[-5,201,44,11]]},
  {name:'云际观景台',x:-21,d:92,y:72,rects:[[-21,92,14,12],[-43,92,48,5],[-65,92,13,20],[-21,138,6,93],[0,181,46,9]]},
  {name:'无人机起降坪',x:0,d:90,y:47,rects:[[0,90,16,12],[0,110,6,37],[0,126,28,13],[-6,111,15,5]]}
];

export function onDeck(spec,x,d,pad=.43){
  return spec.rects.some(([cx,cd,w,l])=>abs(x-cx)<w/2-pad&&abs(d-cd)<l/2-pad);
}
function railing(b,s,from,to){
  const dx=to[0]-from[0],dd=to[1]-from[1];
  const n=Math.ceil(Math.hypot(dx,dd)/1.8);
  const k=s.invert?-1:1;
  const P=(u,t)=>[from[0]+u*dx,from[1]+u*dd,s.y+t*k];
  for(let j=0;j<n;j++)b.bar(P(j/n,0),P(j/n,1.13),.047,steel,4);
  b.bar(P(1,0),P(1,1.13),.047,steel,4);
  b.bar(P(0,1.13),P(1,1.13),.063,b.color,4);
  b.bar(P(0,.61),P(1,.61),.034,white,4);
}
function exposedEdges(b,s) {
  // Remove internal edges at intersections so balustrades do not cross a path.
  const X=[],D=[];
  for(const [x,d,w,l] of s.rects){X.push(x-w/2,x+w/2);D.push(d-l/2,d+l/2)}
  X.sort((a,b)=>a-b);D.sort((a,b)=>a-b);
  for(let i=1;i<X.length;i++)for(let j=1;j<D.length;j++){
    const a=X[i-1],u=X[i],v=D[j-1],z=D[j],x=(a+u)/2,d=(v+z)/2;
    if(u===a||z===v||!onDeck(s,x,d,0))continue;
    if(!onDeck(s,a-.01,d,0))railing(b,s,[a,v],[a,z]);
    if(!onDeck(s,u+.01,d,0))railing(b,s,[u,v],[u,z]);
    if(!onDeck(s,x,v-.01,0))railing(b,s,[a,v],[u,v]);
    if(!onDeck(s,x,z+.01,0))railing(b,s,[a,z],[u,z]);
  }
}
export function addElevation(b) {
  const s=upper[b.i];
  if(!s)return;
  const {x,d,y,invert}=s;
  b.lifts.push(s);
  const c=invert?0xff9247:b.color;
  const frame=b.i===2?0x6d5141:ink;
  const markerY=y+(invert?-3.4:3.4);
  for(const k of [-1,1]){
    for(const a of [-1,1]){
      const u=x+k*1.88,v=d+a*1.88;
      b.box(u,v,0,.22,.22,y+(invert?0:4),frame);
      b.box(u,v+.13,.1,.084,.051,y,c);
      b.round(u,v,.17,y,0,'pole');
    }
    b.panel(s.name,x,d+k*1.99,3.54,4.31,.91,frame,c,k>0?PI:0);
    if(!invert)b.panel('回地面',x,d+k*1.99,markerY,3.21,.73,ink,c,k>0?PI:0);
    b.bar([x+1.88*k,d-1.88,3.9],[x+1.88*k,d+1.88,3.9],.093,c);
    b.light(x+1.7*k,d-1.8,3.14,2.1,c);
  }
  for(let j=0;j<4;j++){
    b.hoop(x,d,.29+j*.015,.66+.28*j,.66+.28*j,.081,c,12);
  }
  const floor=b.i===2||b.i===0?'timber':b.i===4?'marble':'slate';
  for(const [u,v,w,l] of s.rects){
    b.box(u,v,y-(invert?0:.41),w,l,.41,frame);
    b.pave(floor,u,v,y+(invert?-.024:.024),w,l,4.5,b.i===2?0x9a7854:0xa7a8b5);
    // Trussed underside is separated from the actual walking surface.
    for(const k of [-1,1]){
      b.box(u+k*(w/2-.2),v,y+(invert?.21:-.55),.16,l,.22,c);
      b.box(u,v+k*(l/2-.2),y+(invert?.21:-.55),w,.16,.22,c);
    }
  }
  exposedEdges(b,s);
  if(invert) {
    for(const k of [-1,1]){
      for(let z=104;z<=185;z+=14){
        b.bar([k*2.81,z,y],[k*9,z,93],.11,brass);
        b.light(k*2.68,z,y-1.26,4.7,0xfc9e5d);
      }
    }
    b.hoop(x,d,y-.09,1.31,1.31,.08,c,16);
  } else {
    b.hoop(x,d,y+.09,1.31,1.31,.08,c,16);
    b.light(x,d,y+.24,5,c);
  }
  if(b.i===0){
    for(let k=0;k<3;k++) {
      for(const r of [-1,1])b.post(8+k*6,157+r*4.75,y,.065,2.88,steel,6);
      b.wire([8+k*6,152.26,y+2.78],[8+k*6,161.74,y+2.78],.27,.04,ink);
      for(let n=0;n<6;n++)b.box(8+k*6,153+n*1.51,y+1.72,.075,.75,.91,b.pick([white,brass,teal,red]));
    }
    b.post(36,141,y,2.21,3.43,0x77b0b7,12);
    b.hoop(36,141,y+3.42,2.23,2.23,.12,white);
    b.bar([-9,156,.2],[-9,156,y],.33,steel);
  }
  if(b.i===2) {
    for(const k of [-1,1]){
      b.post(12*k,161,0,.79,y,frame);
      b.round(12*k,161,.82,y,0,'pole');
      b.bar([12*k,161,y-8],[4*k,161,y],.23,frame);
      b.box(k*8,161,y+4,9,7,.31,0x477c61);
      for(const a of [-1,1])b.post(k*8,161+3*a,y,.146,4.24,frame);
    }
  }
  if(b.i===3) {
    for(let j=0;j<9;j++) {
      b.box(-24,131+8*j,y+3.65,6.75,.11,.14,j%2?mint:0xff5d9a);
      for(const x of [-26.87,-21.13])b.box(x,131+8*j,y,.12,.13,3.74,ink);
    }
  }
  if(b.i===4){
    for(const k of [-1,1])b.bar([-21,182,72],[-37*k,167,52],.53,steel);
    b.bar([-79,92,70],[-70,92,71.8],.61,steel);
  }
  if(b.i===5){
    b.hoop(0,126,y+.15,5.4,5.4,.12,brass,32);
    for(const k of [-1,1])b.box(2*k,126,y+.13,.53,4.7,.05,white);
    b.box(0,126,y+.13,4,.5,.056,white);
    for(const k of [-1,1])b.bar([k*13,126,y],[k*29,139,y+9],.66,steel);
    b.animated.push({kind:'drone',x:0,d:126,y:y+3});
  }
}
