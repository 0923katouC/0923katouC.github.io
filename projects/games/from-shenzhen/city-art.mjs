import * as T from '../rooftop-reunion/vendor/three.module.min.js';
import {azimuth,depth,district} from './route.mjs?v=4';

const maps=new Map();
// Each tile covers real metres of facade. Local canvas textures avoid network
// requests at street level and keep the count of window meshes manageable.
export function textureFor(key){
  if(maps.has(key))return maps.get(key);
  const canvas=document.createElement('canvas');canvas.width=canvas.height=512;
  const g=canvas.getContext('2d',{willReadFrequently:true});
  let state=896;
  const r=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296);
  const pick=items=>items[Math.floor(r()*items.length)];
  function box(x,y,w,h,color) {g.fillStyle=color;g.fillRect(x,y,w,h)}
  function gradient(x,y,w,h,a,b){
    const f=g.createLinearGradient(x,y,x+w*.3,y+h);
    f.addColorStop(0,a);f.addColorStop(1,b);
    box(x,y,w,h,f);
  }
  const dots=(count,scale,colors)=>{
    for(let i=0;i<count;i++)box(r()*512,r()*512,1+r()*scale,1+r()*scale,pick(colors));
  };
  box(0,0,512,512,'#eeefe9');
  if(['ceramic','balcony','mosaic'].includes(key)){
    const tiles=key!=='balcony';
    gradient(0,0,512,512,'#dedad1','#fffbef');
    const n=key==='mosaic'?32:16;
    for(let i=0;i<n;i++)for(let j=0;j<n;j++){
      const s=512/n;
      box(i*s,j*s,s-1,s-1,pick(['#0000000d','#ffffff32','#ffffff11','#00000012','#ffffff99']));
    }
    for(let j=0;j<2;j++)for(let i=0;i<2;i++){
      const x=i*256,y=j*256;
      box(x,y,256,13,'#312b3324');box(x,y+14,256,3,'#fffde8');
      box(x+5,y,7,256,'#44392b43');box(x+9,y,3,256,'#e8dfce');
      const w=tiles?142:191,h=tiles?115:175,u=x+30,v=y+43;
      box(u-6,v-6,w+12,h+12,'#817873');
      box(u-3,v-4,w+5,h+7,'#ebe0ce');
      gradient(u,v,w,h,pick(['#223642','#274852','#283747']),'#72959b');
      for(let k=0;k<3;k++){
        const q=u+w*k/3;
        if(r()<.33)gradient(q,v,w/3,h,'#f8d98c','#bf7e4c');
        if(r()<.43)box(q,v,w/3,h*r()*.74,pick(['#d2d8d2','#c9a185','#7f9997']));
        box(q,v,4,h,'#3c4948');box(q+4,v,2,h,'#8ea49d');
      }
      box(u,v+24,w,4,'#283841');box(u,v+h-2,w,5,'#4a5662');
      box(u-9,v+h+4,w+18,7,'#faf0e4');box(u-8,v+h+11,w+16,6,'#493d3d59');
      if(tiles){
        if(key==='mosaic') for(let k=0;k<12;k++)box(u+5+k*12,v,2,h,'#d6e1e1a1');
        box(x+185,y+133,60,46,'#695e4f7a');box(x+182,y+125,60,46,'#eee8dc');
        for(let k=0;k<9;k++)box(x+222,y+131+k*4,14,2,'#968a7c');
        for(let k=0;k<9;k++){
          g.beginPath();g.arc(x+202,y+148,16.5-k*1.7,0,Math.PI*2);
          g.strokeStyle=k%2?'#909793':'#454e53';g.lineWidth=2;g.stroke();
        }
      } else {
        box(x+15,y+179,221,44,'#524d4a65');
        for(let k=0;k<17;k++)box(x+17+k*13,y+166,3,57,'#32383e');
        box(x+14,y+165,221,4,'#554e4f');
        for(let n=0;n<5;n++)box(x+37+n*31,y+137,25,29+36*r(),pick(['#bc6249','#468e90','#ffdd9e','#fff8db']));
      }
    }
    dots(5200,1,['#66574516','#ffffff29']);
  } else if(['glass','mirrors','lines','lobby','stack','silver','neon'].includes(key)){
    const lobby=key==='lobby',neon=key==='neon',dense=key==='lines'||key==='stack';
    const across=lobby?4:dense?8:5,vertical=lobby?1:2;
    const w=512/across,h=512/vertical;
    for(let j=0;j<vertical;j++)for(let k=0;k<across;k++){
      const x=k*w,y=j*h;
      let bright=r()<(neon?.48:.16);
      const a=bright?pick(['#fff6d6','#dfedca','#fff3b4']):pick(['#21465c','#143448','#376886','#28617e','#36566d']);
      const z=bright?'#be9864':lobby?'#142531':'#75bbd3';
      gradient(x,y,w+1,h,a,z);
      if(k%3===1)box(x,y,w,h*.7,'#fffefd19');
      if(!lobby)box(x,y,w,h*.22,key==='mirrors'?'#95b8c5':'#173244aa');
      if(neon)box(x,y+h*.2,w,6,pick(['#65ffff','#ea82ff','#ffdd97']));
      box(x,y,3,h,'#adc1ce'); box(x,y+h-5,w,6,'#193040');
      if(dense)box(x,y+2,w,h*.04,'#c2d9e2');
      if(lobby)for(let j=0;j<5;j++)box(x,y+j*h/5,w,3,'#496b7d');
    }
    g.beginPath();g.moveTo(0,380);g.lineTo(512,105);g.lineTo(512,156);g.lineTo(0,512);g.fillStyle='#d5f8ff20';g.fill();
    if(key==='silver')box(0,0,512,512,'#dcded8ac');
  } else if(key==='moss'||key==='sand'||key==='canal'){
    box(0,0,512,512,key==='moss'?'#8caa78':key==='sand'?'#e4dfbe':'#72c5cf');
    dots(28000,4,['#02080617','#edffca27','#9a894731','#ffebc129']);
    for(let i=0;i<860;i++){
      const x=r()*512,y=r()*512;
      g.beginPath();g.moveTo(x,y);g.lineTo(x+3,y-9);g.lineTo(x+9*r()-6,y-11);
      g.fillStyle=pick(['#37563436','#ffffff3a','#b5ae5739']);g.fill();
    }
  } else {
    const wood=key==='timber',marble=key==='marble',circuit=key==='circuit';
    const rows=wood?19:marble?5:key==='pavers'?13:8,cols=wood?2:marble?5:7;
    box(0,0,512,512,'#677379');
    for(let j=0;j<rows;j++)for(let k=-1;k<cols;k++){
      const w=512/cols,h=512/rows,x=w*(k+(j%2&&!marble?.5:0)),y=j*h;
      const color=wood?pick(['#f1d5b6','#e9c498','#e6bf92']):pick(['#dce4df','#cedadb','#dde1e1','#d0d8d5','#c4d2d4']);
      box(x,y,w-1.31,h-1.31,color);box(x,y,w-1,1.3,'#ffffff81');
      if(wood)for(let k=0;k<22;k++)box(x+r()*w*.6,y+r()*h,w*.25,.89,'#8e483d39');
    }
    if(circuit){
      box(0,0,512,512,'#14325885');
      for(let j=0;j<3;j++){
        box(0,32+j*9,512,2,'#67ded9');box(142+j*9,0,2,512,'#cda169');
        box(135+j*9,135,16,15,'#ffc86f');
      }
    }
    dots(21000,1.9,['#333b4917','#ffffff43','#ffffff2a']);
  }
  const tex=new T.CanvasTexture(canvas);
  tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping;
  tex.anisotropy=4;tex.name=key;maps.set(key,tex);
  return tex;
}

