import {group,PI,cos,sin,random,label,art} from './engine.js'
import {worker,echo} from './cast.js'
const iron=0x283236,steel=0x687779,light=0xbec7bd,ivory=0xc7baa3,copper=0x9f5026,black=0x0e191d,red=0xb12716,yellow=0xe3a034
const cyan=0x96e5fb,orange=0xff7234,mint=0x8affc7
function cable(b,x,y,z,X,Y,Z,dip,r=.019,c=black){
  let u=x,v=y,w=z
  for(let j=1;j<=14;j++){
    let a=j/14,A=x+(X-x)*a,B=y+(Y-y)*a-dip*sin(PI*a),C=z+(Z-z)*a
    b.rod(c,u,v,w,A,B,C,r,r,0,5);u=A;v=B;w=C
  }
}
function train(v,b,x,z,num='17'){
  const l=38,Y=0x933121,cream=0xc4b394
  b.box(iron,x,1.85,z-l/2,3.66,3.1,l)
  b.box(cream,x,2.36,z-l/2,3.73,2.16,l+.18)
  b.box(Y,x,1.3,z-l/2,3.78,1.39,l+.266)
  b.box(0xdf8630,x,1.72,z-l/2,3.8,.122,l+.32,0,0,0,1)
  b.box(black,x,2.76,z-l/2,3.79,1.33,l+.29)
  for(let n=0;n<5;n++)b.box(n%2?steel:iron,x,3.478+.1*n,z-l/2,3.82-n*n*.047,.12,l+.1)
  for(let side of [-1,1]){
    let X=x+side*.933
    b.box(steel,X,2.74,z+.162,1.56,1.216,.164)
    b.box(black,X,2.74,z+.24,1.47,1.13,.071)
    b.box(0x23393b,X,2.766,z+.282,1.354,.997,.026,0,0,0,1)
    b.box(0x425050,X,2.95,z+.297,1.317,.02,.01)
    b.rod(black,X+side*.5,2.215,z+.311,X-side*.21,2.831,z+.328,.019)
    b.rod(iron,X-side*.31,2.373,z+.331,X-side*.12,3.155,z+.327,.028)
    for(let i=0;i<4;i++)b.rod(steel,X-.67+i*.45,2.207,z+.315,X-.67+i*.45,2.115,z+.315,.017)
    X=x+side*1.282
    b.box(iron,X,1.328,z+.202,.852,.468,.196)
    b.cyl(black,X,1.35,z+.347,.32,.147,1,PI/2,0,0,1,24)
    b.hoop(light,X,1.35,z+.44,.241,.037)
    b.cyl(0xffdda0,X,1.35,z+.452,.207,.034,1,PI/2,0,0,2.8,24)
    b.cyl(0xcf2208,X+side*.398,1.36,z+.336,.097,.052,1,PI/2,0,0,2)
    v.light(X,1.35,z+.63,0xffc272,2.75,3.77)
    v.glow(X,1.35,z+.71,0xffb55e,.32,.64,v.scene,12)
    for(let i=0;i<3;i++)b.box(black,X,.843+i*.071,z+.21,.69,.038,.074)
    b.cyl(black,X,.43,z+.41,.207,.51,.8,PI/2,0,0,1)
    b.cyl(steel,X,.43,z+.66,.259,.071,1,PI/2)
    b.rod(iron,x+side*1.84,2.84,z,x+side*2.122,3.235,z+.24,.043)
    b.box(black,x+side*2.115,3.094,z+.233,.19,.375,.14)
    for(let j=0;j<18;j++){
      let A=x+side*1.91,Z=z-j*2.056-1.38
      b.box(steel,A,2.716,Z,.064,1.222,1.741)
      b.box(black,A+side*.039,2.713,Z,.041,1.157,1.634)
      b.box(j%4===2?0xe79748:0x314f52,A+side*.068,2.743,Z,.029,1.001,1.493,0,0,0,j%4===2?1.76:1)
      b.box(black,A+side*.091,2.989,Z,.031,.039,1.54)
      b.box(iron,A+side*.044,.734,Z,.041,.113,1.952)
      if(j%4===0){
        b.box(iron,A+side*.116,1.76,Z,.1,3.33,1.227)
        b.box(0x506361,A+side*.176,2.648,Z,.043,1.25,.944)
        b.box(black,A+side*.209,2,Z,.037,2.9,.026)
        b.box(yellow,A+side*.172,.397,Z,.29,.12,1.254)
        v.light(A+side*.56,2.959,Z,cyan,1.12,.91)
      }
    }
  }
  b.box(black,x,1.232,z+.26,1.372,1.19,.192)
  for(let i=0;i<12;i++)b.box(steel,x,.75+i*.086,z+.376,1.257,.026,.034)
  b.box(iron,x,.32,z+.59,.59,.32,.883)
  for(let side of [-1,1])cable(b,x+side*.28,.74,z+.43,x+side*.68,.416,z+.772,.326,.043)
  b.box(black,x,3.607,z+.215,2.21,.495,.177)
  b.sign(label('04    LOW TIDE','#21160f','#ffad4d',5),x,3.607,z+.307,2.121,.404,0,2.19)
  b.sign(label('N C R    '+num,null,'#f6e6cb',5),x,1.974,z+.219,1.051,.223,0,1.92)
  b.box(iron,x,4.033,z-1.93,2.544,.253,2.961)
  for(let i=0;i<10;i++)b.box(black,x,4.164,z-.75-.224*i,2.314,.05,.123)
  for(let s of [-1,1]){
    b.rod(iron,x+s*.7,4,z-6,x+s*.7,4.69,z-4,.054)
    b.rod(iron,x+s*.7,4.69,z-4,x+s*.7,5.361,z-5.634,.054)
    b.rod(black,x+s*.86,.058,z+16,x+s*.86,.058,z-39,.062)
  }
  b.box(iron,x,5.369,z-5.632,2.141,.092,.188)
  for(let i=0;i<30;i++)b.box(0x46382b,x,.021,z+14-i*.56,2.65,.048,.234)
}
function bench(b,x,z){
  for(let i of [-1,1]){
    b.box(iron,x,.267,z+i*.817,.58,.455,.089)
    b.rod(steel,x-.229,.335,z+i*.817,x-.326,1,z+i*.817,.041)
  }
  for(let j=0;j<4;j++){
    b.box(0x8c5b33,x-.226+.147*j,.51,z,.128,.064,2.23)
    b.box(0x86562c,x-.292-.015*j,.644+.116*j,z,.071,.095,2.23)
  }
}
function caseBox(b,x,y,z,w=.674,c=0x874728){
  b.box(c,x,y+w*.281,z,w,w*.56,w*.496,0,0,0,.3)
  for(let s of [-1,1])b.box(iron,x+w*.326*s,y+w*.281,z,w*.084,w*.57,w*.509)
  b.box(iron,x,y+w*.604,z,w*.291,.069,w*.078)
  b.box(steel,x,y+w*.365,z+w*.254,w*.121,w*.073,.017)
}
function lamp(v,b,x,y,z,c=cyan,s=1.8,wide=1.58,blink=0){
  b.box(iron,x,y+.069,z,wide+.132,.158,.328)
  b.box(c,x,y-.029,z,wide,.05,.184,0,0,0,2.95)
  v.light(x,y-.148,z,c,s,1.7,blink)
  v.glow(x,y-.082,z,c,.32,.49,v.scene,wide*1.83)
}
function column(b,x,z,h=5.21){
  b.box(iron,x,h/2,z,.215,h,.166)
  for(let a of [-1,1]){
    b.box(steel,x+a*.126,h/2,z,.067,h,.34)
    b.rod(iron,x,h-1.53,z,x+a*1.57,h,z,.086)
    b.box(yellow,x,.83+a*.101,z,.368,.157,.393)
  }
  b.box(steel,x,.243,z,.518,.46,.5)
  b.box(iron,x,.511,z,.436,.074,.419)
  b.box(steel,x,h-.192,z,.514,.341,.492)
}
function gantry(b,z,h=5.41,w=19){
  for(let s of [-1,1])b.box(iron,0,h+.263*s,z,w,.083,.13)
  let n=Math.ceil(w/.74)
  for(let i=0;i<n;i++)b.rod(steel,-w*.5+i*w/n,h+.25*(i%2?1:-1),z,-w*.5+(i+1)*w/n,h+.25*(i%2?-1:1),z,.034)
}
function platform(v,b,L){
  v.floor(75,118,-21)
  v.storm(26,55,2.1)
  train(v,b,4.586,-6.95)
  let rng=random(273)
  // Concrete sea wall, warehouses and a second line beyond the canopy.
  for(let s of [-1,1]){
    b.box(iron,s*14.75,1,-10,1.03,2.23,88)
    for(let j=0;j<17;j++){
      let x=s*(18+rng()*11),z=12-j*3.709,h=4+rng()*14
      b.box(iron,x,h/2,z,7,h,5)
      for(let k=0;k<5;k++)b.box(0xb09b6a,x-3.51*s,h-1.3-k*2.294,z,.05,.809,.754,0,0,0,k%3===0?1.8:.7)
    }
    for(let j=0;j<4;j++)b.rod(black,s*(3.3+j*1.2),5.417,14,s*(3.3+j*1.2),5.417,-50,.035)
  }
  b.box(0x546262,-1.342,5.396,-12,7.79,.195,50)
  for(let j=0;j<15;j++)b.box(iron,-5+.52*j,5.281,-12,.102,.105,50)
  for(let i=0;i<9;i++){
    let z=7-i*5.75
    gantry(b,z,5.76,25)
    for(let x of [-4.45,1.98,9.328]){
      if(!(i===2&&x===1.98)){column(b,x,z);v.block(x,z,.476,.476)}
      if(x!==9.328)cable(b,x,5.11,z,x,5.19,z-5.75,rng()*1.3+.24,.027)
    }
    for(let j=0;j<3;j++)cable(b,-4.45,5.12,z,1.98,5.17,z,.441+rng()*1.323,.024)
    if(i%2===0)lamp(v,b,-1.48,4.947,z-.573,cyan,3.56,2.43,i+1)
    else if(i>1){
      b.box(black,1.968,2.62,z+.23,.303,.592,.196)
      b.ball(0xff2808,1.968,2.684,z+.38,.094,.098,.074,0,0,0,3)
      v.light(1.968,2.68,z+.467,0xff2609,1.87,2.45,-1)
    }
    b.box(iron,-1.23,5.158,z,8.12,.245,.402)
  }
  // Enamel platform number and wayfinding
  for(let z of [-5.1,-21.74]){
    for(let x of [-1.014,.468])b.rod(iron,x,4.232,z,x,5.313,z,.032)
    b.box(black,-.272,3.653,z,1.792,1.251,.197)
    b.sign(label('04','#0e282f','#f6eccb',1.48),-.272,3.654,z+.105,1.722,1.169,0,1.94)
    lamp(v,b,-.272,4.336,z+.116,cyan,1.33,1.784)
  }
  b.box(black,-2.939,3.44,-12.025,3.138,.86,.156)
  b.sign(label('CONCOURSE   ^','#152930','#ddebe7'),-2.939,3.44,-11.94,3.09,.741)
  for(let x of [-4,-2])b.rod(steel,x,3.888,-12,x,5.214,-12,.021)
  for(let x of [1.423,-4.62]){
    b.box(0xe6aa43,x,.018,-11,.118,.03,60)
    for(let j=0;j<65;j++)b.box(0xa39162,x-.244,.012,12-j*.675,.253,.02,.63)
  }
  for(let z of [-3,-14,-27]){
    bench(b,-3.87,z);v.block(-3.87,z,.81,2.29)
    caseBox(b,-3.21,0,z-.661);v.block(-3.21,z-.661,.67,.36)
  }
  for(let i=0;i<20;i++){
    const x=9.47,z=8-i*2.612
    b.box(steel,x,1.342,z,.23,2.66,2.57)
    if(i%4===1){
      b.box(iron,x,3.193,z,.24,1.083,.68)
      b.ball(0xff3b11,x-.132,3.292,z,.149,.149,.149,0,0,0,3)
      v.light(x-.335,3.29,z,red,2.32,2.14)
    }
  }
  b.box(iron,-5.141,.864,-12,.138,1.941,56)
  for(let y of [2.01,2.41])b.box(steel,-5.15,y,-13,.086,.068,55)
  for(let j=0;j<65;j++)b.box(iron,-5.156,1.848,10-j*.71,.041,1.464,.044)
  for(let j=0;j<4;j++){
    let x=-2.81+j*.546
    cable(b,x,5.29,-7,x-.639,2.23+j*.39,-8+j*.43,.504,.023)
  }
  cart(v,b,-1.956,-8.86)
  cart(v,b,.325,-21.5)
  for(let z of [-6,-15,-24]){
    v.light(-4.1,3.147,z,z===-6?0xff531e:cyan,2.65,1.92)
    b.box(iron,-4.221,3.201,z,.44,.244,.235)
    b.box(z===-6?0xff6922:cyan,-4.196,3.152,z+.123,.266,.117,.043,0,0,0,3)
  }
  // Red shunting signal on the far line.
  b.cyl(iron,7.344,2.67,-2.1,.087,5.36)
  b.box(black,7.344,4.115,-2.1,.531,1.41,.361)
  for(let i=0;i<3;i++)b.cyl(i?iron:0xff431e,7.344,4.55-i*.42,-1.876,.172,.156,1,PI/2,0,0,i?1:2.9)
  v.light(7.344,4.55,-1.708,0xff3213,2,3.55)
  exit(v,b,L,5.4,'TICKET HALL')
  b.box(0x414848,-1,2.452,8,8,4.9,.4)
}
function cart(v,b,x,z){
  b.box(steel,x,.24,z,1.6,.11,.852)
  for(let s of [-1,1]){
    b.rod(iron,x-.746,.234,z+s*.344,x-.868,1.06,z+s*.344,.036)
    for(let j of [-1,1])b.cyl(black,x+.6*j,.116,z+.323*s,.107,.076,1,PI/2)
  }
  b.box(iron,x-.871,1.07,z,.07,.074,.78)
  caseBox(b,x-.351,.3,z,.713);caseBox(b,x+.347,.3,z,.499,0x384136)
  v.block(x-.048,z,1.753,.876)
}
function exit(v,b,L,w,name){
  for(let s of [-1,1]){
    b.box(0x485656,s*(w*.5+.637),2.625,-L,w-1.249,5.25,.49)
    b.box(iron,s*1.241,1.5,-L+.251,.174,3.018,.24)
    b.box(steel,s*.575,1.429,-L+.093,1.142,2.847,.227)
    b.box(iron,s*.575,1.96,-L+.219,.811,.832,.074)
    b.box(black,s*.575,1.964,-L+.268,.68,.711,.05)
    for(let j=0;j<5;j++)b.box(0x405153,s*.575,.276+j*.139,-L+.236,.804,.067,.081)
    b.box(red,s*.575,1.178,-L+.298,.999,.125,.081)
    b.box(black,s*1.527,1.4,-L+.263,.334,.561,.18)
    b.box(mint,s*1.527,1.52,-L+.36,.166,.095,.016,0,0,0,2)
  }
  b.box(0x485656,0,4.043,-L,2.6,2.422,.485)
  b.box(black,0,3.292,-L+.323,3.668,.706,.19)
  b.sign(label(name,'#102e29','#b7ffda',5),0,3.301,-L+.427,3.485,.649)
  lamp(v,b,0,3.794,-L+.72,mint,3.035)
}
export const areas=[
  {name:'Platform 04',L:32,w:3.4,lo:-4.48,hi:1.77,sky:0x24404b,fog:.039},
  {name:'Ticket hall',L:33,w:5.74,sky:0x152a2c,fog:.046},
  {name:'Pump gallery',L:37,w:4.24,sky:0x21292c,fog:.054},
  {name:'The mail train',L:31,w:1.84,sky:0x1c1f26,fog:.071},
  {name:'Breakwater',L:67,w:3.38,sky:0x324651,fog:.043}
]
export function build(v,i,title=false){
  let a=areas[i]
  v.reset(a.sky,a.fog,i===1||i===3?.21:1)
  v.blocks=[];v.items=[];v.actors=[]
  v.block=(x,z,w,h)=>v.blocks.push({x,z,w:w/2,h:h/2})
  let b=v.model(v.scene)
  if(!i)platform(v,b,a.L)
  else [null,hall,pumps,carriage,bridge][i](v,b,a.L)
  let rng=random(732+i)
  for(let j=0;j<65;j++){
    const x=(rng()-.5)*a.w*1.92,z=-rng()*a.L
    if(j%4)b.box(j%3?0x55432c:iron,x,.009,z,.047+rng()*.128,.014,.078+rng()*.146,0,rng()*6)
    else b.box(ivory,x,.011,z,.21,.01,.28,0,rng()*6)
  }
  if(!title)props(v,b,i)
  b.finish()
  v.hero=worker(v)
  if(title){v.hero.root.position.set(.42,0,-2.75);v.hero.root.rotation.y=-.386
    let shade=echo(v,1.12);shade.root.position.set(.254,0,-12.71);shade.pose(1,.5,0,0,0);v.shade=shade}
  else {
    v.actors=Array.from({length:i===2||i===3?2:1},()=>echo(v,i===4?1.7:1))
    v.actors.forEach(a=>a.root.visible=false)
  }
}
export function titleShot(v,t,brightness=1){
  const c=v.cam,w=c.aspect,portrait=w<.92
  c.fov=portrait?69:Math.max(47,64/w)
  c.position.set(-1.29+.12*sin(t*.12),1.15+.043*cos(t*.19),portrait?2:.74+.143*cos(t*.12))
  c.lookAt(portrait?3.31:1.24,portrait?-.48:2.16,-8.46)
  c.updateProjectionMatrix()
  v.hero.pose(t,0,0,0);v.shade.pose(t,.5,0,0,0)
  v.u.torch.value=0
  v.render(t,[[.42,.327,-2.75],[4.58,4.75,-7.04],[-1.98,1,-8.86]],0,1.05*brightness)
}
function clock(b,x,y,z){
  b.cyl(iron,x,y,z,.924,.156,1,PI/2,0,0,1,36)
  b.sign(art(512,512,(c,w,h)=>{
    c.translate(256,256);c.fillStyle='#c6c3ab';c.beginPath();c.arc(0,0,251,0,2*PI);c.fill()
    c.fillStyle='#181b1c'
    for(let j=0;j<60;j++){c.fillRect(-3,-239,j%5?5:11,j%5?19:46);c.rotate(PI/30)}
    c.font='bold 32px monospace';c.textAlign='center';c.fillText('NCR',0,105)
    c.rotate(-.06);c.fillRect(-7,-162,14,196);c.rotate(-.55);c.fillRect(-9,-107,18,124)
    c.fillStyle='#a73011';c.rotate(2.18);c.fillRect(-3,-205,6,234)
    c.strokeStyle='#41403c';c.lineWidth=3;c.beginPath();c.moveTo(-251,3);c.lineTo(-80,12);c.lineTo(-38,-37);c.lineTo(160,-189);c.stroke()
  }),x,y,z+.086,1.713,1.713,0,1.92)
}
function hall(v,b,L){
  v.floor(13,46,-14,0x89785e)
  b.box(iron,0,3.3,5,13,6.6,.36)
  b.box(0x415151,0,6,-14,13,.4,41)
  for(let side of [-1,1]){
    let x=side*5.84
    b.box(0x818578,x,3,-14,.42,6.34,41)
    for(let y of [1.1,1.328,4.42,4.82])b.box(0x80623b,x-side*.294,y,-14,.209,.095,40)
    for(let j=0;j<6;j++){
      let z=1-j*6
      b.box(0x4f5f58,x-.382*side,2.81,z,.595,5.633,.62)
      b.box(0x36433e,x-.421*side,.46,z,.63,.877,.748)
      b.box(0x79542e,x-.398*side,5.09,z,.674,.33,.853)
      if(side===1||j===0){
        b.box(0x65452e,x-.29*side,2.66,z-2.63,.134,3.013,2.32)
        b.sign(label(['VISIT SALT BAY','THE LAST FERRY','EAT AT ALMA’S','LOW TIDE','THE DEEP SLEEPS','NORTH COAST'][j],j%2?'#732419':'#1d504f','#f4cc89',1.95,'BY RAIL    /    1978'),x-.383*side,2.842,z-2.63,2.14,1.231,-side*PI*.5,1.48)
      }
      if(side<0){
        b.box(iron,0,5.652,z,11.42,.392,.346)
        for(let a of [-1,1])b.rod(0x81603d,a*5.056,4.115,z,a*3.521,5.676,z,.129)
        lamp(v,b,0,5.356,z,j%2?0xffb565:cyan,4,2,j===3?4:0)
      }
    }
  }
  // Ticket windows
  for(let i=0;i<4;i++){
    let z=-6.82-i*2.84
    b.box(0x58321e,-4.87,.53,z,1.636,1.056,2.867)
    b.box(0x837251,-4.687,1.105,z,1.986,.111,2.889)
    b.box(0x362c23,-4.655,3.15,z,1.882,.345,2.887)
    b.box(black,-5.354,2.092,z,.37,1.898,2.84)
    for(let j=0;j<10;j++)b.box(steel,-4.156,2.176,z-1.337+j*.281,.049,1.632,.022)
    b.sign(label('0'+(i+1)+'    TICKETS','#192524','#f3daba',5),-3.698,3.103,z,1.647,.285,PI/2,1.9)
    v.light(-3.662,2.649,z,i===1?orange:0xffc060,1.847,1.1,i===1?7:0)
  }
  v.block(-4.8,-11.02,2.234,11.656)
  for(let j=0;j<3;j++){
    bench(b,3.79,-4.47-j*5.6);v.block(3.79,-4.47-j*5.6,.86,2.312)
    caseBox(b,4.21,0,-5.1-j*5.6);v.block(4.21,-5.1-j*5.6,.684,.4)
  }
  clock(b,0,4.066,-8.082)
  for(let x of [-.397,.397])b.rod(iron,x,4.69,-8.082,x,5.771,-8.082,.028)
  for(let j of [-1,1]){
    column(b,j*2.293,-19.528,5.608);v.block(j*2.293,-19.528,.64,.64)
    for(let k=0;k<3;k++){
      let x=j*(1.38+k*1.62)
      b.box(0x5d635e,x,.581,-24,.553,1.136,1.95)
      b.box(iron,x,1.144,-24,.59,.123,2.054)
      b.ball(0xff3214,x,1.218,-23.282,.083,.064,.086,0,0,0,2)
      for(let r=0;r<3;r++)b.rod(steel,x,.734,-24,x+j*.994,.734+.524*sin(2*PI*r/3),-24+.524*cos(2*PI*r/3),.035)
    }
    v.block(3.374*j,-24,4.633,2.1)
    v.light(3*j,1.54,-23.42,0xff3c17,1.752,1.572,-1)
  }
  // An abandoned typing desk at the end of the ticket counter.
  b.box(0x635037,-4.64,.877,-17.91,1.678,.106,1.04)
  for(let side of [-1,1])b.box(iron,-4.636+.633*side,.435,-17.91,.13,.847,.912)
  b.box(black,-4.576,1.024,-17.971,.753,.177,.48)
  b.box(0x34494b,-4.576,1.137,-18.096,.768,.205,.165)
  b.box(ivory,-4.576,1.344,-18.166,.524,.258,.036,-.123)
  for(let q=0;q<4;q++)for(let n=0;n<10;n++)b.cyl(n===8&&q===1?red:light,-4.873+.067*n,1.125,-17.733-q*.067,.025,.039)
  v.block(-4.64,-17.91,1.678,1.04)
  b.box(iron,0,3.562,-24,5.404,1.534,.371)
  b.sign(label('NO TRAINS DUE','#1e1a11','#ff8229',4,'PASSENGERS     0001'),0,3.557,-23.802,5.184,1.278)
  for(let x of [-2,2])b.rod(iron,x,4.21,-24,x,5.783,-24,.052)
  exit(v,b,L,6,'PUMP GALLERY')
}
function pumps(v,b,L){
  v.floor(12,48,-17,0x3c464a)
  b.box(iron,0,2.7,4,11,5.4,.36)
  b.box(0x2a3638,0,4.784,-17,11,.31,45)
  for(let s of [-1,1]){
    let x=s*4.41
    b.box(0x4e5656,x,2.393,-17,.233,5.424,44)
    for(let i=0;i<6;i++){
      b.cyl(i%2?iron:copper,s*(3.86-.7*i),4.184,-17,.169,44,1,PI/2)
      for(let j=0;j<12;j++)b.cyl(steel,s*(3.86-.7*i),4.184,2-j*3.25,.201,.112,1,PI/2)
    }
    for(let y of [.374,1.286,2.894])b.cyl(y>2?copper:iron,x-s*.349,y,-17,.296,43,1,PI/2)
    for(let j=0;j<5;j++){
      let z=-3.76-j*7.41
      b.cyl(steel,s*3.55,1.475,z,.774,2.94,1,0,0,0,1,20)
      for(let k=0;k<4;k++)b.cyl(iron,s*3.55,.374+.749*k,z,.821,.143)
      b.ball(iron,s*3.55,2.932,z,.773,.513,.773)
      b.cyl(copper,s*3.55,3.768,z,.213,1.05)
      b.box(yellow,s*3.55,1.586,z,.432,.241,1.581)
      v.block(s*3.55,z,1.609,1.676)
      for(let i=0;i<3;i++)b.rod(iron,s*3.54,2.9,z+.82+i*.238,s*3.54,.4,z+.82+i*.238,.061)
      b.box(iron,s*2.53,2.25,z,.26,.64,.392)
      b.box(orange,s*2.476,2.242,z+.232,.158,.425,.115,0,0,0,2.24)
      v.light(s*2.49,2.276,z+.341,0xff541e,2.114,2.107,j%2?-1:0)
    }
    b.box(yellow,s*1.993,.02,-17,.082,.036,43)
  }
  for(let j=0;j<6;j++){
    let z=-.728-j*6.61
    lamp(v,b,0,3.762,z,cyan,2.31,2.245,j%2?7:0)
    cable(b,-2.7,4,z+.5,2.7,3.89,z,1.39)
  }
  for(let [i,z] of [-7.4,-18.8,-29.2].entries()){
    let x=i===1?2.243:-2.243
    b.box(0x253b3c,x,1.166,z,1.69,2.31,.87)
    b.box(steel,x,1.161,z+.456,1.5,2.122,.083)
    b.sign(label(['A   /   INTAKE','B   /   BYPASS','C   /   DRAIN'][i],'#112426','#f4be63',4),x,1.961,z+.511,1.379,.352)
    b.cyl(black,x,1.167,z+.628,.143,.28,1,PI/2)
    b.hoop(red,x,1.188,z+.751,.404,.062)
    for(let a=0;a<PI*2;a+=PI/3)b.rod(red,x,1.188,z+.742,x+cos(a)*.41,1.188+sin(a)*.41,z+.742,.032)
    b.cyl(yellow,x,1.188,z+.776,.092,.066,1,PI/2)
    v.block(x,z+.135,1.776,1.247)
  }
  exit(v,b,L,4.5,'MAIL CAR   17')
}
function carriage(v,b,L){
  v.floor(5,41,-15,0x39261b);v.storm(18,45,1.12,2.38)
  b.box(0x42322c,0,1.852,3.6,4.498,3.68,.34)
  b.box(0x665845,0,3.328,-15,4.44,.46,39)
  for(let s of [-1,1]){
    b.box(0x55322b,2.058*s,.55,-15,.276,1.38,39)
    b.box(0x6b4e35,2.058*s,2.925,-15,.271,.839,39)
    b.box(steel,s*1.59,2.338,-15,.674,.061,37)
    b.box(iron,s*1.23,2.38,-15,.05,.134,37)
    for(let i=0;i<19;i++){
      let z=1.72-i*1.803
      b.box(0x4b362c,s*2.058,1.861,z,.27,1.47,.299)
      b.box(iron,s*2.058,2.214,z,.205,.06,1.882)
      if(i%3!==1)caseBox(b,s*1.574,2.434,z+.43,.744,i%2?0x894a26:0x443b31)
      if(i%3===0){
        b.box(iron,s*3.382,2.08,z,.32,4.623,.266)
        v.light(s*2.429,2.051,z,cyan,1.7,.958)
      }
      if(i<2||i>15||i===8||i===12||i===7)continue
      let x=s*1.445
      b.box(iron,x,.241,z,.834,.488,.636)
      b.box(0x653630,x,.539,z,.916,.193,.812,0,0,0,1)
      b.box(0x713431,x,.924,z-.332,.928,1.098,.189,-.091,0,0,1)
      b.box(0x927964,x,1.338,z-.361,.579,.261,.208,-.091)
      b.box(iron,x-s*.52,.728,z,.079,.084,.669)
      v.block(x,z,1.15,.974)
    }
  }
  for(let j=0;j<8;j++){
    let z=1.24-j*4.128
    lamp(v,b,0,3.014,z,j%3?0xffbd66:0xff3414,2.055,1.13,j===3||j===5?3:0)
    for(let s of [-1,1])b.hoop(steel,s*.845,2.671,z,.151,.023,0,PI/2)
  }
  for(let z of [-10.66,-22.1]){
    for(let s of [-1,1]){
      b.box(0x685340,s*1.464,1.523,z,1.051,3.046,.213);v.block(s*1.464,z,1.087,.264)
      b.rod(steel,s*.914,0,z,s*.914,3.15,z,.046)
    }
    b.box(iron,0,2.698,z,2.025,.722,.264)
    b.sign(label('KEEP QUIET','#45190f','#ffb76b'),0,2.714,z+.142,1.674,.443)
  }
  exit(v,b,L,2.124,'BREAKWATER')
}
function bridge(v,b,L){
  v.floor(90,104,-40,0x49535a);v.storm(18,82,3.43)
  for(let s of [-1,1]){
    b.box(iron,3.4*s,.08,-31,.275,.245,84)
    for(let y of [.528,1.148])b.box(steel,3.39*s,y,-31,.089,.067,84)
    b.box(yellow,3.062*s,.024,-31,.091,.048,84)
    b.box(steel,.867*s,.025,-31,.081,.052,84)
    for(let i=0;i<23;i++)b.box(iron,3.393*s,.573,9-i*3.79,.118,1.146,.12)
    for(let i=0;i<11;i++){
      let z=6-i*7.172
      b.box(0x354649,3.62*s,2.92,z,.385,5.84,.532)
      b.rod(iron,3.647*s,5.616,z,3.647*s,.3,z-7.172,.152)
      b.rod(iron,3.647*s,.3,z,3.647*s,5.616,z-7.172,.127)
      cable(b,3.44*s,5.712,z,3.44*s,5.712,z-7.172,1.21,.056)
      if(s===1)gantry(b,z,5.884,8.125)
      let color=i%3?0xff4e1a:cyan
      b.box(color,3.381*s,1.949,z,.205,.46,.231,0,0,0,2.632)
      v.light(3.182*s,1.937,z+.16,color,3.06,2.68,i%3?-1:0)
    }
  }
  for(let [j,d] of [11,21,32,43,53].entries()){
    let x=(j%2===0?1:-1)*1.55
    b.box(0x4d3e32,x,.614,-d,3.397,1.213,1.354)
    b.box(black,x,1.142,-d+.69,3.32,.414,.097)
    for(let i=-4;i<=4;i++)b.box(yellow,x+.351*i,1.142,-d+.754,.171,.435,.042,0,0,-.51,1.37)
    for(let i of [-1,1])b.box(iron,x+i*1.51,.676,-d,.135,1.34,1.41)
    b.sign(label(x>0?'<<   LEFT':'RIGHT   >>','#233d35','#bcffd4',3),x,.631,-d+.694,1.743,.464)
    v.block(x,-d,3.415,1.382)
  }
  b.box(iron,0,2,11,7,4,.641)
  exit(v,b,L,3.565,'SIGNAL HOUSE')
  beacon(v,b,7.68,-L-2.125)
}
function beacon(v,b,x,z){
  b.cyl(ivory,x,5,z,1.943,10,.635)
  for(let j=0;j<3;j++)b.cyl(red,x,2+2.526*j,z,1.874-.163*j,.89,.959)
  b.cyl(iron,x,9.83,z,1.654,.31)
  b.cyl(0xffd68c,x,10.56,z,1.024,1.145,1,0,0,0,3)
  b.cyl(iron,x,11.561,z,1.552,.891,.117)
  v.light(x,10.722,z+1.083,0xffb860,3.891,10.5,-1)
}
// Each prop owns its visible mesh and its interaction point. Only solid furniture
// enters the collision map, so loose items can be recovered from either side.
function props(v,b,i){
  function add(id,type,name,x,y,z,important=false){
    let m=v.model(v.scene,x,y,z)
    const c=important?0xffb954:type==='cat'?0xf2d275:0x9cdbe1
    if(type==='cat'){
      m.ball(ivory,0,.122,0,.136,.155,.12)
      m.ball(0xffe7c2,0,.294,0,.148,.137,.119)
      for(let s of [-1,1]){
        m.cyl(copper,s*.095,.412,0,.067,.124,.01,0,0,-s*.28)
        m.ball(black,s*.054,.318,.111,.017,.022,.014)
        m.ball(0xffe7c2,s*.134,.183+s*.058,.065,.046,.097,.043)
      }
      m.cyl(red,0,.198,0,.133,.032)
      m.ball(yellow,0,.17,.128,.029)
      m.ball(red,0,.282,.121,.016)
    }else if(type==='cell'){
      for(let s of [-1,1]){
        m.cyl(iron,s*.067,.131,0,.061,.255)
        m.cyl(yellow,s*.067,.211,0,.062,.061)
        m.cyl(steel,s*.067,.268,0,.029,.028)
      }
    }else if(type==='med'){
      m.box(0xe1d4ba,0,.143,0,.378,.273,.182)
      for(let j=0;j<2;j++)m.box(red,0,.142,.095,j?.046:.161,j?.168:.046,.014)
    }else if(type==='tape'){
      m.box(iron,0,.131,0,.387,.238,.072)
      m.box(0xfce2a1,0,.161,.049,.348,.134,.035)
      for(let s of [-1,1])m.cyl(black,s*.091,.156,.075,.04,.036,1,PI/2)
    }else if(type==='fuse'){
      m.cyl(ivory,0,.163,0,.102,.31)
      for(let s of [-1,1])m.cyl(copper,0,.156+s*.143,0,.112,.07)
      m.box(red,0,.186,0,.212,.064,.206)
    }else if(type==='note'||type==='pass'){
      m.box(0xd7c7a2,0,.084,0,.34,.027,.398,.38)
      for(let j=0;j<5;j++)m.box(j===0?red:iron,0,.151-j*.019,-.107+j*.047,.24,.007,.016,.38)
    }
    let root=m.finish()
    if(type!=='door'&&type!=='valve'&&type!=='keys')v.glow(0,.254,.082,c,.857,.49,root)
    v.items.push({id,type,x,y:y+(type==='door'||type==='valve'?0:.242),z,name,important,root})
  }
  if(!i){
    add('pass','pass','Inspect the punch ticket',-1.92,.711,-8.9,true)
    add('log0','note','Read the lost property slip',-3.76,.56,-14)
    add('cat0','cat','Pocket a brass cat',1.051,.014,-17.642)
    add('cell0','cell','Take a flash cell',.214,.717,-21.45)
  }else if(i===1){
    add('fuse','fuse','Take the ceramic fuse',-3.873,1.172,-9.71,true)
    add('log1','note','Read the incident report',3.732,.564,-4.46)
    add('cell1','cell','Take a flash cell',3.83,.565,-15.57)
    add('keys','keys','Try the old typewriter',-4.576,1.214,-17.936)
    add('cat1','cat','Pocket a brass cat',-4.588,.029,-20.64)
    add('med1','med','Use a first aid kit',-2.943,.024,-27)
  }else if(i===2){
    for(let [j,z] of [-7.4,-18.8,-29.2].entries())add('val'+j,'valve','Set valve '+'ABC'[j],j===1?2.243:-2.243,1.18,z+.886,true)
    add('log2','note','Read the engineer’s order',1.454,.04,-3.675)
    add('cat2','cat','Pocket a brass cat',2.629,.038,-12.92)
    add('cell2','cell','Take a flash cell',-1.895,.04,-14.3)
    add('med2','med','Use a first aid kit',1.4,.04,-23.81)
    add('cell3','cell','Take a flash cell',1.862,.04,-32)
  }else if(i===3){
    add('cat3','cat','Pocket a brass cat',-1.356,.655,-3.6)
    add('med3','med','Use a first aid kit',1.344,.655,-7.138)
    add('tape','tape','Play the duty cassette',-1.202,.015,-12.498,true)
    caseBox(b,-1.176,0,-12.517,.635);v.block(-1.176,-12.517,.631,.321)
    v.items.at(-1).root.position.y+=.371;v.items.at(-1).y+=.371
    add('log3','note','Read an unsent postcard',1.296,.651,-16.28)
    add('cell4','cell','Take a flash cell',-1.311,.653,-21.591)
  }else{
    add('cat4','cat','Pocket a brass cat',-1.21,.052,-4.838)
    add('cell5','cell','Take a flash cell',1.591,.023,-36.61)
  }
  const door=['Punch the gate ticket','Repair the junction','Open the watertight door','Cancel the transmission','Seal the signal house']
  add('exit','door',door[i],0,1.462,-areas[i].L+.631,true)
}

