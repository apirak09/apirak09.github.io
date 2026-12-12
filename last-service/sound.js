// All audio is synthesized locally after a user gesture.
export class Sound {
  constructor(){this.volume=.65;this.muted=false;this.last=-1;this.tension=0;this.scene=0}
  start(){
    if(this.ctx){if(this.ctx.state==='suspended')this.ctx.resume().catch(()=>{});return}
    if(!window.AudioContext)return
    const c=this.ctx=new AudioContext()
    this.master=c.createGain();this.master.connect(c.destination)
    this.noise=c.createBuffer(1,c.sampleRate*3,c.sampleRate)
    const a=this.noise.getChannelData(0)
    for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1
    for(let [i,f] of [43.65,65.55,86.92].entries()){
      let o=c.createOscillator(),g=c.createGain();o.frequency.value=f
      g.gain.value=[.074,.032,.028][i];o.connect(g).connect(this.master);o.start()
    }
    this.rain=this.loop(3200,.053);this.wind=this.loop(270,.108)
    this.sync()
  }
  loop(f,vol){
    const c=this.ctx,s=c.createBufferSource(),g=c.createGain(),filter=c.createBiquadFilter()
    filter.type='lowpass';filter.frequency.value=f
    s.buffer=this.noise;s.loop=true;s.connect(filter).connect(g).connect(this.master)
    g.gain.value=vol;s.start()
    return g
  }
  sync(){
    if(!this.ctx)return
    const t=this.ctx.currentTime
    this.master.gain.setTargetAtTime(this.muted?0:this.volume,t,.055)
    this.rain.gain.setTargetAtTime([0,4].includes(this.scene)?.091:.018,t,.25)
    this.wind.gain.setTargetAtTime([0,4].includes(this.scene)?.128:.078,t,.25)
  }
  tone(f,end,volume,duration,delay=0,type='sine'){
    if(!this.ctx||this.muted)return
    const c=this.ctx,t=c.currentTime+delay,o=c.createOscillator(),g=c.createGain()
    o.type=type;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(end,t+duration)
    g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(volume,t+.009)
    g.gain.exponentialRampToValueAtTime(.0001,t+duration);o.connect(g).connect(this.master);o.start(t);o.stop(t+duration+.02)
  }
  hiss(f,vol,d,delay=0){
    if(!this.ctx||this.muted)return
    const c=this.ctx,s=c.createBufferSource(),g=c.createGain(),p=c.createBiquadFilter(),t=c.currentTime+delay
    p.frequency.value=f;p.type='bandpass';p.Q.value=.72;s.buffer=this.noise;s.connect(p).connect(g).connect(this.master)
    g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0001,t+d)
    s.start(t,Math.random());s.stop(t+d)
  }
  play(event){
    let a=this.tone.bind(this),n=this.hiss.bind(this)
    switch(event){
      case 'click':a(828,635,.058,.09);n(3712,.068,.083);break
      case 'step':n(264,.309,.23);n(this.scene===3?720:2600,.083,.23,.043);a(103,31,.091,.2);break
      case 'pick':a(528,523,.09,.371);a(783,784,.062,.63,.09);break
      case 'cat':[784,988,1175,1568].forEach((f,i)=>a(f,f,.09,1.22,i*.116));break
      case 'lock':a(150,101,.143,.4,0,'triangle');n(825,.21,.26);break
      case 'open':n(103,.77,1.44);a(174,44,.31,1.01);a(622,622,.091,.81,.171);a(932,932,.06,1.11,.32);break
      case 'pa':n(1532,.187,.478);a(412,412,.072,.46);a(309,309,.07,.467,.293);break
      case 'flash':n(4600,.568,1.04);a(1942,56,.135,.32);a(114,27,.31,.52);break
      case 'hit':a(221,36,.352,.553,0,'triangle');n(382,.62,.72);break
      case 'monster':n(283,.61,1.841);n(950,.178,1.564);a(472,68,.193,1.701,0,'sawtooth');a(96,22,.26,1.97);break
      case 'end':[174.61,220,329.63,246.94,349.23,440].forEach((f,i)=>a(f,f,.126,3.52,.531*i));break
    }
  }
  tick(danger){
    if(!this.ctx)return
    const t=this.ctx.currentTime
    if(t>this.last){
      this.last=t+(danger?1.08-.53*danger:4.3+Math.random()*4.1)
      if(danger){this.tone(89,46,.27,.31);this.tone(67,45,.24,.26,.209);this.hiss(410,.094,.6)}
      else{
        let a=[130.81,164.81,196,246.94,261.63][Math.floor(Math.random()*5)]
        this.tone(a,a,.065,4.41);this.tone(a*2.006,a*2,.033,3.05,.076)
        if(Math.random()>.53)this.tone(a*1.498,a*1.499,.048,3.48,1.24)
      }
    }
  }
}
