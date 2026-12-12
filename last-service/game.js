import {Renderer,V,PI,min,max,abs,sin,cos,hypot,clamp,mix,random} from './engine.js'
import {areas,build,titleShot,signalHouse} from './station.js'
import {Sound} from './sound.js'
import {film} from './scenes.js'
import {records,notes,heading,action,puzzle} from './puzzles.js'

const $=id=>document.getElementById(id),canvas=$('world'),audio=new Sound()
const icon=name=>'<svg><use href="#'+name+'"/></svg>'
const press=(id,f)=>$(id).onclick=f
const keyName='last-service-v1',prefsName=keyName+'-settings'
const read=k=>{try{return JSON.parse(localStorage.getItem(k))}catch{return null}}
const write=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));return true}catch{return false}}
const touch=matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>0
document.body.classList.toggle('touch',touch)
const prefs={volume:.67,muted:false,brightness:1,quality:touch?0:1,sensitivity:1,still:matchMedia('(prefers-reduced-motion: reduce)').matches,...read(prefsName)}
const blank=()=>({i:0,hp:3,cells:3,got:[],valves:[0,0,0],junction:[5,5,3,12,5,6,9,5,5],bands:[0,0,0],seconds:0,deaths:0,won:false})
let save=read(keyName),s=blank(),v,mode='loading',backdrop='home',keyInPanel=null
let p,stage,t=0,cut,keys={},joy=[0,0],near,flash=0,hurt=0,fade=0,danger=0,clock=0
let nextLine=0,noticeUntil=0,tipUntil=0,ran=[],fear=0,breath=0,entry=null,running=false,lockAt=0
const active=()=>mode==='play'||mode==='cut'
const has=id=>s.got.includes(id)
const cats=()=>s.got.filter(x=>x.startsWith('cat')).length
const two=n=>String(n).padStart(2,'0')
const elapsed=()=>Math.floor(s.seconds/60)+'m '+two(Math.floor(s.seconds%60))+'s'
const savePrefs=()=>{
  v.still=prefs.still;audio.volume=+prefs.volume;audio.muted=prefs.muted;audio.sync()
  $('sound').innerHTML=icon(prefs.muted?'muted':'volume')
  write(prefsName,prefs)
}
function drawTitle(){
  // Ink left behind by a worn station stencil.
  let c=$('title').getContext('2d'),rng=random(704)
  c.font='529px Display';c.fillStyle='#ebe9de'
  c.fillText('LAST',0,365,1056);c.fillText('SERVICE',0,752,1066)
  c.globalCompositeOperation='destination-out'
  for(let j=0;j<73000;j++){
    c.globalAlpha=.13+rng()*.64
    let x=rng()*1080,y=rng()*770,u=rng()
    c.fillRect(x,y,u<.019?u*521:.6+rng()*2.67,.5+rng()*2.65)
  }
  for(let j=0;j<201;j++){
    c.globalAlpha=.16+rng()*.26
    let x=rng()*1080,y=rng()*770
    for(let k=0;k<48;k++)c.fillRect(x+rng()*41,y+rng()*11,rng()*8,rng()*4)
  }
}
function setMode(m){
  mode=m;document.body.dataset.mode=m
  for(let [id,scene] of [['home','home'],['hud','play'],['cinema','cut'],['overlay','panel'],['loader','loading']])$(id).hidden=m!==scene
  $('sub').hidden=!active()||!$('sub').textContent
  if(m!=='play'){
    keys={};joy=[0,0];running=false;near=null
    $('stick').firstElementChild.style.transform='';$('rush').classList.remove('active')
    if(document.pointerLockElement===canvas)document.exitPointerLock()
  }
  if(m!=='panel')keyInPanel=null
}
function show(html,close=resume){
  if(mode!=='panel')backdrop=mode
  setMode('panel');keyInPanel=null
  $('panel').innerHTML=(close?'<button id="close" aria-label="Close" class="close">×</button>':'')+html
  $('panel').scrollTop=0
  if(close)press('close',close)
}
function resume(){
  const prev=backdrop
  setMode(prev)
  if(prev==='play')lock()
}
function menu(){
  if(mode!=='home')build(v,0,true)
  fade=flash=hurt=danger=0;cut=null;caption('','');audio.scene=0;audio.sync()
  $('continue').hidden=!save||save.won
  $('continue').classList.toggle('primary',!$('continue').hidden)
  $('start').classList.toggle('primary',$('continue').hidden)
  setMode('home')
}
function pause(){
  if(!active())return
  show(heading('North Coast Rail   /   '+areas[s.i].name,'Paused')+
    action('resume','Resume','primary')+action('controls','How to play')+action('options','Settings')+action('retry','Restart checkpoint')+action('leave','Title screen')+
    '<hr><p>Progress saves on entering each location. Returning to the title screen restores the last checkpoint.</p>')
  press('resume',resume);press('controls',()=>guide(reopenPause));press('options',()=>options(reopenPause))
  press('retry',()=>restart());press('leave',menu)
}
function reopenPause(){setMode(backdrop);pause()}
function guide(back=resume){
  const rows=touch?[['Move','Left joystick'],['Look','Drag the scene'],['Sprint','Tap the runner'],['Use / examine','Tap the prompt'],['Flash','Lightning button'],['Journal / pause','Top right']]:
    [['Move','W A S D'],['Look','Mouse / drag / arrows'],['Sprint','Shift'],['Use / examine','E'],['Flash','F'],['Journal','Tab or J'],['Pause / back','Esc or P'],['Skip scene','Space']]
  show(heading('Field manual   /   17','How to play')+'<p>Get Mara to the signal house. Follow the amber diamonds. White diamonds mark supplies, letters and keepsakes.</p>'+
    rows.map(r=>'<div class="line"><span>'+r[0]+'</span><strong>'+r[1]+'</strong></div>').join('')+
    '<h3>The Caller</h3><p>When it draws near, fire a flash within 10 metres. The shock works in all directions. Run past while it is stunned. Each flash spends a cell. Three hits will put you down.</p><p>Camera changes are automatic. You can always read clues again in your journal. The game pauses while you inspect items or solve a puzzle. Progress saves at each new location on this device.</p><p>Contains sudden sounds, simulated flashes and chase scenes. Reduced motion softens these effects.</p>'+action('return','Back','primary'),back)
  press('return',back)
}
function options(back=resume){
  let range=(id,min,max)=>'<input type="range" id="'+id+'" value="'+prefs[id]+'" min="'+min+'" max="'+max+'" step=".05">'
  show(heading('North Coast Rail','Settings')+'<label>Sound<input id="aud" type="checkbox" '+(prefs.muted?'':'checked')+'></label><label>Volume'+range('volume',0,1)+'</label><label>Brightness'+range('brightness',.65,1.8)+'</label><label>Look speed'+range('sensitivity',.3,2.5)+'</label><label>Resolution<select id="quality"><option>Performance</option><option>Balanced</option><option>High</option></select></label><label>Reduced motion & flashes<input id="still" type="checkbox" '+(prefs.still?'checked':'')+'></label><hr><p>Changes are saved on this device.</p>'+action('return','Back','primary'),back)
  for(let name of ['volume','brightness','sensitivity'])$(name).oninput=()=>{prefs[name]=+$(name).value;savePrefs()}
  $('quality').selectedIndex=prefs.quality
  $('quality').onchange=()=>{v.level=prefs.quality=$('quality').selectedIndex;v.scale=1;v.resize();savePrefs()}
  $('aud').onchange=()=>{prefs.muted=!$('aud').checked;savePrefs()}
  $('still').onchange=()=>{prefs.still=$('still').checked;savePrefs()}
  press('return',back)
}
function journal(){
  if(mode!=='play')return
  let pages=s.got.filter(id=>records[id])
  show(heading('Mara Vale   /   Unit 17','Field journal')+'<p>'+objective()+'</p><div class="line">Flash cells <strong>'+s.cells+' / 6</strong></div><div class="line">Brass cats <strong>'+cats()+' / 5</strong></div><div class="line">Time on shift <strong>'+elapsed()+'</strong></div><hr>'+
    (pages.length?pages.reverse().map(id=>'<details><summary>'+records[id][0]+'</summary>'+notes(id)+'</details>').join(''):'<p>Tickets and documents you inspect appear here.</p>')+
    action('return','Return','primary'))
  press('return',resume)
}
function caption(who,what){
  $('sub').innerHTML=what?'<b>'+who+'</b>'+what:''
  $('sub').hidden=!what||!active()
}
function say(who,what,duration=4.24){caption(who,what);nextLine=clock+duration}
function tip(what,duration=7){$('hint').textContent=what;tipUntil=clock+duration}
function notify(what,duration=2.5){$('notice').textContent=what;noticeUntil=clock+duration}
function objective(){
  return [
    has('pass')?'Use the ticket at the far gate':'Find the ticket on the luggage cart',
    has('fuse')?'Restore power at the far gate':'Find a fuse at ticket window 02',
    s.valves.every(Boolean)?'Enter the mail car':'Set the pump valves   '+s.valves.filter(Boolean).length+' / 3',
    has('tape')?'Silence the PA at the far door':'Find the duty tape in the aisle',
    'Run to the signal house!'
  ][s.i]
}
function hud(){
  $('where').textContent='0'+(s.i+1)+'   /   '+stage.name
  $('objective').textContent=objective()
  $('hp').innerHTML=[0,1,2].map(x=>'<i class="'+(x<s.hp?'':'off')+'"></i>').join('')
  $('hp').setAttribute('aria-label','Health '+s.hp+' out of 3')
  $('charge').innerHTML=icon('flash')+' <b>'+two(s.cells)+'</b> FLASH <kbd>F</kbd>'
}
function movie(id,then){
  setMode('cut');flash=hurt=danger=0;caption('','');nextLine=0
  cut=film(id,v,caption,audio,()=>{cut=null;then()},prefs.still)
}
function control(){
  setMode('play');hud()
  if(!s.i&&clock<.3)tip(touch?'Move with the stick  ·  Drag to look  ·  Tap to inspect':'WASD  Move     /     Click to look     /     E  Inspect     /     Tab  Journal',10)
  if(s.i===4&&clock<.3){tip(touch?'Tap the runner to toggle sprint. The flash can slow it.':'Hold Shift to sprint. Press F to slow the Caller.',7);if(touch){running=true;$('rush').classList.add('active')}}
  if(navigator.userActivation?.isActive)lock()
}
function remember(){
  save=structuredClone(s)
  if(!write(keyName,save))notify('Session checkpoint only. Device storage unavailable.',4)
}
function enter(initial,skip=false){
  s=structuredClone(initial);stage=areas[s.i];clock=0;ran=[];cut=null;keyInPanel=null
  p={x:s.i===0?-.56:0,z:[-2.42,-2.31,-.96,-1.27,-3.16][s.i],yaw:0,pitch:0,face:0,phase:0,walking:0,sprint:0,energy:1,inv:0,recharge:0,exhausted:false}
  danger=flash=hurt=fear=breath=0;tipUntil=noticeUntil=nextLine=0;fade=1
  caption('','');$('hint').textContent='';$('notice').textContent='';$('interact').hidden=true
  audio.scene=s.i;audio.sync()
  build(v,s.i)
  v.actors.forEach(m=>Object.assign(m,{awake:false,stun:0,phase:0}))
  if(s.i===4)wake(0,0,4.77,false)
  for(let item of v.items)item.root.visible=!has(item.id)
  $('markers').innerHTML=v.items.map(it=>'<i class="'+(it.important?'key':'')+'"></i>').join('')
  hud();entry=structuredClone(s);remember()
  if(skip)control()
  else movie(['arrival','hall','pump','mail','run'][s.i],control)
}
function restart(died=false){
  const k=structuredClone(entry)
  k.seconds=s.seconds;k.deaths=s.deaths+(died?1:0)
  enter(k,true)
}
function nextArea(){
  audio.play('open')
  if(s.i<4){
    s.i++;s.hp=min(3,s.hp+1);s.cells=max(s.i===4?2:1,s.cells)
    enter(s)
  }else{
    signalHouse(v,cats()===5);audio.scene=1;audio.sync()
    movie('done',()=>cats()===5?movie('reprise',finish):finish())
  }
}
function finish(){
  s.won=true;remember();audio.play('end')
  show(heading('05   /   Dawn at Salt Bay','Shift complete')+(cats()===5?
    '<p>For the first time since 1978 the night mail is empty. Five names fade out of the duty book.</p><p class="gold">Secret epilogue unlocked · Return to sender</p>':
    '<p>At 06:10 the first commuter train pulls in. Its driver waves at Mara. The PA speaks a second before she does.</p><p class="gold">Carry all five brass cats to hear the missing dispatch.</p>')+
    '<div class="line">Brass cats <strong>'+cats()+' / 5</strong></div><div class="line">Documents <strong>'+s.got.filter(id=>records[id]).length+' / 7</strong></div><div class="line">Time on shift <strong>'+elapsed()+'</strong></div><div class="line">Times caught <strong>'+s.deaths+'</strong></div><hr><small>LAST SERVICE  /  An original game for apirak09<br>3D engine · Three.js &nbsp; Type · Bebas Neue</small>'+
    action('again','New game','primary')+action('leave','Title screen'),null)
  press('again',()=>enter(blank()));press('leave',menu)
}
function death(){
  audio.play('monster')
  show(heading('Signal lost   /   '+stage.name,'Your voice remains')+'<p>'+(s.i===4?'Keep moving. Pass the striped barriers on alternating sides. Flash when the Caller is close, even if it’s behind you.':'A flash buys you a few seconds to run straight past the Caller. Look for spare cells and first aid kits along the way.')+'</p>'+action('retry','Retry checkpoint','primary')+action('leave','Title screen'),null)
  press('retry',()=>restart(true));press('leave',menu)
}
function use(){
  if(mode!=='play')return
  if(!near){notify('Move closer to a diamond',1.32);return}
  let item=near,{type,id}=item;near=null;$('interact').hidden=true
  function take(){
    s.got.push(id);item.root.visible=false;hud()
    audio.play(type==='cat'?'cat':'pick')
  }
  if(type==='keys'){
    take()
    const refill=s.cells<6
    s.cells=min(6,s.cells+1);hud()
    show(heading('Dispatch desk   /   Archive','One line left')+'<p>The typewriter finishes a sentence by itself.</p><div class="ticket">YOUR PROGRESS HAS BEEN<br>NOTED WITH CONCERN.</div><p>Mara checks the drawer. Someone’s been using a flash cell to prop up the short leg.</p><p class="gold">'+(refill?'Flash cell +1':'Already carrying six cells')+'</p>'+action('desk','Back to work','primary'))
    press('desk',resume)
  }else if(type==='cell'){
    if(s.cells>=6)return notify('Already carrying six cells')
    s.cells++;take();notify('Flash cell   +1')
  }else if(type==='med'){
    if(s.hp===3)return notify('Health is full')
    s.hp++;take();notify('First aid   +1')
  }else if(type==='cat'){
    take();notify('Brass cat   '+cats()+' / 5')
    if(cats()===1)say('MARA','If this is a good luck charm, I’d like a word with the manufacturer.')
  }else if(type==='valve'){
    keyInPanel=puzzle(id,s,show,audio,()=>{
      take();resume();notify('Valve locked   '+s.valves.filter(Boolean).length+' / 3')
      if(s.valves.filter(Boolean).length===1)wake(0,.3,p.z-7.2)
      if(s.valves.filter(Boolean).length===2)wake(1,-.71,p.z-7.48)
    })
  }else if(type==='door'){
    let needed=['pass','fuse','valves','tape',null][s.i]
    if(needed==='valves'&&!s.valves.every(Boolean)||needed&&needed!=='valves'&&!has(needed)){
      audio.play('lock');notify(objective(),3.1);return
    }
    if(!needed||needed==='valves'){nextArea();return}
    keyInPanel=puzzle(needed,s,show,audio,nextArea)
  }else{
    take()
    function leave(){
      if(id==='fuse')movie('breach',()=>{wake(0,0,-18,false);control();tip(touch?'Tap the bolt to stun the Caller nearby.':'Press F within 10 m to stun the Caller. Sprint past with Shift.',8)})
      else if(id==='tape')movie('playback',()=>{wake(0,0,-20.78,false);control();tip(touch?'Flash and pass it before it recovers.':'Flash with F and pass it before it recovers.',6)})
      else resume()
    }
    show(heading(type==='note'?'Found document':'Key item',records[id][0])+notes(id)+action('take',id==='tape'?'Press play':'Stow in journal','primary'),leave)
    press('take',leave)
  }
}
function wake(j,x,z,scream=true){
  const m=v.actors[j]
  Object.assign(m,{awake:true,x,z,stun:0,phase:0,path:[],think:0,grace:.37})
  if(scream){audio.play('monster');notify(touch?'Caller nearby   /   Tap the bolt':'Caller nearby   /   F to flash',2.23)}
}
function pulse(){
  if(mode!=='play'||p.recharge>0)return
  if(!s.cells){notify('No flash cells left',1.4);audio.play('lock');return}
  let close=v.actors.filter(m=>m.awake&&hypot(p.x-m.x,p.z-m.z)<10.2)
  if(!close.length){notify('No Caller in range',1.12);return}
  s.cells--;p.recharge=1.26;flash=prefs.still?.14:1;audio.play('flash')
  for(let m of close)m.stun=s.i===4?2.56:5.64
  hud();notify('Stunned   /   Move!',1.3)
}
function blocked(x,z,r=.27){
  return x<(stage.lo??-stage.w)+r||x>(stage.hi??stage.w)-r||z< -stage.L+.39+r||z>2.36-r||
    v.blocks.some(b=>abs(x-b.x)<b.w+r&&abs(z-b.z)<b.h+r)
}
function clear(ax,az,bx,bz,r){
  const n=Math.ceil(hypot(ax-bx,az-bz)/.146)
  for(let i=1;i<=n;i++)if(blocked(mix(ax,bx,i/n),mix(az,bz,i/n),r))return false
  return true
}
// The Caller follows a short, obstacle-aware path. Rebuild only when sight is lost.
function route(m){
  if(clear(m.x,m.z,p.x,p.z,.21))return []
  let q=[{x:m.x,z:m.z,dx:0,dz:0,prev:null}],seen=new Set([0]),best=q[0],cost=Infinity
  for(let i=0;i<q.length&&i<2000;i++){
    let node=q[i],d=hypot(node.x-p.x,node.z-p.z)
    if(d<cost){best=node;cost=d;if(cost<.47)break}
    if(i%5===0&&clear(node.x,node.z,p.x,p.z,.205)){best=node;break}
    for(let [a,b] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){
      let dx=a+node.dx,dz=b+node.dz,key=dx*512+dz
      if(seen.has(key))continue
      let x=m.x+.4*dx,z=m.z+.4*dz
      if(blocked(x,z,.207)||a*b&&blocked((node.x+x)*.5,(node.z+z)*.5,.205))continue
      seen.add(key);q.push({x,z,dx,dz,prev:node})
    }
  }
  let path=[]
  while(best.prev){path.push(best);best=best.prev}
  path.reverse();return path
}
function hunt(dt,shadows){
  danger=0
  for(let m of v.actors){
    m.root.visible=m.awake
    if(!m.awake)continue
    let dx=p.x-m.x,dz=p.z-m.z,dist=hypot(dx,dz),boss=s.i===4
    m.stun=max(0,m.stun-dt);m.grace=max(0,m.grace-dt)
    if(!m.stun&&!m.grace){
      if(!boss&&(m.think-=dt)<=0){m.path=route(m);m.think=.418}
      if(m.path.length&&hypot(m.path[0].x-m.x,m.path[0].z-m.z)<.122)m.path.shift()
      let target=m.path[0]||p,tx=target.x-m.x,tz=target.z-m.z
      let speed=boss?4.11:s.i===1?1.464:s.i===2?1.63:1.771
      let scale=min(1,speed*dt/max(.001,hypot(tx,tz)))
      if(dist>.793){
        if(boss||!blocked(m.x+tx*scale,m.z,.18))m.x+=tx*scale
        if(boss||!blocked(m.x,m.z+tz*scale,.18))m.z+=tz*scale
        m.phase+=dt*speed*3.31
      }
      if(dist<(boss?1.91:1.19)&&p.inv<=0){
        s.hp--;hurt=1;p.inv=2.4;audio.play('hit')
        m.stun=boss?1.49:2.756;hud()
        if(!s.hp){death();return}
        notify(s.hp===1?'One hit left. Keep moving!':'Run while it recoils!',1.27)
      }
      danger=max(danger,clamp(1-dist/12))
    }
    let x=m.x,z=m.z
    m.root.position.set(x,0,z);m.root.rotation.y=Math.atan2(dx,dz)
    m.pose(t,m.phase,m.stun?0:1,min(1,m.stun*2),!m.stun?clamp((1.94-dist)*1.36):0)
    shadows.push([x,boss?1.14:.513,z])
  }
  fear=mix(fear,danger,min(1,dt*3.89))
}
function advance(dt){
  clock+=dt;s.seconds+=dt
  if(nextLine&&clock>nextLine){caption('','');nextLine=0}
  if(clock>noticeUntil)$('notice').textContent=''
  if(clock>tipUntil)$('hint').textContent=''
  let input=(a,b)=>Number(!!keys[a])-Number(!!keys[b])
  p.yaw+=input('ArrowRight','ArrowLeft')*dt*1.91*prefs.sensitivity
  p.pitch=clamp(p.pitch+input('ArrowUp','ArrowDown')*dt*1.45,-1.11,1.22)
  let f=input('KeyW','KeyS')-joy[1],r=input('KeyD','KeyA')+joy[0],len=hypot(f,r),walk=min(1,len)
  f/=max(1,len);r/=max(1,len)
  let sprint=(keys.ShiftLeft||keys.ShiftRight||running)&&!p.exhausted&&walk>.27?1:0
  p.energy=clamp(p.energy+dt*(sprint?(s.i===4?-.043:-.117):.136))
  if(p.energy===0)p.exhausted=true
  if(p.energy>.26)p.exhausted=false
  $('stamina').firstElementChild.style.transform='scaleX('+p.energy+')'
  let speed=sprint?5.84:2.779,dx=(sin(p.yaw)*f+cos(p.yaw)*r)*speed*dt,dz=(-cos(p.yaw)*f+sin(p.yaw)*r)*speed*dt
  if(!blocked(p.x+dx,p.z))p.x+=dx
  if(!blocked(p.x,p.z+dz))p.z+=dz
  p.walking=mix(p.walking,walk,min(1,dt*12));p.sprint=mix(p.sprint,sprint,min(1,dt*8.8))
  let old=p.phase;p.phase+=dt*p.walking*(sprint?13.16:8.63)
  if(Math.floor(old/PI)!==Math.floor(p.phase/PI))audio.play('step')
  p.inv=max(0,p.inv-dt);p.recharge=max(0,p.recharge-dt)
  if(walk>.1){
    let target=Math.atan2(-dx,-dz)
    p.face+=Math.atan2(sin(target-p.face),cos(target-p.face))*min(1,dt*12)
  }else p.face+=Math.atan2(sin(-p.yaw-p.face),cos(-p.yaw-p.face))*min(1,dt*8)
  if(s.i===3&&p.z<-22.9&&!v.actors[1].awake&&has('tape'))wake(1,0,-28.528)
  if(s.i===0&&!ran[0]&&p.z<-5.62){
    ran[0]=1;audio.play('pa');say('STATION PA','The night mail is running approximately forty-eight years late.')
  }
  if(s.i===0&&!ran[1]&&p.z<-16.36){
    ran[1]=1;audio.play('monster');say('MARA','Something just walked past me. Inside an empty train.')
    wake(0,1.03,-28.447,false)
  }
  if(s.i===0&&ran[1]&&v.actors[0].awake&&(p.z<-21.79||v.actors[0].z>-25.53)){
    v.actors[0].awake=false;audio.play('lock');flash=prefs.still?0:.24
  }
  if(s.i===2&&!ran[0]&&p.z<-4.393){ran[0]=1;tip('Each valve has a copy of the engineer’s order.',5)}
  if(s.i===4&&!ran[0]&&p.z<-44.3){ran[0]=1;audio.play('pa');say('STATION PA','Please walk. Running on the platform is prohibited.',3.6)}
}
function camera(){
  const c=v.cam,third=s.i===0||s.i===4||s.i===1&&has('fuse')
  const bounce=prefs.still?0:(.023+.016*p.sprint)*sin(p.phase*2)*p.walking+.007*sin(t*2.65)
  const aim=V(sin(p.yaw)*cos(p.pitch),sin(p.pitch),-cos(p.yaw)*cos(p.pitch))
  let eye=V(p.x,1.61+bounce,p.z)
  let position=eye.clone(),dir=aim.clone()
  if(third){
    // Retreat from the shoulder only as far as the environment allows.
    const back=V(-sin(p.yaw),0,cos(p.yaw)),side=V(cos(p.yaw),0,sin(p.yaw))
    let distance=c.aspect<1?3.24:2.59
    if(s.i===4)distance+=.49
    let target=eye.clone().addScaledVector(back,distance*cos(p.pitch)).addScaledVector(side,.531)
    target.y=clamp(2.03-sin(p.pitch)*distance+bounce,.43,3.97)
    for(let j=1;j<=16;j++){
      let a=eye.clone().lerp(target,j/16)
      if(blocked(a.x,a.z,.095)&&a.z<2.31)break
      position.copy(a)
    }
    dir=eye.clone().addScaledVector(aim,5.1).addScaledVector(side,.429).sub(position).normalize()
    dir.y-=.074;dir.normalize()
  }else dir.y-=.079
  v.hero.root.visible=third&&position.distanceTo(eye)>1.01
  v.hero.root.position.set(p.x,0,p.z);v.hero.root.rotation.y=p.face
  v.hero.pose(t,p.phase,p.walking,p.sprint,1-p.energy)
  c.position.copy(position);c.fov=(third?61:72)+(c.aspect<1?14:0)+(prefs.still?0:p.sprint*4)
  c.lookAt(dir.clone().add(position));c.updateProjectionMatrix();c.updateMatrixWorld()
  v.u.source.value.copy(eye);v.u.aim.value.copy(aim);v.u.torch.value=third?.416:.753
  return v.hero.root.visible?[[p.x,.421,p.z]]:[]
}
function prompts(){
  let best=2.181;near=null
  let nodes=$('markers').children
  v.items.forEach((it,i)=>{
    let marker=nodes[i],dist=hypot(it.x-p.x,it.z-p.z),enabled=!has(it.id)
    let here=enabled&&dist<(it.type==='door'?2.57:best)
    if(here&&(dist<best||!near)){near=it;best=dist}
    let pos=V(it.x,it.y+(it.important&&it.type!=='door'&&it.type!=='valve'?.796:.235),it.z).project(v.cam)
    let shown=enabled&&dist<(it.important?27:6.9)&&pos.z<1&&pos.z>0&&abs(pos.x)<.975&&abs(pos.y)<.914
    marker.hidden=!shown
    if(shown){marker.style.left=(50+50*pos.x)+'%';marker.style.top=(50-50*pos.y)+'%'}
  })
  let node=$('interact')
  node.hidden=!near
  if(near&&node.dataset.id!==near.id+':'+s.i){
    node.dataset.id=near.id+':'+s.i
    node.innerHTML=(touch?'':'<kbd>E</kbd>')+near.name
  }
}

