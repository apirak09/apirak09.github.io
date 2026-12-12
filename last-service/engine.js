// A small forward renderer. Coordinates are in metres. The track runs toward -Z.
import * as T from './three.js'
import {SoftwareRenderer} from './software.js'
export const {sin,cos,abs,PI,hypot,min,max}=Math
export const clamp=(x,a=0,b=1)=>max(a,min(b,x)), mix=(a,b,t)=>a+(b-a)*t
export const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
export const rgb=n=>V((n>>16)/255,(n>>8&255)/255,(n&255)/255)
export function random(seed){return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)}
export function art(w,h,draw){
  let canvas=document.createElement('canvas');canvas.width=w;canvas.height=h
  draw(canvas.getContext('2d'),w,h)
  return new T.CanvasTexture(canvas)
}
function surfaceTexture(){
  // Tileable octaves: iron pitting, rain runnels and flaking paint.
  return art(512,512,(c,w,h)=>{
    let rng=random(48),im=c.createImageData(w,h),d=im.data
    const layers=[4,8,16,32,64,128,256,512].map(n=>Float32Array.from({length:n*n},rng))
    function noise(x,y,i){
      let a=layers[i],n=4<<i
      x=x*n/512;y=y*n/512
      let u=Math.floor(x),v=Math.floor(y),j=u+1&n-1,k=v+1&n-1
      u&=n-1;v&=n-1
      return mix(mix(a[u+v*n],a[j+v*n],x%1),mix(a[u+k*n],a[j+k*n],x%1),y%1)
    }
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      let i=(x+y*w)*4
      d[i]=(0.23*noise(x,y,0)+0.18*noise(x,y,1)+0.19*noise(x,y,2)+.13*noise(x,y,3)+.1*noise(x,y,5)+.17*rng())*255
      d[i+1]=255*(.45*noise(x*8,y,3)+.23*noise(x*4,y,2)+.32*rng())
      d[i+2]=rng()*255;d[i+3]=255
    }
    c.putImageData(im,0,0)
  })
}
const vertex=`
attribute vec3 tint;
attribute float kind;
varying vec3 P,N,C;
varying vec2 U;
varying float K;
void main(){
  P=(modelMatrix*vec4(position,1.)).xyz;
  N=normalize(vec3(vec4(normalMatrix*normal,0.)*viewMatrix));
  U=uv; C=tint; K=kind;
  gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
}`
const fragment=`
varying vec3 P,N,C;
varying vec2 U;
varying float K;
uniform sampler2D noiseMap,poster,mirrorMap;
uniform float fog,time,exposure,flash,torch,reflected,shimmer;
uniform vec3 sky,aim,source,bulbPos[12],bulbCol[12],shadows[5];
uniform vec2 screen;
float sat(float t){return clamp(t,0.,1.);}
float hash(vec2 x){return fract(52.982*fract(dot(x,vec2(.06711,.00584))));}
void main(){
  if(reflected>0.5 && P.y<-.04)discard;
  vec3 n=normalize(N),v=cameraPosition-P;
  float d=length(v);v/=max(.001,d);
  n*=sign(dot(n,v)+.00001);
  vec3 albedo=C;
  float hot=max(0.,K-1.);
  #ifdef PRINT
    vec4 ink=texture2D(poster,U);
    if(ink.a<.5) discard;
    albedo*=ink.rgb;
  #endif
  vec2 uv=abs(n.y)>.65?P.xz:abs(n.x)>.65?P.zy:P.xy;
  vec3 a=texture2D(noiseMap,uv*.27).rgb;
  vec3 b=texture2D(noiseMap,uv*vec2(1.26,.89)).rgb;
  float stain=smoothstep(.43,.72,a.r*.75+b.g*.25);
  float wear=.62+.63*a.r+.24*(b.b-.5)-.28*stain;
  wear-=.35*smoothstep(.71,.84,a.g*.7+b.r*.3);
  float smoothness=.14+.3*a.r;
  if(K>.5){wear=mix(wear,1.,sat(K*.62));smoothness=.6;}
  albedo*=wear;
  vec3 h=normalize(vec3(.45,.8,-.24));
  float rim=pow(1.-abs(dot(v,n)),3.);
  vec3 light=vec3(.115,.155,.196)+vec3(.22,.31,.35)*max(0.,dot(h,n))+.09*n.y;
  vec3 spec=vec3(.05,.12,.14)*rim;
  float occl=.53+.47*smoothstep(-.05,.9,P.y);
  #ifdef FLOOR
    vec2 q=P.xz;
    float r=texture2D(noiseMap,q*vec2(.16,.68)+vec2(.01,.05)*time).r;
    vec2 rip=(vec2(r,a.g)-.5);
    n=normalize(vec3(rip.x*.22,1.,rip.y*.22));
    float tiles=min(abs(fract(q.x*.8)-.5),abs(fract(q.y*1.25)-.5));
    albedo*=.49+.46*smoothstep(.0,.012+min(.01,d*.0008),tiles);
    occl=1.;smoothness=.75;
    for(int j=0;j<5;j++){vec3 s=shadows[j];occl*=.97-.87*exp(-dot(q-s.xz,q-s.xz)/max(.01,s.y));}
  #endif
  for(int i=0;i<12;i++){
    vec3 l=bulbPos[i]-P;
    float r2=dot(l,l);
    if (r2>225.)continue;
    vec3 intensity=bulbCol[i]/(1.+r2*.26);
    l*=inversesqrt(r2+.001);
    float lam=sat(dot(n,l));
    light+=intensity*(lam*.83+.17);
    float glint=pow(sat(dot(n,normalize(l+v))),22.);
    spec+=glint*intensity*smoothness;
  }
  vec3 to=P-source;
  float cone=dot(normalize(to),aim);
  float shine=(smoothstep(.76,.977,cone)*.64+smoothstep(.95,.997,cone)*.47);
  light+=vec3(1.,.94,.79)*(torch*shine*2.25+flash*7.)/(1.+.061*dot(to,to))*(.48+.52*max(0.,dot(n,v)));
  vec3 col=occl*(albedo*light+spec);
  if(hot>.0)col=mix(col,albedo*hot,min(1.,hot));
  float haze=1.-exp(-d*fog*(1.+.24*max(0.,2.-P.y)));
  #ifdef FLOOR
    vec2 st=gl_FragCoord.xy/screen;
    st.y=1.-st.y;
    st+=rip*vec2(.036,.19)*shimmer+vec2(b.g-.5,a.g-.5)*.008;
    vec3 refl=texture2D(mirrorMap,clamp(st,.001,.999)).rgb;
    col=mix(col,refl*occl*vec3(.88,.96,.98),(.24+.56*pow(1.-abs(v.y),2.))*(.61+.39*smoothstep(.30,.58,a.r)));
    haze*=.47;
  #endif
  col=mix(col,sky,haze*(1.-min(.45,hot*.15)));
  col=(col-.026)*exposure;
  col+=vec3(.008,.012,.018);
  col+=(hash(gl_FragCoord.xy+mod(time,100.))-.5)*.029;
  gl_FragColor=vec4(col,1.);
}`
const unitBox=new T.BoxGeometry(), unitPlane=new T.PlaneGeometry(),unitSphere=new T.SphereGeometry(1,12,9)
const cylinders=new Map(),rings=new Map()
function tube(r,n){
  let id=r+'_'+n
  if(!cylinders.has(id))cylinders.set(id,new T.CylinderGeometry(r,1,1,n))
  return cylinders.get(id)
}
function ring(t){
  t=Math.round(t*100)/100
  if(!rings.has(t))rings.set(t,new T.TorusGeometry(1,t,6,28))
  return rings.get(t)
}
export function group(parent,x=0,y=0,z=0){
  let g=new T.Group();parent?.add(g);g.position.set(x,y,z);return g
}
// Bake the immobile pieces of a set or a joint into a single indexed mesh.
export class Model{
  constructor(view,parent,x=0,y=0,z=0){
    this.view=view;this.root=group(parent,x,y,z)
    this.p=[];this.n=[];this.c=[];this.k=[];this.u=[];this.idx=[]
  }
  add(g,c,x,y,z,w,h,l,rx=0,ry=0,rz=0,k=0,quat=null){
    const o=scratch; o.position.set(x,y,z);o.scale.set(w,h,l)
    if(quat)o.quaternion.copy(quat);else o.rotation.set(rx,ry,rz)
    o.updateMatrix()
    const {normal,position,uv}=g.attributes,base=this.k.length,cc=rgb(c)
    for(let i=0;i<position.count;i++){
      const p=temp.fromBufferAttribute(position,i).applyMatrix4(o.matrix)
      this.p.push(p.x,p.y,p.z)
      p.fromBufferAttribute(normal,i).divide(o.scale).normalize().applyQuaternion(o.quaternion)
      this.n.push(p.x,p.y,p.z);this.c.push(cc.x,cc.y,cc.z);this.k.push(k)
      this.u.push(uv.getX(i),uv.getY(i))
    }
    for(const i of g.index.array)this.idx.push(i+base)
    return this
  }
  box(c,...a){return this.add(unitBox,c,...a)}
  ball(c,x,y,z,w,h=w,l=w,rx=0,ry=0,rz=0,k=0){return this.add(unitSphere,c,x,y,z,w,h,l,rx,ry,rz,k)}
  cyl(c,x,y,z,r,h,ratio=1,rx=0,ry=0,rz=0,k=0,n=12){return this.add(tube(ratio,n),c,x,y,z,r,h,r,rx,ry,rz,k)}
  hoop(c,x,y,z,r,t,rx=0,ry=0,rz=0,k=0){return this.add(ring(t/r),c,x,y,z,r,r,r,rx,ry,rz,k)}
  rod(c,x,y,z,X,Y,Z,r,R=r,k=0,n=8){
    let dir=V(X-x,Y-y,Z-z),len=dir.length()
    if(len>.0001)this.add(tube(R/r,n),c,(x+X)/2,(y+Y)/2,(z+Z)/2,r,len,r,0,0,0,k,new T.Quaternion().setFromUnitVectors(up,dir.normalize()))
    return this
  }
  sign(map,x,y,z,w,h,ry=0,k=2,rx=0){
    let m=new Model(this.view,this.root)
    m.add(unitPlane,0xffffff,x,y,z,w,h,1,rx,ry,0,k)
    m.finish(this.view.paint({PRINT:1},map))
  }
  finish(mat=this.view.base){
    if(this.k.length){
      const g=new T.BufferGeometry()
      for(let [a,b,n] of [['position',this.p,3],['normal',this.n,3],['tint',this.c,3],['uv',this.u,2],['kind',this.k,1]])g.setAttribute(a,new T.Float32BufferAttribute(b,n))
      g.setIndex(this.idx)
      this.root.add(new T.Mesh(g,mat))
      this.p=this.n=this.c=this.k=this.u=this.idx=null
    }
    return this.root
  }
}
const scratch=new T.Object3D(),temp=V(),up=V(0,1,0)
export function label(s,bg='#101f25',fg='#e2dfce',ratio=4,extra=''){
  return art(Math.round(192*ratio),192,(c,w,h)=>{
    if(bg){c.fillStyle=bg;c.fillRect(0,0,w,h)}
    c.fillStyle=fg;c.font=(extra?118:157)+'px Display, sans-serif';c.textAlign='center';c.textBaseline='middle'
    c.fillText(s,w/2,extra?78:107,w*.92)
    if(extra){c.fillStyle='#bdccc9';c.font='bold 34px monospace';c.fillText(extra,w/2,156,w*.93)}
    let r=random(3)
    if(bg)for(let i=0;i<w*2;i++){c.fillStyle='rgba(0,0,0,'+(r()*.26)+')';c.fillRect(r()*w,r()*h,r()*6,1+r()*4)}
  })
}
export class Renderer{
  constructor(canvas){
    let gl=canvas.getContext('webgl2',{alpha:false,antialias:false,powerPreference:'high-performance'})
    this.software=!gl
    this.gl=gl?new T.WebGLRenderer({canvas,context:gl,antialias:false,alpha:false}):new SoftwareRenderer(canvas)
    this.scene=new T.Scene();this.cam=new T.PerspectiveCamera(63,1,.046,120)
    this.mirror=this.cam.clone()
    this.rt=new T.WebGLRenderTarget(600,320,{minFilter:T.LinearFilter})
    this.noise=surfaceTexture();this.noise.wrapS=this.noise.wrapT=T.RepeatWrapping
    this.glowMap=art(128,128,c=>{
      const g=c.createRadialGradient(64,64,0,64,64,64)
      for(let [p,v] of [[0,1],[.055,.72],[.15,.35],[.4,.115],[.74,.036],[1,0]])g.addColorStop(p,'rgba(255,255,255,'+v+')')
      c.fillStyle=g;c.fillRect(0,0,128,128)
    })
    let vecs=n=>Array.from({length:n},()=>V())
    this.u=Object.fromEntries(Object.entries({sky:V(),aim:V(),source:V(),bulbCol:vecs(12),bulbPos:vecs(12),shadows:vecs(5),fog:.05,noiseMap:this.noise,time:0,exposure:1,flash:0,torch:0,screen:new T.Vector2(),reflected:0,shimmer:1}).map(([k,value])=>[k,{value}]))
    this.base=this.paint()
    this.wet=this.paint({FLOOR:1})
    this.level=1;this.scale=1;this.resize()
  }
  paint(defines={},poster=null){
    let uniforms={...this.u}
    if(poster)uniforms.poster={value:poster}
    if(defines.FLOOR)uniforms.mirrorMap={value:this.rt.texture}
    return new T.ShaderMaterial({vertexShader:vertex,fragmentShader:fragment,side:T.DoubleSide,defines,uniforms})
  }
  reset(sky,fog,shimmer=1){
    let textures=new Set()
    this.scene.traverse(o=>{
      if(o.isMesh)o.geometry.dispose()
      if(o.material&&o.material!==this.base&&o.material!==this.wet){
        if(o.material.uniforms?.poster)textures.add(o.material.uniforms.poster.value)
        o.material.dispose()
      }
    })
    for(let map of textures)map.dispose()
    this.scene.clear();this.lights=[];this.flares=[];this.rain=null
    this.u.fog.value=fog;this.u.shimmer.value=shimmer
    this.u.sky.value.copy(rgb(sky))
    this.gl.setClearColor(sky,1)
  }
  model(...args){return new Model(this,...args)}
  glow(x,y,z,col,size,opacity=.75,parent=this.scene,stretch=1){
    let sprite=new T.Sprite(new T.SpriteMaterial({map:this.glowMap,transparent:true,opacity,blending:T.AdditiveBlending,depthWrite:false,color:col}))
    sprite.scale.set(size*stretch,size,1);sprite.position.set(x,y,z);parent.add(sprite)
    return sprite
  }
  light(x,y,z,c,strength,flare=0,blink=0){
    let pt={p:V(x,y,z),color:rgb(c),strength,blink}
    this.lights.push(pt)
    if(flare){pt.sprite=this.glow(x,y,z,c,flare,.78);this.glow(x,y,z,c,flare*.14,.28,this.scene,6)}
    return pt
  }
  floor(w,len,mid,c=0x53666b){
    let floor=this.model(this.scene)
    floor.add(unitPlane,c,0,0,mid,w,len,1,-PI/2)
    this.floorObj=floor.finish(this.wet)
  }
  storm(w,length,intensity=1,cover=0){
    let rng=random(357),p=[],u=[]
    for(let i=0;i<1800*intensity;i++){
      let x=(rng()-.5)*w,z=8-rng()*length,y=rng()*12,l=.06+rng()*.39
      if(cover&&x<cover&&x>-cover-.81)continue
      for(let j of [0,1,2,2,1,3]){
        let a=j%2,b=j>1?1:0
        p.push(x,y,z);u.push((a-.5)*.013+b*l*.15,b*l)
      }
    }
    let g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(u,2))
    let mat=new T.ShaderMaterial({uniforms:{time:this.u.time},transparent:true,depthWrite:false,side:T.DoubleSide,
      vertexShader:`uniform float time; varying float a;
      void main(){vec3 p=position;p.y=mod(p.y-time*10.,12.);
      p.xy+=uv; p.x+=p.y*.13;
      a=clamp(.27-distance(cameraPosition,p)*.012,.0,.25);
      gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
      fragmentShader:`varying float a;void main(){gl_FragColor=vec4(.68,.87,.92,a);}`})
    this.rain=new T.Mesh(g,mat);this.rain.frustumCulled=false;this.scene.add(this.rain)
  }
  resize(){
    let w=innerWidth,h=innerHeight
    let scale=min(devicePixelRatio,1.6,Math.sqrt((this.level===1?1530000:this.level===2?2950000:640000)/(w*h)))
    if(this.software)scale=min(scale,Math.sqrt([118000,274000,470000][this.level]/(w*h)))
    scale*=this.scale
    this.cam.aspect=w/h;this.cam.updateProjectionMatrix()
    this.gl.setPixelRatio(scale);this.gl.setSize(w,h,false);this.gl.getDrawingBufferSize(this.u.screen.value)
    let f=this.level===0?.27:.46
    this.rt.setSize(Math.floor(w*scale*f),Math.floor(h*scale*f))
  }
  render(time,shadows=[],flash=0,exposure=1){
    const u=this.u,g=this.gl,c=this.cam,r=this.mirror
    u.time.value=time;u.flash.value=flash;u.exposure.value=exposure
    for(let j=0;j<5;j++)u.shadows.value[j].set(...(shadows[j]||[200,.1,200]))
    for(let l of this.lights){
      l.d=c.position.distanceToSquared(l.p)/(l.strength+.1)
      l.f=l.blink&&!this.still?(l.blink<0?.57+.43*sin(time*4):sin(time*9+l.blink)*sin(time*13)>.76?.08:1):1
      if(l.sprite)l.sprite.material.opacity=.85*l.f
    }
    this.lights.sort((a,b)=>a.d-b.d)
    for(let j=0;j<12;j++){
      let l=this.lights[j]
      if(l){u.bulbPos.value[j].copy(l.p);u.bulbCol.value[j].copy(l.color).multiplyScalar(l.strength*l.f)}
      else u.bulbCol.value[j].setScalar(0)
    }
    if(this.software)return g.render(this)
    r.copy(c);r.position.y*=-1
    let dir=c.getWorldDirection(temp);dir.y*=-1
    r.lookAt(dir.add(r.position))
    this.floorObj.visible=false
    u.reflected.value=1;g.setRenderTarget(this.rt);g.render(this.scene,r)
    this.floorObj.visible=true
    u.reflected.value=0;g.setRenderTarget(null);g.render(this.scene,c)
  }
}
