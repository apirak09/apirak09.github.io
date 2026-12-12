export const records={
  pass:['Night punch ticket','A salt-stained ticket from the dispatch cart. The gate accepts three platform numbers in departure order.',`<div class="ticket"><div><span>23:52 · PIER</span><span>PLAT 2</span></div><div><span>23:58 · HILL</span><span>PLAT 9</span></div><div><span>23:41 · QUAY</span><span>PLAT 6</span></div></div>`],
  fuse:['Ceramic fuse','One good link left in the box. The switchboard at the far end of the hall needs it.'],
  tape:['Duty cassette','A mechanical label reads “Each pair of opposing bands must add up to nine.” The three recorded levels, from left to right, are <strong>5   ·   2   ·   7</strong>.'],
  log0:['Lost property','One brass cat. Another brass cat. Three more brass cats. If the owner is reading this, the next one goes on payroll. <br><br>— Ivo, night dispatch'],
  log1:['Incident report 06','A passenger reported hearing her dead husband reading the timetable. Husband found alive, reading a newspaper. The voice continued after power was disconnected.'],
  log2:['Order from the pump engineer','The brass tags show the total number of turns for the whole system. <strong>Intake A needs two. Bypass B needs twice as many as A. Drain C needs half as many as A.</strong> Set them separately. Leave the small black radio alone.'],
  log3:['Unsent postcard','Dad, the 17 never came back that night. All five clerks had little bells from the shrine. Sometimes when it rains, I hear them on the line. I wish somebody would get them off that train. <br><br>— Ivo']
}
const get=id=>document.getElementById(id)
export const heading=(code,title)=>'<small class="micro">'+code+'</small><h2>'+title+'</h2>'
export const action=(id,name,style='')=>'<button class="action '+style+'" id="'+id+'">'+name+'</button>'
export const hint=(text)=>'<details><summary>Need a clue?</summary><p>'+text+'</p></details>'
export const notes=id=>'<p>'+records[id][1]+'</p>'+(records[id][2]||'')
export function puzzle(which,state,show,audio,solved){
  const line='<div id="answer" class="result" aria-live="polite"></div>'
  function wrong(s){get('answer').textContent=s;audio.play('lock')}
  if(which==='pass'){
    show(heading('04   /   Mechanical lock','Punch the ticket')+notes('pass')+'<div id="digits">•••</div><div class="keypad">'+[1,2,3,4,5,6,7,8,9,'⌫',0,'↵'].map(n=>'<button aria-label="'+(n==='⌫'?'Erase':n==='↵'?'Enter':n)+'">'+n+'</button>').join('')+'</div>'+line+hint('Quay left first. Start with platform 6, then Pier, then Hill.'))
    let code=''
    const key=k=>{
      audio.play('click');get('answer').textContent=''
      if(k==='⌫')code=code.slice(0,-1)
      else if(k==='↵'){
        if(code==='629')return solved()
        wrong(code.length===3?'Gate locked. Check the times.':'Enter three numbers.');code=''
      }
      else if(code.length<3)code+=k
      get('digits').textContent=code.padEnd(3,'•')
    }
    document.querySelectorAll('.keypad button').forEach(b=>b.onclick=()=>key(b.textContent))
    return e=>{
      if(e.key==='Enter'&&e.target.tagName==='BUTTON')return
      if(/^\d$/.test(e.key))key(e.key)
      else if(e.key==='Backspace')key('⌫')
      else if(e.key==='Enter')key('↵')
      else return
      e.preventDefault()
    }
  }
  if(which==='fuse'){
    // Each bit is a live port, N E S W. Rotate clockwise and flood from the feed.
    const grid=state.junction
    show(heading('01   /   Fuse installed','Route the current')+'<p>Turn the tiles. Light all nine from the upper left feed to the lower right outlet.</p><div id="junction">'+grid.map((_,i)=>'<button aria-label="Rotate tile '+(i+1)+'"></button>').join('')+'</div>'+line+hint('The cable crosses the top row from left to right. It snakes back through the middle and crosses the bottom row to the outlet.')+action('test','Restore power','primary'))
    let live
    function update(){
      live=new Set()
      function visit(i){
        if(live.has(i))return
        live.add(i)
        for(let [d,step] of [-3,1,3,-1].entries()){
          let j=i+step
          if(j<0||j>=9||(d===1&&i%3===2)||(d===3&&i%3===0))continue
          if((grid[i]&(1<<d))&&(grid[j]&(1<<((d+2)%4))))visit(j)
        }
      }
      if(grid[0]&8)visit(0)
      document.querySelectorAll('#junction button').forEach((b,i)=>{
        let paths=['M12 12V0','M12 12H24','M12 12V24','M12 12H0'].filter((_,j)=>grid[i]&(1<<j))
        b.innerHTML='<svg viewBox="0 0 24 24"><path d="'+paths.join(' ')+'"/><circle cx="12" cy="12" r="2"/></svg>'
        b.classList.toggle('lit',live.has(i))
        b.onclick=()=>{grid[i]=((grid[i]<<1)&15)|(grid[i]>>3);audio.play('click');update()}
      })
      get('answer').textContent=live.size+' / 9 energized'
    }
    update()
    get('test').onclick=()=>live.size===9&&(grid[8]&2)?solved():wrong('The circuit is still open.')
  }else if(which.startsWith('val')){
    const n=Number(which[3]),names=['A   /   Intake','B   /   Bypass','C   /   Drain']
    let value=state.valves[n]
    show(heading('02   /   Pump gallery',names[n])+'<p>Match the number of turns on this valve to the engineer’s instructions.</p>'+notes('log2')+'<div class="valve"><button class="dialbtn" id="less" aria-label="Turn left">−</button><div class="gauge" id="number">'+value+'</div><button class="dialbtn" id="more" aria-label="Turn right">+</button></div>'+line+action('test','Lock valve','primary'))
    const change=a=>{value=(value+6+a)%6;audio.play('click');get('number').textContent=value;get('answer').textContent=''}
    get('less').onclick=()=>change(-1);get('more').onclick=()=>change(1)
    get('test').onclick=()=>{if(value!==[2,4,1][n])return wrong('Pressure out of range.');state.valves[n]=value;solved()}
  }else if(which==='tape'){
    let a=state.bands
    show(heading('17   /   Emergency PA','Cancel the signal')+notes('tape')+'<canvas id="scope" width="840" height="150"></canvas><div class="dialrow">'+a.map((v,i)=>'<button aria-label="Adjust band '+(i+1)+'">'+v+'</button>').join('')+'</div>'+line+hint('Tap a digit to turn it up. To cancel the first band, subtract 5 from 9. Repeat with each remaining band.')+action('test','Transmit silence','primary'))
    function draw(){
      const c=get('scope').getContext('2d')
      c.clearRect(0,0,840,150)
      for(let j=0;j<3;j++){
        let delta=Math.abs([4,7,2][j]-a[j])
        c.strokeStyle=delta?'#ff744b':'#8ef0ca';c.lineWidth=4;c.beginPath()
        for(let i=0;i<275;i++)c.lineTo(j*280+i,75+delta*9*Math.sin(i*.145)*Math.sin(i*Math.PI/275))
        c.stroke()
      }
      get('answer').textContent=''
    }
    draw()
    document.querySelectorAll('.dialrow button').forEach((b,i)=>b.onclick=()=>{a[i]=(a[i]+1)%10;b.textContent=a[i];audio.play('click');draw()})
    get('test').onclick=()=>a.join('')==='472'?solved():wrong('Signal present. Flatten every wave.')
  }
}
