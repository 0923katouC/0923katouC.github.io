import test from 'node:test';
import assert from 'node:assert/strict';
import {buildQuarter} from '../projects/games/from-shenzhen/districts.mjs';
import {Expedition,driveCar,vehicle,emptyInput,tangent,stationFloor} from '../projects/games/from-shenzhen/explore.mjs';
import {entryPoints,themes} from '../projects/games/from-shenzhen/guide.mjs';
import {upper,onDeck} from '../projects/games/from-shenzhen/elevations.mjs';
import {rooms} from '../projects/games/from-shenzhen/interiors.mjs';
import {Footpaths} from '../projects/games/from-shenzhen/wayfinding.mjs';
import {district,local,azimuth,platformY,depth,edgeWidth,routes,tunnelAt} from '../projects/games/from-shenzhen/route.mjs';

const parts=Array.from({length:7},(_,i)=>buildQuarter(i));
const sim=new Expedition(parts);
const run={...emptyInput,forward:1,fast:true};
function advance(player,input,seconds){
  const count=Math.ceil(seconds*60);
  for(let j=0;j<count;j++)player.tick(input,seconds/count);
}
test('All seven street plans are metric and all geometry and collision data are finite',()=>{
  for(const [i,q] of parts.entries()){
    const a=local(i,district(i,117,3,395));
    assert.ok(Math.abs(a.x-117)+Math.abs(a.d-395)+Math.abs(a.y-3)<1e-7);
    assert.ok(q.positions.length>0&&q.positions.every(Number.isFinite));
    assert.equal(q.positions.length,q.colors.length);
    for(const g of [...q.details,q.boxes])assert.ok(g.length%8===0&&g.every(Number.isFinite));
    for(const g of q.tiles)assert.ok(g.positions.length===g.uv.length*1.5&&g.positions.every(Number.isFinite));
    for(const s of q.solids)assert.ok(s.w>0&&s.l>0&&s.hi>s.lo);
  }
});
test('All landmarks, keepsakes, lifts, curbside bays and platforms are connected on foot',()=>{
  let total=0;
  for(let i=0;i<7;i++){
    const grid=new Footpaths(sim.areas[i],1);
    assert.ok(grid.flood(0,57)>148000);
    let cells=0;
    for(let x=-292;x<292;x++)for(let d=14;d<454;d++){
      if(grid.prev[x-grid.left+(d-grid.top)*grid.width]!==-1)cells++;
    }
    total+=cells;
    const s=upper[i];
    for(const [x,d] of [[0,-10],[12,17],[rooms[i].x,rooms[i].d],themes[i].at,...entryPoints[i],...(s?[[s.x,s.d]]:[])]){
      const id=grid.nearest(x,d,true),p=grid.xy(id);
      assert.ok(id>=0&&Math.hypot(x-p.x,d-p.d)<1.5,'Walkable arrival at '+i+' / '+x+' / '+d);
    }
    const [x,d]=themes[i].at;
    sim.place(i,x,d);
    assert.equal(sim.interact(false),'find');
    assert.equal(sim.action(true),null);
  }
  assert.ok(total>1500000);
});
test('Run up the ramp at each station, board a train and leave the next station through its gate',()=>{
  const s=new Expedition(parts);
  for(let i=0;i<=6;i++){
    s.start(i);assert.equal(s.action(),null);
    s.yaw=Math.PI;
    advance(s,run,8);
    assert.equal(s.y,platformY);
    assert.equal(s.interact(),'board');assert.equal(s.train.phase,'choose');
    const next=i===6?5:i+1;
    s.choose(next);s.train.rate=10;
    assert.equal(s.interact(),'depart');
    const stations=[];
    for(let j=0;j<200&&s.train.phase==='moving';j++){
      s.tick(emptyInput,.1);
      stations.push(s.t);
      assert.ok(s.view().pos.every(Number.isFinite));
    }
    assert.equal(s.train.phase,'arrived');
    assert.equal(s.t,next);
    assert.ok(stations.length>10);
    assert.equal(s.interact(),'exitTrain');
    assert.equal(s.kind,'foot');assert.equal(s.i,next);
    advance(s,run,5.9);
    assert.ok(s.d>50&&s.y<.4);
  }
});
test('A wall blocks forward movement and diagonal input slides along it',()=>{
  const s=new Expedition(parts);
  s.place(0,7,40,.27,-Math.PI/2);
  advance(s,run,1);assert.ok(s.x>5.6);
  const old=s.d;
  advance(s,{...run,side:1},.25);assert.ok(s.d>old+1);
  assert.equal(stationFloor(4,0,-10),platformY);
});
test('All lifts have a return path. The hanging walk reverses gravity, not the entire interface',()=>{
  const s=new Expedition(parts);
  for(const [i,p] of upper.entries()){
    s.place(i,p.x,p.d);s.interact();advance(s,emptyInput,5);
    assert.ok(s.onDeck);assert.equal(s.y,p.y);
    assert.ok(onDeck(p,s.x,s.d));assert.equal(s.roll,p.invert?Math.PI:0);
    const eye=s.view().pos[1]+depth(i);
    assert.ok(p.invert?eye<p.y:eye>p.y);
    assert.equal(s.interact(),'ground');advance(s,emptyInput,5);
    assert.equal(s.onDeck,false);assert.equal(s.roll,0);assert.ok(s.y<1);
  }
});
test('Underwater movement floats up, dives and stops at the bed',()=>{
  const s=new Expedition(parts);
  s.place(6,0,90);
  advance(s,{...emptyInput,brake:true},9);assert.equal(s.y,31);
  advance(s,{...emptyInput,descend:true},9);assert.ok(s.y>=0&&s.y<.5);
});
test('Manual car responds to steering, brakes and can be re-entered on the shoulder',()=>{
  const s=new Expedition(parts);
  s.place(0,12,17.2);
  assert.equal(s.interact(),'drive');assert.equal(s.car.assist,false);
  advance(s,run,1);const initial=s.car.dr;
  advance(s,{...run,side:1},.55);
  assert.ok(s.car.dr<initial-.5);assert.ok(s.car.speed>5);
  s.interact();assert.equal(s.kind,'drive');
  advance(s,{...emptyInput,brake:true},1.8);
  assert.equal(s.car.speed,0);s.interact();assert.equal(s.kind,'foot');
  assert.equal(s.interact(),'drive');
});
test('Steering assist can leave every bay, stay within the barriers and cover all 12 tunnels in both directions',()=>{
  for(const dir of [1,-1]){
    const bores=new Set();
    for(let j=dir===1?0:6;dir===1?j<6:j>0;j+=dir){
      const car=vehicle(j);
      car.assist=true;car.heading=tangent(car.t,car.dr)+(dir===1?0:Math.PI);
      for(let step=0;dir*(car.t-j)<.985&&step<12000;step++){
        driveCar(car,run,1/90);
        assert.equal(car.contact,0);
        assert.ok(car.dr<edgeWidth(car.t)&&car.dr>-7.1);
        if(tunnelAt(car.t))bores.add(tunnelAt(car.t).name);
      }
      assert.ok(dir*(car.t-j)>=.985);
    }
    assert.equal(bores.size,12);
  }
});
test('Cumulative road and rail distances preserve the selected metre across a turn',()=>{
  for(const route of Object.values(routes)){
    for(let metres=0;metres<route.length;metres+=24){
      const t=route.position(metres);
      assert.ok(Number.isFinite(azimuth(t)));
      assert.ok(Math.abs(route.at(t)-metres)<1e-7);
    }
  }
});
test('All 63 walking routes reach their actual interaction or sight on foot',()=>{
  const s=new Expedition(parts);
  let walks=0;
  for(let i=0;i<7;i++) {
    const grid=new Footpaths(s.areas[i]),room=rooms[i],lift=upper[i];
    const points=[
      [0,-10,'board'],[12,17,'drive'],[...themes[i].at,'find'],
      [room.x,room.d,'read'],...entryPoints[i],
      ...(lift?[[lift.x,lift.d,'lift']]:[])
    ];
    for(const [x,d,expected] of points){
      s.start(i);
      const path=grid.path(s.x,s.d,x,d);
      assert.ok(path.length>=2);
      // Use the movement solver at every waypoint. A path through a
      // counter, a closed window or a handrail must fail this check.
      for(const point of path.slice(1)){
        for(let j=0;j<3400;j++){
          const dx=point.x-s.x,dd=point.d-s.d;
          const remaining=Math.hypot(dx,dd);
          if(remaining<.16)break;
          s.yaw=Math.atan2(dx,dd);
          s.tick({...run,forward:Math.min(1,remaining*.78)},1/50);
        }
        s.u=0;s.v=0;
        assert.ok(Math.hypot(point.x-s.x,point.d-s.d)<.4,'blocked at '+i+' '+JSON.stringify(point));
      }
      assert.ok(Math.hypot(x-s.x,d-s.d)<2);
      if(expected==='read')assert.ok(s.interior());
      if(expected)assert.equal(s.interact(),expected);
      walks++;
    }
  }
  assert.equal(walks,63);
});

