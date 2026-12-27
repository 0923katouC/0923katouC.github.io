import {rooms} from './interiors.mjs?v=5';
import {upper} from './elevations.mjs?v=5';
import {Expedition,railMark,shortest,tangent} from './explore.mjs?v=5';
import {azimuth,clamp,depth,platformY,routes,tunnelAt} from './route.mjs?v=5';
import {layers,number,ordinal,themes} from './guide.mjs?v=5';
import {$,DirectionMap} from './street-map.mjs?v=5';

const controls={
  foot:'<kbd>WASD</kbd> 移动　<kbd>Shift</kbd> 跑　<kbd>空格</kbd> 跳　<kbd>E</kbd> 互动　<kbd>R</kbd> 地铁　<kbd>P</kbd> 停车位',
  sea:'<kbd>WASD</kbd> 游动　<kbd>空格</kbd> 上浮　<kbd>C</kbd> 下潜　<kbd>E</kbd> 互动　<kbd>R</kbd> 地铁站',
  drive:'<kbd>W</kbd> 加速　<kbd>S</kbd> 制动 / 倒车　<kbd>A D</kbd> 转向　<kbd>空格</kbd> 刹车　<kbd>E</kbd> 下车',
  rail:'<kbd>鼠标</kbd> 环顾　<kbd>V</kbd> 切换视角　<kbd>F</kbd> 倍速　到站后 <kbd>E</kbd> 下车'
};
const actions={requestStop:'下站停车',ground:'回到街面',lift:'上楼',board:'上车选站',drive:'驾驶出租车',exitCar:'靠边下车',depart:'发车',exitTrain:'开门下车',find:'拾取'};
const storeKey='cmc-shenzhen-keepsakes-1';
const mobile=matchMedia('(pointer:coarse)');
const reduce=matchMedia('(prefers-reduced-motion:reduce)');
const template=`
  <div class="zone-card">
    <span id="zone-number"></span><div><strong id="zone-title"></strong><small id="zone-note"></small></div>
  </div>
  <div id="bearing"><i id="needle">↑</i><span id="goal-title"></span><span id="to-go"></span></div>
  <div class="game-actions">
    <button id="field-map" title="街区地图和操作说明 (M)">地图 <kbd>M</kbd></button>
    <button id="leave-world">回全图</button>
  </div>
  <button id="mini" title="打开街区地图" aria-label="街区地图"><canvas id="radar" width="280" height="280"></canvas></button>
  <div id="walk-links">
    <button id="to-metro">地铁 <kbd>R</kbd></button>
    <button id="to-car">停车位 <kbd>P</kbd></button>
    <button id="to-lift">升降台 <kbd>L</kbd></button>
    <button id="to-room">探访 <kbd>I</kbd></button>
    <button id="to-item">遗物 <span id="items-count"></span></button>
  </div>
  <div id="crosshair" aria-hidden="true"></div>
  <div id="travel-dial">
    <strong id="velocity"></strong><small>km/h</small>
    <div id="drive-label"></div>
    <div class="dial-line"><div id="drive-fill"></div></div>
    <div id="drive-tools">
      <button id="switch-view">视角 <kbd>V</kbd></button>
      <button id="steering">弯道辅助 <kbd>G</kbd></button>
      <button id="turn-car">掉头 <kbd>X</kbd></button>
      <button id="train-rate">倍速 <kbd>F</kbd></button>
    </div>
  </div>
  <button id="interact" hidden></button>
  <output id="feedback" aria-live="polite" hidden></output>
  <div id="how"><span id="keys-help"></span><span id="look-help"></span></div>
  <div id="touch-controls">
    <div id="stick-zone" aria-label="移动及驾驶摇杆"><div id="stick-knob"></div></div>
    <div class="touch-pad">
      <button id="speedup">跑</button><button id="brake">跳</button><button id="dive">潜</button>
    </div>
  </div>
  <section id="rail-chooser" aria-label="深环线选站" hidden>
    <div class="station-line"><span>深环线</span><strong id="train-from"></strong></div>
    <div id="stations"></div>
    <div class="chooser-foot"><button id="cancel-rail">返回站台</button><button id="train-go">发车</button></div>
  </section>
  <div id="city-panel" hidden>
    <section class="directory">
      <header><div><small id="map-number"></small><h2 id="map-title"></h2></div><button id="resume">继续探索　×</button></header>
      <div class="panel-sections">
        <div id="sheet-map"><canvas id="plan" width="1208" height="982" aria-label="本区道路和步行路线"></canvas></div>
        <div class="pin-area">
          <h3 id="pin-title">选择目的地</h3><div id="pins"></div>
          <p id="field-note"></p>
          <p id="story"></p>
        </div>
      </div>
      <p id="guide-copy"></p>
      <footer><button id="reset-field">回到站前广场</button><button id="return-atlas">返回七层全图</button></footer>
    </section>
  </div>
`;
const set=(id,t)=>{const el=$(id);if(el.textContent!==String(t))el.textContent=t};
const toggle=(id,show)=>{$(id).hidden=!show};