function lock(){
  if(touch||mode!=='play'||document.pointerLockElement||!canvas.requestPointerLock)return
  lockAt=performance.now()
  try{const req=canvas.requestPointerLock();if(req)req.catch(()=>{})}catch{}
}
function look(x,y){
  if(mode!=='play')return
  let f=prefs.sensitivity*(touch?.0053:.0025)
  p.yaw+=x*f;p.pitch=clamp(p.pitch-y*f,-1.11,1.22)
}
function begin(){
  if(!save||save.won){enter(blank());return}
  show(heading('New game','Start another shift?')+'<p>This replaces your saved checkpoint at '+areas[save.i].name+'.</p>'+action('fresh','Start over','primary')+action('cancel','Cancel'))
  press('fresh',()=>enter(blank()));press('cancel',resume)
}
function bind(){
  press('start',begin);press('continue',()=>enter(save,true))
  press('how',()=>guide());press('settings',()=>options())
  press('sound',()=>{prefs.muted=!prefs.muted;savePrefs()})
  if(!document.fullscreenEnabled)$('expand').hidden=true
  press('expand',()=>{let req=document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen();req?.catch(()=>{})})
  press('pauseBtn',pause);press('journal',journal);press('interact',use)
  press('skip',()=>cut?.finish())
  press('pulse',pulse)
  press('rush',()=>{running=!running;$('rush').classList.toggle('active',running)})
  document.addEventListener('pointerdown',()=>audio.start(),true)
  document.addEventListener('click',e=>{if(e.target.closest('button'))audio.play('click')},true)
  document.addEventListener('keydown',e=>{
    if(e.metaKey||e.ctrlKey||e.altKey)return
    if(!e.repeat)audio.start()
    const k=e.code
    if(mode==='panel'){
      if(e.repeat)return
      if(k==='Escape'||k==='KeyP'||(k==='Tab'||k==='KeyJ')&&$('panel').textContent.includes('Field journal')){
        e.preventDefault();$('close')?.click()
      }else if(keyInPanel)keyInPanel(e)
      return
    }
    if(mode==='home'&&!e.repeat&&k==='Enter'&&document.activeElement.tagName!=='BUTTON'){
      e.preventDefault();($('continue').hidden?$('start'):$('continue')).click();return
    }
    if(!active())return
    if(k==='Tab'||k==='Space'||k.startsWith('Arrow'))e.preventDefault()
    if(e.repeat)return
    if(k==='Escape'||k==='KeyP'){pause();return}
    if(mode==='cut'){if(k==='Space'||k==='Enter')cut?.finish();return}
    keys[k]=true
    if(k==='KeyE')use()
    if(k==='KeyF')pulse()
    if(k==='Tab'||k==='KeyJ')journal()
  })
  document.addEventListener('keyup',e=>{keys[e.code]=false})
  document.addEventListener('mousemove',e=>{if(document.pointerLockElement===canvas&&performance.now()-lockAt>135&&abs(e.movementX)<min(320,innerWidth*.32)&&abs(e.movementY)<min(220,innerHeight*.32))look(e.movementX,e.movementY)})
  document.addEventListener('pointerlockchange',()=>{
    if(document.pointerLockElement===canvas)lockAt=performance.now()
    if(document.pointerLockElement===canvas&&mode!=='play')document.exitPointerLock()
    else if(!document.pointerLockElement&&mode==='play')pause()
  })
  let drag=null,stick=null
  canvas.onpointerdown=e=>{
    if(mode!=='play'||e.button!==0)return
    drag={id:e.pointerId,x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId)
    if(e.pointerType==='mouse')lock()
  }
  canvas.onpointermove=e=>{
    if(drag?.id!==e.pointerId||document.pointerLockElement)return
    look(e.clientX-drag.x,e.clientY-drag.y);drag.x=e.clientX;drag.y=e.clientY
  }
  canvas.onlostpointercapture=canvas.onpointerup=canvas.onpointercancel=e=>{if(drag?.id===e.pointerId)drag=null}
  const pad=$('stick')
  pad.onpointerdown=e=>{stick=e.pointerId;pad.setPointerCapture(stick);pad.onpointermove(e)}
  pad.onpointermove=e=>{
    if(stick!==e.pointerId)return
    let r=pad.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5
    let d=max(.325,hypot(x,y));joy=[x/d,y/d]
    pad.firstElementChild.style.transform='translate('+joy[0]*r.width*.317+'px,'+joy[1]*r.width*.317+'px)'
  }
  pad.onlostpointercapture=pad.onpointerup=pad.onpointercancel=e=>{
    if(e.pointerId===stick){stick=null;joy=[0,0];pad.firstElementChild.style.transform=''}
  }
  window.addEventListener('resize',()=>v.resize())
  window.addEventListener('blur',()=>{if(active())pause()})
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden){if(active())pause();audio.ctx?.suspend().catch(()=>{})}
    else audio.ctx?.resume().catch(()=>{})
  })
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();setMode('loading');$('loader').textContent='Graphics context lost. Restoring your last checkpoint…'})
  canvas.addEventListener('webglcontextrestored',()=>location.reload())
}
let prev=0,slow=0
function frame(now){
  requestAnimationFrame(frame)
  if(mode==='panel'&&backdrop!=='home'||document.hidden){prev=now;return}
  if((mode==='home'||mode==='panel')&&now-prev<32)return
  // Ease the pixel load on devices that cannot hold a playable frame rate.
  const millis=now-prev
  if(active()&&millis>45)slow++
  else slow=max(0,slow-1)
  if(slow>=9&&v.scale>.54){v.scale=max(.53,v.scale*.77);v.resize();slow=0}
  const dt=min(.092,max(0,millis/1000));prev=now;t+=dt
  audio.tick(danger)
  if(mode==='home'||mode==='panel'){
    titleShot(v,prefs.still?1:t,prefs.brightness);$('fader').style.opacity=0;$('damage').style.opacity=0
    return
  }
  if(!active())return
  fade=max(0,fade-dt*2.24);flash=max(0,flash-dt*2.7);hurt=max(0,hurt-dt*1.46)
  let shadows
  if(mode==='cut'){
    shadows=cut.draw(dt,t)
    if(!shadows)return
  }else{
    advance(dt);shadows=camera();hunt(dt,shadows)
    if(mode!=='play')return
    prompts()
  }
  $('fader').style.opacity=fade
  $('damage').style.opacity=min(.93,(prefs.still?.28:.68)*hurt+fear*.29+(s.hp===1?.25:0))
  v.render(t,shadows,flash,prefs.brightness)
}
async function init(){
  await document.fonts.load('64px Display')
  v=new Renderer(canvas);v.level=prefs.quality;v.resize()
  drawTitle();savePrefs();bind();menu();requestAnimationFrame(frame)
}
init().catch(e=>{console.error(e);$('loader').textContent='Unable to start Last Service. '+e.message})
