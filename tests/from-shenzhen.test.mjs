import test from 'node:test';
import assert from 'node:assert/strict';
import {radius,period,interval,first,last,depth,point,polar,azimuth,sections,routes,vehiclePoint} from '../projects/games/from-shenzhen/route.mjs';
import {layers,vistas} from '../projects/games/from-shenzhen/guide.mjs';
import {buildWorld} from '../projects/games/from-shenzhen/world.mjs';

test('1 km surveyed rim, equal station approaches and twelve tunnel pairs',()=>{
  assert.equal(radius*2,1000);
  assert.equal(layers.length,7);
  assert.equal(layers.reduce((n,l)=>n+l.sites.length,0),29);
  assert.equal(vistas.length,6);
  assert.equal(sections.length,12);
  for(let i=0;i<7;i++){
    assert.equal(depth(i),i===0?0:56+124*i);
    assert.equal(depth(i-.05),depth(i+.05));
  }
  for(let i=0;i<6;i++)assert.equal(sections.filter(s=>i<s.a&&s.a<s.b&&s.b<i+1).length,2);
  for(const s of sections){
    for(const t of [s.a,s.b])assert.ok(Math.abs(t*interval-Math.round(t*interval))<1e-8);
  }
});

test('Both journeys descend continuously and can be run backwards by distance',()=>{
  for(const [mode,r] of Object.entries(routes)){
    let previous=0;
    for(let i=0;i<=12000;i++){
      const t=i/2000,m=r.at(t),p=vehiclePoint(t,mode);
      assert.ok(p.every(Number.isFinite));
      assert.ok(Math.abs(r.position(m)-t)<1e-8);
      if(i) {
        // A sample spans 0.0005 turns (at most 1.66 m at the 500 m rim).
        assert.ok(m>previous&&m-previous<1.66);
        assert.ok(depth(t)>=depth((i-1)/2000));
      }
      previous=m;
    }
    assert.equal(r.position(-1),0);
    assert.equal(r.position(r.length+100),6);
  }
  assert.equal(Math.round(routes.metro.length),12518);
  assert.equal(Math.round(routes.road.length),12877);
});

test('Mesh vertices meet the rim and both right-of-ways over every turn',()=>{
  const world=buildWorld();
  const sample=p=>p.map(v=>Math.round(Math.fround(v)*100)).join(',');
  const needed=new Set();
  for(let j=first;j<=last;j++){
    const t=j/interval;
    needed.add(sample(point(t,-7.3,.31)));
    needed.add(sample(point(t,-18.5-.74,4.77)));
    needed.add(sample(point(t,-14.05-.74,4.77)));
    if(j<first+period)needed.add(sample(polar(azimuth(t),radius,0)));
  }
  for(const part of world){
    const a=part.positions;
    assert.equal(a.length%9,0);
    assert.ok(a.every(Number.isFinite),part.name);
    assert.equal(a.length,part.colors.length);
    if(part.kind!=='cliff')continue;
    for(let k=0;k<a.length;k+=3){
      const p=[a[k],a[k+1],a[k+2]];
      needed.delete(sample(p));
    }
  }
  assert.equal(needed.size,0);
});
