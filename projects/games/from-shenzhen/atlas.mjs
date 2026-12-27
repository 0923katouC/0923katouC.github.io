import {mountExplore} from './play.mjs?v=6';
import {paintSky} from './sky.mjs?v=6';
import {layers,number,ordinal,vistas,themes} from './guide.mjs?v=6';
import {clamp,depth,routes,tunnelAt,stopRange} from './route.mjs?v=6';

const $=id=>document.getElementById(id);
const stamps={
  train:'M32 60V36Q32 29 50 29T68 36V60Q68 66 61 66H39Q32 66 32 60ZM32 49H68M50 33V49M38 66L31 74M62 66L69 74M35 71H65M40 57h3M57 57h3',
  key:'M37 53a14 14 0 1 1 9 9L33 75l-8-8zM49 43a4 4 0 1 0 8 0a4 4 0 1 0-8 0M33 60l5 5M28 65l4 4M54 37q13-18 20 2t-17 3',
  eye:'M20 50Q50 14 80 50Q50 86 20 50zM35 50a15 15 0 1 1 30 0a15 15 0 1 1-30 0M50 50c2-7 10 4 0 6s-13-14 0-15M50 20v6M30 25l4 5M70 25l-4 5M50 74v6',
  chip:'M33 33H67V67H33ZM40 40H60V60H40ZM26 40h7M26 50h7M26 60h7M67 40h7M67 50h7M67 60h7M40 26v7M50 26v7M60 26v7M40 67v7M50 67v7M60 67v7M45 46h4v4h5v5',
  tower:'M23 70H78M39 70l3-35 8-13 8 13 3 35M50 25v45M41 41H59M27 69V49h13M62 70V42h9v28M31 54h4M31 61h4M66 49v4M66 59v4',
  whistle:'M70 27 55 25 41 48Q23 48 28 65T54 63L73 31ZM55 26l15 6M41 48l13 15M49 39l8 5-6 7-7-6zM35 60a5 5 0 1 0 10 0a5 5 0 1 0-10 0M30 67C11 36 41 33 58 27',
  home:'M22 48 50 23 78 48M31 42V69H69V42M42 69V49h16v20M61 33v-6h7v12M24 74q6-3 12 0t12 0t12 0t12 0'
};
function stamp(i) {
  const graphic=stamps[layers[i].stamp];
  $('stamp').innerHTML='<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="46"/><circle cx="50" cy="50" r="42" stroke-dasharray="2 4"/><path d="'+graphic+'" stroke-width="2.6"/><path d="M25 79h50M29 82h42"/></svg>';
}

let walker,alighting=null,queuedEntry=null,skyReady=false;
let active=0,mode='overview',point=-1,scene,failed=false;
let position=0,transport='metro',view='chase',dir=1,speed=1;
let playing=false,animation=0,clock=0,held=0,screenTick=0;
const phone=matchMedia('(max-width:980px)');
const views={chase:'跟车',cab:'车头',rim:'环坑'};
const ride=()=>mode==='ride';
const state=()=>({mode,i:active,poi:point,t:position,transport,view,dir});
const visited=new Set();
const storageKey='cmc-from-shenzhen-v1';
try {
  for(const i of JSON.parse(localStorage.getItem(storageKey)||'[]'))if(Number.isInteger(i)&&layers[i])visited.add(i);
} catch { /* The route also works in a storage-free tab. */ }

function logVisit(i){
  visited.add(i);
  try{localStorage.setItem(storageKey,JSON.stringify([...visited]));}catch{}
  $('progress').textContent=visited.size+' / 7';
  const ready=visited.size===7;
  $('collected').textContent=ready?'吹响白笛':'白笛';
  $('whistle').classList.toggle('ready',ready);
  $('whistle').title=ready?'吹响白笛，阅读终章':'走遍七层，唤醒白笛';
}

