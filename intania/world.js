import * as T from './three.js'
const {sin,cos,PI,abs,sqrt,min,max,atan2,hypot}=Math, TAU=PI*2
export function world(canvas,p,spots,walls,gear){
const gl=canvas.getContext('webgl2',{antialias:true,alpha:false})
if(!gl)return null
const renderer=new T.WebGLRenderer({canvas,context:gl,antialias:true}),scene=new T.Scene(),cam=new T.PerspectiveCamera(47,1,.07,155)
renderer.shadowMap.enabled=true
renderer.shadowMap.type=T.PCFShadowMap
renderer.shadowMap.autoUpdate=false
renderer.shadowMap.needsUpdate=true
let seed=3285
const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296),r=(a,b)=>a+rand()*(b-a),pick=a=>a[Math.floor(rand()*a.length)]
const cube=new T.BoxGeometry(),ball=new T.SphereGeometry(1,12,9),rock=new T.IcosahedronGeometry(1,0),leaf=new T.IcosahedronGeometry(1,1),pipe=new T.CylinderGeometry(1,1,1,12),stem=new T.CylinderGeometry(.67,1,1,8),plane=new T.PlaneGeometry(),ring=new T.TorusGeometry(1,.18,8,36)
const lamps=new T.MeshBasicMaterial({color:0xfff6cf}), white='#fff2d7',wood='#904d2f',iron='#274349',wine='#962438',gold='#ffd36d',ink='#233046'
const batches=new Map(),dummy=new T.Object3D(),lit=new T.MeshLambertMaterial(),color=new T.Color()
function prop(g,c,x,y,z,w,h,d,rx=0,ry=0,rz=0,casts=true){
 let material=c.isMaterial?c:lit,key=g.id+'-'+material.id+casts
 if(!batches.has(key))batches.set(key,{g,material,casts,items:[]})
 dummy.position.set(x,y,z);dummy.scale.set(w,h,d);dummy.rotation.set(rx,ry,rz,'YXZ');dummy.updateMatrix()
 batches.get(key).items.push([dummy.matrix.clone(),new T.Color(c.isMaterial?0xffffff:c)])
}
const box=(c,...a)=>prop(cube,c,...a),orb=(c,...a)=>prop(leaf,c,...a),cyl=(c,x,y,z,r,h)=>prop(pipe,c,x,y,z,r,h,r)
function line(c,x,y,z,X,Y,Z,w,g=stem){
 const v=new T.Vector3(X-x,Y-y,Z-z),length=v.length()
 dummy.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize())
 let rot=dummy.rotation.clone().reorder('YXZ')
 prop(g,c,(x+X)/2,(y+Y)/2,(z+Z)/2,w,length,w,rot.x,rot.y,rot.z)
}
function tex(w,h,paint){
 let cv=document.createElement('canvas');cv.width=w;cv.height=h;paint(cv.getContext('2d'),w,h)
 const t=new T.CanvasTexture(cv);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t
}
function label(s,bg,fg,w=768,h=128,size=78){
 const t=tex(w,h,(a,w,h)=>{if(bg){a.fillStyle=bg;a.fillRect(0,0,w,h)}
 a.fillStyle=fg;a.font='bold '+size+'px Arial, sans-serif';a.textAlign='center';a.textBaseline='middle';a.fillText(s,w/2,h*.54,w*.94)})
 return new T.MeshBasicMaterial({map:t,transparent:!bg,side:T.DoubleSide,alphaTest:.1})
}
const sign=(s,bg,fg,x,y,z,w,h,a=0)=>prop(plane,label(s,bg,fg,Math.round(128*w/h)),x,y,z,w,h,1,0,a,0,false)
function pattern(type,n,m){
 const t=tex(512,512,(a,w,h)=>{
 a.fillStyle=type==0?'#ae5a40':type==1?'#cab49e':'#873c31';a.fillRect(0,0,w,h)
 for(let j=0;j<m;j++)for(let i=-1;i<n;i++){
 let b=r(-14,15),base=[[198,91,62],[244,218,183],[164,63,46]][type]
 a.fillStyle='rgb('+base.map(k=>k+b).join(',')+')';a.fillRect((i+(j%2)*.5)*512/n,j*512/m,512/n-2,512/m-2)}
 for(let i=0;i<12000;i++){a.fillStyle=rand()<.5?'#fff1':'#64271810';a.fillRect(rand()*w,rand()*h,2,2)}
 })
 t.wrapS=t.wrapT=T.RepeatWrapping;return t
}
function tiles(t,u,v){
 const c=t.clone();c.repeat.set(u,v);c.needsUpdate=true;return new T.MeshLambertMaterial({map:c})
}
const brick=pattern(0,8,16),pave=pattern(1,5,8),roof=pattern(2,10,10)
const shtex=tex(128,128,a=>{let g=a.createRadialGradient(64,64,0,64,64,63);g.addColorStop(0,'#43152888');g.addColorStop(.6,'#40152e39');g.addColorStop(1,'#36191c00');a.fillStyle=g;a.fillRect(0,0,128,128)})
const shadow=new T.MeshBasicMaterial({map:shtex,transparent:true,depthWrite:false})
function shade(x,z,w,d){prop(plane,shadow,x,.053,z,w,d,1,-PI/2,0,0,false)}
const sky=new T.Mesh(new T.SphereGeometry(132,36,24),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{horizon:{value:new T.Color('#fff4cc')},top:{value:new T.Color('#50bcf4')}},vertexShader:'varying vec3 v; void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform vec3 horizon,top; varying vec3 v; void main(){vec3 n=normalize(v);float f=smoothstep(-.06,.45,n.y); vec3 col=mix(horizon,top,pow(f,.55)); col+=vec3(.7,.5,.23)*pow(max(dot(n,normalize(vec3(-.55,.33,-1.))),0.),22.);gl_FragColor=vec4(col,1.);\n#include <colorspace_fragment>\n}'}))
scene.add(sky)
scene.fog=new T.Fog('#ffefcf',19,70)
const sun=new T.DirectionalLight('#fff0ce',2.15),hemi=new T.HemisphereLight('#fffaff','#ffdbdc',1.55)
sun.position.set(-31,48,24);sun.castShadow=true
Object.assign(sun.shadow.camera,{left:-47,right:47,top:48,bottom:-48,near:1,far:120});sun.shadow.camera.updateProjectionMatrix()
sun.shadow.mapSize.set(innerWidth<710?1536:3072,innerWidth<710?1536:3072);sun.shadow.bias=-.00023;sun.shadow.normalBias=.025;sun.shadow.radius=2
scene.add(hemi,sun)
box('#98c965',0,-.13,0,160,.25,160,0,0,0,false)
for(let i=0;i<70;i++){
 let a=i*2.4,x=sin(a)*r(52,76),z=cos(a)*r(52,76),h=r(8,25)*(z<-33&&abs(x)<28?.44:1)
 box(pick(['#97baba','#d5d5cb','#a9c8d5']),x,h*.5,z,r(5,10),h,7,0,0,0,false)
 if(i%3==0)for(let j=0;j<6;j++)orb('#fffdf9',x+r(-8,8),h+6+r(-1,1),z,r(4,9),r(2,4),5,0,0,0,false)
}
function path(x,z,w,d,y){
 box(tiles(pave,w/4,d/4),x,y-.05,z,w,.1,d,0,0,0,false)
}
path(0,0,6.4,80,.021);path(0,0,76,5,.025);path(0,23,76,5,.025);path(0,-5,23,17,.031)
for(let s of [-1,1]){
 path(s*20,10,4.8,36,.026);path(s*27,0,18,9,.029);path(s*23,23,15,8,.029)
 for(let x of [2.98,3.13])box('#c27856',s*x,.022,0,.065,.006,75,0,0,0,false)
 for(let z of [-2.44,2.44,20.56,25.44])box('#c27856',0,.027,z,75,.003,.11,0,0,0,false)
}
function cog(x,y,z,r,c,rot=0){
 prop(ring,c,x,y,z,r,r,r,0,rot)
 for(let j=0;j<12;j++){
 let a=j*PI/6
 box(c,x+sin(a)*cos(rot)*1.2*r,y+cos(a)*1.2*r,z-sin(a)*sin(rot)*1.2*r,.36*r,.41*r,.3*r,0,rot,-a)
 }
}
function windowAt(x,y,z,w,h,a,frame=white){
 let f=(c,p,q,t,b,k,d)=>box(c,x+p*cos(a)+t*sin(a),y+q,z+t*cos(a)-p*sin(a),b,k,d,0,a)
 f('#863f35',0,.04,.04,w+.31,h+.36,.11)
 f(frame,0,0,.1,w+.2,h+.23,.16)
 f(pick(['#456171','#355063','#698997','#466576']),0,0,.2,w,h,.05)
 f('#8ab2bb',0,h*.35,.239,w,h*.29,.02)
 for(let t of [-1,1])f(frame,t*w/6,0,.25,.05,h,.05)
 f(frame,0,h*.20,.25,w,.08,.05)
 f(frame,0,-h/2-.1,.19,w+.41,.15,.44)
}
function main(){
 let z=-14
 box(tiles(brick,11,3.3),0,5.15,z-5,40,10.3,10)
 for(let y of [.36,3.6,6.88,10.2])box(white,0,y,z-5,40.4,y==.36?.72:.21,10.42)
 for(let side of [-1,1]){
 for(let i=0;i<5;i++)for(let j=0;j<3;j++)windowAt(side*(5.65+i*3.06),2.05+j*3.24,z,1.73,1.95,0)
 for(let i=0;i<3;i++)for(let j=0;j<3;j++)windowAt(side*20,2+j*3.24,-16-i*3,1.68,1.91,side*PI/2)
 for(let i=0;i<6;i++)box('#edb791',side*(4.13+i*3.06),5.15,z+.06,.21,9.75,.24)
 box(tiles(roof,12,2),0,11.74,-19+side*2.86,41.5,.34,6.55,side*.45)
 box('#842d24',0,10.34,-19+side*5.83,41.7,.28,.37)
 for(let i=0;i<3;i++){
 const x=side*(6.8+5*i)
 box('#faf1d8',x,11.62,-14.82,1.88,1.56,2)
 windowAt(x,11.67,-13.8,1.18,1.08,0)
 for(let s of [-1,1])box('#a04231',x+s*.54,12.65,-14.8,1.42,.18,2.64,0,0,-s*.51)
 }}
 box('#a24730',0,13.22,-19,41.6,.42,.43)
 box(tiles(brick,2,3),0,5.5,-13.63,8.45,11,1.4)
 for(let i=-1;i<=1;i++){windowAt(i*2.21,6.68,-12.9,1.45,3.34,0);windowAt(i*2.21,1.98,-12.9,1.72,3.18,0,wood)}
 for(let i of [-3.95,-3.5,3.5,3.95])box(white,i,5.68,-12.49,.34,10.73,.83)
 box(white,0,4.35,-11.95,9,.51,2.82)
 for(let i of [-3.85,-2.95,2.95,3.85]){
 box(white,i,2.2,-10.98,.49,3.91,.59)
 box('#e4c098',i,.69,-10.98,.72,.83,.82)}
 for(let i=0;i<4;i++)box('#e9c4a4',0,.065+i*.119,-10.5-i*.39,9.3-i*.32,.15,3.4-i*.34)
 box(white,0,11.05,-13.5,9.32,.4,3.1)
 box(wine,0,9.45,-12.81,6.91,1.26,.32)
 sign('CHULA ENGINEERING',null,white,0,9.43,-12.63,6.74,.97)
 cyl(wine,0,0,-18,.1,.2)
 prop(pipe,wine,0,11.55,-11.86,1.01,.23,1.01,PI/2)
 cog(0,11.55,-11.69,.61,gold)
 box(gold,0,11.56,-11.69,.32,.32,.14,0,0,PI/4)
 sign('คณะวิศวกรรมศาสตร์  จุฬาลงกรณ์มหาวิทยาลัย','#f9e4c5','#77352a',0,4.34,-10.52,7.94,.48)
}
main()
function wing(s,z,n,name,accent){
 const a=-s*PI/2,depth=17.6
 function part(c,u,y,v,w,h,d,rx=0){box(c,s*(30-v),y,z+s*u,w,h,d,rx,a)}
 part(tiles(brick,4,n),0,n*1.7,-4,depth,n*3.4,8)
 for(let j=0;j<n;j++){
 part(white,0,.28+j*3.4,.65,depth+.33,.48,2.4)
 for(let i=-2;i<=2;i++){
 windowAt(s*30,1.83+j*3.4,z+s*i*3.38,2.55,2.31,a)
 part(white,i*3.38-1.69,1.8+j*3.4,1.6,.27,3.6,.35)
 if(j)for(let k=0;k<3;k++)part('#6d7b78',i*3.38,.76+j*3.4+.26*k,1.52,3.42,.07,.07)
 }
 part(white,8.45,1.8+j*3.4,1.6,.27,3.6,.35)
 }
 part(white,0,n*3.4,0,depth+.8,.5,4.6)
 for(let t of [-1,1])part(accent,0,3.4*n+.99,-3.4+t*3,19,.36,6.55,t*.29)
 part(accent,0,3.27,2,10,1.04,.23)
 sign(name,accent,white,s*27.87,3.27,z,9.8,1,a)
}
wing(-1,-.5,3,'CHEMICAL ENGINEERING','#944039')
wing(1,-.5,4,'ENGINEERING LIBRARY','#276069')
wing(1,24,1,'INTANIA CANTEEN','#963247')
wing(-1,24,2,'STUDENT WORKSHOP','#47687d')
for(let s of [-1,1])for(let z of [16,31])for(let i=0;i<2;i++){
 let x=s*24+i*1.72
 cyl('#a2b7ba',x,2,z,.72,4);orb('#bbd1d5',x,4,z,.72,.53,.72)
 for(let h of [.5,2.9,3.88])cyl('#55777b',x,h,z,.77,.14)
}
cog(-20,2.48,26,1.62,'#b24032',.44)
box('#d4a47a',-20,.33,26,5,.62,2.5)
sign('INTANIA  •  1913',wine,white,-20,.47,27.27,3,.42)
// The avenue, courtyards and garden
function tree(x,z,size,pink=false,far=false){
 let t=size,dx=r(-.53,.53),dz=r(-.45,.45)
 shade(x,z,t*5,t*4)
 line('#694539',x,-.2,z,x+dx*t,3.95*t,z+dz*t,.35*t)
 for(let j=0;j<5;j++){
 let a=j*1.256,l=r(1.1,2.25),X=x+(dx+cos(a)*l)*t,Z=z+(dz+sin(a)*l)*t,Y=r(4.3,5.7)*t
 if(!far){
 line('#734739',x+dx*t*.55,2.12*t,z+dz*t*.55,X,Y,Z,.175*t)
 line('#674430',x,.63*t,z,x+cos(a)*.85*t,.04,z+sin(a)*.85*t,.18*t)}
 const colors=pink?['#d95881','#ee819f','#ff9cbb','#ffc2ce','#ffdee3']:['#316b3c','#51943f','#78b639','#9ac945','#b7db5d']
 for(let k=0;k<(far?2:7);k++){
 let b=a+k*2.36,u=k===0?0:r(.8,1.64),v=r(-.78,1.12),scale=t*(k===0?1.52:r(.61,1.19))
 prop(far?rock:leaf,colors[k===0?1:Math.floor(1.85+v*1.8)],X+cos(b)*u*t,Y+v*t,Z+sin(b)*u*t,scale,scale*r(.63,.96),scale,r(-.3,.3),b,r(-.3,.3),!far)}
 if(!far)for(let k=0;k<(pink?92:32);k++){
 let b=r(0,TAU),d=r(1.1,2.22),v=r(-1.12,1.35)
 const l=rand()<.34?.32:.142
 prop(rock,pick(colors.slice(v>0?2:1,v>0?5:4)),X+d*t*cos(b),Y+v*t,Z+d*t*sin(b),t*l,t*l*.66,t*l,b,0,b,false)}
 }
 if(!far)walls.push([x,z,t*.57,t*.57])
}
for(let s of [-1,1]){
 for(let [x,z,t,pink] of [[7.4,11,1.24,1],[7.8,19,1.32,0],[9.8,4.8,1.15,0],[12,-8,1,1],[16,15,1.4,0],[25,10,1.17,1],[24,-10.5,1.44,0],[14,28,1.1,1],[5.8,29,1.34,0],[29,34,1.14,0]])tree(s*x,z,t,!!pink)
 for(let j=-5;j<=5;j++){tree(j*7,s*39,r(1.26,2),j%3===1,true);tree(s*41,j*6.4,1.75,false,true)}
}
function bench(x,z,a){
 const c=cos(a),s=sin(a)
 function plank(k,u,y,v,w,h,d){box(k,x+u*c+v*s,y,z+v*c-u*s,w,h,d,0,a)}
 for(let i of [-1,1]){
 plank(iron,i*.96,.3,0,.11,.6,.6);plank(iron,i*.96,.75,-.28,.1,1,.11)
 plank(iron,i*1.17,.73,0,.09,.09,.66);plank(iron,i*1.17,.58,.26,.08,.36,.08)}
 for(let i=-1;i<=1;i++){plank('#b66335',0,.49,i*.23,2.64,.113,.21);plank('#bc6c35',0,1+i*.21,-.215,2.64,.17,.11)}
 shade(x,z,4,1.83);walls.push([x,z,abs(c)*1.27+.31,abs(s)*1.27+.31])
}
for(let s of [-1,1]){
 for(let z of [6.2,17.2,28.4])bench(s*4.31,z,-s*PI/2)
 for(let z of [-5,4.2,19,27.8])bench(s*15,z,z<0||z==19?0:PI)
 for(let z of [-7.5,3.8,13.7,26.2,33.5]){
 let x=s*(z<0?8:3.65)
 cyl(iron,x,1.77,z,.066,3.54);cyl(iron,x,.39,z,.13,.76);cyl(iron,x,.15,z,.22,.31)
 for(let y of [3.36,3.89])cyl(iron,x,y,z,.25,.1)
 prop(stem,lamps,x,3.63,z,.225,.48,.225,PI)
 cyl(iron,x,4,z,.08,.17)
 line(iron,x,3.24,z,x+s*1.1,3.24,z,.042,pipe)
 box(wine,x+s*.59,2.36,z,.77,1.68,.045)
 cog(x+s*.59,2.61,z+.061,.208,'#ffdb8e')
 sign('INTANIA',null,white,x+s*.59,2.06,z+.035,.74,.21)
 box(gold,x+s*.59,1.59,z,.77,.05,.05)
 }
}
for(let i=0;i<5;i++){
 let x=[3.56,3.56,3.56,-17,16][i],y=2.15-i%3*.46,z=i<3?8.6:7.5
 if(i%3===0||i===4){cyl('#6b4732',x,1.25,z,.084,2.5);orb('#e9ad54',x,2.53,z,.13,.13,.13)}
 let c=['#82442c','#266357','#ac3844','#91433a','#2d6571'][i]
 box(c,x,y,z,2.34,.425,.16)
 sign(['↑  ENG 1','←  CHEM ENG','LIBRARY  →','LAN GEAR','CANTEEN'][i],null,white,x,y,z+.085,2.27,.41)
}
for(let i=0;i<4;i++){
 let x=12+i%2*4,z=16.3+Math.floor(i/2)*-5
 cyl(wood,x,1.3,z,.05,2.6);cyl('#e7ac68',x,.8,z,1.03,.12)
 for(let j=0;j<4;j++)cyl('#ba553e',x+cos(j*PI/2)*1.2,.26,z+sin(j*PI/2)*1.2,.31,.52)
 for(let j=0;j<10;j++){
 let a=j*PI/5
 prop(new T.CylinderGeometry(.02,1.96,.66,1,1,true,a,PI/5),new T.MeshLambertMaterial({color:j%2?white:wine,side:T.DoubleSide}),x,2.62,z,1,1,1)}
 walls.push([x,z,1.15,1.15])
}
for(let s of [-1,1]){
 for(let j=0;j<125;j++){
 let x=r(3.65,17.2)*s,z=pick([r(8.5,10.6),r(13.7,15.33),r(30,32.4),r(-10,-7.6)])
 if(abs(x)>10&&z<17&&z>0&&s>0)continue
 let h=r(.34,.8)
 orb(pick(['#58933b','#318343','#7cb341','#468744']),x,h*.42,z,h,h*.77,h,r(-.3,.3),x)
 for(let i=0;i<4;i++)orb(pick(['#fff7d4','#ff85a5','#ffcf46','#fff5e6']),x+r(-.32,.32),h*1.08,z+r(-.33,.33),.104,.09,.096)
 }}
