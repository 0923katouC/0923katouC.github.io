import {layers,number,ordinal} from './guide.mjs';
import {paintSky} from './sky.mjs';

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

let active=0,solo=false,point=-1,scene,failed=false;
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
  b.append(small,l.name);
  b.setAttribute('aria-label',ordinal(i)+' '+l.name);
  b.addEventListener('click',()=>visit(i,true));
  $('route').append(b);
});
function landmarks(){
  $('markers').replaceChildren();
  $('sights').replaceChildren();
  layers[active].sites.forEach(([label],i)=>{
    const pin=document.createElement('button'), name=document.createElement('button');
    pin.hidden=true;pin.textContent=i+1;pin.setAttribute('aria-label',label);pin.title=label;
    const num=document.createElement('small');
    num.textContent=i+1;
    name.append(num,label);
    const click=()=>visit(active,true,point===i?-1:i);
    name.addEventListener('click',click);pin.addEventListener('click',click);
    $('sights').append(name);$('markers').append(pin);
  });
}
function showFallback() {
  failed=true;scene=null;
  $('map').classList.add('failed');
  $('loading').hidden=$('city').hidden=$('markers').hidden=$('beacon').hidden=true;
  $('help').textContent='当前显示静态地图 · 可切换城区和地标';
  const img=$('fallback').firstElementChild || new Image();
  img.src=solo?'./views/'+(active+1)+'.webp':'./views/all.webp';
  img.alt=solo?layers[active].name+'微缩城区':'来自深圳七层全图';
  $('fallback').replaceChildren(img);
  $('fallback').hidden=false;
}
function visit(i,focus,site=-1,{start=false,update=true}={}) {
  if(!layers[i])return;
  const changed=active!==i||start;
  active=i;solo=focus;point=focus&&layers[i].sites[site]?site:-1;
  const l=layers[i];
  logVisit(i);
  $('map').classList.toggle('focused',solo);
  $('map').classList.toggle('zoomed',point>=0);
  $('map').dataset.layer=i+1;
  $('map').dataset.mode=solo?(point<0?'layer':'landmark'):'overview';
  $('all').setAttribute('aria-pressed',!solo);
  $('one').setAttribute('aria-pressed',solo);
  $('landmarks').hidden=!solo;
  $('detail').hidden=point<0;
  if(changed) {
    $('name').textContent=l.name;
    $('area').textContent=l.area;
    $('ordinal').textContent=ordinal(i);
    $('depth').textContent=l.depth+' m';
    $('note').textContent=l.note;
    $('burden').textContent=l.burden;
    stamp(i);landmarks();
    if(!start&&!matchMedia('(prefers-reduced-motion:reduce)').matches) {
      document.querySelector('.page').animate([{transform:'translateY(5px)',opacity:.74},{transform:'none',opacity:1}],{duration:200});
    }
  }
  if(point>=0){
    const site=l.sites[point];
    $('place').textContent=site[0];
    $('caption').textContent=site[4];
  }
  [...$('route').children].forEach((b,j)=>{
    b.classList.toggle('seen',visited.has(j));
    if(i===j)b.setAttribute('aria-current','step');
    else b.removeAttribute('aria-current');
  });
  [...$('sights').children].forEach((b,j)=>b.setAttribute('aria-pressed',j===point));
  $('area-title').textContent=ordinal(i)+' · '+l.name;
  $('lower-no').disabled=i===0;
  $('higher-no').disabled=i===6;
  $('up').disabled=i===0;
  $('previous').textContent=i===6?'看全图':'上一层';
  $('next').textContent=i===6?'回去打卡':'下一层';
  $('down').lastElementChild.style.transform=i===6?'rotate(180deg)':'';
  $('help').textContent=solo?'拖动旋转 · 点选地标 · Esc 返回':'拖动旋转 · 滚轮缩放 · 点选城区';
  const hash=solo?'#'+(i+1)+(point>=0?'-'+(point+1):''):'';
  if(update&&location.hash!==hash)history.replaceState(null,'',location.pathname+location.search+hash);
  if(failed)showFallback();
  else scene?.go(i,solo,point,start);
}
function readLocation(){
  const match=/^#([1-7])(?:-([1-5]))?$/.exec(location.hash);
  visit(match?Number(match[1])-1:0,!!match,Number(match?.[2]||0)-1,{start:true,update:false});
}
function back(){
  if(point>=0)visit(active,true);
  else visit(active,false);
}
$('exit-detail').onclick=back;
$('all').onclick=()=>visit(active,false);
$('one').onclick=$('beacon').onclick=()=>visit(active,true);
$('up').onclick=()=>active===6?visit(active,false):visit(active-1,true);
$('lower-no').onclick=()=>visit(active-1,true);
$('higher-no').onclick=()=>visit(active+1,true);
$('down').onclick=()=>visit(active===6?5:active+1,true);
$('out').onclick=()=>scene?.magnify(1/1.25);
$('in').onclick=()=>scene?.magnify(1.25);
$('home').onclick=()=>visit(active,solo);
function expand(){
  const on=$('map').classList.toggle('expanded');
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
  if(e.altKey||e.ctrlKey||e.metaKey||$('ending').open)return;
  if(/^[1-7]$/.test(e.key))visit(Number(e.key)-1,true);
  else if(e.key==='Escape') {
    if($('map').classList.contains('expanded'))expand();
    else back();
  } else if(e.key==='ArrowLeft'||e.key==='ArrowRight')scene?.rotate(e.key==='ArrowLeft'?28:-28,0);
  else if(e.key==='ArrowUp'||e.key==='ArrowDown')visit(active+(e.key==='ArrowDown'?1:-1),true);
  else if(e.key==='+'||e.key==='=')scene?.magnify(1.2);
  else if(e.key==='-')scene?.magnify(1/1.2);
  else return;
  e.preventDefault();
});

readLocation();
paintSky($('sky'));
try {
  const {createScene}=await import('./scene.mjs');
  scene=createScene({canvas:$('city'),select:i=>visit(i,true),markers:$('markers'),lamp:$('beacon'),failure:showFallback});
  scene.go(active,solo,point,true);
  $('loading').hidden=true;
} catch(error) {
  console.warn('3D scene not available',error);
  showFallback();
}
