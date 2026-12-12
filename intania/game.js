import {world} from './world.js'
const p={x:0,z:13,y:0,face:Math.PI,yaw:0,pitch:.051,zoom:9.25,speed:0,stride:0,minute:480,got:[]}
const spots=[{x:0,z:-7.8},{x:-24,z:0},{x:24,z:0},{x:22,z:23},{x:-20,z:23}]
const walls=[[0,-21,20.7,10.55],...[-1,1].flatMap(s=>[[s*33,-.5,5.4,9.3],[s*33,24,5.4,9.3]])]
function gear(a,x,y,r,c,b){
 a.save();a.translate(x,y);a.fillStyle=c
 for(let i=0;i<12;i++){a.rotate(Math.PI/6);a.fillRect(-r*.13,-r,r*.26,r*.39)}
 for(let [R,C] of [[.81,c],[.42,b],[.22,c]]){a.fillStyle=C;a.beginPath();a.arc(0,0,r*R,0,7);a.fill()}a.restore()
}
const $=s=>document.getElementById(s),{sin,cos,abs,hypot,PI,min,max,atan2}=Math,clamp=(v,a,b)=>max(a,min(v,b))
const info=[
 ['Engineering 1','ตึกวิศวฯ 1','hall','The bell rings just as you reach the red-brick steps. A senior waves from the doorway and presses a little brass gear into your hand.','เสียงกริ่งดังตอนคุณมาถึงหน้าตึกแดงพอดี รุ่นพี่ที่ยืนอยู่ตรงประตูโบกมือให้ แล้ววางเกียร์ทองเหลืองเล็ก ๆ ลงบนฝ่ามือคุณ'],
 ['Chemical Engineering','วิศวกรรมเคมี','flask','You follow the hum of the pilot plant. A friend has drawn a recycle loop on the back of a receipt. This time the mass balance closes.','คุณเดินตามเสียงเครื่องจักรมาเจอเพื่อนกำลังวาดสายรีไซเคิลบนหลังใบเสร็จ คราวนี้สมดุลมวลลงตัวสักที'],
 ['Engineering Library','ห้องสมุดวิศวฯ','journal','In the quietest aisle, a pink petal falls out of a borrowed textbook. You tuck it between the pages of your journal.','ตรงชั้นหนังสือที่เงียบที่สุด กลีบชมพูพันธุ์ทิพย์ร่วงจากตำราที่คุณยืมมา คุณเก็บมันไว้ในสมุดบันทึก'],
 ['Intania Canteen','โรงอาหารวิศวฯ','cup','Two iced teas are waiting on a table by the path. Someone has saved you the only seat in the shade.','ชาเย็นสองแก้ววางรออยู่บนโต๊ะริมทาง มีคนจองที่นั่งเดียวที่อยู่ใต้ร่มไม้ไว้ให้คุณแล้ว'],
 ['Lan Gear','ลานเกียร์','cog','The last few notes of a guitar drift across the courtyard. You take a seat under the trees and join the chorus.','เสียงกีตาร์ลอยมาจากอีกฝั่งของลานเกียร์ คุณนั่งลงใต้ต้นไม้แล้วร้องเพลงไปพร้อมกับเพื่อน ๆ']]
