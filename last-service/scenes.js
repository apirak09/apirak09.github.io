import {mix,clamp,PI,sin} from './engine.js'
// A shot contains its duration, speaker, caption, sound cue, two camera marks,
// a look target, and optional start/end marks for the worker and the Caller.
const scenes={
  arrival:[
    [4.1,'NORTH COAST RAIL','Salt Bay terminus   /   23:59   /   Storm tide','pa',
      [1.42,.42,-2.3],[.13,1.66,-3.56],[4.55,2.1,-7]],
    [4.3,'IVO · RADIO','Mara? The pumps are dead. I counted six people in the signal house. Including me.',
      null,[-3.1,1.54,-4.8],[-2.04,1.76,-4.91],[-.51,1.34,-1.89],[-.32,.8,-.56,-2.42]],
    [4.1,'MARA','Stay there. I’ll cut through the ticket hall and bring the line back up.',
      null,[.38,1.57,.36],[-.04,1.71,-.53],[-1.92,1.13,-8.81],[-.56,-2.42,-.56,-2.42]],
    [3.8,'STATION PA · MARA’S VOICE','Stay there. I’ll cut through the ticket hall and bring the line back up.',
      'pa',[-2.69,1.08,-5.62],[-1.58,1.38,-5.95],[-.6,1.39,-2.42],[-.56,-2.42,-.56,-2.42,0,-1.64]],
    [3.4,'MARA','Ivo. Was that thing on when I came in?',
      'lock',[-.12,1.44,-5.17],[-.81,1.05,-6.41],[-1.936,.941,-8.84]]
  ],
  hall:[
    [3.4,'IVO · RADIO','It only talks when someone answers. Let’s give it the silent treatment.',
      'pa',[-1.21,1.75,-4.483],[-2.44,1.861,-3.44],[0,4.02,-8]],
    [3.7,'MARA','Fine. You first.',null,[1.45,1.66,.61],[1.43,1.54,-.841],[-3.66,1.54,-9.71],[-.21,0,-.32,-2.916]]
  ],
  breach:[
    [2.8,'STATION PA','Passengers are reminded to keep their voices with them at all times.',
      'pa',[1.78,.68,-16.766],[1.1,1.062,-17.52],[.16,1.33,-22.23],null,[.2,-23,.09,-21]],
    [2.6,'[ DISTORTION ]','Something in the hall is breathing through a loudspeaker.',
      'monster',[.41,1.731,-18.219],[.243,1.753,-19.313],[0,1.748,-21.21],null,[.09,-21,.05,-20.37]],
    [3.7,'IVO · RADIO','Your inspection lamp! A hard flash will make it recoil. Then run.',
      'pa',[-1.11,1.401,-8.493],[-1.538,1.721,-9.058],[.23,1.492,-18.729],null,[.05,-20.37,0,-18]]
  ],
  pump:[
    [3.5,'MARA','There’s salt water in the voice line. All the speakers are connected down here.',
      'open',[1.69,1.143,-3.447],[-.162,2.364,-5.94],[-2.23,1.52,-7.53]],
    [3.8,'IVO · RADIO','Set the three pumps to the brass tags. I’m going to find the other five.',
      'pa',[-1.631,2.1,-6.034],[-.986,1.639,-4.79],[0,1.53,-.65],[0,1,0,-.968]],
    [3.4,'STATION PA · IVO’S VOICE','I counted six people in the signal house. Including me.',
      'monster',[-.65,.76,-9.3],[.43,1.18,-10.42],[.48,1.45,-19.81],null,[0,-21.1,.5,-20]]
  ],
  mail:[
    [3.6,'MARA','Car seventeen. They used to bring the night mail across the causeway.',
      'open',[.54,1.33,-5.46],[.63,1.71,-4.7],[0,1.34,-1.36],[0,1.22,0,-1.27]],
    [4.2,'IVO · RADIO','Check the dispatch bag. My dad used to keep a blank tape for wiping announcements.',
      'pa',[-.68,1.635,-8.5],[-.342,1.24,-10.998],[-1.204,.57,-12.65]]
  ],
  playback:[
    [4.4,'DUTY TAPE · 1978','Test, one, two. I can hear my own voice under the floor. It’s a second ahead of me.',
      'pa',[-.467,1.152,-11.561],[-.62,.725,-11.89],[-1.2,.482,-12.482]],
    [3.9,'DUTY TAPE · 1978','Invert all three bands. If the line goes quiet, whatever you do, don’t speak first.',
      null,[.22,1.76,-13.4],[.02,1.62,-14.657],[.19,1.214,-21.73]],
    [3.1,'STATION PA · MARA’S VOICE','Ivo, open the door. It’s only me.',
      'monster',[.65,1.32,-17.16],[.2,1.63,-18.92],[0,1.64,-21.26],null,[0,-22.284,0,-20.781]]
  ],
  run:[
    [3.46,'IVO · RADIO','Mara, you just asked me to let you in. Where are you?',
      'pa',[2.53,1.312,-5.6],[1.753,1.637,-5.32],[0,1.38,-1.65],[0,-.5,0,-2.436]],
    [3.1,'MARA','About sixty metres from a very awkward introduction.',
      null,[-.914,1.54,-4.19],[-1.402,1.31,-4.693],[0,1.338,-2.436],[0,-2.436,0,-2.436,0,2.93]],
    [3.28,'IVO · RADIO','Run. I’ll seal the door behind you.',
      'monster',[1.05,1.302,-3.684],[.754,1.478,-2.741],[0,2.382,4.421],[0,-2.436,-.3,-3.918,2.93,0],[0,7.46,0,4.937,PI]]
  ],
  done:[
    [3.5,'[ STEEL BOLTS ]','The sea door locks. The pounding stops.',
      'open',[1.523,1.21,.375],[1.94,1.614,.401],[-.42,1.46,2.218],[-.512,3.4,-.671,.987]],
    [4.1,'IVO','Mara? That’s funny. The radio said you were already in here.',
      'end',[.192,1.535,1.91],[.141,1.733,1.453],[.91,1.392,-.457],[-.671,.987,-.61,.67,0,-.84]],
    [3.7,'MARA','Ivo, where are the other five people?',
      null,[.734,1.52,-.941],[.354,1.603,-.759],[-.61,1.436,.67],[-.61,.67,-.61,.67,-.84,-.84]],
    [4.8,'IVO','There were five voices. They were giving me their names.',
      null,[-1.714,1.6,1.73],[-1.41,1.375,.72],[-4.21,1.447,-.311]],
    [4.6,'STATION PA · MARA’S VOICE','Passengers for Salt Bay. Please do not leave your voices unattended.',
      'pa',[2.973,1.672,.163],[2.448,1.438,-1.313],[2.4,1.523,-2.478]]
  ],
  reprise:[
    [4.1,'[ FIVE LITTLE BELLS ]','The cats ring out beside the recorder. Five voices answer, each in a different key.',
      'cat',[-1.832,1.431,-1.044],[-.073,1.466,-1.26],[-1.009,1.142,-2.36]],
    [4.8,'DUTY TAPE · 1978','All five mail clerks accounted for. Thank you for bringing us home.',
      'end',[-1.028,1.917,-1.914],[-.616,1.818,-3.74],[-1.932,3.122,-20.321]]
  ]
}
export function film(id,v,captions,sound,done,still){
  const shots=scenes[id]
  let index=0,clock=0,started=false,ended=false
  const speak=()=>{const s=shots[index];captions(s[1],s[2]);if(s[3])sound.play(s[3]);started=true}
  function finish(){
    if(ended)return
    ended=true;captions('','');v.actors.forEach(a=>a.root.visible=false)
    done()
  }
  return {finish,draw(dt,t){
    if(ended)return
    if(!started)speak()
    clock+=dt
    if(clock>=shots[index][0]){
      if(++index>=shots.length){finish();return}
      clock=0;speak()
    }
    const [length,,,cue,start,end,look,person,thing]=shots[index]
    let f=clock/length,k=still?.45:f*f*(3-2*f),c=v.cam
    c.fov=c.aspect<1?76:54;c.updateProjectionMatrix()
    c.position.set(...start.map((a,i)=>mix(a,end[i],k)))
    c.lookAt(...look)
    let shadows=[]
    v.hero.root.visible=!!person
    if(person){
      let [x,z,X,Z,a=0,b=a]=person
      v.hero.root.position.set(mix(x,X,f),0,mix(z,Z,f));v.hero.root.rotation.y=mix(a,b,k)
      v.hero.pose(t,t*6,x!==X||z!==Z?.76:0,0)
      shadows.push([mix(x,X,f),.406,mix(z,Z,f)])
    }
    if(id==='done'||id==='reprise'){
      const visible=id==='done'&&index>=1&&index<=2
      v.ivo.root.visible=visible
      if(visible){
        v.ivo.root.position.set(.91,0,-.457);v.ivo.root.rotation.y=2.227
        v.ivo.pose(t,0,0,0);v.ivo.head.rotation.y=.157*sin(4*t)
        shadows.push([.91,.414,-.457])
      }
    }
    v.actors.forEach((a,i)=>{
      a.root.visible=!!thing&&i===0
      if(a.root.visible){
        let [x,z,X,Z,angle=0]=thing
        a.root.position.set(mix(x,X,f),0,mix(z,Z,f))
        a.root.rotation.y=angle
        a.pose(t,t*5,.52,0,sin(f*PI)*.25);shadows.push([mix(x,X,f),.66,mix(z,Z,f)])
      }
    })
    v.u.torch.value=.452
    v.u.source.value.copy(c.position);c.getWorldDirection(v.u.aim.value)
    return shadows
  }}
}