test('The street passes under the high end of the Baishizhou stairs',()=>{
  const s=new Expedition(parts);
  s.place(1,0,194,.27,Math.PI/2);
  advance(s,{...emptyInput,forward:1},3.2);
  assert.ok(s.x>14&&s.y<.6);
});

test('Requesting a nearer stop on an express trip works both ways',()=>{
  const s=new Expedition(parts);
  for(const [from,to,next] of [[0,6,1],[6,0,5]]) {
    s.start(from);s.place(from,0,-10,platformY);
    s.interact();s.choose(to);s.interact();
    advance(s,emptyInput,3);
    assert.equal(s.interact(),'requestStop');assert.equal(s.train.target,next);
    s.train.rate=10;advance(s,emptyInput,14);
    assert.equal(s.interact(),'exitTrain');assert.equal(s.i,next);
    assert.equal(s.kind,'foot');
  }
});

test('A parking bay is reachable from every concourse and the lift reverses lateral input on its underside',()=>{
  const s=new Expedition(parts);
  for(let i=0;i<7;i++){
    s.start(i);s.place(i,12,17.5);
    assert.equal(s.interact(),'drive');s.interact();assert.equal(s.action(),'drive');
  }
  s.place(1,upper[1].x,upper[1].d);
  s.interact();advance(s,emptyInput,5);
  assert.ok(s.inverted);
  s.tick({...emptyInput,side:1},.15);
  assert.ok(s.x<upper[1].x);
});
