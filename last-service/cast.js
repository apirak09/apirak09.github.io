import {group,PI,sin,cos,random,label} from './engine.js'
const rubber=0x161e22,boot=0x20252b,steel=0x7f8981
// A hooded maintenance worker. The body faces local -Z.
export function worker(v,dispatch=false){
  const coat=dispatch?0x315d68:0xe29324,fold=dispatch?0x192d38:0x98501a,strip=dispatch?0xeb6b35:0xffe5a1
  const root=group(v.scene),hips=group(root,0,.87,0),spine=group(hips),body=v.model(spine)
  const legs=[],arms=[]
  body.cyl(coat,0,.22,0,.224,.5,.99,0,0,0,1)
  body.ball(coat,0,.40,0,.291,.171,.214)
  body.cyl(coat,0,-.056,0,.27,.25,.81,0,0,0,1)
  body.cyl(fold,0,-.17,0,.275,.028,.99)
  body.cyl(strip,0,-.095,0,.263,.044,.98,0,0,0,1.37)
  body.cyl(rubber,0,.042,0,.241,.075,1)
  body.box(steel,0,.04,-.247,.103,.05,.018)
  body.rod(fold,0,.07,-.224,0,.48,-.227,.014)
  for(let s of [-1,1]){
    body.box(fold,s*.207,.091,-.142,.09,.14,.06,0,-s*.62)
    body.box(coat,s*.208,.122,-.148,.1,.07,.077,0,-s*.62)
    body.box(rubber,s*.153,.39,-.159,.058,.39,.054,-.05,-s*.5,-s*.08)
    body.box(strip,s*.156,.395,-.181,.032,.19,.024,0,-s*.52,0,1.35)
    body.box(rubber,s*.182,.39,.11,.063,.4,.079,-.2)
    body.box(strip,s*.205,.397,.1,.032,.27,.06,-.2,0,0,1.36)
  }
  // Radio pack, buckle, cable and shoulder microphone
  body.box(0x273233,0,.309,.234,.347,.444,.17,0,0,0,1)
  body.ball(0x283335,0,.49,.234,.171,.062,.086)
  body.box(0x141f23,0,.226,.333,.28,.193,.071)
  body.box(0x704826,0,.27,.376,.269,.079,.019)
  body.box(strip,0,.458,.325,.258,.035,.014,0,0,0,1.46)
  for(let s of [-1,1]){
    body.box(0x161b18,.098*s,.203,.386,.023,.144,.014)
    body.box(steel,.098*s,.199,.396,.033,.038,.007)
  }
  body.sign(label(dispatch?'DISPATCH':'NCR  /  17',null,'#f0d89e'),0,.375,.327,.221,.053,0,1.65)
  body.box(boot,-.193,.419,.266,.096,.174,.114)
  for(let i=0;i<4;i++)body.box(steel,-.2,.368+i*.023,.326,.056,.008,.008)
  body.rod(rubber,-.2,.475,.274,-.245,.84,.25,.014,.006)
  body.ball(0xff4022,-.2,.48,.329,.013,.014,.009,0,0,0,3)
  body.finish()
  const head=group(spine,0,.541,-.02),hood=v.model(head)
  hood.ball(fold,0,.01,.049,.244,.123,.223)
  hood.ball(coat,0,.063,.057,.245,.109,.23)
  hood.ball(coat,0,.194,.025,.21,.254,.225,-.23)
  hood.ball(dispatch?0x203947:0xffb136,0,.219,-.041,.214,.217,.213,-.1)
  hood.ball(rubber,0,.187,-.104,.185,.199,.185)
  hood.ball(0x61482e,0,.19,-.128,.16,.17,.169)
  hood.ball(0x293134,0,.145,-.246,.146,.114,.078)
  hood.ball(0x091d20,0,.25,-.244,.152,.071,.059)
  hood.box(0x6ba0a5,-.02,.274,-.299,.132,.013,.008,0,0,.015,1.25)
  hood.ball(coat,0,.344,-.159,.209,.054,.173)
  hood.box(rubber,0,.345,-.312,.115,.069,.039)
  hood.box(0xfff0c7,0,.344,-.336,.075,.034,.013,0,0,0,2.6)
  for(let s of [-1,1])hood.rod(fold,s*.108,.403,.06,s*.126,.144,.194,.005)
  if(dispatch){
    hood.cyl(0x9a3923,0,.366,-.056,.224,.118,.79)
    hood.ball(0xdc5925,0,.319,-.239,.25,.038,.196)
    for(let side of [-1,1]){
      hood.ball(0x0c1215,.213*side,.225,-.013,.066,.122,.101)
      hood.rod(0x182227,.245*side,.235,-.026,.136*side,.449,.006,.019)
    }
    hood.rod(0x0d1e22,.24,.186,-.034,.162,.128,-.352,.016)
    hood.ball(0x303936,.161,.131,-.347,.047)
  }
  hood.finish()
  for(let s of [-1,1]){
    const thigh=group(hips,.126*s,-.029,0),leg=v.model(thigh)
    leg.cyl(0x253032,0,-.155,0,.101,.37,1.18)
    leg.box(0x222e34,.079*s,-.193,.022,.081,.159,.14)
    leg.ball(boot,0,-.34,0,.11,.106,.115)
    leg.finish()
    const shin=group(thigh,0,-.336,0),low=v.model(shin)
    low.cyl(0x232f32,0,-.166,0,.087,.355,1.24)
    low.cyl(boot,0,-.283,0,.101,.248,1.022)
    low.cyl(strip,0,-.198,0,.105,.033,1,0,0,0,1.3)
    low.ball(rubber,0,-.404,-.041,.116,.091,.168)
    low.box(0x111519,0,-.465,-.048,.219,.062,.319)
    low.finish()
    legs.push({s,thigh,shin})
    const arm=group(spine,.258*s,.39,0),j=v.model(arm)
    j.ball(coat,0,.005,0,.113,.119,.126)
    j.rod(coat,0,0,0,s*.041,-.269,0,.114,.092)
    j.rod(strip,s*.019,-.128,0,s*.025,-.174,0,.115,.112,1.4)
    j.ball(coat,s*.039,-.272,0,.098,.099,.096);j.finish()
    const hand=group(arm,.042*s,-.267,0),elbow=v.model(hand)
    elbow.cyl(coat,0,-.119,0,.078,.243,1.28)
    elbow.cyl(fold,0,-.205,0,.092,.031,1.1)
    elbow.cyl(rubber,0,-.241,0,.072,.063)
    elbow.ball(boot,0,-.304,-.01,.077,.096,.069)
    if(s>0){
      elbow.cyl(rubber,0,-.33,0,.051,.342)
      elbow.cyl(steel,0,-.44,0,.081,.108,.56)
      elbow.cyl(0xffedbc,0,-.5,0,.069,.018,1,0,0,0,3)
      v.glow(0,-.532,0,0xffe9ac,.68,.7,hand)
    }
    elbow.finish();arms.push({s,arm,hand})
  }
  return {root,head,spine,pose(t,phase,walk,sprint,breath=0){
    hips.position.y=.875+.007*cos(t*2.8)+.022*walk*cos(2*phase)-.04*sprint
    spine.rotation.set(-.075-.21*sprint+.018*cos(t*2.5)-.12*breath,sin(phase)*walk*.135,.016*sin(t*1.6))
    head.rotation.set(.12+.04*sin(t*2),.135*sin(t*1.35),-.053)
    for(let {s,thigh,shin} of legs){
      const v=sin(phase)*s
      thigh.rotation.set(s*.13*(1-walk)+v*walk*(.51+.26*sprint)+.14*walk,0,s*.062)
      shin.rotation.x=-.09-walk*Math.max(0,cos(phase)*s)*(.58+.43*sprint)
    }
    for(let {s,arm,hand} of arms){
      arm.rotation.set((s>0?.29:-.06)-.37*s*sin(phase)*walk,0,s*(.095+.058*walk))
      hand.rotation.set(s>0?1.09:-.29*sin(phase)*walk+.27+.62*sprint,s*.08,-s*.12)
    }
  }}
}
// A station voice with no face. Its resonator opens into a fan of wet cables.
export function echo(v,scale=1){
  const root=group(v.scene),trunk=group(root,0,.88,0),b=v.model(trunk),skin=0x382d30,ash=0x827263,bone=0xc4b4a1,pit=0x110e13,red=0x922c27
  root.scale.setScalar(scale)
  b.ball(skin,0,.212,0,.19,.397,.15)
  b.ball(0x432e2a,0,.48,.038,.326,.32,.203)
  b.ball(pit,0,.48,.126,.214,.32,.147)
  b.ball(skin,0,0,0,.212,.155,.135)
  let limbs=[],rng=random(325)
  for(let j=0;j<7;j++){
    let y=.245+j*.069,w=.21+.083*sin(j*.47)
    for(let s of [-1,1]){
      b.rod(ash,0,y,-.164,s*w,y+.049,.04,.026,.036)
      b.rod(ash,s*w,y+.049,.04,s*.063,y-.044,.261,.035,.01)
      b.rod(red,s*.068,y-.044,.261,s*.045,y-.104,.242,.013,.002)
    }
  }
  b.rod(skin,0,.59,0,.05,.979,.15,.15,.092);b.finish()
  const head=group(trunk,.05,.87,.166),h=v.model(head)
  h.ball(ash,0,.136,.016,.162,.206,.154)
  h.cyl(0x393939,0,.107,.151,.076,.25,3,PI/2,0,0,1,22)
  h.cyl(pit,0,.107,.28,.221,.016,1,PI/2,0,0,0,24)
  h.hoop(ash,0,.107,.289,.227,.02)
  for(let n=0;n<4;n++)h.hoop(n===2?red:0x5b3026,0,.107,.294,.07+n*.041,.012)
  h.ball(0xff6321,0,.107,.306,.052,.052,.036,0,0,0,2)
  v.glow(0,.109,.36,0xff3107,1.1,.8,head)
  for(let j=0;j<23;j++){
    let d=j*PI*2/23,a=cos(d),q=sin(d)
    h.rod(bone,.186*a,.107+.186*q,.309,.122*a,.107+.122*q,.32+rng()*.073,.018,.002)
    let x=.17*a,y=.13+.17*q,z=.017
    for(let k=0;k<5;k++){
      let X=x+a*.087+rng()*.11-.055,Y=y+q*.106-.023*k+rng()*.13-.055,Z=z+rng()*.148-.07
      h.rod(j%2?skin:pit,x,y,z,X,Y,Z,.03-.005*k,.023-.005*k)
      x=X;y=Y;z=Z
    }
  }
  h.finish()
  for(let s of [-1,1])for(let i=0;i<3;i++){
    let arm=i!==0,off=arm?.24:.118,len=i===1?.671:.48
    let joint=group(trunk,s*off,arm?(i===1?.64:.412):0,0),part=v.model(joint)
    part.ball(skin,0,0,0,.117,.124,.109)
    part.rod(arm?ash:skin,0,0,0,s*off*.92,-len,0,.095,.046)
    part.rod(red,s*.039,0,.058,s*(off+.04),-len,.034,.033,.015)
    part.ball(skin,s*off*.92,-len,0,.065)
    part.finish()
    let end=group(joint,s*off*.92,-len,0),lower=v.model(end)
    lower.rod(skin,0,0,0,-s*off*.44,-len,0,.069,.043)
    lower.rod(ash,-s*.032,0,.03,-s*off*.46,-len,.043,.039,.015)
    lower.ball(pit,-s*off*.44,-len,0,.077,.108,.08)
    for(let k=-2;k<=2;k++)lower.rod(ash,k*.034-s*off*.44,-len,0,k*.064-s*off*.44,-len-(arm?.201:.051),.12+rng()*.14,.024,.002)
    lower.finish();limbs.push({s,i,joint,end})
  }
  return {root,pose(t,phase,move,stun,attack){
    trunk.rotation.x=.126+.075*cos(t*5)+attack*.5-stun*.72
    trunk.position.y=.923+.051*cos(phase*2)*move+.033*sin(t*4)-stun*.15
    head.rotation.set(.19*sin(t*3),.16*sin(t*2),.27*sin(t*4)+.064*sin(t*49))
    for(let {s,i,joint,end} of limbs){
      let a=s*sin(phase+i)
      joint.rotation.set(i?-.39+move*.4*a-attack*1.1+stun*.564:a*.47*move-.12,0,s*(i===1?.41+.29*sin(t*3)+stun*.64:.03))
      end.rotation.x=i?-.52-.23*a-attack*.34:.24+.64*move*Math.max(0,cos(phase)*s)
    }
  }}
}