export function mountExplore({scene,canvas,onExit,onArrive}){
  const root=$('explorer'),parent=$('map');
  root.innerHTML=template;
  const keepsakes=new Set();
  try{
    for(const i of JSON.parse(localStorage.getItem(storeKey)||'[]'))if(Number.isInteger(i)&&themes[i])keepsakes.add(i);
  }catch{}
  let active=false,suspended=false,raf=0,last=0,hudTime=0,tipTimer=0;
  let orienting=false,lastState='',guide=true;
  let lookPointer=null,joystick=null;
  const keys=new Set(),pad={x:0,y:0,run:false,brake:false,down:false};
  const player=new Expedition(scene.quarters);
  const nav=new DirectionMap(player);
  player.onChange=(event,arg)=>{
    if(event==='arrive') {onArrive(arg);nav.goal=null}
    if(event==='find'){
      keepsakes.add(arg);player.goal='metro';nav.goal=null;
      try{localStorage.setItem(storeKey,JSON.stringify([...keepsakes]))}catch{}
      notify('拾得「'+themes[arg].find+'」　'+themes[arg].line,6300);
    }
    if(event==='message')notify(arg,arg.length>24?6200:2800);
  };
  function notify(text,ms=3000){
    clearTimeout(tipTimer);set('feedback',text);toggle('feedback',true);
    tipTimer=setTimeout(()=>toggle('feedback',false),ms);
  }
  function clear(){
    keys.clear();pad.x=pad.y=0;pad.run=pad.brake=pad.down=false;
    lookPointer=joystick=null;
    $('stick-knob').style.transform='';
  }
  function release(){
    if(document.pointerLockElement===canvas)document.exitPointerLock?.();
  }
  function grab(){
    if(!active||suspended||mobile.matches||!canvas.requestPointerLock||
       document.pointerLockElement===canvas||player.kind==='rail'&&player.train.phase==='choose')return;
    try{
      const r=canvas.requestPointerLock();
      r?.catch(()=>{});
    }catch{}
  }
  function look(dx,dy){
    if(!active||suspended)return;
    player.lookBy(clamp(dx,-.42,.42),clamp(dy,-.36,.36));if(Math.abs(dx)+Math.abs(dy)>.002)orienting=false;
  }
  function pointToGoal(id){
    if(player.kind!=='foot')return;
    if(player.onTrail){
      player.yaw=tangent(player.t,player.offset)-azimuth(player.i)+(Math.round(player.t)<player.t?Math.PI:0);
      player.pitch=0;notify('沿路肩步道前进，走到站台附近就能进入城区');return;
    }
    if(player.onDeck){nav.face();notify('按顶端箭头找到升降台，在光圈内按 E 下楼');return}
    if(id==='lift'&&!upper[player.i]){notify('水下可直接按空格上浮、按 C 下潜');return}
    nav.select(id);nav.face();orienting=true;guide=true;
    notify('已指向'+nav.goal.name+'。按住前进跟随路标，转动视角可自行选路。',2300);
  }
  function action(){
    const p=player,act=p.interact(keepsakes.has(p.i));
    if(!act){
      if(p.lifting)return;
      if(p.kind==='rail')notify('到站后可以下车');
      else notify('靠近车门或遗物后按 E。按 M 选目的地。');
      return;
    }
    orienting=false;
    if(act==='lift'||act==='ground'){clear();nav.goal=null;player.goal='lift';notify(act==='lift'?upper[p.i].invert?'重力反转 · 移入倒悬步廊':'正在前往'+upper[p.i].name:'正在返回街面')}
    if(act==='board'){release();clear();showSelector()}
    if(act==='depart'||act==='exitTrain') {clear();toggle('rail-chooser',false);grab()}
    if(act==='exitTrain') {nav.goal=null;notify('到站了。沿坡道直走出站。',3600)}
    if(act==='drive'){
      clear();grab();notify(mobile.matches?'向上推摇杆起步，左右转向。停稳后可以下车。':'W 起步，A / D 控制方向。G 开关弯道辅助。',4100);
    }
    if(act==='exitCar'){nav.goal=null;clear();grab()}
    sync(true);
  }
  function showSelector(){
    const tr=player.train;
    set('train-from','从 '+layers[tr.from].name+' 出发');
    $('stations').replaceChildren();
    layers.forEach((l,i)=>{
      const b=document.createElement('button');
      b.disabled=i===tr.from;
      b.setAttribute('aria-pressed',tr.target===i);
      const n=document.createElement('span');n.textContent=number(i+1);
      const title=document.createElement('span');title.textContent=l.name;
      const km=Math.abs(routes.metro.at(tr.from)-routes.metro.at(i));
      const sub=document.createElement('small');sub.textContent=b.disabled?'本站':(km/1000).toFixed(1)+' km';
      b.append(n,title,sub);
      b.onclick=()=>{player.choose(i);showSelector()};
      $('stations').append(b);
    });
    set('train-go','开往'+layers[tr.target].name+'　↵');
    toggle('rail-chooser',true);
  }
  function cancelBoard(){
    const i=player.train.from;player.train.phase='waiting';player.train.target=i;
    player.place(i,0,railMark,platformY,0);player.pitch=0;
    toggle('rail-chooser',false);clear();grab();sync(true);
  }

  function map(open){
    if(!active)return;
    suspended=open;clear();
    toggle('city-panel',open);
    if(!open){canvas.focus({preventScroll:true});grab();last=performance.now();request();return}
    release();
    const i=player.i,zone=themes[i],canRoute=player.kind==='foot'&&!player.onTrail;
    set('map-title',zone.name);
    set('map-number',ordinal(i)+'　·　'+layers[i].name);
    $('city-panel').classList.toggle('no-plan',!canRoute);
    if(canRoute){
      nav.show(id=>{map(false);pointToGoal(id)});
      set('field-note',zone.hint+' 选「'+rooms[i].name+'」可步行进屋。');
      set('story',keepsakes.has(i)?'「'+zone.find+'」 '+zone.line:'第 '+(i+1)+' 件遗物还在这一层。');
    }else{
      set('field-note',player.kind==='drive'?'W 加速，S 减速或倒车，A / D 转向。空格刹车，G 开关弯道辅助，X 停车掉头，V 切换视角。停稳后按 E 下车。':player.kind==='rail'?'V 切换视角，F 调整车速。列车到站后按 E 下车。':'沿路肩前行，靠近车站时可以进入城区。');
      set('story',layers[i].burden);
    }
    set('guide-copy',mobile.matches?'左侧摇杆移动或操控车辆，右侧滑动转动视角。靠近车门和遗物时，点屏幕下方的金色按钮。':'WASD 移动，鼠标环顾，Shift 奔跑，空格跳跃或上浮，C 下潜。E 互动，R 指向地铁，P 指向车辆，Q 寻找遗物，L 指向升降台，I 探访室内。Esc 释放鼠标，M 开关地图。');
  }
  function assist(){
    const c=player.car;
    c.assist=!c.assist;
    notify(c.assist?'弯道辅助已开，仍需自己加速和制动':'弯道辅助已关，使用 A / D 转向');
  }
  function uturn(){
    if(Math.abs(player.car.speed)>.6){notify('请先停车再掉头');return}
    player.car.heading+=Math.PI;player.look=0;player.car.steer=0;notify('已掉头');
  }
  function changeRate(){
    const tr=player.train;tr.rate=({1:3,3:6,6:10,10:1})[tr.rate]||1;
    notify('地铁行程速度 '+tr.rate+'×');
  }
  function changeCamera(){
    if(player.kind==='rail'){
      if(player.passenger){player.passenger=false;player.chase=false}
      else if(!player.chase)player.chase=true;
      else {player.chase=false;player.passenger=true}
    } else player.chase=!player.chase;
    player.look=0;player.pitch=player.chase?0:-.04;
    notify(player.chase?'跟车视角':player.passenger?'乘客视角':player.kind==='drive'?'驾驶视角':'车头视角',1250);
  }
  function sync(force=false) {
    const p=player,i=p.i,foot=p.kind==='foot',rail=p.kind==='rail',drive=p.kind==='drive',tr=p.train;
    const choosing=rail&&tr.phase==='choose';
    const key=[p.kind,i,p.wet,choosing,p.onTrail,p.onDeck,!!p.lifting,tr.target].join(':');
    if(key!==lastState||force){
      root.dataset.kind=p.kind;
      root.classList.toggle('in-water',p.wet);
      root.classList.toggle('choosing',choosing);
      root.classList.toggle('on-trail',p.onTrail);
      root.style.setProperty('--zone-color','#'+themes[i].color.toString(16).padStart(6,'0'));
      set('zone-number',number(i+1));
      set('zone-title',foot&&!p.onTrail?themes[i].name:rail?'深环线 · '+layers[tr.target].name:'环坑公路');
      toggle('mini',foot&&!p.onTrail);
      toggle('walk-links',foot&&!p.onTrail&&!p.onDeck&&!p.lifting);
      toggle('to-lift',!!upper[i]);
      toggle('bearing',foot&&!p.onTrail);
      toggle('travel-dial',!foot&&!choosing);
      toggle('steering',drive);
      toggle('turn-car',drive);
      toggle('train-rate',rail);
      toggle('rail-chooser',choosing);
      set('brake',drive?'刹车':p.wet?'浮':'跳');
      set('speedup',drive?'加速':p.wet?'快游':'跑');
      $('keys-help').innerHTML=controls[p.wet?'sea':p.kind];
      parent.dataset.layer=i+1;
      lastState=key;
    }
    const act=p.action(keepsakes.has(i));
    const use=act&&!choosing&&(!drive||Math.abs(p.car.speed)<.6)&&!(act==='read'&&p.elapsed-p.readAt<5.9&&p.readAt!=null);
    toggle('interact',!!use);
    if(use)set('interact',(mobile.matches?'':'E　')+(act==='read'?rooms[i].action:act==='lift'?'前往'+upper[i].name:actions[act])+(act==='find'?'「'+themes[i].find+'」':''));
    set('look-help',document.pointerLockElement===canvas?'Esc 释放鼠标 · M 地图':'点画面锁定鼠标 · 拖动也可环顾');
    set('items-count',keepsakes.size+'/7');
    if(foot&&!p.onTrail){
      if(!nav.goal||nav.zone!==i||p.goal!==nav.goal.id)nav.select(p.goal);
      nav.draw();const near=nav.goal.id==='car'?act==='drive':nav.distance<3;
      set('goal-title',near?'已到达 '+nav.goal.name:nav.goal.name);
      set('to-go',Math.round(nav.distance)+' m');
      $('needle').style.transform='rotate('+(p.inverted?-nav.bearing():nav.bearing())+'rad)';
      set('zone-note',p.interior()?rooms[i].name:p.lifting?'升降台运行中':p.onDeck?upper[i].name:p.d< -6?'深环线站台':p.d<36&&Math.abs(p.x)<5?'站内通道':(i===0?'地面':'地表下 '+depth(i)+' m')+'　·　'+themes[i].local);
    }else {
      const path=routes[rail?'metro':'road'];
      const stop=rail?tr.target:clamp(Math.round(p.t+.5*Math.sign(Math.cos(p.car.heading-tangent(p.t,p.car.dr)))),0,6);
      const remaining=Math.abs(path.at(stop)-path.at(p.t));
      const speed=rail?tr.speed:p.car.speed;
      const kmh=Math.round(Math.abs(speed)*3.6);
      set('zone-note',(tunnelAt(p.t)?.name||'↓ '+Math.round(depth(p.t))+' m')+'  ·  '+(rail?'距站 ':layers[stop].name+' ')+Math.round(remaining)+' m');
      set('velocity',String(kmh));
      set('drive-label',rail?tr.phase==='arrived'?'到站 · 车门已开':tr.rate+'×　运行中':(speed<0?'R':'D')+'　'+(p.car.contact>0?'护栏减速':p.car.assist?'弯道辅助':'手动驾驶'));
      $('drive-fill').style.width=100*clamp(path.at(p.t)/path.length,0,1)+'%';
      $('steering').setAttribute('aria-pressed',p.car.assist);
      $('turn-car').disabled=drive&&Math.abs(p.car.speed)>.6;
    }
    root.dataset.level=p.lifting?'lift':p.onDeck?'deck':p.onTrail?'trail':'street';
    root.dataset.layer=i+1;
    root.dataset.x=p.x.toFixed(2);root.dataset.d=p.d.toFixed(2);root.dataset.y=p.y.toFixed(2);
    root.dataset.yaw=p.yaw.toFixed(3);root.dataset.pitch=p.pitch.toFixed(3);
    root.dataset.t=p.t.toFixed(5);root.dataset.action=act||'';
    root.dataset.phase=rail?tr.phase:'';
    root.dataset.offset=drive?p.car.dr.toFixed(3):'';
    root.dataset.speed=(drive?p.car.speed:rail?tr.speed:Math.hypot(p.u,p.v)).toFixed(2);
  }
  function request(){if(!raf&&active&&!suspended)raf=requestAnimationFrame(tick)}
  function tick(now) {
    raf=0;if(!active||suspended)return;
    const dt=clamp((now-last)/1000,0,.16);last=now;
    let f=Number(keys.has('KeyW'))-Number(keys.has('KeyS'))+pad.y;
    const s=Number(keys.has('KeyD'))-Number(keys.has('KeyA'))+pad.x;
    const side=Number(keys.has('ArrowRight'))-Number(keys.has('ArrowLeft'));
    const vert=Number(keys.has('ArrowUp'))-Number(keys.has('ArrowDown'));
    if(side||vert)look(side*dt*1.97,vert*dt*1.52);
    if(orienting&&player.kind==='foot'&&!player.onTrail&&!player.onDeck&&!player.lifting){
      if(Math.abs(s)>.1||f<0)orienting=false;
      else if(f>0){
        nav.tick();
        if(nav.distance<1.12&&!(nav.goal.id==='car'&&player.action()!=='drive'))f=0;
        else {
          const angle=shortest(nav.bearing());
          player.yaw+=angle*Math.min(1,dt*21);
          if(Math.abs(angle)>.26)f=0;
        }
      }
    }
    player.tick({forward:clamp(f,-1,1),side:clamp(s,-1,1),fast:keys.has('ShiftLeft')||keys.has('ShiftRight')||pad.run,brake:keys.has('Space')||pad.brake,descend:keys.has('KeyC')||pad.down},dt);
    if(now-hudTime>70){hudTime=now;sync()}
    const state=player.view(reduce.matches);
    if(mobile.matches&&innerHeight>innerWidth*1.24){
      state.fov=player.kind==='rail'?83:player.kind==='drive'?86:91;
    }
    state.found=keepsakes.has(player.i);
    state.path=player.kind==='foot'&&!player.onTrail&&!player.onDeck&&!player.lifting&&guide?nav.line:null;
    scene.enter(state);request();
  }
  function stop(){
    if(!active)return;
    active=false;cancelAnimationFrame(raf);raf=0;
    clear();release();clearTimeout(tipTimer);
    root.hidden=true;parent.classList.remove('exploring');
    document.querySelector('.site-header').inert=false;
    document.body.style.overflow='';toggle('feedback',false);toggle('city-panel',false);
  }
  function leave(){
    const i=player.i;
    stop();onExit(i);
  }
  function open(i,{site=-1,platform=false,locked=true}={}){
    if(active)stop();
    active=true;suspended=false;orienting=false;clear();player.start(i,site);
    if(platform){player.place(i,0,railMark,platformY,0);player.pitch=-.05}
    if(keepsakes.has(i)&&site<0)player.goal='metro';
    parent.classList.add('exploring');
    parent.dataset.mode='street';
    root.hidden=false;
    document.querySelector('.site-header').inert=true;
    document.body.style.overflow='hidden';
    history.replaceState(null,'',location.pathname+location.search+'#walk-'+(i+1));
    canvas.focus({preventScroll:true});
    if(locked)grab();
    sync(true);last=performance.now();request();
    if(platform)notify('已下车，向前走出站',3800);
    else if(mobile.matches)notify('左手摇杆移动，右手滑动环顾。点地图选择目的地。',3800);
    else if(!locked)notify('点画面锁定鼠标，按 Esc 释放。按 M 选择目的地。',3800);
  }


  function keydown(e){
    if(!active||e.altKey||e.metaKey||e.ctrlKey)return;
    const code=e.code,rail=player.kind==='rail',drive=player.kind==='drive';
    if(code==='Tab')return;
    e.preventDefault();
    if(suspended){
      if(!e.repeat&&(code==='KeyM'||code==='Escape'||code==='Enter'))map(false);
      return;
    }
    if(rail&&player.train.phase==='choose'){
      if(e.repeat)return;
      if(code==='Escape')return cancelBoard();
      if(code==='KeyE'||code==='Enter')return action();
      if(/^[1-7]$/.test(e.key))player.choose(Number(e.key)-1);
      if(['ArrowDown','ArrowUp','KeyS','KeyW'].includes(code)){
        const d=code==='KeyW'||code==='ArrowUp'?-1:1;
        const t=player.train.target+d;
        player.choose(t===player.train.from?t+d:t);
      }
      showSelector();return;
    }
    if(code==='Escape'){
      if(!document.pointerLockElement)map(true);else release();return;
    }
    if(code==='KeyM'||code==='KeyH'){if(!e.repeat)map(true);return}
    keys.add(code);
    if(e.repeat)return;
    if(code==='KeyE'||code==='Enter')action();
    if(code==='KeyR')pointToGoal('metro');
    if(code==='KeyP')pointToGoal('car');
    if(code==='KeyI')pointToGoal('room');
    if(code==='KeyL')pointToGoal('lift');
    if(code==='KeyQ')pointToGoal('find');
    if(code==='KeyV'&&(drive||rail))changeCamera();
    if(drive&&code==='KeyG')assist();
    if(drive&&code==='KeyX')uturn();
    if(rail&&code==='KeyF')changeRate();
    if(code==='KeyB'&&player.kind==='foot'){guide=!guide;notify(guide?'地面指路已开启':'地面指路已关闭')}
  }
  window.addEventListener('keydown',keydown);
  window.addEventListener('keyup',e=>keys.delete(e.code));
  window.addEventListener('blur',()=>{if(active)clear()});
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden&&active&&!suspended&&player.train.phase!=='choose')map(true);
  });
  document.addEventListener('pointerlockchange',()=>{
    if(!active)return;
    if(document.pointerLockElement!==canvas){clear()}
    sync();
  });
  canvas.addEventListener('pointerdown',e=>{
    if(!active||suspended||document.pointerLockElement===canvas)return;

    if(lookPointer===null){
      lookPointer={id:e.pointerId,x:e.clientX,y:e.clientY,moved:false};
      canvas.setPointerCapture(e.pointerId);
    }
  });
  canvas.addEventListener('pointermove',e=>{
    if(!active||suspended||document.pointerLockElement===canvas||!lookPointer||e.pointerId!==lookPointer.id)return;
    const dx=e.clientX-lookPointer.x,dy=e.clientY-lookPointer.y;
    if(Math.hypot(dx,dy)>.72)lookPointer.moved=true;
    lookPointer.x=e.clientX;lookPointer.y=e.clientY;
    const k=e.pointerType==='touch'?.0059:.0041;look(dx*k,-dy*k);
  });
  canvas.addEventListener('pointerup',e=>{
    if(!lookPointer||e.pointerId!==lookPointer.id)return;
    if(e.pointerType==='mouse'&&!lookPointer.moved&&active)grab();
    lookPointer=null;
  });
  canvas.addEventListener('pointercancel',()=>{lookPointer=null});
  document.addEventListener('mousemove',e=>{
    if(active&&!suspended&&document.pointerLockElement===canvas)look(e.movementX*.00245,-e.movementY*.00245);
  });
  const stick=$('stick-zone');
  const shiftStick=e=>{
    const rect=stick.getBoundingClientRect(),dx=e.clientX-rect.x-rect.width/2,dy=e.clientY-rect.y-rect.height/2;
    const r=Math.max(1,Math.hypot(dx,dy)/(rect.width*.32));
    pad.x=clamp(dx/(rect.width*.32*r),-1,1);pad.y=clamp(-dy/(rect.height*.32*r),-1,1);
    if(Math.abs(pad.x)<.1)pad.x=0;if(Math.abs(pad.y)<.1)pad.y=0;
    $('stick-knob').style.transform='translate('+dx/r+'px,'+dy/r+'px)';
  };
  stick.onpointerdown=e=>{joystick=e.pointerId;stick.setPointerCapture(joystick);shiftStick(e)};
  stick.onpointermove=e=>{if(e.pointerId===joystick)shiftStick(e)};
  stick.onlostpointercapture=()=>{joystick=null;pad.x=pad.y=0;$('stick-knob').style.transform=''};
  for(const [id,key] of [['speedup','run'],['brake','brake'],['dive','down']]){
    $(id).onpointerdown=e=>{$(id).setPointerCapture(e.pointerId);pad[key]=true};
    $(id).onlostpointercapture=()=>{pad[key]=false};
  }
  $('to-metro').onclick=()=>pointToGoal('metro');
  $('to-car').onclick=()=>pointToGoal('car');
  $('to-room').onclick=()=>pointToGoal('room');
  $('to-lift').onclick=()=>pointToGoal('lift');
  $('to-item').onclick=()=>pointToGoal('find');
  $('interact').onclick=action;
  $('switch-view').onclick=changeCamera;
  $('turn-car').onclick=uturn;
  $('train-rate').onclick=changeRate;
  $('steering').onclick=assist;
  $('field-map').onclick=$('mini').onclick=()=>map(true);
  $('resume').onclick=()=>map(false);
  $('reset-field').onclick=()=>{player.reset();nav.goal=null;map(false);sync(true)};
  $('return-atlas').onclick=$('leave-world').onclick=leave;
  $('cancel-rail').onclick=cancelBoard;
  $('train-go').onclick=action;
  return {open,stop,get active(){return active}};
}
