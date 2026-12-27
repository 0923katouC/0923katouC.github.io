import {rooms} from './interiors.mjs?v=5';
import {upper,onDeck} from './elevations.mjs?v=5';
// Player simulation. All distances and velocities are metres and m/s.
// The walk mesh, district map and physics use the same local x,d axes.
import {azimuth,clamp,depth,district,edgeWidth,farLimit,halfWidth,lanes,local,platformY,sections,
  point,roadRadius,routes,smooth,stationLine,turn,tunnelAt} from './route.mjs?v=5';
import {themes,entryPoints,layers} from './guide.mjs?v=5';

const {sin,cos,PI,abs,hypot,atan2,max,min,floor}=Math;
const floorY=.27,bodyRadius=.35,eye=1.66,bodyHeight=1.79;
export const shortest=a=>atan2(sin(a),cos(a));
const follow=(a,b,x)=>a+(b-a)*Math.min(1,x);
export const railMark=-10.21;
export const entrance={x:0,d:56.96};
export const parkedX=11.6;
export const emptyInput={forward:0,side:0,fast:false,brake:false,descend:false};
export function park(i,x=parkedX){
  const t=stationLine(i,x),dr=edgeWidth(t)-1.86;
  return {t,dr,heading:azimuth(t)+PI/2+(i===6?PI:0)};
}

export function atRoad(X,Z,near){
  const t=near+shortest(atan2(X,-Z)-azimuth(near))/turn;
  return {t,dr:hypot(X,Z)-roadRadius(t)};
}
export function tangent(t,dr=0) {
  const a=point(t-.00015,dr),b=point(t+.00015,dr);
  return atan2(b[0]-a[0],a[2]-b[2]);
}
const distanceToStop=(t,i=Math.round(t))=>(t-i)*turn*roadRadius(i);
export function stationFloor(i,x,d){
  if(d>36.1||d< -16)return null;
  const R=roadRadius(i),r=hypot(R+d,x)-R;
  if(abs(x)<31.4&&r>=-11.97&&r<=-7.89)return platformY;
  if(abs(x)<=3.25&&d>=-8.4)return d<=18?platformY:platformY+(floorY-platformY)*(d-18)/18.1;
  return null;
}
function projection(i,x,d){
  const r=roadRadius(i);
  return {t:i+atan2(x,r+d)/turn,dr:hypot(x,r+d)-r};
}
export function streetLimit(t) {
  return edgeWidth(t)+.83;
}
function overlaps(b,x,d,r) {
  if(b.r)return (x-b.x)**2+(d-b.d)**2<(b.r+r)**2;
  const dx=abs(x-b.x)-b.w*.5,dz=abs(d-b.d)-b.l*.5;
  return dx<r&&dz<r&&(dx<=0||dz<=0||dx*dx+dz*dz<r*r);
}
export class StreetMap {
  constructor(data) {
    this.i=data.i;
    this.solids=data.solids;this.surfaces=data.surfaces;
    this.streets=data.streets;this.grid=new Map();
    for(const o of data.solids){
      const L=floor((o.x-o.w/2-.7)/12),R=floor((o.x+o.w/2+.7)/12);
      const U=floor((o.d-o.l/2-.7)/12),V=floor((o.d+o.l/2+.7)/12);
      for(let j=L;j<=R;j++)for(let k=U;k<=V;k++){
        const key=j*128+k;
        if(!this.grid.has(key))this.grid.set(key,[]);
        this.grid.get(key).push(o);
      }
    }
  }
  blocked(x,d,y,r=bodyRadius) {
    const cells=this.grid.get(floor(x/12)*128+floor(d/12));
    if(cells)for(const o of cells){
      if(y+.06>=o.hi||y+bodyHeight<=o.lo)continue;
      if(overlaps(o,x,d,r))return true;
    }
    return false;
  }
  inside(x,d){
    if(abs(x)>halfWidth-1.51||d>farLimit-.99)return false;
    if(d>36.1)return true;
    if(stationFloor(this.i,x,d)!==null)return true;
    if(abs(x)<4.29&&d<36)return false;
    const {t,dr}=projection(this.i,x,d);
    return abs(t-this.i)<.132&&dr>=streetLimit(t);
  }
  // Return both the highest reachable floor and the first ceiling above it.
  // Passing beneath a bridge must never snap the player to its upper deck.
  ground(x,d,feet,leap=.39){
    const gate=stationFloor(this.i,x,d);
    if(gate!==null)return {height:gate,ceiling:Infinity};
    let height=floorY,ceiling=Infinity;
    for(const b of this.surfaces){
      if(abs(x-b.x)>b.w/2+.018||abs(d-b.d)>b.l/2+.018)continue;
      const u=b.axis==='x'?(x-b.x)/b.w+.5:(d-b.d)/b.l+.5;
      const h=b.low+(b.high-b.low)*u;
      if(h<=feet+leap)height=max(height,h);
      else ceiling=min(ceiling,h-.24);
    }
    return {height,ceiling};
  }
  canStand(x,d,y){
    if(!this.inside(x,d))return false;
    const {height,ceiling}=this.ground(x,d,y);
    const z=max(height,y);
    return height<=y+.4&&z+bodyHeight<ceiling&&!this.blocked(x,d,z);
  }
  safe(x,d){
    for(let j=0;j<=50;j++)for(let k=0;k<(j?16:1);k++){
      const a=x+j*.65*sin(k*PI/8),b=d+j*.65*cos(k*PI/8);
      if(this.canStand(a,b,floorY)&&this.canStand(a+1,b,floorY)&&this.canStand(a-1,b,floorY)&&this.canStand(a,b-1,floorY))return {x:a,d:b};
    }
    return {...entrance};
  }
}