for(let j=0;j<3700;j++){
 let x=r(-32,32),z=r(-32,34)
 if(abs(x)<3.27||abs(z)<2.59||abs(z-23)<2.62||abs(abs(x)-20)<2.55||(abs(x)<11.75&&z<3.52))continue
 let c=pick(['#7bb342','#b1d553','#c6de67','#53983a'])
 for(let i=-1;i<=1;i++)prop(rock,c,x+.08*i,.074,z,.033,r(.07,.19),.035,0,0,-i*.52,false)
 if(j%7==0)prop(rock,pick(['#ffdb45',white,'#ff8597']),x,.195,z,.11,.067,.11,0,0,0,false)
}
for(let j=0;j<1100;j++){
 let x=r(-12,12),z=r(-10,32)
 if(abs(x)<2&&rand()<.77)continue
 prop(rock,pick(['#ffacc2','#ffccd2','#f5889f','#fff0c5']),x,.048,z,.075,.014,.043,0,r(0,6),0,false)
}
// Assemble the static landscape in instanced draws.
for(let {g,material,casts,items} of batches.values()){
 const m=new T.InstancedMesh(g,material,items.length)
 items.forEach(([mat,tint],i)=>{m.setMatrixAt(i,mat);m.setColorAt(i,tint)})
 m.receiveShadow=material===lit||!!material.isMeshLambertMaterial;m.castShadow=casts;scene.add(m)
}