// The epilogue uses a separate set so the characters can cross the bridge door.
export function signalHouse(v,bonus){
  v.reset(0x745c55,.032,.074);v.floor(90,90,0,0x41372b)
  const b=v.model(v.scene)
  v.items=[];v.actors=[]
  v.hero=worker(v);v.ivo=worker(v,true)
  b.box(0x322b22,0,3.749,0,10,.26,9)
  b.box(0x52676c,0,1.789,4.5,9.96,3.58,.26)
  b.box(0x323839,0,1.417,4.289,2.24,2.814,.25)
  for(let s of [-1,1]){
    b.box(steel,s*.516,1.363,4.13,.966,2.668,.126)
    b.box(red,s*.518,1.137,4.009,.915,.147,.134)
    b.box(iron,s*.493,1.98,4.029,.68,.627,.095)
    b.box(0x634d37,4.923*s,1.788,0,.226,3.574,9.066)
  }
  b.sign(label('DANGER    /    HIGH TIDE','#862715','#ffdbaf',6),0,3.049,4.038,2.581,.362,PI,1.94)
  b.box(0x554533,0,.504,-4.339,9.926,1.127,.331)
  for(let i=-4;i<=4;i++){
    let x=i*1.19
    b.box(iron,x,2.312,-4.343,.101,2.661,.137)
    b.rod(iron,x+.09,1.19,-4.255,x+.895,1.653,-4.264,.018)
    b.rod(black,x+.652,1.561,-4.25,x+.852,1.895,-4.25,.016)
    b.box(0x685a3b,x,3.204,-.082,.092,.442,8.849)
  }
  b.box(iron,0,2.83,-4.321,10.112,.089,.147)
  b.box(0x805c36,0,1.07,-4.068,9.927,.131,.466)
  // Dawn behind the opposite headland.
  b.box(0xc28b71,0,12.19,-40,100,31,.648,0,0,0,2)
  b.ball(0xffce8b,5.7,3.85,-35,2.316,2.316,1.111,0,0,0,2.92)
  v.glow(5.7,3.89,-33,0xffac62,19,.959)
  for(let i=0;i<25;i++)b.ball(iron,4*i-44,-.487,-32+sin(i)*4.49,4.5,1.39+1.21*cos(i*.78),5.424)
  beacon(v,b,-6.8,-24)
  lamp(v,b,-2.4,3.452,.3,0xffbf70,2.53,2.21)
  lamp(v,b,2.153,3.431,-.724,cyan,2.335,1.226)
  v.light(.276,2.412,-3.461,0xff9763,3.834)
  v.light(-.4,2.693,3.752,0xff6627,2.17,.543)
  // Five lost coats.
  b.rod(steel,-4.23,2.343,-2.87,-4.23,2.343,2.681,.047)
  for(let j=0;j<5;j++){
    const z=-2.3+j*1.102,c=[0x9a6328,0x67452d,0x695044,0x93552a,0xaf7c34][j]
    b.hoop(steel,-4.234,2.312,z,.109,.016,0,PI/2)
    b.ball(c,-4.195,1.892,z,.224,.233,.366)
    b.cyl(c,-4.194,1.33,z,.293,1.267,.757)
    b.cyl(0xbca77a,-4.193,1.138,z,.282,.07,.96)
    b.rod(iron,-4.244,2.321,z,-4.24,1.925,z,.031)
    for(let s of [-1,1]){
      b.rod(c,-4.142,1.944,z+s*.254,-4.013,1.091,z+s*.392,.122,.087)
      b.rod(0xdabc74,-4.051,1.34,z+s*.351,-4.04,1.264,z+s*.367,.114,.112)
    }
  }
  // Dispatch desk with five bells and a two-reel recorder.
  b.box(0x6e4f36,.669,.932,-2.773,5.746,.167,1.26)
  for(let x of [-1.871,3.22])b.box(iron,x,.462,-2.781,.476,.923,1.189)
  for(let i=0;i<5;i++){
    let x=-1.86+i*.431
    b.cyl(black,x,1.037,-2.373,.158,.064)
    b.ball(bonus?0xeab24e:0x675238,x,1.083,-2.373,.134,.095,.132,0,0,0,bonus?1.84:1)
    b.cyl(steel,x,1.194,-2.373,.029,.09)
    if(bonus){
      b.ball(0xe7c476,x,1.262,-2.373,.112,.106,.095,0,0,0,1.31)
      for(let side of [-1,1]){
        b.cyl(copper,x+.064*side,1.354,-2.373,.052,.095,.02,0,0,-side*.22)
        b.ball(black,x+side*.044,1.273,-2.28,.012,.016,.011)
      }
      b.ball(red,x,1.24,-2.279,.014)
      v.glow(x,1.155,-2.263,0xffc273,.472,.387)
    }
  }
  b.box(0x263335,1.259,1.463,-2.787,1.754,.884,.613)
  for(let x of [.89,1.615]){
    b.cyl(black,x,1.546,-2.447,.317,.081,1,PI/2)
    b.hoop(steel,x,1.546,-2.382,.287,.024)
    for(let j=0;j<5;j++)b.rod(steel,x,1.546,-2.364,x+cos(j*1.257)*.292,1.546+sin(j*1.257)*.292,-2.364,.019)
  }
  for(let j=0;j<8;j++)b.box(j===2?red:ivory,.606+j*.182,1.126,-2.443,.123,.076,.146)
  b.cyl(iron,2.888,1.068,-2.68,.203,.111)
  b.rod(steel,2.88,1.089,-2.68,2.67,1.583,-2.458,.031)
  b.ball(iron,2.659,1.62,-2.417,.123,.171,.145)
  for(let i=0;i<5;i++)b.box(steel,2.664,1.513+i*.055,-2.294,.136,.013,.014)
  for(let k=0;k<3;k++){
    b.box(iron,4.379,1.275,-2.91+k*1.26,.832,2.544,1.176)
    for(let i=0;i<7;i++)b.box(i%2?yellow:mint,3.953,2.214-i*.2,-2.795+k*1.26,.026,.045,.236,0,0,0,2)
  }
  b.finish()
}