const paths={
 map:'M3 5l6-3 6 3 6-3v17l-6 3-6-3-6 3z M9 2v17m6-14v17',
 sun:'M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5 M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0',
 moon:'M20 16A9 9 0 0 1 8 4a9 9 0 1 0 12 12Z',
 off:'M3 9h4l5-5v16l-5-5H3z M16 10l5 5m0-5-5 5',
 on:'M3 9h4l5-5v16l-5-5H3z M16 9q3 3 0 6 M19 6q6 6 0 12',
 pause:'M8 6v12m8-12v12',close:'M5 5l14 14M19 5L5 19',jump:'M5 12l7-7 7 7M12 6v14',
 mouse:'M5 9a7 7 0 0 1 14 0v6a7 7 0 0 1-14 0zM12 6v4',
 hall:'M2 8l10-6 10 6z M5 11v7m5-7v7m4-7v7m5-7v7M2 21h20',
 flask:'M8 3h8M10 4v6L4 19q-1 2 2 2h12q3 0 2-2l-6-9V4M8 14h8',
 journal:'M12 6Q7 3 2 5v15q5-2 10 1 5-3 10-1V5q-5-2-10 1v15',
 cup:'M4 9h13v5q0 6-6 6h-1q-6 0-6-6zM17 10h2q5 3-2 6M7 3l1 3m4-3 1 3',
 tick:'M4 12l5 5L20 6', arrow:'M12 3l8 16-8-3-8 3Z',
 cat:'M3 11V4l6 3h6l6-3v10c0 8-18 8-18 0ZM8 12v1m8-1v1m-5 2 1 1 1-1'}
function icon(id){
 if(id==='cog')return '<svg viewBox="0 0 40 40">'+Array.from({length:12},(_,i)=>'<rect x="17" y="1" width="6" height="10" rx="1" fill="currentColor" transform="rotate('+i*30+' 20 20)"/>').join('')+'<circle cx="20" cy="20" r="15" fill="currentColor"/><circle cx="20" cy="20" r="8" fill="#fff3d6"/><path d="M20 14l4 6-4 6-4-6Z" fill="#e8a734"/></svg>'
 return '<svg viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-width="'+(id==='pause'?4:1.85)+'"><path d="'+paths[id]+'"/></svg>'
}
$('badge').innerHTML='<svg viewBox="0 0 60 60"><defs><clipPath id="disc"><circle cx="30" cy="30" r="29"/></clipPath></defs><g clip-path="url(#disc)"><path fill="#ffdea1" d="M0 0h60v60H0z"/><circle cx="40" cy="15" r="9" fill="#f69760"/><path fill="#52805b" d="M0 39Q6 10 14 30T60 21V60H0"/><path fill="#b65246" d="M7 30h46v20H7z"/><path fill="#84263b" d="M3 30l8-8h38l8 8z"/><path fill="#fff2c8" d="M21 48V26l9-7 9 7v22"/><path stroke="#683636" stroke-width="3" d="M14 33v8m32-8v8M26 35v10m8-10v10"/><circle cx="30" cy="28" r="3" fill="#ab3b3e"/><path fill="#709342" d="M0 44q30-4 60 0v16H0"/><path fill="#ffe8b9" d="M25 44h10l8 16H17z"/></g></svg>'
for(let id of ['map','pause','close','jump'])$(id).innerHTML=icon(id)
$('book').firstElementChild.innerHTML=icon('cog')
let lang=0,pin=-1,near=-1,dialog='',time=0,sound=false,audio,tipTime=0,nextNote=0,tune=0,joy=null,drag=null,stickX=0,stickZ=0,vy=0
const tr=(a,b)=>lang?b:a,dist=s=>hypot(s.x-p.x,s.z-p.z),keys=new Set(),canvas=$('view'),cats=[{x:-2.37,z:7.8},{x:12.5,z:20},{x:-20,z:-4}]
const save=()=>{try{localStorage.setItem('intania.walk.1',JSON.stringify([lang,p.got]))}catch{}}
try{const [l,g]=JSON.parse(localStorage.getItem('intania.walk.1'));lang=l===1?1:0;p.got=[...new Set(g.filter(i=>Number.isInteger(i)&&i>=0&&i<5))]}catch{}
const draw=world(canvas,p,spots,walls,gear)
walls.push([-20,26,2.5,1.25],[3.56,8.6,.2,.2])
const flat=!draw
const layers=[]
if(flat)for(const file of ['avenue.jpg','student0.png','student1.png','student2.png','student3.png']){
 const img=new Image();img.src='./'+file;layers.push(img)
}
const ready=img=>img?.complete&&img.naturalWidth>0