export function vehicle(i) {
  const car=park(i);
  return {...car,speed:0,steer:0,assist:false,contact:0};
}
// Bicycle model in the ground plane. The nearest unwrapped spiral angle
// selects the correct deck; the same angle one turn away is another road.
export function driveCar(c,keys,dt){
  const speed=c.speed,gas=keys.forward;
  let accel=0;
  if(keys.brake)accel=-Math.sign(speed)*19;
  else if(gas*speed<0)accel=gas*14;
  else if(gas!==0)accel=gas*(gas>0?(keys.fast?10:7.3):5.9);
  accel-=Math.sign(speed)*(1.21+.0031*speed*speed);
  c.speed=clamp(speed+accel*dt,-10,keys.fast?52:36);
  if((!gas||keys.brake)&&speed*c.speed<=0||abs(c.speed)<.032&&!gas)c.speed=0;
  const steerLimit=clamp(.51/(1+Math.pow(abs(speed)/10,1.65)),.056,.51);
  let target=keys.side*steerLimit;
  if(c.assist&&abs(keys.side)<.04&&speed>0){
    // Ease out of the parking bay before following the curve. Choose the
    // lane from the actual heading, so an uphill trip stays uphill.
    if(!c.merge){
      const dir=Math.cos(c.heading-tangent(c.t,c.dr))>=0?1:-1;
      c.merge={start:c.dr,distance:0,dir};
    }
    const m=c.merge;
    m.distance+=speed*dt;
    const ahead=clamp(speed*.76,10,34);
    const desired=c.t+m.dir*ahead/(turn*(roadRadius(c.t)+c.dr));
    const lane=m.dir>0?-4.91:4.81;
    const goal=m.start+(lane-m.start)*smooth((m.distance+ahead)/74);
    const look=point(desired,goal),p=point(c.t,c.dr);
    const offset=shortest(atan2(look[0]-p[0],p[2]-look[2])-c.heading);
    target=clamp(2*2.63*sin(offset)/max(8,hypot(look[0]-p[0],look[2]-p[2])),-steerLimit,steerLimit);
  }else c.merge=null;
  c.steer=follow(c.steer,target,dt*(keys.side?9:12));
  const yaw=c.speed*Math.tan(c.steer)*dt/2.63;
  const pos=point(c.t,c.dr);
  const x=pos[0]+c.speed*dt*sin(c.heading+yaw*.5),z=pos[2]-c.speed*dt*cos(c.heading+yaw*.5);
  c.heading=shortest(c.heading+yaw);
  const n=atRoad(x,z,c.t);
  const t=clamp(n.t,-.011,6.016);
  const tangentYaw=tangent(t,c.dr);
  const relative=shortest(c.heading-tangentYaw);
  const clearance=1.18+1.15*abs(sin(relative));
  const minDr=-7.04+clearance,maxDr=edgeWidth(t)-clearance;
  const dr=clamp(n.dr,minDr,maxDr);
  c.contact=max(0,c.contact-dt);
  if(t!==n.t){
    c.speed=0;c.contact=.55;
  }else if(abs(n.dr-dr)>.00001){
    // Dissipate the component normal to the guard rail and slide along it.
    c.speed*=max(.23,abs(cos(relative)))*.94;
    const back=cos(relative)<0?PI:0;
    c.heading=shortest(tangentYaw+back+.025*Math.sign((dr-n.dr)*c.speed)*-Math.cos(back));
    c.contact=.42;
  }
  c.t=t;c.dr=dr;
}
export function cabinPose(c){
  const p=point(c.t,c.dr,1.67);
  const a=point(c.t-.0004,c.dr),b=point(c.t+.0004,c.dr);
  const slope=Math.atan2(b[1]-a[1],Math.hypot(b[0]-a[0],b[2]-a[2]));
  return {eye:p,slope:slope*cos(c.heading-tangent(c.t,c.dr))};
}

