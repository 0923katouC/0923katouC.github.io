// Metre coordinates. The rim is y=0, +y points up. One route unit runs
// from a station to the next. Camera, track, road and rock use one survey.
export const radius=500, bottom=800, entrance=56, drop=(bottom-entrance)/6;
export const period=256, interval=270, first=-31, last=6*interval+31;
export const tau=2*Math.PI, turn=tau*interval/period, origin=-3*(turn-tau);
export const clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
export const lerp=(a,b,k)=>a+(b-a)*k;
export const smooth=x=>{ x=clamp(x,0,1);return x*x*(3-2*x); };
export const azimuth=t=>origin+t*turn;
export const polar=(a,r,y)=>[Math.sin(a)*r,y,-Math.cos(a)*r];
export const stopRange=t=>Math.abs(t-Math.round(t));

// Level platforms, with eased gradients at both ends of the grade.
function grade(t) {
  if(t<=0||t>=6)return clamp(t,0,6);
  const i=Math.floor(t),v=clamp((t-i-.086)/.828,0,1),b=.078;
  const f=x=>x<b?x*x/(2*b):x-b/2;
  return i+(v<.5?f(v)/(1-b):1-f(1-v)/(1-b));
}
export const depth=t=>entrance+drop*grade(t);
export const roadRadius=t=>395-25*grade(t)+smooth((stopRange(t)-.09)/.16)*(9*Math.sin(11*t)+6*Math.cos(18*t));
export const point=(t,offset=0,dy=0)=>polar(azimuth(t),roadRadius(t)+offset,dy-depth(t));
export const stationScale=i=>15.3-i*.27;
export function district(i,x,y,z) {
  const r=roadRadius(i)+64;
  return polar(azimuth(i)+x*stationScale(i)/r,r-z*10.8,y*(i===0?14:15.8)-depth(i));
}
export const tunnelNames=['梅林','沙河','彩田','春风','莲花','滨海'];
export const sections=Array.from({length:6},(_,i)=>[
  {a:i+(51+i%3*6)/interval,b:i+(67+i%3*6)/interval,name:tunnelNames[i]+'隧道'},
  {a:i+(175-i%3*7)/interval,b:i+(197-i%3*7)/interval,name:['龙华','侨城','深南','皇岗','科苑','后海'][i]+'隧道'}
]).flat();
export const tunnelAt=t=>sections.find(s=>t>=s.a&&t<=s.b);
export const nearPortal=t=>sections.some(s=>Math.abs(s.a-t)<.011||Math.abs(s.b-t)<.011);
export const lanes={metro:{offset:-18.5,y:5.13},road:{offset:-4.98,y:.32}};
export const vehiclePoint=(t,mode)=>point(t,lanes[mode].offset,lanes[mode].y);

// Invert an arc length table rather than advancing by angle. Travel speed
// stays constant on the tighter turns at the base and across the portals.
function survey(mode){
  const n=interval*6*4, distances=new Float64Array(n+1);
  let old=vehiclePoint(0,mode);
  for(let j=1;j<=n;j++) {
    const p=vehiclePoint(j*6/n,mode);
    distances[j]=distances[j-1]+Math.hypot(...p.map((v,k)=>v-old[k]));
    old=p;
  }
  return {
    length:distances[n],
    at(t){
      const i=clamp(t,0,6)*n/6,a=Math.min(n-1,Math.floor(i));
      return lerp(distances[a],distances[a+1],i-a);
    },
    position(m) {
      const d=clamp(m,0,distances[n]);
      let a=0,b=n;
      while(b-a>1){
        const mid=(a+b)>>>1;
        if(distances[mid]<d)a=mid;else b=mid;
      }
      return (a+(d-distances[a])/(distances[b]-distances[a]))*6/n;
    }
  };
}
export const routes={metro:survey('metro'),road:survey('road')};