export function materialFor(uniforms,map=null){
  const defs=map?{TILED:1}:{};
  return new T.ShaderMaterial({
    uniforms:{...uniforms,tiles:{value:map}},defines:defs,side:T.DoubleSide,vertexColors:true,
    vertexShader:`
      varying vec3 albedo,p; varying vec2 st;
      void main(){
        vec4 vertex=vec4(position,1.);
        #ifdef USE_INSTANCING
          vertex=instanceMatrix*vertex;
        #endif
        #ifdef USE_INSTANCING_COLOR
          albedo=instanceColor;
        #else
          albedo=color;
        #endif
        vec4 world=modelMatrix*vertex;
        p=world.xyz;
        st=uv;
        gl_Position=projectionMatrix*viewMatrix*world;
      }`,
    fragmentShader:`
      varying vec3 albedo,p; varying vec2 st;
      uniform vec4 cut;
      uniform float mapView,clock,ocean,shadows,atmosphere;
      uniform sampler2D sunDepth,tiles;
      uniform mat4 sunTransform;
      uniform vec3 fogColor;
      void main(){
        if(dot(cut,vec4(p,1.))>0.)discard;
        float d=distance(cameraPosition,p);
        float deep=clamp(-p.y/830.,0.,1.);
        vec3 n=normalize(cross(dFdx(p),dFdy(p)));
        vec3 base=albedo;
        #ifdef TILED
          base*=pow(max(texture2D(tiles,st).rgb,vec3(0.)),vec3(.45455));
        #endif
        float shadow=0.;
        if(shadows>.5){
          vec3 cell=(sunTransform*vec4(p,1.)).xyz*.5+.5;
          if(all(lessThan(abs(cell-.5),vec3(.497)))){
            float bias=.0016;
            for(int i=0;i<2;i++)for(int j=0;j<2;j++){
              float z=texture2D(sunDepth,cell.xy+(vec2(float(i),float(j))-.5)*.00061).r;
              shadow+=.25*smoothstep(bias,bias+.0022,cell.z-z);
            }
          }
        }
        float light=.81+.29*max(0.,dot(n,normalize(vec3(-.64,1.,.43))));
        float emissive=smoothstep(.80,1.,max(base.r,max(base.g,base.b)));
        vec3 tint=base*mix(light,1.1,emissive);
        tint*=mix(vec3(1.),vec3(.52,.64,.79),shadow*(1.-.66*emissive));
        float sky=smoothstep(-60.,68.,p.y);
        tint*=mix(vec3(.95,.99,1.05),vec3(1.08,1.04,.98),sky);
        tint*=1.-(.26*deep+.055)*(1.-emissive);
        vec3 mist=mix(vec3(.037,.129,.23),vec3(.58,.794,.816),smoothstep(-170.,130.,p.y));
        float haze=mix(smoothstep(32.,840.,d)*.9,smoothstep(640.,2150.,d)*.66,mapView);
        float well=1.-smoothstep(610.,1080.,length(p.xz));
        haze*=mix(1.,.69,well*mapView);
        if(atmosphere>.01) {
          haze=mix(haze,1.-exp(-d*.0037),atmosphere);
          mist=mix(mist,fogColor,atmosphere);
        }
        if(ocean>.01){
          vec2 q=p.xz*.91+p.y*.11;
          float a=sin(q.x+sin(q.y+clock))+.65*cos(q.y*1.24+clock*.75);
          float b=sin(q.y+cos(q.x-.82*clock))+.7*cos(q.x*1.17-clock*.91);
          float c=pow(max(0.,1.-abs(a+b)),5.)+pow(max(0.,1.-abs(b-a)),9.);
          tint+=ocean*c*vec3(.075,.22,.23)*(.32+abs(n.y));
          tint*=mix(vec3(1.),vec3(.43,.91,1.09),ocean);
          mist=mix(mist,vec3(.028,.285,.39)+vec3(0.,.17,.18)*smoothstep(-795.,-755.,p.y),ocean);
          haze=mix(haze,1.-exp(-d*.014),ocean);
        }
        tint=mix(tint,mist,haze);
        tint=mix(tint,vec3(.024,.076,.146),mapView*(1.-smoothstep(-840.,-32.,p.y))*.45);
        gl_FragColor=vec4(tint,1.);
      }`
  });
}

