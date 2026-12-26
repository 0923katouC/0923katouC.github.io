// A painted, stationary backdrop behind the interactive 3D cutaway.
export function paintSky(canvas) {
  const ctx=canvas.getContext('2d');
  function draw(){
    let seed=741;
    const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    const w=canvas.clientWidth,h=canvas.clientHeight,d=Math.min(1.6,devicePixelRatio||1);
    if(!w||!h)return;
    canvas.width=Math.round(d*w); canvas.height=Math.round(d*h);
    ctx.scale(d,d);
    const field=(x,y,r,c)=>{
      const g=ctx.createRadialGradient(x,y,0,x,y,r);
      g.addColorStop(0,c);g.addColorStop(1,'transparent');
      ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2);
    };
    const circle=(x,y,r,c)=>{
      ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle=c;ctx.fill();
    };
    const polygon=(points,c)=>{
      ctx.beginPath();points.forEach(([x,y])=>ctx.lineTo(x,y));ctx.closePath();ctx.fillStyle=c;ctx.fill();
    };
    const fade=(x,y,a,b,stops)=>{
      const g=ctx.createLinearGradient(x,y,a,b);
      stops.forEach(([v,c])=>g.addColorStop(v,c));return g;
    };
    const screen=w<=980?.62:.472;
    const horizon=w<=980?h*.165:h*.232;
    ctx.fillStyle=fade(0,0,0,h,[[0,'#215060'],[.2,'#467d7f'],[.39,'#22425b'],[.66,'#192748'],[1,'#090f22']]);
    ctx.fillRect(0,0,w,h);
    field(w*screen,.025*h,Math.max(240,h*.65),'#b4e6bdde');
    field(w*screen,.54*h,w*.34,'#597594a0');
    field(w*screen,.92*h,h*.44,'#2667877d');
    for(let j=0;j<10;j++){
      const x=w*screen+(rand()-.5)*w*.48,s=rand()*w*.052;
      polygon([[x,0],[x+s,0],[x+s-w*.15,h*.74],[x-w*.22,h*.74]],fade(0,0,0,h*.63,[[0,'#fff9ce16'],[1,'#b7f3fc00']]));
    }
    // Far ridges recede into an illuminated morning haze.
    for(let i=0;i<3;i++){
      const pts=[[0,h]];
      let drift=0;
      for(let x=0;x<w+8;x+=7){
        drift=.91*drift+(rand()-.52)*10;
        const y=horizon*(.58+.21*i+.117*Math.sin(x*.014+i)+.084*Math.cos(x*.031+i))+drift;
        pts.push([x,y]);
      }
      pts.push([w,h]);
      polygon(pts,fade(0,horizon*.43,0,horizon*2.05,[[0,'#17505d88'],[1,'#17475600']]));
    }
    for(let j=0;j<95;j++){
      const x=rand()*w, y=horizon*(.67+.75*rand()), len=w*(.011+.085*rand());
      ctx.beginPath();ctx.ellipse(x,y,len,1+rand()*4,0,0,2*Math.PI);
      ctx.fillStyle='#dff7e210';ctx.fill();
    }
    for(let layer=0;layer<3;layer++){
      for(let x=-4;x<w;) {
        const b=4+rand()*(9+layer*6),y=horizon*(1.11+.42*layer)+rand()*h*.116-h*.12*rand()**4;
        ctx.fillStyle=fade(0,y,0,y+h*.29,[[0,'#07293b57'],[1,'#132d4800']]);
        ctx.fillRect(x,y,b,h*.29);ctx.fillRect(x+2,y-4,b*.53,5);
        if(rand()<.12)ctx.fillRect(x+b*.44,y-18,1.6,18);
        for(let p=0;p<11;p++) {
          ctx.fillStyle=rand()<.29?'#ffd07a4d':'#c9ffff2a';
          ctx.fillRect(x+1+rand()*(b-2),y+rand()*h*.185,1.46,1.62);
        }
        x+=b+rand()*6;
      }
    }
    // Dark walls, broken ledges, distant lights and drifting dust.
    for(const dir of [-1,1]) {
      const edge=x=>dir===1?w-x:x;
      for(let j=0;j<4;j++) {
        const pts=[[edge(0),0]];
        for(let i=0;i<38;i++){
          const y=h*i/36;
          const b=w*(.17+.071*Math.cos(i*.31+j)+.058*rand()+.044*(3-j)-.12*Math.exp(-i/8));
          pts.push([edge(b),y],[edge(b*(1+.04*rand())),y+5]);
        }
        pts.push([edge(0),h]);
        polygon(pts,'#06172c38');
      }
    }
    ctx.fillStyle=fade(0,0,w,0,[[0,'#041525e6'],[.19,'#091f2c99'],[.39,'#071a2500'],[.6,'#071a2500'],[.87,'#0614298a'],[1,'#091328df']]);
    ctx.fillRect(0,0,w,h);
    for(let i=0;i<420;i++) {
      const x=rand()*w, y=rand()*h, s=.22+rand()**3*1.18;
      circle(x,y,s,i%3?'#d2f6fb70':'#ffdb8099');
      if(i%17===0)field(x,y,s*8,'#ffb55e6b');
    }
    for(let i=0;i<11;i++){
      const x=w*screen+(rand()-.5)*w*.53,y=horizon*(.08+.76*rand()),s=2+rand()*5.5;
      ctx.beginPath();ctx.moveTo(x-s,y-s*.3);
      ctx.quadraticCurveTo(x-s*.32,y-s*.43,x,y+s*.18);
      ctx.quadraticCurveTo(x+s*.48,y-s*.45,x+s,y-s*.17);
      ctx.strokeStyle='#0d324195';ctx.lineWidth=1.13;ctx.stroke();
    }
  }
  new ResizeObserver(draw).observe(canvas);
  draw();
}
