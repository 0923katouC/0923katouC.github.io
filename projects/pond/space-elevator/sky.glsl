// Camera-space ray in a co-rotating east/up/south frame, all distances here in km.
uniform vec3 sunDir, pos, rightDir, topDir, frontDir;
uniform float sim, exposure, density, signY;
uniform vec3 vehicle;
uniform sampler2D earth, cities, cover, sky, coast, coarse, localLand, ma, mb, ocean, flecks;
uniform highp sampler3D volume;
varying vec2 st;
const float PI=3.14159265359, R=6378.137, A=9.405*PI/180., LAT=.394*PI/180.;
const vec3 zenith=vec3(.125,.363,.638);
const vec3 seaHaze=vec3(.67,.78,.85);
float sat(float a){return clamp(a,0.,1.);}
vec2 globeUV(vec3 p){
 float y=p.y*cos(LAT)+p.z*sin(LAT), z=p.z*cos(LAT)-p.y*sin(LAT);
 return vec2(.5+(atan(p.x,y)+A)/(2.*PI),.5-asin(clamp(z,-1.,1.))/PI);
}
vec3 space(vec3 ray,float h){
 // Fixed star field in the inertial frame. Keep the bright foreground exposure in orbit.
 float a=sim*.00007292115, c=cos(a), s=sin(a);
 vec3 d=vec3(c*ray.x+s*ray.y,c*ray.y-s*ray.x,ray.z);
 vec2 uv=vec2(atan(d.z,d.x)/(2.*PI)+.5,.5+asin(clamp(d.y,-1.,1.))/PI);
 float lens=clamp(1.-length(st-.5)*.5,.55,1.);
 float cosSun=dot(sunDir,ray);
 vec3 col=vec3(.0075,.012,.023);
 float noise=texture2D(flecks,uv).r*smoothstep(24.,100.,h);
 col+=pow(noise,1.32)*vec3(.72,.81,.98)*.85;
 float angle=sqrt(max(1.e-12,2.-2.*cosSun));
 col+=vec3(1.,.87,.74)*(.053/(angle+.041)*.24+.24*exp(-angle*28.)+.14*exp(-angle*67.)+1.-smoothstep(.00447,.00489,angle));
 return col;
}
float rand2(vec2 v){vec3 p = fract(v.xyx * vec3(.1031,.1030,.0973));p += dot(p,p.yzx + 33.33);return fract((p.x+p.y)*p.z);}
float v3(vec3 p,float lod){return textureLod(volume,p,lod).r;}
float noiseFine(vec2 p){return texture2D(ocean,p).g;}
float fbm(vec2 p) {
 return .54*noiseFine(p)+.28*noiseFine(p*2.7)+.12*noiseFine(p*6.65)+.06*noiseFine(p*17.97);
}
float nearRoot(vec3 ray,float b,float c) {
  return c/(-b+sqrt(max(b*b-c,0.)));
}
float skyGlow(vec3 ray){return pow(max(dot(ray,sunDir),0.),14.);}
vec3 blue(vec3 ray,float h) {
 float y=ray.y,s=skyGlow(ray);
 vec2 uv=vec2(fract(.5+(atan(ray.z,ray.x)+3.354)/(2.*PI)),asin(clamp(y,-1.,1.))/PI+.5);
 vec3 cloudSky=pow(max(texture2D(sky,uv).rgb,vec3(0.)),vec3(.455));
 vec3 film=mix(seaHaze,cloudSky*(1.02-.035*max(0.,y)),smoothstep(-.01,.125,y));
 vec3 deep=mix(seaHaze,zenith,pow(sat(y),.52));
 deep+=s*vec3(.36,.32,.26);
 return mix(film,deep,smoothstep(.4,3.54,h));
}
// Height-dependent profiles for a local cumulus field. Density is invariant under view changes.
float cloudMass(vec3 q,vec3 shift,float lod){
 vec3 p=q+shift;
 float height=smoothstep(2.82,3.76,p.y)*(1.-smoothstep(4.4,6.3,p.y));
 vec3 base=vec3(p.x,p.z,p.y*1.28);
 float thick=v3(base*.015+vec3(.313,.872,.114),lod);
 float coarseN=v3(base*.045+vec3(.43,.23,.13),lod);
 float broad=thick*.74+coarseN*.26;
 float details=v3(base*.176+vec3(.375,.253,.19),lod);
 float small=v3(base*.472+vec3(.531,.113,.041),lod);
 float f=broad*.675+details*.23+small*.095;
 // Wake ages in the fixed terrestrial frame even when the camera turns.
 // Remove condensed water from the core and entrain it into a rolling lip.
 float trail=(vehicle.y-q.y)*signY;
 float age=max(0.,trail) / (signY>0. ? .62 : .39);
 vec2 lateral=q.xz-vehicle.xz-vec2(.003,-.0007)*age;
 float r=length(lateral), band=1.-smoothstep(.40,1.56,r);
 float pocket=band*(.14+.19*details);
 float mass=sat((f-.457+height*.121-.095+pocket)*5.3)*height;
 if(r<1.56 && trail>-.04 && age<16.){
   float radius=.027+.18*(1.-exp(-age*.79))+.022*age;
   float rough=(small-.5)*.046+(details-.5)*.061;
   float radial=r+rough-radius;
   float clear=1.-smoothstep(-.022,.014,radial);
   float roll=exp(-abs(radial)/(.022+.011*age));
   float life=smoothstep(-.04,.02,trail)*(1.-smoothstep(6.,16.,age));
   mass=mass*(1.-.97*life*clear)+life*roll*(.25+.69*small)*height;
 }
 return mass;
}
float lowerDeck=0.;
vec3 puff(vec3 col,vec3 d,vec3 u,float endKm,float pix){
  float dy=sign(d.y)*max(.001,abs(d.y));
  float a=(2.85-u.y)/dy, b=(6.35-u.y)/dy;
  float begin=max(0.,min(a,b)), last=min(max(a,b),min(74.,endKm));
  if(last<=begin||begin>=74.||u.y>73.)return col;
  float span=min(last-begin,26.), trans=1.;
  int n=int(clamp(8.+span*2.,9.,24.));
  float dl=span/float(n);
  float offset=dl*(.2+.6*pix);
  vec3 accum=vec3(0.);
  vec3 shift=vec3(-.003,0.,.0007)*sim;
  float shine=pow(max(0.,dot(d,sunDir)),5.);
  for(int j=0;j<24;j++){
    if(j>=n||trans<.042) break;
    float t=begin+dl*float(j)+offset;
    vec3 q=u+d*t;
    q.y+=dot(q.xz,q.xz)/(2.*R);
    float lod=clamp(log2(dl*2.6),0.,2.5);
    float m=cloudMass(q,shift,lod);
    if(m<.008)continue;
    float opacity=1.-exp(-m*dl*1.58);
    float diffuse=sat((m-cloudMass(q+sunDir*.43,shift,lod))*.76+.34);
    float light=.26+.36*diffuse+.28*smoothstep(3.,5.8,q.y);
    vec3 cm=mix(vec3(.383,.487,.611),vec3(1.06,1.065,1.054),light)+shine*.143;
    float radial=length(q.xz-vehicle.xz);
    float displaced=smoothstep(.0,.32,(vehicle.y-q.y)*signY)*(1.-smoothstep(6.,11.,abs(vehicle.y-q.y)));
    cm*=1.-.36*displaced*(1.-smoothstep(.07,.38,radial));
    cm=mix(cm,seaHaze,.55*smoothstep(12.,68.,t));
    accum+=cm*opacity*trans;trans*=1.-opacity;
  }
  float fade=(1.-smoothstep(36.,74.,begin))*(1.-smoothstep(39.,73.,u.y));
  fade*=smoothstep(.64,2.3,u.y);
  // The heated air over the coastal complex thins the low marine deck.
  vec2 over=u.xz+d.xz*(begin+.47*span);
  float clear=1.-smoothstep(12.,25.,length(over-vec2(17.65,-8.96)));
  fade*=1.-.66*clear*smoothstep(7.1,11.,u.y);
  lowerDeck=(1.-trans)*fade;
  return mix(col,accum+col*trans,fade);
}
vec3 water(vec2 q,vec3 dir,float dist,float daylight){
 vec2 p=q*.00037;float ti=sim*.0035;
 vec2 a=texture2D(ocean,p*4.+vec2(.67*ti,ti)).xy-.5;
 vec2 b=texture2D(ocean,p*1.45-vec2(.37*ti,ti)).yz-.5;
 vec2 c=texture2D(ocean,p*.43+vec2(ti,-ti*.66)).xy-.5;
 float shine=pow(1.-abs(dir.y),4.);
 float radius=length(q);
 vec3 n=normalize(vec3(.29*a.x+.37*b.x+.29*c.x,1.,.25*a.y+.31*b.y+.39*c.y));
 vec3 halfDir=normalize(-dir+sunDir);
 vec2 uv=q*vec2(1.,-1.)/40960.+.5;
 float edge=texture2D(coast,uv).r*(1.-smoothstep(16000.,20350.,radius));
 float shoal=max(edge,.84*exp(-abs(radius-2920.)/480.));
 vec3 base=mix(vec3(.042,.21,.253),vec3(.123,.35,.373),shoal);
 base*=.996+.28*c.x+.22*b.y+.36*a.x;
 base=mix(base,vec3(.529,.646,.71),.71*shine);
 base*=.56+.44*smoothstep(890.,2031.,radius);
 float spec=pow(max(dot(n,halfDir),0.),190.);
 base+=vec3(1.,.88,.66)*spec*.965;
 return mix(base,vec3(.05,.18,.247),smoothstep(27000.,117000.,radius));
}
float globalCloud(vec3 n,vec2 tip,float h,float quality) {
 vec2 uv=globeUV(n);
 float w=texture2D(cover,uv).r;
 float local=smoothstep(19.,135.,length(tip))+(1.-smoothstep(19.,135.,length(tip)))*.22;
 float erode=fbm(uv*362.)-.5;
 float band=fbm(uv*74.+.026)-.5;
 float fm=erode*.41+band*.43;
 float regional=fbm(tip*.0042+vec2(.264,.11)+sim*.000009);
 float mask=smoothstep(37.,330.,length(tip));
 float cell=smoothstep(.505,.646,regional+.13*erode+.097*band);
 w=mix(cell*.67,w,mask);
 return sat((w-.021)*1.035+fm*min(w*4.,1.)*.81)*local;
}
void main(){
 vec2 uv=st*2.-1.;
 vec3 dir=normalize(frontDir+rightDir*uv.x+topDir*uv.y);
 vec3 eye=pos+vec3(0.,R,0.);
 float h=max(.001,pos.y+dot(pos.xz,pos.xz)/(max(R,length(eye))+R+pos.y));
 float b=dot(eye,dir);
 float c=pos.y*(2.*R+pos.y)+dot(pos.xz,pos.xz);
 float disc=b*b-c;
 float pix=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));
 float glint=skyGlow(dir);
 float planeH=sqrt(max(0.,dot(cross(eye,dir),cross(eye,dir))))-R;
 vec3 col=space(dir,h);
 float groundDist=999999.;
 vec3 loSky=blue(dir,h);
 if(disc>=0. && b<0. && c>0.){
   float d=nearRoot(dir,b,c);
   groundDist=d;
   vec3 spot=eye+dir*d;
   vec3 n=normalize(spot);
   vec2 mapUV=globeUV(n);
   vec3 base=texture2D(earth,mapUV).rgb;
   float incidence=dot(n,sunDir);
   float day=smoothstep(-.123,.178,incidence);
   float dotV=max(.001,-dot(n,dir));
   float path=1./(dotV+.035);
   float altitude=smoothstep(0.,33.,h);
   float fresnel=pow(1.-dotV,3.);
   float inland=smoothstep(.009,.146,max(base.r,base.g)-base.b*.65);
   float detail=fbm(mapUV*46.)-.5;
   vec3 land=base*vec3(.92,.95,.91)+.021+detail*.074;
   vec3 sea=vec3(.018,.082,.163)+base*vec3(.51,.55,.61)+detail*.06;
   float sunGlitter=max(0.,dot(n,normalize(-dir+sunDir)));
   float flash=pow(sunGlitter,129.)*.46+pow(sunGlitter,19.)*.101;
   sea+=vec3(.96,.823,.625)*flash*(.842+.48*noiseFine(mapUV*402.));
   vec3 body=mix(sea*vec3(.966,1.04,1.16),land,inland);
   vec2 q=spot.xz*1000.;
   float range=max(abs(q.x),abs(q.y));
   if(range<164000. && spot.y>0.){
     vec2 faruv=q*vec2(1.,-1.)/327680.+.5;
     vec2 nearuv=q*vec2(1.,-1.)/40960.+.5;
     float sect=1.-smoothstep(18500.,20480.,range);
     float frac=mix(texture2D(mb,faruv).r,texture2D(ma,nearuv).r,sect);
     vec3 regionLand=pow(mix(texture2D(coarse,faruv).rgb,texture2D(localLand,nearuv).rgb,sect),vec3(.455));
     vec3 oceanCol=water(q,dir,d,day);
     vec3 region=mix(oceanCol,regionLand*.78,frac);
     body=mix(body,region,(1.-smoothstep(78000.,163800.,range))*(1.-smoothstep(35.,440.,h)));
   }
   float light=.189+.834*sqrt(max(0.,incidence));
   vec3 dusk=texture2D(cities,mapUV).rgb;
   float city=max(0.,dusk.r-.13);
   vec3 night=vec3(.008,.017,.033)+city*vec3(1.075,.734,.37);
   vec3 surface=body*light;
   if(h>5.5){
     float clh=6.85;
     float d2=nearRoot(dir,b,c-clh*(2.*R+clh));
     vec3 hit=eye+dir*max(0.,d2);
     float clouds=globalCloud(normalize(hit),hit.xz,h,1.);
     vec3 onSun=spot+sunDir*clh/max(.18,incidence);
     float shadow=globalCloud(normalize(onSun),onSun.xz,h,0.);
     float fade=smoothstep(5.5,9.,h);
     surface*=1.-.48*shadow*fade;
     float edge=globalCloud(normalize(hit+sunDir*2.55),hit.xz+sunDir.xz*2.55,h,0.);
     float shade=.982+.37*(clouds-edge)+.046*detail;
     vec3 cl=mix(vec3(.685,.756,.818),vec3(1.,.995,.97),.28+clouds*.72)*shade*light;
     surface=mix(surface,cl,min(1.,pow(max(0.,clouds),.77)*fade));
     night*=1.-.57*clouds;
   }
   float limb=1.-exp(-.17*path);
   vec3 air=mix(vec3(.087,.318,.667),vec3(.498,.786,1.04),limb);
   vec3 scatter=air*limb*light;
   surface=surface*(1.-limb*.764)+scatter;
   surface=mix(surface,vec3(.649,.828,1.)*light,pow(fresnel,1.21)*.54);
   col=mix(night,surface,day);
   col+=vec3(.847,.363,.128)*exp(-abs(incidence+.008)*13.)*.24;
   vec3 horizon=mix(seaHaze,vec3(.648,.782,.882),smoothstep(.5,14.,h));
   float veil=1.-exp(-pow(max(0.,d-h*.681)*.049/(1.+h*.066),1.32));
   vec3 near=mix(body,horizon,veil);
   col=mix(near,col,smoothstep(4.,83.,h));
   col=mix(col,vec3(.659,.793,.895),pow(fresnel,2.5)*(1.-smoothstep(49.,145.,h))*.91);
 }else {
   // Apparent limb follows the true sight-line impact parameter, including at GEO.
   float dayAtLimb=dot(sunDir,normalize(eye-dir*b));
   float bright=smoothstep(-.19,.15,dayAtLimb);
   float ht=max(0.,planeH);
   float shell=(exp(-ht/12.8)*.79+exp(-ht/34.4)*.21)*smoothstep(.0,.18,-b/length(eye))*smoothstep(9.,95.,h);
   vec3 rim=mix(vec3(.098,.477,1.03),vec3(.693,.854,1.),exp(-ht/9.1));
   rim*=.132+.868*sqrt(max(.0,dayAtLimb));
   if(b<0.){
     col+=rim*shell*bright;
     col+=vec3(.84,.24,.072)*exp(-abs(dayAtLimb+.02)*12.)*shell*.75;
   }
   if(h<176.){
     float tangent=dir.y+sqrt(max(0.,1.-R*R/pow(R+h,2.)));
     float factor=exp(-max(.0,tangent)*mix(4.9,30.,smoothstep(3.,98.,h)));
     float dawn=exp(-max(h-2.,0.)*.133);
     vec3 upper=mix(zenith*.44,vec3(.30,.62,.97),factor);
     upper=mix(upper,vec3(.652,.787,.88),factor*factor);
     upper+=glint*vec3(.16,.12,.093);
     vec3 lower=mix(loSky,upper,smoothstep(1.5,13.4,h));
     float air=sat(dawn+factor*(1.-dawn)*.994);
     col=mix(col,lower,air*(1.-smoothstep(54.,118.,h)));
   }
 }
 if(h<73.)col=puff(col,dir,pos,groundDist,pix);
 vec3 finish=col*(1.-.06*dot(uv,uv))+.0046*(pix-.5);
 gl_FragColor=vec4(clamp(finish,0.,1.),lowerDeck);
}