const mats={}
function group(parent,x=0,y=0,z=0){const o=new T.Group();o.position.set(x,y,z);parent.add(o);return o}
function mesh(parent,g,c,x,y,z,w,h,d,rx=0,ry=0,rz=0){
 let mat=c.isMaterial?c:(mats[c]??=new T.MeshLambertMaterial({color:c}))
 const o=new T.Mesh(g,mat);o.scale.set(w,h,d);o.position.set(x,y,z);o.rotation.set(rx,ry,rz);o.receiveShadow=true;parent.add(o);return o
}
function student(x,z,shirt,hero=false){
 let root=group(scene,x,.04,z),body=group(root,0,.72),head=group(body,0,.88),limbs=[],skin='#f0ae79',hair=hero?'#231a21':'#412631'
 const polo=hero?'#172f59':shirt
 mesh(body,pipe,polo,0,.30,0,.38,.66,.253)
 mesh(body,pipe,polo,0,.6,0,.37,.14,.24)
 mesh(body,pipe,skin,0,.7,0,.16,.23,.16)
 mesh(body,pipe,polo,0,.68,0,.263,.11,.214)
 mesh(body,cube,'#fff9e1',0,.56,.239,.115,.18,.021)
 for(let s of [-1,1]){
 mesh(body,cube,polo,s*.15,.577,.2,.174,.216,.056,-.27,s*.36,s*.58)
 mesh(body,cube,polo,s*.166,.36,.225,.179,.164,.045,0,s*.3)
 mesh(body,cube,'#415a82',s*.166,.431,.243,.168,.014,.012,0,s*.3)
 let leg=group(root,s*.162,.77),arm=group(body,s*.378,.544)
 limbs.push({leg,arm,s})
 mesh(leg,pipe,'#252639',0,-.313,0,.141,.627,.153)
 mesh(leg,ball,ink,0,-.615,.058,.154,.124,.233)
 mesh(leg,ball,'#f5edd9',0,-.692,.058,.159,.069,.241)
 mesh(arm,ball,skin,0,-.33,0,.094,.265,.099)
 mesh(arm,ball,skin,0,-.549,.014,.106,.133,.112)
 mesh(arm,pipe,polo,0,-.101,0,.147,.322,.162)
 mesh(arm,ball,polo,0,.048,0,.146,.121,.162)
 mesh(arm,pipe,hero?'#283e66':shirt,0,-.238,0,.15,.044,.167)
 arm.rotation.z=s*.147
 mesh(head,ball,skin,s*.47,.193,0,.1,.144,.115)
 }
 for(let i=0;i<3;i++)mesh(body,ball,'#a4abc0',0,.38-i*.132,.255,.016,.016,.015)
 mesh(body,pipe,wine,.17,.359,.259,.069,.023,.069,PI/2)
 mesh(body,ring,gold,.17,.359,.277,.052,.052,.052)
 if(hero){
 mesh(body,plane,label('INTANIA',null,'#ffdf97',512,132,105),0,.436,-.26,.472,.127,1,0,PI)
 mesh(body,plane,label('CHULALONGKORN',null,'#e5e4df',680,112,73),0,.326,-.26,.41,.077,1,0,PI)
 mesh(body,cube,'#243964',0,.128,-.238,.48,.064,.025)
 }
 mesh(head,ball,skin,0,.242,.017,.513,.501,.478)
 mesh(head,ball,hair,0,.399,-.078,.557,.52,.516)
 mesh(head,ball,hair,0,.232,-.184,.522,.4,.411)
 for(let i=0;i<14;i++){
 let a=i*TAU/14
 mesh(head,ball,hair,.426*sin(a),.414+.145*cos(a),.368*cos(a)-.044,.148,.24+rand()*.093,.158,.1,0,-.32)
 }
 for(let i=0;i<5;i++)mesh(head,ball,hair,(i-2)*.15,.68+r(-.06,.07),.192,.19,.236,.238,.14,0,-.76)
 for(let s of [-1,1]){
 mesh(head,ball,'#382025',s*.202,.195,.455,.044,.081,.033)
 mesh(head,ball,white,s*.195,.222,.484,.014,.019,.009)
 mesh(head,ball,'#f58d76',s*.294,.114,.386,.069,.036,.023,0,s*.61)
 }
 mesh(head,ball,'#934539',0,.065,.464,.05,.014,.015)
 let feet=mesh(scene,plane,shadow,x,.057,z,1.68,1.05,1,-PI/2)
 return {root,body,head,feet,limbs,x,z,phase:rand()*TAU}
}
let player=student(0,13,ink,true)
const friends=[[-6,-4],[13,-.5],[-12,22],[3.2,31],[-19,12],[8,24],[22,6]].map(([x,z],i)=>student(x,z,[white,'#81283f','#253857'][i%3]))
const cats=[]
for(let [x,z] of [[-2.37,7.8],[12.5,20],[-20,-4]]){
 let cat=group(scene,x,.04,z),c='#e39141'
 mesh(cat,ball,c,0,.26,0,.225,.265,.34)
 mesh(cat,ball,white,0,.24,.201,.169,.196,.181)
 mesh(cat,ball,c,0,.56,.18,.257,.228,.214)
 for(let s of [-1,1]){
 mesh(cat,rock,c,s*.16,.75,.175,.102,.176,.084,0,0,-s*.29)
 mesh(cat,ball,ink,s*.098,.568,.375,.023,.04,.023)
 mesh(cat,ball,white,s*.076,.495,.372,.08,.064,.046)
 mesh(cat,ball,white,s*.11,.06,.24,.092,.068,.123)}
 mesh(cat,ball,'#783a36',0,.508,.421,.033,.018,.014)
 let tail=mesh(cat,ball,c,.243,.19,-.294,.088,.073,.368,0,-.92)
 mesh(scene,plane,shadow,x,.06,z,1.24,1,1,-PI/2)
 cats.push({cat,tail,x,z})
}
// Cut a narrow sightline through scenery between the camera and student.
const focus={value:9}
{
 lit.onBeforeCompile=shader=>{
 shader.uniforms.focus=focus
 shader.fragmentShader='uniform float focus;\n'+shader.fragmentShader.replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
 if(vViewPosition.z < focus - 0.64 && length(vViewPosition.xy + vec2(0., -1.35)*vViewPosition.z/focus) < .7+.12*vViewPosition.z)discard;`)
 }
}
batches.clear()
const markers=spots.map((s,i)=>{
 let map=tex(192,224,a=>{
 a.fillStyle='#fff6d8';a.beginPath();a.moveTo(55,148);a.lineTo(96,213);a.lineTo(137,148);a.fill()
 a.beginPath();a.arc(96,90,86,0,TAU);a.fill()
 a.fillStyle=wine;a.beginPath();a.arc(96,90,74,0,TAU);a.fill()
 gear(a,96,90,54,'#ffdb83',wine)
 })
 const sprite=new T.Sprite(new T.SpriteMaterial({map,transparent:true}));sprite.scale.set(1.04,1.22,1);scene.add(sprite)
 const halo=mesh(scene,ring,'#ffcc5e',s.x,.091,s.z,.75,.75,.12,PI/2)
 return {sprite,halo,s}
})
const count=innerWidth<710?240:450,petals=new T.InstancedMesh(rock,new T.MeshBasicMaterial({color:'#ffacca',side:T.DoubleSide}),count)
scene.add(petals)
let flurry=Array.from({length:count},()=>[r(-23,23),r(0,10),r(-13,32),r(0,TAU)])
function walk(o,x,y,z,a,t,v){
 o.root.position.set(x,y+.046,z);o.root.rotation.y=a;o.feet.position.set(x,.058,z)
 o.body.position.y=.72+.041*abs(sin(t))*v+.012*sin(t+o.phase)
 o.head.rotation.y=sin(o.phase+t*.51)*.064
 o.body.rotation.y=sin(t)*.078*v
 for(let {arm,leg,s} of o.limbs){arm.rotation.x=sin(t)*s*.63*v;leg.rotation.x=-sin(t)*s*.69*v;arm.rotation.z=s*(.147+min(.8,y*.67))}
}
let night=-1
function render(t){
 const w=innerWidth,h=innerHeight
 if(w!==render.w||h!==render.h){
 render.w=w;render.h=h;renderer.setPixelRatio(min(devicePixelRatio,1.65,Math.sqrt(2400000/(w*h))))
 renderer.setSize(w,h,false);cam.aspect=w/h;cam.fov=cam.aspect<.9?57:47;cam.updateProjectionMatrix()
 }
 let dark=p.minute>=1110||p.minute<360,evening=p.minute>=990&&!dark
 let mode=dark?2:evening?1:0
 if(mode!==night){
 night=mode
 hemi.intensity=[1.53,1.19,.77][mode];hemi.color.set(['#fffaff','#ffcec6','#8ca8ff'][mode]);hemi.groundColor.set(['#ffdbdc','#ffc69e','#75558b'][mode])
 sun.intensity=[2.03,2.21,.53][mode];sun.color.set(['#fff2dc','#ffaf67','#98baff'][mode])
 scene.fog.color.set(['#ffeeda','#ffbe89','#434e80'][mode])
 sky.material.uniforms.horizon.value.copy(scene.fog.color);sky.material.uniforms.top.value.set(['#48b7f5','#de7292','#102348'][mode])
 }
 walk(player,p.x,p.y,p.z,p.face,p.stride,p.speed)
 friends.forEach((o,i)=>{
 let v=t*.24+i*1.42,d=sin(v)*4,a=cos(v)>0?PI/2:-PI/2
 walk(o,o.x+(i==4?0:d),0,o.z+(i==4?d:0),i==4?a-PI/2:a,t*4+i,abs(cos(v))*.76)})
 cats.forEach(({cat,tail,x,z},i)=>{cat.rotation.y=atan2(p.x-x,p.z-z);tail.rotation.x=.28*sin(t*2+i)})
 markers.forEach(({sprite,halo,s},i)=>{let visible=!p.got.includes(i);sprite.visible=halo.visible=visible;sprite.position.set(s.x,1.94+sin(t*2+i)*.16,s.z)})
 flurry.forEach(([x,y,z,a],i)=>{
 dummy.position.set(x+sin(t*.61+a)*1.9,10-(y+t*(.48+a*.046))%10,z+cos(t*.4+a)*.86)
 dummy.scale.set(.061,.022,.036);dummy.rotation.set(t+a,a,t*.7+a);dummy.updateMatrix();petals.setMatrixAt(i,dummy.matrix)})
 petals.instanceMatrix.needsUpdate=true
 const s=sin(p.yaw),c=cos(p.yaw)
 let d=p.zoom*(cam.aspect<.9?1.04:1)
 for(let q=.32;q<d;q+=.16){
 let x=p.x+s*q,z=p.z+c*q
 if(walls.slice(0,5).some(([X,Z,W,D])=>abs(x-X)<W+.08&&abs(z-Z)<D+.08)){d=max(.22,q-.3);break}}
 const aim=min(2.67,1.32+d*.148)+p.y*.45
 cam.position.set(p.x+s*d,aim+d*Math.tan(p.pitch),p.z+c*d)
 cam.lookAt(p.x,aim,p.z)
 focus.value=d;player.root.visible=d>1.18
 sky.position.copy(cam.position)
 renderer.render(scene,cam)
}
return render
}
