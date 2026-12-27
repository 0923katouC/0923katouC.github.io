import {rooms} from './interiors.mjs?v=5';
import {upper,onDeck} from './elevations.mjs?v=5';
import {themes,layers,entryPoints} from './guide.mjs?v=5';
import {Footpaths} from './wayfinding.mjs?v=5';
import {railMark} from './explore.mjs?v=5';
import {roadRadius} from './route.mjs?v=5';

export const $=id=>document.getElementById(id);
const {PI,atan2,hypot,sin,cos}=Math;
const hex=n=>'#'+n.toString(16).padStart(6,'0');
const dist=(p,q)=>hypot(p.x-q.x,p.d-q.d);
const mapX=x=>x+302,mapY=d=>465-d;
function mapPaper(area,i){
  const paper=document.createElement('canvas');
  paper.width=1208;paper.height=982;
  const g=paper.getContext('2d');
  g.scale(2,2);
  g.fillStyle='#0d2331';g.fillRect(0,0,604,491);
  g.fillStyle=['#364245','#3a3949','#25463e','#2f334b','#233e4e','#2b375c','#103e53'][i];
  g.fillRect(10,11,584,440);
  for(const r of area.streets){
    g.fillStyle='#6b7d86';g.fillRect(mapX(r.x)-r.w/2,mapY(r.d)-r.l/2,r.w,r.l);
  }
  for(const o of area.solids) {
    const x=mapX(o.x),y=mapY(o.d);
    if(o.w<.6&&o.l<.6)continue;
    if(o.lo>=5){g.fillStyle='#9b9dcc3b'}
    else if(o.kind==='tree'){g.fillStyle='#56a87f'}
    else if(o.kind==='reef'){g.fillStyle='#3192a4'}
    else if(o.kind==='stall'){g.fillStyle='#ac7586'}
    else g.fillStyle='#7995a0';
    if(o.kind==='tree'||o.r){
      g.beginPath();g.arc(x,y,o.kind==='tree'?Math.max(o.r*2,2.36):o.r,0,2*PI);g.fill();
    }else g.fillRect(x-o.w/2,y-o.l/2,o.w,o.l);
  }
  for(const f of area.surfaces){
    g.fillStyle='#a6c5be';g.fillRect(mapX(f.x)-f.w/2,mapY(f.d)-f.l/2,f.w,f.l);
  }
  g.lineWidth=.72;g.strokeStyle='#bfdcd225';
  for(let x=14;x<602;x+=48){g.beginPath();g.moveTo(x,11);g.lineTo(x,453);g.stroke()}
  for(let y=19;y<448;y+=48){g.beginPath();g.moveTo(10,y);g.lineTo(592,y);g.stroke()}
  g.fillStyle='#94bbb9';
  g.fillRect(298,425,8,52);g.fillRect(270,473,64,5);
  g.lineWidth=1.1;g.strokeStyle='#efc777';
  g.beginPath();g.moveTo(273,481);g.lineTo(331,481);g.stroke();
  return paper;
}
function icon(g,x,y,type,size) {
  const n=type==='metro'?'M':type==='car'?'P':type==='find'?'◆':type==='lift'?'⇅':type==='room'?'屋':String(Number(type.slice(4))+1);
  g.beginPath();g.arc(x,y,size,0,2*PI);g.fillStyle=type==='metro'?'#65efdd':type==='car'?'#99c8ff':type==='find'?'#ffd46d':type==='lift'?'#e1adff':type==='room'?'#ffaa91':'#f6f0d7';
  g.strokeStyle='#152635';g.lineWidth=1.3;g.fill();g.stroke();g.fillStyle='#112737';g.textAlign='center';g.textBaseline='middle';
  g.font='bold '+size*1.24+'px sans-serif';g.fillText(n,x,y+.3);
}
export const goals=(p)=>[
  {id:'metro',x:0,d:railMark,name:'地铁站台'},
  {id:'car',...p.parkPlace(),name:'停车位'},
  {id:'room',x:rooms[p.i].x,d:rooms[p.i].d,name:rooms[p.i].name},
  {id:'find',x:themes[p.i].at[0],d:themes[p.i].at[1],name:themes[p.i].find},
  ...(upper[p.i]?[{id:'lift',x:upper[p.i].x,d:upper[p.i].d,name:upper[p.i].name}]:[]),
  ...entryPoints[p.i].map(([x,d],j)=>({id:'site'+j,x,d,name:layers[p.i].sites[j][0]}))
];
export class DirectionMap {
  constructor(p){
    this.p=p;this.zone=-1;this.line=[];this.goal=null;
    this.mini=$('radar').getContext('2d');
    this.big=$('plan').getContext('2d');
    $('plan').addEventListener('click',e=>{
      const b=$('plan').getBoundingClientRect();
      const x=(e.clientX-b.left)*604/b.width-302,d=465-(e.clientY-b.top)*491/b.height;
      const target=this.list.reduce((q,a)=>dist(a,{x,d})<dist(q,{x,d})?a:q,this.list[0]);
      if(dist(target,{x,d})<18)this.pick(target.id);
    });
  }
  prepare(){
    if(this.p.i!==this.zone){
      this.zone=this.p.i;
      const area=this.p.areas[this.zone];
      this.grid=new Footpaths(area);
      this.paper=mapPaper(area,this.zone);this.goal=null;this.line=[];
    }
    this.list=goals(this.p);
  }
  select(id){
    const p=this.p;this.prepare();
    this.goal=this.list.find(a=>a.id===id)||this.list[0];
    p.goal=this.goal.id;
    if(this.goal.id==='car'){
      const r=roadRadius(p.i),x=this.goal.x;
      this.goal.d=Math.sqrt((r+16.68)**2-x*x)-r;
    }
    this.line=this.grid.path(p.x,p.d,this.goal.x,this.goal.d);
    if(this.line.length&&dist(this.line.at(-1),this.goal)<1.5&&this.goal.id==='car')this.line[this.line.length-1]=this.goal;
    this.old={x:p.x,d:p.d};
    this.lastRoute=performance.now();
    this.target=this.line[1]||this.goal;
    this.distance=dist(p,this.goal);
  }
  tick(){
    const p=this.p;
    if(p.kind!=='foot'||p.onTrail)return;
    if(p.onDeck||p.lifting){
      const s=upper[p.i];
      if(!this.deck||this.deck.index!==p.i){
        this.deck={index:p.i,grid:new Footpaths({i:p.i,canStand:(x,d)=>onDeck(s,x,d)},1)};
      }
      this.goal={...s,id:'lift',name:'返回升降台'};
      this.line=this.deck.grid.path(p.x,p.d,s.x,s.d);
      this.target=this.line[1]||this.goal;
      this.distance=this.line.reduce((sum,q,j)=>j?sum+dist(q,this.line[j-1]):0,0);
      return;
    }
    if(this.goal?.name==='返回升降台')this.goal=null;
    if(!this.goal||p.i!==this.zone||p.goal!==this.goal.id)this.select(p.goal);
    if(dist(p,this.old)>6.25&&performance.now()-this.lastRoute>510)this.select(p.goal);
    while(this.line.length>2&&dist(p,this.line[1])<1.02)this.line.shift();
    this.target=this.line[1]||this.goal;
    if(this.line.length)this.line[0]={x:p.x,d:p.d};
    this.distance=this.line.length>1?this.line.slice(1).reduce((n,q,i)=>n+dist(q,this.line[i]),0):dist(p,this.goal);
  }
  face(){
    const p=this.p;
    if(p.kind!=='foot'||p.onTrail)return;
    this.tick();
    p.yaw=atan2(this.target.x-p.x,this.target.d-p.d);
    p.pitch=0;
  }
  bearing(){
    const p=this.p;
    if(!this.target)return 0;
    return atan2(this.target.x-p.x,this.target.d-p.d)-p.yaw;
  }
  draw(large=false){
    const p=this.p;
    if(p.kind!=='foot'||p.onTrail)return;
    this.tick();
    const g=large?this.big:this.mini;
    const w=g.canvas.width,h=g.canvas.height;
    const zoom=large?w/604:w/143;
    const ox=large?0:w/2-mapX(p.x)*zoom,oy=large?0:h/2-mapY(p.d)*zoom;
    const u=q=>mapX(q.x)*zoom+ox,v=q=>mapY(q.d)*zoom+oy;
    g.clearRect(0,0,w,h);g.fillStyle='#102433';g.fillRect(0,0,w,h);
    g.drawImage(this.paper,ox,oy,604*zoom,491*zoom);
    if(p.onDeck||p.lifting){
      g.fillStyle='#071527ba';g.fillRect(0,0,w,h);
      g.fillStyle='#d3c2a6';
      for(const [x,d,width,len] of upper[p.i].rects){
        g.fillRect(u({x:x-width/2}),v({d:d+len/2}),width*zoom,len*zoom);
      }
    }
    g.lineWidth=large?4:3.7;g.lineJoin='round';g.lineCap='round';
    g.strokeStyle='#ffdb7d';g.beginPath();
    this.line.forEach(q=>g.lineTo(u(q),v(q)));g.stroke();
    for(const q of this.list){
      if(p.onDeck&&q.id!=='lift')continue;
      if(!large&&q.id.startsWith('site')&&this.goal.id!==q.id)continue;
      icon(g,u(q),v(q),q.id,large?15:13.7);
    }
    const player=u(p),north=v(p);
    g.save();g.translate(player,north);g.rotate(p.yaw);
    g.beginPath();g.moveTo(0,-49);g.lineTo(25,-39);g.lineTo(0,0);g.lineTo(-25,-39);g.closePath();g.fillStyle='#fffce22e';g.fill();
    g.beginPath();g.moveTo(0,-16);g.lineTo(11,12);g.lineTo(0,7);g.lineTo(-11,12);g.closePath();g.fillStyle='#ff6d52';g.lineWidth=3;g.strokeStyle='#fff4dc';g.fill();g.stroke();
    g.restore();
  }
  show(pick) {
    this.pick=pick;this.prepare();this.select(this.p.goal);this.draw(true);
    $('pins').replaceChildren();
    this.list.forEach(q=>{
      if(this.p.onDeck&&q.id!=='lift')return;
      const b=document.createElement('button');
      b.textContent=({metro:'M',car:'P',find:'◆',lift:'⇅',room:'屋'}[q.id]||String(Number(q.id.slice(4))+1))+'　'+q.name;
      b.setAttribute('aria-pressed',q.id===this.p.goal);
      b.addEventListener('click',()=>pick(q.id));
      $('pins').append(b);
    });
  }
}