export class Expedition {
  constructor(quarters,onChange=()=>{}){
    this.areas=quarters.map(d=>new StreetMap(d));
    this.onChange=onChange;
    this.start(0);
  }
  start(i,site=-1){
    const entry=entryPoints[i][site];
    const s=entry?this.areas[i].safe(...entry):entrance;
    this.car=vehicle(i);
    this.train={t:i,phase:'waiting',target:i,from:i,speed:0,rate:3};
    this.place(i,s.x,s.d);
    if(entry){
      const [,px,py,pd]=layers[i].sites[site];
      this.yaw=atan2(px-s.x,pd-s.d);this.pitch=clamp(atan2(py*.4,hypot(px-s.x,pd-s.d)),0,.45);
    }
    this.goal=site>=0?'site'+site:'find';
    this.elapsed=0;this.readAt=null;
  }
  place(i,x,d,y=floorY,yaw=0){
    this.i=i;this.t=i;this.kind='foot';
    this.x=x;this.d=d;this.y=y;this.yaw=yaw;
    this.look=0;this.pitch=i===1?.39:.12;
    this.stride=0;this.bob=0;
    this.u=0;this.v=0;this.vy=0;
    this.grounded=true;this.onTrail=false;this.onDeck=false;this.lifting=null;this.roll=0;this.wasJump=false;
    this.chase=false;this.passenger=false;
    this.onChange('arrive',i);
  }
  reset(){
    const i=this.i;
    this.start(i);
    this.onChange('message','已回到站前广场');
  }
  nearStop(){
    return abs(distanceToStop(this.t))<37;
  }
  worldFeet(){
    if(this.onTrail)return point(this.t,this.offset,.44);
    return district(this.i,this.x,this.y,this.d);
  }
  get inverted(){return this.onDeck&&upper[this.i]?.invert}
  get wet(){
    return this.kind==='foot'&&this.i===6&&!this.onTrail&&this.d>46;
  }
  lookBy(dx,dy){
    if(this.inverted){dx=-dx;dy=-dy}
    if(this.kind==='foot')this.yaw=shortest(this.yaw+dx);
    else this.look=clamp(this.look+dx,-PI,PI);
    this.pitch=clamp(this.pitch+dy,-1.36,1.43);
  }
  tryStep(dx,dd){
    const {i}=this;
    const x=this.x+dx,d=this.d+dd;
    if(this.onDeck){
      if(onDeck(upper[i],x,d)){this.x=x;this.d=d}
      return;
    }
    const area=this.areas[i];
    if(!area.inside(x,d)){
      const p=projection(i,x,d);
      if(p.t<0||p.t>6||this.y>1||p.dr<streetLimit(p.t)||p.dr>streetLimit(p.t)+3.1||abs(x)<5)return;
      this.onTrail=true;this.offset=p.dr;this.t=p.t;this.y=.44;
      return;
    }
    if(area.canStand(x,d,this.y)){
      this.x=x;this.d=d;
      this.y=max(this.y,area.ground(x,d,this.y).height);
    }
  }
  trailStep(dx,dd){
    const a=azimuth(this.i),p=this.worldFeet();
    const next=atRoad(p[0]+dx*cos(a)+dd*sin(a),p[2]+dx*sin(a)-dd*cos(a),this.t);
    this.t=clamp(next.t,0,6);
    const lower=streetLimit(this.t);
    this.offset=clamp(next.dr,lower,lower+(tunnelAt(this.t)?.77:2.24));
    const idx=Math.round(this.t);
    this.yaw=shortest(this.yaw+azimuth(this.i)-azimuth(idx));
    this.i=idx;
    const q=local(idx,this.worldFeet());
    this.x=q.x;this.d=q.d;
    if(abs(this.t-idx)<.13&&this.areas[idx].canStand(q.x,q.d,.44)){
      this.onTrail=false;this.t=idx;this.y=.44;
      if(abs(idx-this.car.t)>.135)this.car=vehicle(idx);
      Object.assign(this.train,{t:idx,from:idx,target:idx,phase:'waiting'});
      this.onChange('arrive',idx);
    }
  }
  walk(keys,dt){
    if(this.lifting){
      const spec=upper[this.i],f=this.lifting;
      f.clock+=dt;
      const t=clamp(f.clock/f.duration,0,1),u=t*t*(3-2*t);
      const v=f.down?1-u:u;
      this.roll=spec.invert?Math.PI*v:0;
      this.y=floorY+(spec.y-floorY)*v;
      if(t>=1){
        this.onDeck=!f.down;this.lifting=null;
        this.onChange('message',this.onDeck?spec.name+' · 回到光圈按 E 可下楼':'已回到街面');
      }
      return;
    }
    const length=Math.max(1,hypot(keys.forward,keys.side));
    const side=this.inverted?-keys.side:keys.side;
    const pace=(this.wet?5.6:4.82)*(keys.fast?2.32:1)/length;
    this.u=follow(this.u,(sin(this.yaw)*keys.forward+cos(this.yaw)*side)*pace,dt*17);
    this.v=follow(this.v,(cos(this.yaw)*keys.forward-sin(this.yaw)*side)*pace,dt*17);
    const dx=this.u*dt,dd=this.v*dt;
    if(this.onTrail)this.trailStep(dx,dd);
    else {
      this.tryStep(dx,0);
      if(!this.onTrail)this.tryStep(0,dd);
      if(!this.onTrail&&!this.onDeck){
        const map=this.areas[this.i],s=map.ground(this.x,this.d,this.y);
        if(this.wet){
          // Sloping boundary of the flooded bay meets the dry gate.
          this.vy=follow(this.vy,(Number(!!keys.brake)-Number(!!keys.descend))*6.2,dt*7.3);
        }else{
          if(keys.brake&&this.grounded&&!this.wasJump)this.vy=4.76;
          this.vy-=14.2*dt;
        }
        this.wasJump=keys.brake;
        const limit=this.wet?Math.min(31,Math.max(.27,(this.d-46)*1.21)):Infinity;
        const next=clamp(this.y+this.vy*dt,s.height,min(s.ceiling-bodyHeight-.06,limit));
        if(!map.blocked(this.x,this.d,next))this.y=next;else this.vy=0;
        this.grounded=this.y<=s.height+.019;
        if(this.grounded||this.y>=s.ceiling-bodyHeight-.065)this.vy=0;
      }
    }
    const speed=hypot(this.u,this.v);
    this.stride+=speed*dt*2.4;
    this.bob=follow(this.bob,min(1,speed/3.6),dt*11);
  }
  parkPlace(){
    const c=this.car,p=local(this.i,point(c.t,c.dr));
    return {x:p.x,d:p.d};
  }
  toShoulder(){
    const c=this.car,i=Math.round(c.t);
    this.place(i,parkedX,18,.44,PI);
    this.t=c.t;this.offset=edgeWidth(c.t)+1.05;
    const p=local(i,point(c.t,this.offset));
    this.x=p.x;this.d=p.d;
    this.onTrail=abs(c.t-i)>.13||!this.areas[i].canStand(p.x,p.d,.44);
    this.yaw=shortest(azimuth(c.t)-azimuth(i)+PI);
    if(!this.onTrail){
      this.t=i;
      Object.assign(this.train,{t:i,from:i,target:i,phase:'waiting'});
    }
  }
  exitCar(){
    const c=this.car;
    if(abs(c.speed)>.6){this.onChange('message','先刹车停稳再下车');return}
    const i=Math.round(c.t);
    if(abs(distanceToStop(c.t))<7||c.t<0||c.t>6)Object.assign(c,park(i));
    c.speed=0;c.steer=0;c.merge=null;
    c.dr=edgeWidth(c.t)-1.79;
    c.heading=tangent(c.t,c.dr)+(Math.round(c.t)===6&&c.t>=5.978?PI:0);
    this.toShoulder();
    this.onChange('message','已停靠路边，按 E 可以重新上车');
  }
  interior(){
    const r=rooms[this.i];
    return this.kind==='foot'&&!this.onTrail&&!this.onDeck&&this.y<r.h-1.45&&Math.abs(this.x-r.x)<r.w/2&&Math.abs(this.d-r.d)<r.l/2;
  }
  action(found=false){
    if(this.kind==='drive')return 'exitCar';
    if(this.lifting)return null;
    if(this.kind==='rail'){
      if(this.train.phase==='arrived')return 'exitTrain';
      if(this.train.phase==='choose')return 'depart';
      return this.nextStop()!==this.train.target?'requestStop':null;
    }
    const i=this.i;
    const lift=upper[i];
    if(lift&&!this.onTrail&&hypot(this.x-lift.x,this.d-lift.d)<2.31)return this.onDeck?'ground':'lift';
    if(this.onDeck)return null;
    if(!this.onTrail&&this.d< -7.2&&this.y>5.8){
      const direction=this.train.target<this.train.from?-1:1;
      if([0,1,2].some(n=>abs(this.x+n*direction*13.54)<3.5))return 'board';
    }
    const c=this.car;
    if(this.onTrail) {
      if(abs(routes.road.at(this.t)-routes.road.at(c.t))<4.8)return 'drive';
    } else {
      if(this.interior()&&Math.hypot(this.x-rooms[i].x,this.d-rooms[i].d)<3.72)return 'read';
      const parking=this.parkPlace();
      if(abs(c.t-i)<.14&&hypot(this.x-parking.x,this.d-parking.d)<5.9&&this.y<2.1)return 'drive';
      if(!found&&hypot(this.x-themes[i].at[0],this.d-themes[i].at[1])<3.3&&this.y<3.5)return 'find';
    }
    return null;
  }
  nextStop(){
    const tr=this.train,dir=Math.sign(tr.target-tr.from);
    let i=dir>0?floor(tr.t)+1:Math.ceil(tr.t)-1;
    const remaining=Math.abs(routes.metro.at(i)-routes.metro.at(tr.t));
    if(remaining<tr.speed*tr.speed/6.3+12)i+=dir;
    return dir>0?min(tr.target,i):max(tr.target,i);
  }
  interact(found=false){
    const action=this.action(found);
    if(action==='lift'||action==='ground'){
      const spec=upper[this.i];
      this.lifting={clock:0,down:this.onDeck,duration:1.8+spec.y/37};
      this.x=spec.x;this.d=spec.d;this.pitch=0;this.u=0;this.v=0;this.vy=0;
      this.yaw=0;
    }else if(action==='board') {
      const i=this.i;
      this.kind='rail';this.t=i;
      this.train={t:i,phase:'choose',target:i===6?5:i+1,from:i,speed:0,rate:3};
      this.pitch=-.055;this.look=0;this.chase=false;this.passenger=true;
    }else if(action==='depart'){
      this.train.phase='moving';this.train.speed=0;this.look=0;this.pitch=-.07;
    }else if(action==='requestStop'){
      this.train.target=this.nextStop();
      this.onChange('message','已申请在'+layers[this.train.target].name+'下车');
    }else if(action==='exitTrain'){
      const i=this.train.target;
      this.train.phase='waiting';this.place(i,0,railMark,platformY,0);this.pitch=-.055;
      this.car=vehicle(i);this.goal='find';
    }else if(action==='drive'){
      this.kind='drive';this.t=this.car.t;
      this.pitch=-.036;this.look=0;this.chase=false;
    }else if(action==='exitCar')this.exitCar();
    else if(action==='read'){this.onChange('message',rooms[this.i].line);this.readAt=this.elapsed}
    else if(action==='find')this.onChange('find',this.i);
    return action;
  }
  choose(target){
    if(this.kind!=='rail'||this.train.phase!=='choose')return;
    if(Number.isInteger(target)&&target>=0&&target<=6&&this.train.from!==target)this.train.target=target;
  }
  railStep(dt){
    const tr=this.train;
    if(tr.phase!=='moving')return;
    const path=routes.metro,ds=path.at(tr.target)-path.at(tr.t);
    const step=dt*tr.rate;
    const cruise=Math.min(39,Math.sqrt(abs(ds)*6.5));
    tr.speed=clamp(cruise,tr.speed-3.6*step,tr.speed+3.4*step);
    if(abs(ds)<=max(.035,tr.speed*step)){
      tr.t=tr.target;tr.phase='arrived';tr.speed=0;
      this.chase=false;this.passenger=true;this.look=0;this.pitch=-.03;
      this.onChange('arrive',tr.target);
    }else tr.t=path.position(path.at(tr.t)+Math.sign(ds)*tr.speed*step);
    this.t=tr.t;this.i=Math.round(tr.t);
  }
  tick(keys,elapsed){
    const time=clamp(elapsed,0,.18);
    this.elapsed+=time;
    const n=max(1,Math.ceil(time*90));
    for(let j=0;j<n;j++){
      const dt=time/n;
      if(this.kind==='foot')this.walk(keys,dt);
      else if(this.kind==='drive'){
        driveCar(this.car,keys,dt);this.t=this.car.t;this.i=clamp(Math.round(this.t),0,6);
      }else this.railStep(dt);
    }
  }
  view(reduced=false){
    const {i,t,kind}=this;
    let pos,heading,pitch=this.pitch,fov=73;
    if(kind==='foot'){
      pos=this.worldFeet();
      const bob=this.wet?.064*sin(this.elapsed*1.41):this.grounded?.041*this.bob*sin(this.stride):0;
      pos[1]+=eye*cos(this.roll)+(reduced?0:bob);
      heading=azimuth(i)+this.yaw;
    }else{
      const train=kind==='rail',r=train?lanes.metro.offset:this.car.dr;
      const dir=train?Math.sign(this.train.target-this.train.from):1;
      const a=train?tangent(t,r)+(dir<0?PI:0):this.car.heading;
      const look=point(t+dir*.0012,r);
      const start=point(t,r);
      if(this.chase){
        const delta=train?52:8.8;
        const q=t-dir*delta/((roadRadius(t)+r)*turn);
        const line=routes.metro,m=line.at(q);
        const distance=Math.min(...sections.map(s=>Math.max(0,line.at(s.a)-m,m-line.at(s.b))));
        const open=smooth((distance-9)/56);
        pos=point(q,r-(train?6.1*open:0),train?11.16+9.17*open:4.35);
        const aim=point(t-dir*(train?8:0)/((roadRadius(t)+r)*turn),r,train?6.9:1.39);
        heading=atan2(aim[0]-pos[0],pos[2]-aim[2])+this.look;
        pitch+=atan2(aim[1]-pos[1],hypot(aim[0]-pos[0],aim[2]-pos[2]))+(train?.066:.115);
        fov=65;
      }else if(train){
        if(this.passenger){
          const p=point(t,r,7.72);
          // The centre aisle looks across the seats toward the city-side door.
          pos=[p[0]-.62*sin(a)-.39*cos(a),p[1],p[2]+.62*cos(a)-.39*sin(a)];
          heading=a+this.look-dir*(this.train.phase==='arrived'?PI*.5:.37);
          fov=82;
        }else{
          pos=point(t+dir*4.41/((roadRadius(t)+r)*turn),r,7.94);
          heading=a+this.look;
        }
      }else {
        const pose=cabinPose(this.car);pos=pose.eye;
        heading=a+this.look;pitch+=pose.slope;fov=76;
      }
      if(train&&!this.chase)pitch+=atan2(look[1]-start[1],hypot(look[0]-start[0],look[2]-start[2]));
    }
    pitch=clamp(pitch,-1.48,1.48);
    return {kind,i,t,pos,heading,pitch,fov,roll:reduced?(this.inverted?PI:0):this.roll,car:this.car,train:this.train,chase:this.chase,
      x:this.x,d:this.d,elapsed:this.elapsed,readFor:this.elapsed-(this.readAt??-10),wet:this.wet?clamp((this.d-46)/7,0,1):0,
      target:[pos[0]+sin(heading),pos[1]+Math.tan(pitch),pos[2]-cos(heading)]};
  }
}