layers.forEach((l,i)=>{
  const b=document.createElement('button');
  const small=document.createElement('small');
  small.textContent=number(i+1);
  const name=document.createElement('span');name.textContent=l.name;
  const theme=document.createElement('span');
  theme.className='district-name';theme.textContent=themes[i].short;
  b.append(small,name,theme);
  b.setAttribute('aria-label',ordinal(i)+' '+l.name);
  b.addEventListener('click',()=>visit(i,true));
  $('route').append(b);
  $('ticks').append(document.createElement('i'));
});
function landmarks(){
  $('markers').replaceChildren();
  $('sights').replaceChildren();
  if(mode==='vista'){
    vistas.forEach(([name],i)=>{
      const btn=document.createElement('button');
      btn.textContent=name;btn.setAttribute('aria-pressed',point===i);
      btn.onclick=()=>vista(i);$('sights').append(btn);
    });
    return;
  }
  const overview=mode==='section'||mode==='overview';
  if(ride())return;
  const names=overview?layers.map(l=>l.name):layers[active].sites.map(s=>s[0]);
  names.forEach((label,i)=>{
    const pin=document.createElement('button');
    pin.hidden=true;pin.textContent=i+1;pin.setAttribute('aria-label',label);pin.title=label;
    const click=overview?()=>visit(i,true):()=>visit(active,true,point===i?-1:i);
    pin.addEventListener('click',click);
    $('markers').append(pin);
    if(overview)return;
    const name=document.createElement('button'),num=document.createElement('small');
    num.textContent=i+1;name.append(num,label);name.addEventListener('click',click);
    $('sights').append(name);
  });
}
function showFallback(){
  failed=true;walker?.stop();scene=null;pause();
  $('walk').hidden=true;
  $('compat').hidden=false;
  $('map').classList.add('failed');
  $('loading').hidden=$('city').hidden=$('markers').hidden=$('depart').hidden=true;
  $('welcome').hidden=true;
  if(ride())return visit(active,true);
  $('help').textContent='静态地图 · 可切换城区和地标';
  const img=$('fallback').firstElementChild||new Image();
  const key=mode==='overview'?'all':mode==='section'?'section':mode==='vista'?'v'+point:active+1;
  img.src='./views/'+key+'.webp?v=5';img.alt='深圳深坑 · '+$('name').textContent;
  $('fallback').replaceChildren(img);$('fallback').hidden=false;
}
function journal(open) {
  $('journal').setAttribute('aria-expanded',open);
  $('map').classList.toggle('reading',open);
  $('sheet').hidden=!open;
  $('fold').textContent=open?'−':'＋';
  $('journal-label').textContent=open?'探窟手记':'上升负荷';
  if(open)menu(false);
}
function menu(open){
  $('map').classList.toggle('menu',open);
  $('show-route').setAttribute('aria-expanded',open);
  $('show-route').textContent=open?'收起目录':'七层目录';
  if(open)journal(false);
}
function updateBook(i){
  const l=layers[i];
  $('name').textContent=l.name;
  $('area').textContent=l.area;
  $('ordinal').textContent=ordinal(i);
  $('depth').textContent=depth(i)+' m';
  $('note').textContent=l.note;
  $('burden').textContent=l.burden;
  stamp(i);
  $('location').textContent=number(i+1)+'　'+themes[i].name+'　↓ '+depth(i)+' m';
  $('up').disabled=i===0;
  $('previous').textContent=i===6?'看全图':'上一层';
  $('next').textContent=i===6?'回去打卡':'下一层';
  $('down').lastElementChild.style.transform=i===6?'rotate(180deg)':'';
  [...$('route').children].forEach((b,j)=>{
    b.classList.toggle('seen',visited.has(j));
    if(i===j)b.setAttribute('aria-current','step');
    else b.removeAttribute('aria-current');
  });
}
function showMode(){
  $('map').dataset.layer=active+1;
  $('map').dataset.mode=mode;
  if(mode==='section'&&!skyReady){paintSky($('sky'));skyReady=true}
  $('map').classList.toggle('riding',ride());
  const focused=mode==='layer'||mode==='landmark';
  $('map').classList.toggle('focused',focused);
  $('all').setAttribute('aria-pressed',mode==='overview');
  $('one').setAttribute('aria-pressed',focused);
  $('section').setAttribute('aria-pressed',mode==='section');
  $('vista').setAttribute('aria-pressed',mode==='vista');
  $('landmarks').hidden=!focused&&mode!=='vista';
  $('compass').hidden=!focused;
  $('detail').hidden=point<0;
  $('driver').hidden=$('ride-info').hidden=!ride();
  $('help').textContent=ride()?'空格 暂停　·　W / S 前进后退　·　拖动环顾':'拖动旋转　·　滚轮缩放　·　1–7 选层';
  $('depart-title').textContent=position===6?'重新观光':position>0?'继续观光':'自动观光';
}
function visit(i,focus,site=-1,{start=false,update=true,section=false,keep=false}={}) {
  if(!layers[i])return;
  pause();menu(false);held=0;alighting=null;queuedEntry=null;
  const previous=mode,changed=active!==i||start;
  active=i;
  if(!keep)position=i;
  point=focus&&layers[i].sites[site]?site:-1;
  mode=section?'section':focus?(point<0?'layer':'landmark'):'overview';
  logVisit(i);updateBook(i);showMode();
  if(changed||!(previous==='layer'||previous==='landmark')||!focus)landmarks();
  if(point>=0) {
    const place=layers[i].sites[point];
    $('place').textContent=place[0];$('caption').textContent=place[4];
  }
  [...$('sights').children].forEach((b,j)=>b.setAttribute('aria-pressed',j===point));
  if(!focus||point>=0||phone.matches||$('map').classList.contains('expanded'))journal(false);
  else if(previous!=='layer'||changed)journal(true);
  const hash=section?'#section':focus?'#'+(i+1)+(point>=0?'-'+(point+1):''):'';
  if(update&&location.hash!==hash)history.replaceState(null,'',location.pathname+location.search+hash);
  if(failed)showFallback();
  else scene?.go(state(),start);
}
function vista(i){
  if(!vistas[i])return;
  pause();menu(false);journal(false);
  mode='vista';point=i;
  showMode();landmarks();
  $('place').textContent=vistas[i][0];$('caption').textContent=vistas[i][3];
  history.replaceState(null,'',location.pathname+location.search+'#view-'+(i+1));
  if(failed)showFallback();else scene?.go(state(),true);
}
function readLocation(){
  if(walker?.active)walker.stop();
  if(/^#walk-[1-7]$/.test(location.hash)){
    const i=Number(location.hash.slice(-1))-1;
    if(walker&&!failed)return beginExplore(i,{locked:false});
    return visit(i,true,-1,{start:true,update:false});
  }
  if(/^#view-[1-6]$/.test(location.hash))return vista(Number(location.hash.slice(-1))-1);
  const match=/^#([1-7])(?:-([1-5]))?$/.exec(location.hash);
  visit(match?Number(match[1])-1:0,!!match,Number(match?.[2]||0)-1,{start:true,update:false,section:location.hash==='#section'});
}
function back(){
  if(ride())visit(Math.round(position),true,-1,{keep:true});
  else if(mode==='vista')visit(active,false);
  else if(point>=0)visit(active,true);
  else visit(active,false);
}
$('exit-detail').onclick=back;
$('all').onclick=()=>visit(active,false,-1,{keep:true});
$('section').onclick=()=>visit(active,false,-1,{section:true,keep:true});
$('vista').onclick=()=>vista(0);
$('one').onclick=()=>visit(active,true);
$('up').onclick=()=>active===6?visit(active,false):visit(active-1,true);
$('down').onclick=()=>visit(active===6?5:active+1,true);
$('journal').onclick=()=>journal($('sheet').hidden);
$('show-route').onclick=()=>menu(!$('map').classList.contains('menu'));
$('out').onclick=()=>scene?.magnify(1/1.25);
$('in').onclick=()=>scene?.magnify(1.25);
$('home').onclick=()=>scene?.go(state(),true);
phone.addEventListener('change',()=>{menu(false);journal(false)});

// Every view samples the same centreline and never skips the route between stops.
function playbackIcon(){
  const act=playing?'暂停':'继续';
  $('play').setAttribute('aria-label',act);$('play').title=act;
  $('play').innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" stroke="none" d="'+(playing?'M6 4h4v16H6zM14 4h4v16h-4z':'M6 3l15 9-15 9z')+'"/></svg>';
}
function pause(){
  playing=false;cancelAnimationFrame(animation);animation=0;
  playbackIcon();
}
function hud() {
  const survey=routes[transport],station=Math.round(position);
  const idx=dir>0?Math.min(5,Math.floor(position)):Math.max(1,Math.ceil(position));
  const at=stopRange(position)<.036;
  const tunnel=tunnelAt(position);
  const name=at?ordinal(station)+' · '+layers[station].name:tunnel?.name||(transport==='road'?'环坑公路':'深环线高架段');
  $('where').textContent=name;
  $('altitude').textContent='↓ '+Math.round(depth(position))+' m';
  $('from').textContent=layers[idx].name;
  $('to').textContent=layers[idx+dir].name;
  $('distance').textContent=(survey.at(position)/1000).toFixed(2)+' / '+(survey.length/1000).toFixed(2)+' km';
  $('travel').value=Math.round(position*10000);
  $('travel').setAttribute('aria-valuetext',name+'，深度 '+Math.round(depth(position))+' 米');
  $('travel').style.setProperty('--progress',position/6*100+'%');
  $('map').dataset.position=position.toFixed(5);
  $('map').dataset.layer=station+1;
  $('map').dataset.transport=transport;
  $('map').dataset.view=view;
  $('map').dataset.playing=String(playing);
  $('map').classList.toggle('tunnel',!!tunnel);
  $('reverse').textContent=dir>0?'下行 ↓':'上行 ↑';
  $('camera').textContent=views[view];$('speed').textContent=speed+'×';
  $('metro').setAttribute('aria-pressed',transport==='metro');
  $('road').setAttribute('aria-pressed',transport==='road');
  $('inspect').textContent='城区';
  $('dismount').textContent=alighting!==null?'取消下车':at?'下车步行':'下站下车';
  $('dismount').setAttribute('aria-pressed',alighting!==null);
  $('inspect').title='进入'+layers[station].name;
}
function locate(t,manual=false){
  const old=position;position=clamp(t,0,6);
  // Dragging the scrubber doesn't award stamps for stations that were skipped.
  if(!manual)for(let i=Math.ceil(Math.min(old,position));i<=Math.max(old,position);i++)if(!visited.has(i))logVisit(i);
  if(stopRange(position)<.036&&!visited.has(Math.round(position)))logVisit(Math.round(position));
  active=Math.round(position);scene?.drive(position,dir);
  if(manual||performance.now()-screenTick>=78){
    screenTick=performance.now();hud();
  }
}
function advance(meters) {
  const path=routes[transport];
  if(alighting!==null&&(path.at(position)+meters-path.at(alighting))*Math.sign(meters)>=0){
    beginExplore(alighting,{platform:transport==='metro',locked:false});return;
  }
  locate(path.position(path.at(position)+meters));
  if((position===6&&meters>0)||(position===0&&meters<0)){pause();held=0;hud()}
}
function tick(now){
  animation=0;
  const seconds=clamp((now-clock)*.001,0,.24);
  clock=now;
  if(ride()&&(playing||held)){
    advance(seconds*(held?held*75:dir*88*speed));
    if(playing||held)animation=requestAnimationFrame(tick);
  }
}
function play(){
  if(position===6&&dir>0||position===0&&dir<0)dir*=-1;
  playing=true;clock=performance.now();playbackIcon();hud();
  if(!animation)animation=requestAnimationFrame(tick);
}
function toggle(){
  if(playing){pause();hud()}else play();
}
function depart(autoplay=true) {
  if(failed)return;
  if(!scene){queuedEntry=()=>depart(autoplay);return}
  if(position===6&&autoplay)position=0;
  mode='ride';point=-1;dir=1;held=0;alighting=null;
  menu(false);journal(false);showMode();landmarks();
  history.replaceState(null,'',location.pathname+location.search);
  scene.go(state(),true);locate(position,true);
  if(autoplay)play();else pause();
}
function beginExplore(i,options={}){
  if(failed)return;
  if(!scene||!walker){queuedEntry=()=>beginExplore(i,{...options,locked:false});return}
  pause();held=0;alighting=null;menu(false);journal(false);
  if($('map').classList.contains('expanded'))expand();
  mode='street';active=i;position=i;point=-1;
  $('map').classList.remove('riding','focused');
  walker.open(i,options);
}
$('walk').onclick=()=>beginExplore(active,{site:mode==='landmark'?point:-1});
$('dismount').onclick=()=>{
  if(alighting!==null)alighting=null;
  else if(stopRange(position)<.036) return beginExplore(Math.round(position),{platform:transport==='metro'});
  else {alighting=dir>0?Math.ceil(position):Math.floor(position);if(!playing)play()}
  hud();
};
$('depart').onclick=()=>depart();
$('inspect').onclick=()=>visit(Math.round(position),true,-1,{keep:true});
$('exit').onclick=()=>visit(Math.round(position),false,-1,{keep:true});
$('play').onclick=toggle;
$('reverse').onclick=()=>{alighting=null;dir*=-1;scene.drive(position,dir);hud()};
$('speed').onclick=()=>{speed=speed===4?.5:speed*2;hud()};
$('camera').onclick=()=>{
  view=view==='chase'?'cab':view==='cab'?'rim':'chase';
  scene.go(state(),true);hud();
};
for(const kind of ['road','metro'])$(kind).onclick=()=>{
  transport=kind;scene.go(state(),true);hud();
};
$('travel').oninput=e=>{alighting=null;pause();locate(+e.target.value/10000,true)};
$('travel').onpointerdown=()=>{pause();hud()};
document.addEventListener('visibilitychange',()=>{if(document.hidden&&ride()){held=0;pause();hud()}});
window.addEventListener('blur',()=>{held=0});

function expand(){
  const on=$('map').classList.toggle('expanded');
  menu(false);journal(false);
  $('expand').setAttribute('aria-pressed',on);
  $('expand').querySelector('path').setAttribute('d',on?'M9 3v6H3M21 9h-6V3M15 21v-6h6M3 15h6v6':'M3 9V3h6M15 3h6v6M21 15v6h-6M9 21H3v-6');
  $('expand').title=on?'收起地图':'展开地图';
  $('expand').setAttribute('aria-label',$('expand').title);
  document.body.style.overflow=on?'hidden':'';
  document.querySelector('.site-header').inert=on;
}
$('expand').onclick=expand;
$('whistle').onclick=()=>{
  const left=layers.filter((_,i)=>!visited.has(i)).map(l=>l.name);
  $('ending-title').textContent=left.length?'白笛':'双休';
  $('message').textContent=left.length?
    '每到一层，手记上就多一枚印章。集齐七枚，才能吹响白笛。\n\n还没去过'+left.join('、')+'。':
    '我吹响白笛，电话通了。\n「妈，我没混出个人样。变牛马了。」\n「那也回家。票买了吗？」\n「牛马能上高铁吗？」\n「那我跟你爸开车来接。」\n\n过了一会儿，电话又响了。\n「你在东广场还是西广场？」';
  $('ending').showModal();
};
$('close').onclick=()=>$('ending').close();
$('ending').addEventListener('click',e=>{if(e.target===$('ending'))$('ending').close();});
window.addEventListener('hashchange',readLocation);
window.addEventListener('keydown',e=>{
  if(walker?.active||e.altKey||e.ctrlKey||e.metaKey||$('ending').open)return;
  if(e.target===$('travel')&&e.key.startsWith('Arrow'))return;
  if(/^[1-7]$/.test(e.key))visit(Number(e.key)-1,true);
  else if(e.key==='Escape') {
    if($('map').classList.contains('menu'))menu(false);
    else if($('map').classList.contains('expanded'))expand();
    else if(phone.matches&&!$('sheet').hidden)journal(false);
    else back();
  } else if(ride()&&e.code==='Space'){if(!e.repeat)toggle()}
  else if(['KeyW','KeyS'].includes(e.code)){
    if(!ride()){e.preventDefault();beginExplore(active);return}
    if(!ride())return;
    if(!e.repeat){
      pause();held=e.code==='KeyW'?1:-1;dir=held;
      advance(dir*6);clock=performance.now();hud();
      if(held)animation=requestAnimationFrame(tick);
    }
  }
  else if(e.key==='ArrowLeft'||e.key==='ArrowRight')scene?.rotate(e.key==='ArrowLeft'?28:-28,0);
  else if(e.key==='ArrowUp'||e.key==='ArrowDown'){
    if(ride()){pause();advance(e.key==='ArrowUp'?-45:45);hud()}
    else visit(active+(e.key==='ArrowDown'?1:-1),true);
  }
  else if(e.key==='+'||e.key==='=')scene?.magnify(1.2);
  else if(e.key==='-')scene?.magnify(1/1.2);
  else return;
  e.preventDefault();
});
window.addEventListener('keyup',e=>{
  if(ride()&&['KeyW','KeyS'].includes(e.code)){held=0;hud()}
});
readLocation();
try {
  const {createScene}=await import('./scene.mjs?v=6');
  // Let the poster and route picker reach the screen before starting the GPU.
  if(!document.hidden)await new Promise(done=>requestAnimationFrame(()=>setTimeout(done,0)));
  scene=await createScene({canvas:$('city'),select:i=>visit(i,true),markers:$('markers'),failure:showFallback});
  walker=mountExplore({
    scene,canvas:$('city'),
    onArrive:i=>{active=i;logVisit(i)},
    onExit:i=>visit(i,false,-1,{start:true})
  });
  if(queuedEntry)queuedEntry();
  else if(/^#walk-[1-7]$/.test(location.hash))readLocation();
  else scene.go(state(),true);
  queuedEntry=null;
  requestAnimationFrame(()=>requestAnimationFrame(()=>{
    $('loading').hidden=true;
    $('welcome').hidden=true;
  }));
} catch(error) {
  console.warn('3D scene not available',error);
  showFallback();
}
