// CPU path for browsers that cannot create a WebGL context. It projects the
// same indexed meshes, clips the near plane, and shades the nearest surface.
import {Matrix4} from './three.js'
const {ceil,floor,min,max,abs,sqrt}=Math,near=.057
const pixels=tex=>{
  const im=tex.image
  return {w:im.width,h:im.height,data:im.getContext('2d').getImageData(0,0,im.width,im.height).data}
}
function vertex(){return {x:0,y:0,z:0,u:0,v:0}}
function cut(a,b,out){
  let t=(near-a.z)/(b.z-a.z)
  out.x=a.x+t*(b.x-a.x);out.y=a.y+t*(b.y-a.y);out.z=near
  out.u=a.u+t*(b.u-a.u);out.v=a.v+t*(b.v-a.v)
  return out
}
const planes=[vertex(),vertex(),vertex()],corners=[vertex(),vertex()],points=[]
export class SoftwareRenderer{
  constructor(canvas){
    this.canvas=canvas;this.ctx=canvas.getContext('2d',{alpha:false})
    this.mv=new Matrix4();this.projected=new Float32Array(0)
    this.maps=new WeakMap();this.halos=new Map()
  }
  setClearColor(c){this.sky=c}
  setPixelRatio(r){this.ratio=r}
  getDrawingBufferSize(v){v.set(this.w,this.h)}
  setSize(w,h){
    this.w=this.canvas.width=max(1,floor(w*this.ratio))
    this.h=this.canvas.height=max(1,floor(h*this.ratio))
    const size=this.w*this.h
    this.frame=this.ctx.createImageData(this.w,this.h)
    this.inv=new Float32Array(size)
    this.color=new Uint32Array(size);this.norm=new Uint32Array(size)
  }
  triangle(ax,ay,az,bx,by,bz,cx,cy,cz,color,norm,map,uv,ia,ib,ic){
    const w=this.w,h=this.h,f=this.focal
    const a=1/az,b=1/bz,c=1/cz
    ax=w*.5+ax*a*f;ay=h*.5-ay*a*f
    bx=w*.5+bx*b*f;by=h*.5-by*b*f
    cx=w*.5+cx*c*f;cy=h*.5-cy*c*f
    const l=max(0,ceil(min(ax,bx,cx))),r=min(w-1,floor(max(ax,bx,cx)))
    if(l>r)return
    const t=max(0,ceil(min(ay,by,cy))),bt=min(h-1,floor(max(ay,by,cy)))
    if(t>bt)return
    const det=(by-cy)*(ax-cx)+(cx-bx)*(ay-cy)
    if(abs(det)<.035)return
    const ux=(by-cy)/det,uy=(cx-bx)/det,vx=(cy-ay)/det,vy=(ax-cx)/det
    const Z=this.inv,colors=this.color,normals=this.norm
    let au=0,av=0,bu=0,bv=0,cu=0,cv=0
    if(map){
      au=uv[ia*2]*a;av=uv[ia*2+1]*a;bu=uv[ib*2]*b;bv=uv[ib*2+1]*b;cu=uv[ic*2]*c;cv=uv[ic*2+1]*c
    }
    for(let y=t;y<=bt;y++){
      let u=(l-cx)*ux+(y-cy)*uy,v=(l-cx)*vx+(y-cy)*vy
      for(let x=l,i=y*w+l;x<=r;x++,i++,u+=ux,v+=vx){
        if(u<-.00001||v<-.00001||u+v>1.00001)continue
        let d=c+(a-c)*u+(b-c)*v
        if(d<Z[i])continue
        if(map){
          let X=((au-cu)*u+(bu-cu)*v+cu)/d,Y=((av-cv)*u+(bv-cv)*v+cv)/d
          let idx=(min(map.w-1,max(0,floor(X*map.w)))+min(map.h-1,max(0,floor((1-Y)*map.h)))*map.w)*4
          if(map.data[idx+3]<120)continue
          colors[i]=(color&0xff000000)|(map.data[idx]<<16)|(map.data[idx+1]<<8)|map.data[idx+2]
        }else colors[i]=color
        Z[i]=d;normals[i]=norm
      }
    }
  }
  mesh(o,view){
    const g=o.geometry,a=g.attributes,src=a.position.array,n=a.normal.array,rgb=a.tint.array,kind=a.kind.array,ids=g.index.array,uv=a.uv.array
    const mat=o.matrixWorld.elements,m=this.mv.multiplyMatrices(view,o.matrixWorld).elements
    const poster=o.material.uniforms.poster?.value
    if(poster&&!this.maps.has(poster))this.maps.set(poster,pixels(poster))
    const map=poster?this.maps.get(poster):null
    if(this.projected.length<src.length)this.projected=new Float32Array(src.length+256)
    const p=this.projected
    for(let i=0;i<src.length;i+=3){
      let x=src[i],y=src[i+1],z=src[i+2]
      p[i]=m[0]*x+m[4]*y+m[8]*z+m[12];p[i+1]=m[1]*x+m[5]*y+m[9]*z+m[13]
      p[i+2]=-(m[2]*x+m[6]*y+m[10]*z+m[14])
    }
    const floorMat=o.material.defines.FLOOR
    for(let i=0;i<ids.length;i+=3){
      let ia=ids[i],ib=ids[i+1],ic=ids[i+2],A=ia*3,B=ib*3,C=ic*3
      let az=p[A+2],bz=p[B+2],cz=p[C+2]
      if(az<near&&bz<near&&cz<near)continue
      let color=((floorMat?255:kind[ia]*60)<<24)|((rgb[A]*255+.5)<<16)|((rgb[A+1]*255+.5)<<8)|(rgb[A+2]*255+.5)
      let x=n[A]+n[B]+n[C],y=n[A+1]+n[B+1]+n[C+1],z=n[A+2]+n[B+2]+n[C+2]
      const nx=mat[0]*x+mat[4]*y+mat[8]*z,ny=mat[1]*x+mat[5]*y+mat[9]*z,nz=mat[2]*x+mat[6]*y+mat[10]*z
      let scale=126/sqrt(nx*nx+ny*ny+nz*nz+.000001)
      const norm=((nx*scale+128.5)<<16)|((ny*scale+128.5)<<8)|(nz*scale+128.5)
      if(az>=near&&bz>=near&&cz>=near){
        this.triangle(p[A],p[A+1],az,p[B],p[B+1],bz,p[C],p[C+1],cz,color,norm,map,uv,ia,ib,ic)
      }else{
        for(let j=0;j<3;j++){
          let k=ids[i+j],q=planes[j];q.x=p[k*3];q.y=p[k*3+1];q.z=p[k*3+2];q.u=uv[2*k];q.v=uv[2*k+1]
        }
        let count=0;points.length=0
        for(let j=0;j<3;j++){
          let a=planes[j],b=planes[(j+1)%3]
          if(a.z>=near)points.push(a)
          if((a.z>=near)!==(b.z>=near))points.push(cut(a,b,corners[count++]))
        }
        for(let j=1;j<points.length-1;j++){
          let a=points[0],b=points[j],c=points[j+1]
          this.triangle(a.x,a.y,a.z,b.x,b.y,b.z,c.x,c.y,c.z,color,norm,map,map?[a.u,a.v,b.u,b.v,c.u,c.v]:null,0,1,2)
        }
      }
    }
  }
  shade(v){
    let u=v.u,h=this.h,w=this.w,f=this.focal,m=v.cam.matrixWorld.elements,out=this.frame.data
    const lights=v.lights,sky=u.sky.value,source=u.source.value,aim=u.aim.value
    const T=u.time.value,ex=u.exposure.value,torch=u.torch.value,burst=u.flash.value
    const grain=this.grain,limit=min(lights.length,8),shadows=u.shadows.value
    const horizon=h*.5-f*m[9]/max(.1,m[5])
    for(let j=0;j<h;j++)for(let i=0;i<w;i++){
      let k=j*w+i,o=k*4,q=this.inv[k]
      out[o+3]=255
      if(!q){out[o]=sky.x*255;out[o+1]=sky.y*255;out[o+2]=sky.z*255;continue}
      let depth=1/q,dx=(i-w*.5)*depth/f,dy=(h*.5-j)*depth/f
      let x=m[0]*dx+m[4]*dy-m[8]*depth+m[12],y=m[1]*dx+m[5]*dy-m[9]*depth+m[13],z=m[2]*dx+m[6]*dy-m[10]*depth+m[14]
      let N=this.norm[k],col=this.color[k],K=col>>>24,flat=K===255
      let nx=((N>>16)-128)/126,ny=((N>>8&255)-128)/126,nz=((N&255)-128)/126
      let ax=abs(ny)>.65?x:abs(nx)>.65?z:x,ay=abs(ny)>.65?z:y
      let texel=((floor(ax*128)&511)+((floor(ay*128)&511)<<9))<<2
      let gr=grain[texel]/255,hot=flat?0:max(0,K/60-1)
      let wear=K>=60&&!flat?.966:.68+gr*.42+.128*(grain[texel+1]/255-.5)-.23*max(0,gr-.53)
      let sun=max(0,nx*.47+ny*.81-nz*.24)
      let R=.116+.23*sun+.09*ny,G=.163+.326*sun+.09*ny,B=.2+.39*sun+.09*ny
      for(let l=0;l<limit;l++){
        let src=lights[l],a=src.p.x-x,b=src.p.y-y,c=src.p.z-z,d2=a*a+b*b+c*c
        if(d2>155)continue
        let mult=src.f*src.strength*(.18+.82*max(0,nx*a+ny*b+nz*c)/sqrt(.0001+d2))/(1+.26*d2)
        R+=src.color.x*mult;G+=src.color.y*mult;B+=src.color.z*mult
      }
      if(torch||burst){
        let a=x-source.x,b=y-source.y,c=z-source.z,r=a*a+b*b+c*c
        let l=(aim.x*a+aim.y*b+aim.z*c)/sqrt(.0001+r)
        let power=(2.1*torch*max(0,(l-.813)*5.37)+burst*6)/(1+.068*r)
        R+=power;G+=power*.94;B+=power*.83
      }
      if(flat){
        let tile=min(abs(ax*1.25-floor(ax*1.25)-.5),abs(ay*.86-floor(ay*.86)-.5))
        wear*=tile<.012?.52:.94
        for(let l=0;l<shadows.length;l++){
          let s=shadows[l],a=x-s.x,b=z-s.z
          wear*=1-.91*max(0,1-(a*a+b*b)/(s.y*2))
        }
      }else wear*=.55+.45*min(1,max(0,y*1.29))
      const lam=min(1,hot)
      R=(col>>16&255)*((1-lam)*R*wear+lam*hot)
      G=(col>>8&255)*((1-lam)*G*wear+lam*hot)
      B=(col&255)*((1-lam)*B*wear+lam*hot)
      let fog=depth*u.fog.value*(1+.21*max(0,2-y))
      fog=(1-1/(1+fog+.59*fog*fog))*(1-lam*.36)
      let grit=grain[texel+2]*.037-7.4
      R=ex*((1-fog)*R+fog*sky.x*255)+grit
      G=ex*((1-fog)*G+fog*sky.y*255)+grit
      B=ex*((1-fog)*B+fog*sky.z*255)+grit
      if(flat&&j>horizon){
        let shake=grain[((i+7*j+floor(8*T))&262143)*4+1]/255-.5
        let X=min(w-1,max(0,i+floor(shake*w*.017)))
        let Y=max(0,min(j-1,floor(horizon*2-j+h*(gr-.5)*.112+h*shake*.041)))
        let a=(Y*w+X)*4
        let t=(.22+.42*min(1,depth*.093))*(.6+gr*.65)*min(1,wear*1.6)
        R=R*(1-t)+out[a]*t*.8;G=G*(1-t)+out[a+1]*t*.88;B=B*(1-t)+out[a+2]*t*.96
      }
      out[o]=R;out[o+1]=G;out[o+2]=B
    }
  }
  halo(col){
    if(this.halos.has(col))return this.halos.get(col)
    let el=document.createElement('canvas');el.width=el.height=128
    let c=el.getContext('2d'),g=c.createRadialGradient(64,64,0,64,64,64)
    for(let [p,a] of [[0,'ff'],[.065,'be'],[.155,'66'],[.3,'31'],[.6,'14'],[1,'00']])g.addColorStop(p,'#'+col+a)
    c.fillStyle=g;c.fillRect(0,0,128,128);this.halos.set(col,el);return el
  }
  render(v){
    const c=v.cam,ctx=this.ctx,w=this.w,h=this.h
    if(!this.grain)this.grain=pixels(v.noise).data
    this.inv.fill(0);v.scene.updateMatrixWorld();c.updateMatrixWorld()
    let f=this.focal=h*c.projectionMatrix.elements[5]*.5
    const sprites=[]
    v.scene.traverseVisible(o=>{
      if(o.isSprite)sprites.push(o)
      else if(o.isMesh&&o!==v.rain)this.mesh(o,c.matrixWorldInverse)
    })
    this.shade(v);ctx.putImageData(this.frame,0,0)
    ctx.globalCompositeOperation='lighter'
    for(let o of sprites){
      const e=this.mv.multiplyMatrices(c.matrixWorldInverse,o.matrixWorld).elements,d=-e[14]
      if(d<near)continue
      let x=w*.5+e[12]*f/d,y=h*.5-e[13]*f/d
      if(x<0||y<0||x>=w||y>=h||this.inv[floor(y)*w+floor(x)]>1/max(.02,d-.148))continue
      let a=o.scale.x*f/d,b=o.scale.y*f/d
      ctx.globalAlpha=o.material.opacity
      ctx.drawImage(this.halo(o.material.color.getHexString()),x-a/2,y-b/2,a,b)
    }
    ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over'
    if(v.rain){
      const m=c.matrixWorldInverse.elements,P=v.rain.geometry.attributes.position.array,T=v.u.time.value
      ctx.strokeStyle='rgba(193,224,233,.25)';ctx.lineWidth=.65;ctx.beginPath()
      for(let i=0;i<P.length;i+=18){
        let y=(P[i+1]+12-(T*10%12))%12,x=P[i]+y*.13,z=P[i+2]
        let D=-(x*m[2]+y*m[6]+z*m[10]+m[14])
        if(D<.38||D>16)continue
        let X=w*.5+(x*m[0]+y*m[4]+z*m[8]+m[12])*f/D,Y=h*.5-(x*m[1]+y*m[5]+z*m[9]+m[13])*f/D
        if(X<0||Y<0||X>=w||Y>=h||this.inv[floor(Y)*w+floor(X)]>1/D)continue
        let length=f*.167/D
        ctx.moveTo(X,Y);ctx.lineTo(X+length*.154,Y-length)
      }
      ctx.stroke()
    }
  }
}