// All quarter-local transforms use the same undistorted frame as the player.
export function quarterGroup(i){
  const g=new T.Group();
  g.position.set(...district(i,0,0,0));
  g.rotation.y=-azimuth(i);
  return g;
}
const cube=new T.BoxGeometry(),temp=new T.Object3D(),color=new T.Color();
export function instances(items,material){
  if(!items.length)return null;
  const m=new T.InstancedMesh(cube,material,items.length/8);
  for(let j=0;j<items.length;j+=8){
    const [x,y,z,w,h,l,a,c]=items.subarray(j,j+8);
    temp.position.set(x,y,z);temp.scale.set(w,h,l);temp.rotation.set(0,a,0);
    temp.updateMatrix();m.setMatrixAt(j/8,temp.matrix);
    m.setColorAt(j/8,color.setRGB((c>>16)/255,(c>>8&255)/255,(c&255)/255));
  }
  m.computeBoundingSphere();
  return m;
}
export function makeShadows(renderer,scene,uniforms){
  const n=renderer.capabilities.maxTextureSize>=2048?2048:1024;
  const target=new T.WebGLRenderTarget(n,n,{depthTexture:new T.DepthTexture(n,n,T.UnsignedIntType)});
  const sun=new T.OrthographicCamera(-385,385,392,-392,40,1200);
  const depthMat=new T.MeshDepthMaterial({side:T.DoubleSide});
  sun.layers.set(2);
  let last=-1;
  return (active,group)=>{
    uniforms.shadows.value=group?1:0;
    if(!group||active===last)return;
    last=active;
    const center=new T.Vector3(...district(active,0,22,228));
    sun.position.copy(center).add(new T.Vector3(-304,510,220));
    sun.lookAt(center);sun.updateMatrixWorld(true);
    uniforms.sunTransform.value.multiplyMatrices(sun.projectionMatrix,sun.matrixWorldInverse);
    group.traverse(item=>{if(item.isMesh&&!item.userData.unlit)item.layers.enable(2)});
    scene.overrideMaterial=depthMat;
    renderer.setRenderTarget(target);
    renderer.render(scene,sun);
    renderer.setRenderTarget(null);
    scene.overrideMaterial=null;
    group.traverse(item=>item.layers.disable(2));
    uniforms.sunDepth.value=target.depthTexture;
  };
}