function ui(){
 document.documentElement.lang=lang?'th':'en'
 $('num').textContent=p.got.length+' / 5'
 $('music').innerHTML=icon(sound?'on':'off')
 $('music').setAttribute('aria-label',sound?'Mute':'Turn on sound')
 $('hint').innerHTML='<div><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd></div>'+tr('Move','เดิน')+'<i></i>'+icon('mouse')+tr(flat?'Tap to walk':'Drag to look',flat?'แตะเพื่อเดิน':'ลากเพื่อมอง')+'<i></i><kbd>E</kbd>'+tr('Interact','โต้ตอบ')+(flat?'':'<i></i><kbd>Space</kbd>'+tr('Jump','กระโดด'))
 $('jump').hidden=flat
}
function note(f,d=.38,delay=0,volume=.042){
 if(!sound||!audio)return
 const o=audio.createOscillator(),g=audio.createGain(),at=audio.currentTime+delay
 o.frequency.value=f;o.type='sine';o.connect(g);g.connect(audio.destination)
 g.gain.setValueAtTime(.0001,at);g.gain.exponentialRampToValueAtTime(volume,at+.024);g.gain.exponentialRampToValueAtTime(.0001,at+d)
 o.start(at);o.stop(at+d+.05)
}
function toggle(){
 if(!audio)audio=new (window.AudioContext||window.webkitAudioContext)()
 sound=!sound
 if(sound){audio.resume();nextNote=0;note(880)}else audio.suspend()
 ui()
}
function toast(msg,d=3){
 $('tip').textContent=msg;tipTime=time+d
}
function resetInput(){
 keys.clear();joy=drag=null;stickX=stickZ=0;$('stick').firstChild.style.transform=''
}
function close(){
 target=null;dialog='';$('veil').hidden=true;$('hud').inert=false;resetInput();document.activeElement?.blur()
}
function modal(type,title,top,content){
 resetInput();dialog=type;$('veil').hidden=false;$('hud').inert=true
 $('panel').innerHTML='<small>'+top+'</small><h2 id="title">'+title+'</h2>'+content
 $('close').focus({preventScroll:true});document.querySelector('section').scrollTop=0
}
function button(id,name,primary=false){return '<button class="'+(primary?'primary':'secondary')+'" id="'+id+'">'+name+'</button>'}
function pause(){
 modal('pause',tr('Walk paused','พักเดินเล่น'),'Intania Walk',button('resume',tr('Resume','เดินต่อ'),true)+button('language','ภาษาไทย  /  English')+button('hour',tr('Change time of day','เปลี่ยนช่วงเวลา'))+button('home',tr('Return to the avenue','กลับจุดเริ่มต้น'))+button('clear',tr('Reset stamps','ล้างตราประทับ'))+'<p class="note">'+tr('Follow the gear markers and collect all five stamps. Drag to rotate the camera. Shift to run.','เดินตามหมุดรูปเกียร์เพื่อเก็บตราทั้งห้า ลากเพื่อหมุนกล้อง กด Shift เพื่อวิ่ง')+'</p><p class="note">'+tr('An unofficial, imagined walk at the Faculty of Engineering, Chulalongkorn University.','เกมจำลองคณะวิศวกรรมศาสตร์ จุฬาลงกรณ์มหาวิทยาลัย จัดทำโดยอิสระ')+'</p>')
 $('resume').onclick=close
 $('language').onclick=()=>{lang=1-lang;save();ui();pause()}
 $('hour').onclick=()=>{p.minute=p.minute<990?1050:p.minute<1110?1200:480;close()}
 $('home').onclick=()=>{Object.assign(p,{x:0,z:13,y:0,face:PI,yaw:0,pitch:.051,zoom:9.25});pin=-1;vy=0;close()}
 $('clear').onclick=()=>{
 modal('clear',tr('Reset stamps?','ล้างตราประทับหรือไม่'),tr('Stamp journal','สมุดสะสม'),'<p>'+tr('This removes the stamps saved on this device.','ตราประทับที่บันทึกในอุปกรณ์นี้จะหายไป')+'</p>'+button('yes',tr('Reset','ล้างข้อมูล'),true)+button('no',tr('Cancel','ยกเลิก')))
 $('yes').onclick=()=>{p.got=[];save();ui();close()};$('no').onclick=pause}
}
function journal(){
 modal('book',tr('Stamp journal','สมุดสะสม'),p.got.length+' / 5 · INTANIA',info.map(([en,th,id],i)=>'<button class="row">'+icon(id)+tr(en,th)+'<b>'+(p.got.includes(i)?icon('tick'):Math.round(dist(spots[i]))+' m')+'</b></button>').join('')+'<p>'+tr(p.got.length===5?'All five memories collected!':'Choose a place to get directions.',p.got.length===5?'เก็บความทรงจำครบแล้ว!':'เลือกสถานที่เพื่อดูทิศทาง')+'</p>')
 document.querySelectorAll('.row').forEach((el,i)=>el.onclick=()=>p.got.includes(i)?story(i):track(i))
}
function track(i){pin=i;close();note(660)}
function story(i,fresh=false){
 let end=fresh&&p.got.length===5
 modal('story',info[i][lang],end?tr('All five stamps collected!','เก็บตราครบห้าแห่งแล้ว!'):tr('Campus memory','บันทึกความทรงจำ')+' · 0'+(i+1),'<div class="stamp">'+icon(info[i][2])+'</div><p>'+info[i][lang+3]+'</p>'+button('ok',tr('Keep walking','เดินต่อ'),true)+button('log',tr('Stamp journal','สมุดสะสม')))
 $('ok').onclick=close;$('log').onclick=journal
}
function interact(){
 if(dialog||near===-1)return
 if(near===5){note(783);note(620,.44,.1);toast(tr('Purr… The campus cat leans into your hand.','เหมียว… แมวจุฬาฯ เอาหัวถูมือคุณ'));pin=-1;return}
 let fresh=!p.got.includes(near)
 if(fresh){p.got.push(near);save();ui();[523,659,784,1047,...(p.got.length===5?[1318,1568,2093]:[])].forEach((f,j)=>note(f,.85,.115*j))}
 if(pin===near)pin=-1
 story(near,fresh)
}
// Illustrated campus plan and a playable overhead view for devices without WebGL.
function plan(el,playing){
 let w=playing?innerWidth:700,h=playing?innerHeight:570,ratio=playing?min(2,devicePixelRatio):1
 if(el.width!==w*ratio||el.height!==h*ratio){el.width=w*ratio;el.height=h*ratio}
 const a=el.getContext('2d'),s=playing?max(17,w/44,h/36):8.55
 a.setTransform(ratio,0,0,ratio,0,0);a.fillStyle='#b1d18b';a.fillRect(0,0,w,h)
 a.translate(w/2,h/2);a.scale(s,s);a.translate(playing?-p.x:0,playing?-p.z:-5)
 function rect(x,z,b,d,c,cr=0){a.fillStyle=c;a.beginPath();a.roundRect(x-b/2,z-d/2,b,d,cr);a.fill()}
 function dot(x,z,r,c){a.beginPath();a.arc(x,z,r,0,7);a.fillStyle=c;a.fill()}
 if(playing&&ready(layers[0])){
 // A high angle render of the same model. The projection compresses the north axis.
 a.translate(0,p.z*.1339746);a.scale(1,.8660254)
 a.drawImage(layers[0],-75,-55,150,120)
 if(p.minute>=990||p.minute<360)rect(0,0,150,120,p.minute<1110&&p.minute>=990?'#f5743940':'#10214d98')
 for(let i=0;i<56;i++)dot((i*17.4+1.2*cos(time+i))%47-23,(i*33.1+time*1.07)%47-13,.072,'#ffcfdb')
 }else{
 const road='#f9dbac'
 rect(0,0,6,80,road);rect(0,0,78,5,road);rect(0,23,78,5,road);rect(0,-5,23,17,road)
 for(let j of [-1,1])rect(j*20,10,5,36,road)
 for(let [x,z,b,d] of walls.slice(0,5)){
 if(!x){d=6;z=-17}
 rect(x,z+1,b*2,d*2,'#699051',.6);rect(x,z,b*2,d*2,'#fff1c8',.6)
 for(let u=-b+1;u<b-1;u+=2.5)rect(x+u,z+d-1.7,1.48,2.2,'#557078')
 rect(x,z-1,b*2+.6,d*2-2.9,'#a74138',.52);rect(x,z-d*.54,b*2+.6,d*.84,'#dc7053',.52)
 }
 for(let k of [-1,1])for(let [x,z,i] of [[7.4,11,1],[7.8,19,0],[10,5,0],[12,-8,1],[16,15,0],[25,10,1],[24,-11,0],[14,28,1],[6,29,0],[29,34,0]]){
 dot(x*k+.48,z+.83,3.45,'#588c4c88');dot(x*k,z,3.39,i?'#e58394':'#48885b')
 for(let j=0;j<5;j++)dot(x*k+1.54*sin(j*1.26),z-.53+cos(j*1.26)*1.46,1.67,i?'#ffaebd':'#77ad5b')
 dot(x*k-.8,z-1.3,1.52,i?'#ffd0d7':'#9ac968')
 }
 if(playing)for(let [x,z,b,d] of walls.slice(25))rect(x,z,b*2,d*2,'#9f6746',.12)
 }
 spots.forEach(({x,z},i)=>{
 let c=p.got.includes(i)?'#327557':'#982e44'
 if(playing&&ready(layers[0])){
 a.save();a.translate(x,z-.92+.15*cos(time*2+i));a.scale(1,1.155)
 dot(0,0,1.02,'#fff5da');dot(0,0,.87,c);gear(a,0,0,.66,'#ffce70',c)
 a.restore();return
 }
 dot(x,z,2.26,'#fff7de');dot(x,z,1.97,c);a.textAlign='center';a.fillStyle='#fff';a.font='bold 2.6px Arial';a.fillText(i+1,x,z+.92)
 })
 if(playing){
 for(let {x,z} of cats){dot(x,z+.12,.64,'#5a301744');dot(x,z,.59,'#c9652d')
 for(let sign of [-1,1]){a.fillStyle='#e98435';a.beginPath();a.moveTo(x+.47*sign,z-.5);a.lineTo(x+.42*sign,z-1.04);a.lineTo(x+.1*sign,z-.6);a.fill()}
 dot(x,z-.38,.53,'#ffa74a');dot(x-.22,z-.43,.073,'#311');dot(x+.22,z-.43,.073,'#311');dot(x,z-.2,.16,'#fff1d0');dot(x,z-.28,.064,'#633931')}
 const spr=layers[1+((Math.round(p.face/(PI/2))%4+4)%4)]
 if(ready(layers[0])&&ready(spr)){
 a.save();a.translate(p.x,p.z);a.scale(1,1.155)
 dot(0,-.24,.82,'#371d2b42')
 const sh=clamp(94/s,2.9,4.55)
 a.drawImage(spr,-sh*.37,-sh+0.22-abs(sin(p.stride))*.18*p.speed,sh*.74,sh);a.restore()
 }else{
 a.save();a.translate(p.x,p.z);a.rotate(-p.face)
 dot(0,.15,1.14,'#0003');rect(0,0,1.65,1.44,'#18385d',.32);dot(0,.18,.69,'#edb27a');dot(0,-.15,.74,'#38242a');a.restore()
 }
 el.scaleOnMap=s
 }else{
 a.save();a.translate(p.x,p.z);a.rotate(-p.yaw);dot(0,0,1.74,'white');a.fillStyle='#2871b2';a.beginPath();a.moveTo(0,-2.4);a.lineTo(1.34,1.23);a.lineTo(0,.66);a.lineTo(-1.34,1.23);a.fill();a.restore()
 }
}
function map(){
 modal('map',tr('Campus map','แผนที่คณะ'),tr('Choose a destination','เลือกจุดหมาย'),'<canvas id="atlas"></canvas>'+info.map((v,i)=>'<button class="row">'+(i+1)+' · '+v[lang]+'<b>'+(p.got.includes(i)?'✓':Math.round(dist(spots[i]))+' m')+'</b></button>').join(''))
 const a=$('atlas');plan(a,false)
 a.onclick=e=>{const b=a.getBoundingClientRect(),x=((e.clientX-b.left)/b.width-.5)*700/8.55,z=((e.clientY-b.top)/b.height-.5)*570/8.55+5
 let i=spots.findIndex(s=>hypot(s.x-x,s.z-z)<4);if(i!==-1)track(i)}
 document.querySelectorAll('.row').forEach((el,i)=>el.onclick=()=>track(i))
}
$('close').onclick=close;$('veil').onclick=e=>{if(e.target===$('veil'))close()}
$('pause').onclick=pause;$('music').onclick=toggle;$('map').onclick=map;$('book').onclick=journal
$('act').onclick=interact;$('guide').onclick=()=>pin=-1
function jump(){if(p.y===0&&!flat){vy=5.5;note(370,.18)}}
$('jump').onclick=jump
let target=null
window.addEventListener('keydown',e=>{
 let k=e.key.toLowerCase()
 if(e.code.startsWith('Key'))k=e.code.slice(3).toLowerCase()
 if(k==='escape'){if(!e.repeat)dialog?close():pause();return}
 if(e.ctrlKey||e.metaKey||e.altKey)return
 if(k==='m'||k==='j'){if(!e.repeat)dialog?close():k==='m'?map():journal();return}
 if(dialog)return
 if(k===' '||k.startsWith('arrow'))e.preventDefault()
 keys.add(k);target=null
 if(!e.repeat){if(k==='e')interact();if(k===' ')jump()}
})
window.addEventListener('keyup',e=>keys.delete((e.code.startsWith('Key')?e.code.slice(3):e.key).toLowerCase()))
window.addEventListener('blur',resetInput)
canvas.onpointerdown=e=>{
 if(flat){target={x:p.x+(e.clientX-innerWidth/2)/canvas.scaleOnMap,z:p.z+(e.clientY-innerHeight/2)/canvas.scaleOnMap/(ready(layers[0])?.8660254:1)};return}
 if(drag)return
 canvas.setPointerCapture(e.pointerId);drag={id:e.pointerId,x:e.clientX,y:e.clientY}
}
canvas.onpointermove=e=>{
 if(e.pointerId!==drag?.id)return
 p.yaw-=(e.clientX-drag.x)*.006;p.pitch=clamp(p.pitch+(e.clientY-drag.y)*.004,-.14,.86)
 drag.x=e.clientX;drag.y=e.clientY
}
canvas.onlostpointercapture=()=>drag=null
canvas.onwheel=e=>{p.zoom=clamp(p.zoom+e.deltaY*.006,4.7,13.5)}
const stick=$('stick')
stick.onpointerdown=e=>{if(joy!==null)return;target=null;joy=e.pointerId;stick.setPointerCapture(joy);stick.onpointermove(e)}
stick.onpointermove=e=>{
 if(joy!==e.pointerId)return
 let b=stick.getBoundingClientRect(),x=e.clientX-b.left-b.width/2,z=e.clientY-b.top-b.height/2,d=max(33,hypot(x,z))
 stickX=x/d;stickZ=z/d;stick.firstChild.style.transform='translate('+stickX*30+'px,'+stickZ*30+'px)'
}
stick.onlostpointercapture=()=>{joy=null;stickX=stickZ=0;stick.firstChild.style.transform=''}
const blocked=(x,z)=>x<-34||x>34||z<-13||z>34||walls.some(([X,Z,w,h])=>abs(x-X)<w+.37&&abs(z-Z)<h+.37)
function step(dt){
 let x=stickX+Number(keys.has('d')||keys.has('arrowright'))-Number(keys.has('a')||keys.has('arrowleft'))
 let z=stickZ+Number(keys.has('s')||keys.has('arrowdown'))-Number(keys.has('w')||keys.has('arrowup'))
 if(target){x=target.x-p.x;z=target.z-p.z;if(hypot(x,z)<.2){target=null;x=z=0}}
 let d=hypot(x,z),v=(keys.has('shift')||hypot(stickX,stickZ)>.94?7:4.5)*min(d,1)
 if(d>.065){
 let a=atan2(x,z)+p.yaw
 p.face+=atan2(sin(a-p.face),cos(a-p.face))*min(1,dt*15)
 let X=p.x+sin(a)*v*dt,Z=p.z+cos(a)*v*dt
 if(!blocked(X,p.z))p.x=X
 if(!blocked(p.x,Z))p.z=Z
 p.stride+=dt*v*2.46
 }else p.stride+=dt
 p.speed+=(min(1,v/4)-p.speed)*min(1,dt*12)
 vy-=13.8*dt;p.y=max(0,p.y+vy*dt);if(!p.y)vy=0
 p.minute=(p.minute+dt*1.1)%1440
}
let prevNear=-2,prevLang=-1,oldBand=-1
function hud(){
 let closest=spots.findIndex(s=>dist(s)<2.35)
 near=closest<0&&cats.some(c=>dist(c)<1.95)?5:closest
 if(near!==prevNear||prevLang!==lang){
 $('act').innerHTML=near<0?'':'<kbd>E</kbd>'+ (near===5?tr('Pet the cat','ลูบแมว'):info[near][lang])
 prevNear=near;prevLang=lang
 }
 const minutes=Math.floor(p.minute),dark=minutes>=1110||minutes<360
 $('clock').textContent=String(Math.floor(minutes/60)).padStart(2,'0')+':'+String(minutes%60).padStart(2,'0')
 if(oldBand!==dark){$('skyIcon').innerHTML=icon(dark?'moon':'sun');oldBand=dark}
 $('place').textContent=closest<0?tr('Intania','อินทาเนีย'):info[closest][lang]
 if(pin!==-1){
 let s=spots[pin],a=atan2(s.x-p.x,p.z-s.z)+p.yaw
 $('guide').innerHTML=icon('arrow')+info[pin][lang]+' · '+Math.round(dist(s))+' m ×'
 $('guide').firstChild.style.transform='rotate('+a+'rad)'
 }else if($('guide').firstChild)$('guide').innerHTML=''
 $('tip').style.opacity=time<tipTime&&pin<0?'1':'0'
}
let last=performance.now()
function frame(now){
 const dt=min(.085,(now-last)*.001);last=now
 if(!dialog){
 time+=dt;step(dt);hud()
 if(sound&&time>=nextNote){
 const melody=[523,659,784,0,880,784,659,0,587,659,523,0,440,392,0,0,523,587,659,880,987,880,784,0,659,587,523,0,392,440,0,0]
 let f=melody[tune++%melody.length];if(f){note(f,1.36,0,.024);note(f/2,1.64,.08,.012)}nextNote=time+.57}
 if(flat)plan(canvas,true);else draw(time)
 }
 requestAnimationFrame(frame)
}
ui();frame(last);$('load').remove()
if(flat)toast(tr('Overhead view · Tap a path to walk','มุมมองด้านบน · แตะทางเพื่อเดิน'),5)
