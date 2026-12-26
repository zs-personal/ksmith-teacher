// Shared construction tools for the miniature set and its eight puppets.
function buildCourt(T,W,R,S,C,PC,reduce){
'use strict'
const {PI:pi,cos,sin,abs,max,min,pow,sqrt}=Math, tau=pi*2
const V=T.Vector3,clamp=(x,a=0,b=1)=>min(b,max(a,x))
let seed=19920504
function random(){seed=seed*16807%2147483647;return seed/2147483647}
const between=(a,b)=>a+(b-a)*random()
const pick=a=>a[Math.floor(random()*a.length)]
const spin=(i,n)=>tau*i/n
const ink='#2b2028',ivory='#fff1cc',milky='#fff6e6',gold='#e4a147',amber='#ffbe4c',red='#ab3b34',plum='#633544',ocean='#14534d',blue='#27384a',bronze='#a95c29'
function group(parent,x=0,y=0,z=0,moving=false){
 const o=new T.Group();o.position.set(x,y,z);parent.add(o);o.userData.rig=moving;return o
}
const geom=new Map(), mats=new Map(),texs=[]
function cache(k,gen){if(!geom.has(k))geom.set(k,gen());return geom.get(k)}
function canvasTex(w,h,draw,rep,linear=false){
 const c=document.createElement('canvas');c.width=w;c.height=h
 const t=new T.CanvasTexture(c);if(!linear)t.encoding=T.sRGBEncoding;t.anisotropy=2
 if(rep){t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(...rep)}
 t.redraw=()=>{const x=c.getContext('2d');x.save();x.clearRect(0,0,w,h);draw(x,w,h);x.restore();t.needsUpdate=true}
 t.redraw();return t
}
// A continuous field of overlapping threads. The two channels give the fibres
// and the soft clumping of needle-punched felt independent scales.
const fibre=canvasTex(512,512,(x,w,h)=>{
 x.fillStyle='#818181';x.fillRect(0,0,w,h)
 x.lineCap='round'
 for(let i=0;i<87000;i++){
  const a=random()*pi,u=random()*w,v=random()*h,l=1+random()*10
  x.strokeStyle=random()>.5?'#fff':'#000';x.globalAlpha=between(.095,.42)
  x.lineWidth=between(.32,1.38);x.beginPath()
  for(let sx of [0,u<12?w:u>w-12?-w:0]){
   x.moveTo(u+sx,v);x.lineTo(u+sx+cos(a)*l,v+sin(a)*l)
   if(v>h-12){x.moveTo(u+sx,v-h);x.lineTo(u+sx+cos(a)*l,v-h+sin(a)*l)}
   if(!sx&&u>=12&&u<=w-12)break
  }
  x.stroke()
 }
},[1,1],true)
const nap={value:fibre}
function dress(mat,mode){
 mat.customProgramCacheKey=()=>mode
 mat.onBeforeCompile=function(s){
  s.uniforms.nap=nap
  s.vertexShader='varying vec3 napP; varying vec3 napN;\n'+s.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   napP=position*vec3(length(modelMatrix[0].xyz),length(modelMatrix[1].xyz),length(modelMatrix[2].xyz));
   napN=normal;
  `)
  const common=`
    vec3 w=pow(abs(normalize(napN)),vec3(3.5)); w/=max(.0001,dot(w,vec3(1.)));
    vec3 f=napP*.72;
    float strand=dot(w,vec3(texture2D(nap,f.yz).r,texture2D(nap,f.xz).r,texture2D(nap,f.xy).r))-.505;
    float tuftNoise=texture2D(nap,f.xy*.27+f.z*.173).r-.5;
    float fres=pow(1.-max(0.,dot(normal,normalize(vViewPosition))),3.);
  `
  let detail=mode==='wood'?`
    vec2 st=vec2(napP.x*.098+napP.z*.21,napP.y*1.37+napP.z*.47);
    float swirl=.09*sin(st.x*6.33)+.015*sin(st.x*11.6+st.y*2.73);
    float ripple=texture2D(nap,st*.12+st.y*.09).r;
    float grain=texture2D(nap,st*vec2(.31,1.45)+vec2(0.,swirl+ripple*.025)).r-.5;
    float bands=.5+.5*sin(105.*(st.y+swirl+ripple*.01));
    outgoingLight*=.935+grain*.66+.077*bands;
  `:common+`
    float wrapF=1.+strand*1.47+tuftNoise*.315;
    outgoingLight=outgoingLight*wrapF+vec3(.13,.093,.071)*fres*max(.0,1.02+strand*2.95);
  `
  if(mode==='plaid')detail+=`
    vec2 tartan=abs(fract(11.5*vec2(napP.x+.37*napP.z,napP.y+.32*napP.z))-.5);
    outgoingLight*=.88+.18*step(.25,tartan.x)+.15*step(.22,tartan.y);
    outgoingLight+=vec3(.087,.06,.025)*(step(.46,tartan.x)+step(.46,tartan.y));
  `
  if(mode==='rib')detail+=`
    float rib=.5+.5*cos(253.*(napP.x+.4*napP.z+sin(93.*napP.y)*.003));
    outgoingLight*=.89+.22*rib;
  `
  s.fragmentShader='uniform sampler2D nap; varying vec3 napP; varying vec3 napN;\n'+s.fragmentShader.replace('#include <output_fragment>',detail+'\n#include <output_fragment>')
 }
 return mat
}
function material(color,mode='felt'){
 if(color?.isMaterial)return color
 const k=color+'-'+mode
 if(mats.has(k))return mats.get(k)
 let m
 if(mode==='lit')m=new T.MeshBasicMaterial({color,toneMapped:false})
 else{
  const [roughness,metalness]=({felt:[.96,0],rib:[.96,0],plaid:[.91,0],wood:[.72,0],metal:[.36,.46],eye:[.21,.03],soft:[.81,0]})[mode]
  m=new T.MeshStandardMaterial({color,roughness,metalness})
  if(['felt','rib','plaid','wood'].includes(mode))dress(m,mode)
 }
 m.userData.kind=mode
 mats.set(k,m);return m
}
const wool=c=>material(c),wood=c=>material(c,'wood'),metal=c=>material(c,'metal'),soft=c=>material(c,'soft'),shiny=c=>material(c,'eye'),lit=c=>material(c,'lit')
const brass=metal('#edac4a'),antique=metal('#9e6029'),thread=soft('#fddc98'),pearl=shiny('#fffbef')
function put(p,geo,c,x=0,y=0,z=0){
 const o=new T.Mesh(geo,material(c));o.position.set(x,y,z);o.castShadow=o.receiveShadow=!o.material.isMeshBasicMaterial&&!o.material.transparent
 p.add(o);return o
}
function ball(p,c,x,y,z,w,h=w,d=w,sections=0){
 const n=sections||(w>.335?32:w>.143?20:w>.054?14:10)
 const b=put(p,cache('ball'+n,()=>new T.SphereGeometry(1,n,Math.ceil(n*.69))),c,x,y,z)
 b.scale.set(w,h,d);if(max(w,h,d)<.055)b.castShadow=false;return b
}
function cyl(p,c,x,y,z,r,h,b=r,n=24){
 return put(p,cache(['cyl',r,h,b,n].join(),()=>new T.CylinderGeometry(r,b,h,n,1)),c,x,y,z)
}
function box(p,c,x,y,z,w,h,d,r=.045){
 r=min(w*.487,h*.487,d*.487,r)
 const g=cache(['box',w,h,d,r].join(),()=>{
  const n=r>0?3:1,g=new T.BoxGeometry(w,h,d,n,n,n)
  if(!r)return g
  const v=g.attributes.position,no=g.attributes.normal
  for(let i=0;i<v.count;i++){
   const a=new V().fromBufferAttribute(v,i)
   let b=a.clone().clamp(new V(-w/2+r,-h/2+r,-d/2+r),new V(w/2-r,h/2-r,d/2-r))
   const diff=a.sub(b).normalize()
   b.addScaledVector(diff,r)
   v.setXYZ(i,b.x,b.y,b.z);no.setXYZ(i,diff.x,diff.y,diff.z)
  }
  return g
 })
 return put(p,g,c,x,y,z)
}
function loop(p,c,x,y,z,r,w=.014,steps=32,arc=tau){
 const g=cache(['loop',r,w,steps,arc].join(),()=>new T.TorusGeometry(r,w,7,steps,arc))
 return put(p,g,c,x,y,z)
}
function rod(p,c,width,a,b,n=8){
 const from=new V(...a),to=new V(...b),d=to.clone().sub(from)
 const m=cyl(p,c,0,0,0,width,d.length(),width,n);m.position.copy(from).lerp(to,.5)
 m.quaternion.setFromUnitVectors(new V(0,1,0),d.normalize());if(width<.03)m.castShadow=false;return m
}
function cord(p,c,w,pts,closed=false){
 const line=new T.CatmullRomCurve3(pts.map(a=>new V(...a)),closed)
 const o=put(p,new T.TubeGeometry(line,max(9,pts.length*3),w,6,closed),c)
 if(w<.028)o.castShadow=false
 return o
}
function stitches(p,c,r,n,fn,ratio=.54){
 for(let j=0;j<n;j++)rod(p,c,r,fn(j/n),fn((j+ratio)/n),5)
}
function cut(p,c,x,y,z,pts,d=.03,b=.009){
 let s=new T.Shape(pts.map(v=>new T.Vector2(...v)))
 const g=new T.ExtrudeGeometry(s,{bevelEnabled:b>0,bevelSize:b,bevelThickness:b,bevelSegments:2,depth:d,steps:1})
 return put(p,g,c,x,y,z)
}
function star(p,c,x,y,z,r,a=.16){
 let pts=Array.from({length:10},(_,i)=>{let b=spin(i,10),s=r*(i%2?.48:1);return [s*sin(b),s*cos(b)]})
 let m=cut(p,c,x,y,z,pts,r*.133,r*.062);m.rotation.z=a;return m
}
function badge(p,c,x,y,z,r,w=.025,n=32){
 let m=cyl(p,c,x,y,z,r,w,r,n);m.rotation.x=pi/2;return m
}
function button(p,x,y,z,r,cl=brass){
 badge(p,cl,x,y,z,r,r*.38,12)
 let edge=loop(p,antique,x,y,z+r*.18,r*.77,r*.062,14);edge.castShadow=false
 for(let s of [-1,1])ball(p,soft('#632f20'),x+s*r*.29,y,z+r*.2,r*.132)
}
const radial=canvasTex(128,128,(g,w)=>{
 const a=g.createRadialGradient(64,64,0,64,64,64)
 for(const [k,v] of [[0,1],[.19,.87],[.48,.41],[.76,.084],[1,0]])a.addColorStop(k,'rgba(255,255,255,'+v+')')
 g.fillStyle=a;g.fillRect(0,0,128,128)
})
function halo(p,x,y,z,size,color,opacity){
 const m=new T.SpriteMaterial({map:radial,color,transparent:true,blending:T.AdditiveBlending,depthWrite:false,opacity,toneMapped:false})
 const a=new T.Sprite(m);a.position.set(x,y,z);a.scale.setScalar(size);p.add(a);return a
}
function contact(p,x,y,z,w,d,str=.54){
 let m=new T.MeshBasicMaterial({map:radial,color:'#27141a',transparent:true,depthWrite:false,opacity:str})
 const o=put(p,new T.PlaneGeometry(w,d),m,x,y,z);o.rotation.x=-pi/2;return o
}
// Fine, individually tilted wisps at the silhouette of each stuffed shape.
function tuft(a,c,n,len=.014){
 const radius=a.scale,coords=[],rgb=[],v=new T.Color(c)
 for(let i=0;i<n;i++){
  let y=between(-1,1),theta=tau*random(),rt=sqrt(1-y*y)
  let x=cos(theta)*rt,z=sin(theta)*rt
  let l=between(.45,1.24)*len
  let f=between(.49,1.84),h=between(-.55,.55)*l
  coords.push(x*.997,y*.997,z*.997,x+(x*l+h)/radius.x,y+(y*l+between(-.48,.88)*l)/radius.y,z+(z*l+h)/radius.z)
  for(const k of [.65,1.28])rgb.push(v.r*f*k+.035,v.g*f*k+.022,v.b*f*k+.016)
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(coords,3))
 geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
 const w=new T.LineSegments(geo,lint)
 a.add(w)
}
const lint=new T.LineBasicMaterial({vertexColors:true,transparent:true,opacity:.33,depthWrite:false})
function plush(p,c,x,y,z,w,h=w,d=w,count=480,len=.015){
 const o=ball(p,c,x,y,z,w,h,d);tuft(o,c?.color||c,count,len);return o
}
// Consolidate the non-moving parts of each joint by their finish, including
// differently colored fabrics. Eyes, arms, ears and mouths keep their pivots.
const unified={}
function batch(parent){
 let pools={}
 const id=new T.Matrix4()
 function scan(g,base){
  for(const o of [...g.children]){
   if(o.userData.rig){batch(o);continue}
   o.updateMatrix()
   const here=new T.Matrix4().multiplyMatrices(base,o.matrix)
   if(o.children.length)scan(o,here)
   if(!o.isMesh&&!o.isLineSegments)continue
   const kind=o.material.userData.kind||(o.isLineSegments?'lint':'')
   if(!kind)continue
   const key=kind+(o.castShadow?1:0)+(o.receiveShadow?1:0)
   const q=pools[key]??={kind,cast:o.castShadow,recv:o.receiveShadow,parts:[],count:0,size:0}
   q.parts.push([o,here]);q.count+=o.geometry.attributes.position.count
   q.size+=(o.geometry.index?.count??o.geometry.attributes.position.count);g.remove(o)
  }
 }
 scan(parent,id)
 for(const {kind,cast,recv,parts,count,size} of Object.values(pools)){
  let pos=new Float32Array(count*3),col=new Float32Array(count*3)
  let no=kind==='lint'?null:new Float32Array(count*3)
  let indices=new (count>65534?Uint32Array:Uint16Array)(size),cur=0,vi=0
  const v=new V(),m=new T.Matrix3()
  for(let [o,mat] of parts){
   const g=o.geometry,a=g.attributes,idx=g.index,c=o.material.color
   m.getNormalMatrix(mat)
   for(let j=0;j<a.position.count;j++){
    let idx3=(cur+j)*3
    v.fromBufferAttribute(a.position,j).applyMatrix4(mat).toArray(pos,idx3)
    if(no)v.fromBufferAttribute(a.normal,j).applyNormalMatrix(m).toArray(no,idx3)
    if(a.color)v.fromBufferAttribute(a.color,j).toArray(col,idx3)
    else c.toArray(col,idx3)
   }
   for(let j=0,len=idx?idx.count:a.position.count;j<len;j++)indices[vi++]=cur+(idx?idx.getX(j):j)
   cur+=a.position.count
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('color',new T.BufferAttribute(col,3))
  if(no)g.setAttribute('normal',new T.BufferAttribute(no,3))
  g.setIndex(new T.BufferAttribute(indices,1))
  let o
  if(kind==='lint')o=new T.LineSegments(g,lint)
  else{
   if(!unified[kind]){
    unified[kind]=material('#ffffff',kind);unified[kind].vertexColors=true
   }
   o=new T.Mesh(g,unified[kind])
  }
  o.castShadow=cast;o.receiveShadow=recv;parent.add(o)
 }
}

// Softbox from front left, a warm rim from above, and bounced amber floor light.
S.background=new T.Color('#254f50')
S.fog=new T.FogExp2('#c78951',.009)
R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=.808
R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap
const hemi=new T.HemisphereLight('#fff2ef','#cd8368',.71)
S.add(hemi);W.hemi=hemi
function sun(c,x,y,z,amp){
 const l=new T.DirectionalLight(c,amp);l.position.set(x,y,z);S.add(l);return l
}
const keyLight=sun('#fff0cf',-4.85,8.44,7.6,1.62)
keyLight.castShadow=true
keyLight.shadow.mapSize.set(2048,2048)
Object.assign(keyLight.shadow.camera,{left:-8.2,right:8.2,top:9,bottom:-5,near:.4,far:34})
keyLight.shadow.bias=-.00027;keyLight.shadow.normalBias=.013
sun('#ffcc83',4.5,5.1,-6,1.963)
sun('#aecffb',5.8,3.13,6,.449)
const spot=new T.SpotLight('#ffe2b6',.76,14,.529,.808,1.3)
spot.position.set(.68,7.29,5.6);spot.target.position.set(0,1.24,2.2);S.add(spot,spot.target);W.spot=spot
function bulb(c,x,y,z,intensity,dist){
 const l=new T.PointLight(c,intensity,dist,2)
 l.position.set(x,y,z);S.add(l);return l
}
bulb('#ffb154',-2.09,3.42,-3.16,1.51,4.32)
bulb('#ffe792',3.12,4.15,-2.84,1.14,5.22)

// Felt bows have pinched folds at the center and round, thick outer hems.
function bowTie(p,x,y,z,c){
 const g=group(p,x,y,z);g.rotation.x=-.286
 const shadow=new T.Color(c).multiplyScalar(.54).getHex(),stitch=new T.Color(c).lerp(new T.Color('#ffeed0'),.31).getHex()
 for(const d of [-1,1]){
   const wing=group(g);wing.rotation.y=d*.245
   cut(wing,c,0,0,-.013,[[.022*d,.02],[.105*d,.061],[.133*d,.063],[.141*d,.046],[.144*d,.002],[.139*d,-.049],[.128*d,-.059],[.103*d,-.055],[.025*d,-.02]],.028,.010)
   cord(wing,shadow,.0055,[[d*.028,0,.027],[d*.064,.006,.027],[d*.102,.005,.026]])
   cord(wing,stitch,.0034,[[d*.044,-.011,.025],[d*.069,-.018,.026],[d*.1,-.023,.025]])
 }
 box(g,shadow,0,0,.003,.085,.091,.077,.024)
 box(g,c,0,.001,.017,.074,.089,.067,.022)
 return g
}
// Sew the shirt, collar and lapels over the actual curved chest of this puppet.
// Each row describes a height and the two edges of one pattern piece.
function tailoring(q,w,depth){
 const {rig,o}=q,a=o.animal,scale=w/.45
 const lapel={fox:'#376979',lion:'#83293a',bear:'#0c4d43',dog:'#664232',rabbit:'#904769',panda:'#416395'}[a]
 const lining={fox:'#1b3444',lion:'#571f30',bear:'#153c32',dog:'#462939',rabbit:'#452744',panda:'#253951'}[a]
 const at=(x,y,d)=>[x*scale,y,depth*sqrt(max(.015,1-(x/.45)**2-((y-.691)/.475)**2))+d]
 const seg=(r,t)=>r[1]+(r[2]-r[1])*t
 function panel(color,rows,lift,roll=.004){
   let p=[],f=[],sides=[],cols=8,k=0
   function addRow(a,b,t){
    const y=a[0]+(b[0]-a[0])*t
    for(let j=0;j<=cols;j++){
      const u=j/cols,x=seg(a,u)*(1-t)+seg(b,u)*t
      p.push(...at(x,y,lift+roll*sin(u*pi)))
      const i=k*(cols+1)+j
      if(k>0&&j>0)f.push(i-cols-2,i-1,i,i-cols-2,i,i-cols-1)
    }
    k++
   }
   for(let m=1;m<rows.length;m++){
     let a=rows[m-1],b=rows[m],n=Math.max(1,Math.ceil((a[0]-b[0])/.022))
     for(let j=m===1?0:1;j<=n;j++)addRow(a,b,j/n)
   }
   const last=(k-1)*(cols+1)
   for(let j=0;j<=cols;j++)sides.push(j)
   for(let j=1;j<k;j++)sides.push(j*(cols+1)+cols)
   for(let j=cols-1;j>=0;j--)sides.push(last+j)
   for(let j=k-2;j>0;j--)sides.push(j*(cols+1))
   const start=p.length/3
   for(const i of sides){
     const [x,y,z]=p.slice(i*3,i*3+3)
     p.push(x,y,z,x,y,z-lift-.008)
   }
   for(let m=0;m<sides.length;m++){
     const i=start+2*m,j=start+2*((m+1)%sides.length)
     f.push(i,j,i+1,j,j+1,i+1)
   }
   let geo=new T.BufferGeometry()
   geo.setAttribute('position',new T.Float32BufferAttribute(p,3))
   geo.setIndex(f);geo.computeVertexNormals();put(rig,geo,color)
 }
 function pair(color,r,lift,roll){
   panel(color,r,lift,roll)
   panel(color,r.map(([y,x,v])=>[y,-v,-x]),lift,roll)
 }
 const pointed=['fox','lion','dog'].includes(a)
 const hue={bear:'#38ba8b',panda:'#ffa038',rabbit:'#e86c9e'}[a]||o.accent
 panel('#fff5e1',[[1.076,-.152,.152],[.982,-.138,.138],[.847,-.084,.084],[.706,-.003,.003]],.013)
 pair(lapel,[[1.076,.121,.181],[1.02,.116,.269],[.956,.095,.194],[.928,.087,.224],[.886,.075,.196],[.69,.001,.013]],.023,.008)
 for(const d of [-1,1]){
   cord(rig,lining,.006,[[.124,1.052],[.095,.957],[.075,.886],[.003,.69]].map(([x,y])=>at(d*x,y,.024)))
   stitches(rig,thread,.0034,8,t=>at(d*(.182-.156*t),.89-.168*t,.035),.49)
 }
 pair('#fff7e1',[[1.048,.116,.131],[1.004,.053,.166],[.975,.013,.149],[.949,.037,.127],[.888,.092,.094]],.04,.009)
 if(pointed){
   panel(hue,[[.955,-.027,.027],[.899,-.026,.026],[.799,-.047,.047],[.77,-.048,.048],[.732,-.002,.002]],.038,.008)
   for(let y of [.788,.844])cord(rig,thread,.005,[at(-.031,y,.047),at(0,y+.014,.05),at(.03,y+.028,.047)])
   const knot=group(rig,...at(0,.956,.059));knot.rotation.x=-.455
   cut(knot,hue,0,0,-.016,[[-.048,.024],[.047,.024],[.026,-.031],[-.026,-.031]],.03,.009)
 }else bowTie(rig,...at(0,.933,.063),hue)
}

// Wardrobe and needle-felted faces. Distances are local to each puppet.
const models=[
 {animal:'fox',fur:'#eb7837',cream:'#fff0ca',coat:'#25445a',cuff:'#346779',accent:'#ffba3b',paw:'#492834',iris:'#764226',size:.97,lean:.12},
 {animal:'lion',fur:'#ecac44',cream:'#ffe3a9',coat:'#9e3039',cuff:'#662234',accent:'#f86647',iris:'#6c4028',w:.476,lean:-.055},
 {animal:'bear',fur:'#905535',cream:'#efbc83',coat:'#156456',cuff:'#16493f',accent:'#6cdca3',iris:'#573024',w:.503,size:1.025,lean:.041},
 {animal:'dog',fur:'#e5af6e',cream:'#ffedc9',coat:'#956235',cuff:'#674128',accent:'#4bafeb',iris:'#426369',lean:-.039},
 {animal:'rabbit',fur:'#fff2eb',cream:'#fff7d9',coat:'#66375e',cuff:'#924d73',accent:'#fb79ac',iris:'#72405b',w:.389,size:.92,lean:.07},
 {animal:'panda',fur:'#fff5dc',cream:'#fff4d8',coat:'#284b80',cuff:'#395f9b',accent:'#ff9535',iris:'#513435',paw:'#262135',w:.48,lean:-.065,noWave:true},
 {animal:'penguin',fur:'#223247',cream:'#fff3db',coat:'#263a51',cuff:'#2e3e58',accent:'#ab8afb',iris:'#454b65',w:.455,size:.98,lean:.078},
 {animal:'owl',fur:'#a55e34',cream:'#ffe8ba',coat:'#242238',cuff:'#49384a',accent:'#d94b3e',iris:'#a86516',w:.49,lean:-.035}
]
function label(p,str,x,y,z,w,h,bg,fg,font='Fraunces',px=.6,border=true){
 let t=canvasTex(768,Math.round(768*h/w),(ctx,a,b)=>{
    ctx.fillStyle=bg;ctx.beginPath();ctx.roundRect(0,0,a,b,b*.16);ctx.fill()
    if(border){ctx.setLineDash([b*.084,b*.051]);ctx.lineWidth=b*.019;ctx.strokeStyle=fg;ctx.globalAlpha=.8
      ctx.beginPath();ctx.roundRect(b*.069,b*.069,a-b*.138,b*.862,b*.114);ctx.stroke()}
    ctx.globalAlpha=1;ctx.fillStyle=fg;ctx.font='900 '+Math.round(b*px)+'px "'+font+'",serif'
    ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(str,a/2,b*.52,a-b*.42)
 })
 texs.push(t)
 let m=new T.MeshStandardMaterial({map:t,roughness:.95,alphaTest:.35});dress(m,'felt')
 return put(p,new T.PlaneGeometry(w,h),m,x,y,z)
}
function suit(q){
 const {o,rig}=q,a=o.animal,w=o.w||.428,bird=a==='penguin'||a==='owl',coat=o.coat,z=.371
 for(const d of [-1,1]){
  const boot=group(rig,d*.196,0,.01,true);q.boots.push(boot)
  const shoe=a==='penguin'?'#f69b3d':a==='lion'?'#522430':'#382630'
  ball(boot,material(a==='penguin'?coat:'#353045','plaid'),0,.274,-.018,.145,.227,.156)
  ball(boot,shoe,0,.115,.088,.174,.106,.23)
  ball(boot,a==='penguin'?'#be5d27':'#281e29',0,.059,.091,.179,.047,.24)
  if(!bird){
   for(let j=0;j<2;j++)rod(boot,thread,.008,[-.067,.204-j*.014,.151+j*.035],[.067,.204-j*.014,.151+j*.035])
  }
  boot.rotation.y=d*.155
 }
 const body=plush(rig,material(coat,['dog','bear','lion'].includes(a)?'plaid':'felt'),0,.691,0,w,.475,z,960,.012)
 if(bird){
  if(a==='penguin')plush(rig,milky,0,.686,.199,.337,.389,.208,580,.009)
  else{
   for(let s of [-1,1]){
    ball(rig,'#131527',s*.202,.735,.251,.14,.358,.095).rotation.z=-s*.224
    for(let j=0;j<2;j++)cord(rig,'#655065',.007,[[s*(.19+j*.049),.503,.358],[s*(.165+j*.049),.73,.375],[s*(.226+j*.049),.985,.272]])
   }
   for(let j=0;j<4;j++)ball(rig,j%2?'#fff4d2':'#efdabb',0,.982-j*.07,.302+j*.023,.19-j*.028,.108,.064)
  }
  bowTie(rig,0,.935,a==='penguin'?.369:.397,o.accent)
  if(a==='penguin')for(let i=0;i<3;i++)button(rig,0,.792-.106*i,[.398,.407,.399][i],.028,soft('#32304a'))
 }else{
  tailoring(q,w,z)
  for(let j=0;j<2;j++)button(rig,0,.649-.124*j,z+.001-j*.022,.032)
  // Breast pocket and a little ribbon identifying the lawyer's part.
  const pin=group(rig,.243,.712,z-.062)
  pin.rotation.y=.49
  cut(pin,o.accent,0,0,0,[[-.055,.059],[.04,.017],[.052,-.031],[-.045,-.031]],.018,.006)
  box(pin,o.cuff,0,-.029,.025,.144,.039,.034,.013)
  stitches(pin,thread,.0045,4,u=>[-.06+.12*u,-.031,.047])
 }
 // Round the neck and shoulder joints under the moving head and sleeves.
 ball(rig,o.fur,0,1.098,0,.257,.133,.224)
 for(const d of [-1,1])ball(rig,coat,d*(w-.064),.923,0,.101,.094,.117)
}
function armsFor(q){
 const {o,rig}=q,w=o.w||.428
 for(const s of [-1,1]){
  const a=group(rig,s*(w-.041),.95,0,true)
  q.arms.push(a)
  const c=o.animal==='owl'?o.coat:o.coat
  ball(a,material(c,o.animal==='dog'?'plaid':'felt'),0,-.207,0,.119,.249,.121)
  cyl(a,material(o.cuff,'rib'),0,-.371,0,.116,.095,.112)
  cyl(a,soft('#f4d295'),0,-.385,0,.116,.015,.116)
  const hand=o.paw||o.fur
  plush(a,hand,0,-.478,.006,.115,.115,.119,188,.01)
  ball(a,hand,-s*.071,-.456,.07,.069,.081,.062)
  a.rotation.z=.26*s
 }
}
function face(q){
 const {o,head:h,eyes,ears}=q,a=o.animal,bird=['owl','penguin'].includes(a),isOwl=a==='owl'
 const radius=isOwl?.591:a==='bear'?.556:.533
 const fur=o.fur,cream=o.cream
 plush(h,fur,0,0,0,radius,.466,.467,3100,.018)
 // The darts running over the sides of the head are tiny lengths of yarn.
 for(let s of [-1,1]){
   stitches(h,soft(isOwl?'#6b3726':a==='penguin'?'#718594':'#be7b56'),.0055,18,u=>{
    const t=-1.23+u*2.59;return [s*radius*.951*cos(t),.467*sin(t),.154*cos(t)]})
 }
 function roundEar(x,y,outer,inside){
  const s=x>0?1:-1,g=group(h,x,y,-.05,true);ears.push(g);g.userData.z=-s*.19
  plush(g,outer,0,0,0,.162,.164,.109,326,.014)
  if(inside)ball(g,inside,0,0,.074,.091,.1,.053)
 }
 if(a==='lion'){
  // A wreath of two rows of twisted yarn makes up the mane.
  for(let j=0;j<15;j++){
   let t=spin(j,15),b=between(.97,1.04),col=['#b34720','#cf5624','#b44a21','#d2672a'][j%4]
   let p=group(h,.504*cos(t)*b,.488*sin(t)*b-.024,-.107)
   p.rotation.z=t-.39
   plush(p,col,0,0,0,.201,.163,.193,297,.026)
   cord(p,'#e77b34',.013,[[.154,-.033,.112],[.098,.051,.139],[-.015,.081,.163],[-.095,.016,.16],[-.068,-.033,.171]])
  }
 }
 for(let s of [-1,1]){
  if(a==='bear'||a==='lion'||a==='panda')roundEar(s*.369,a==='panda'?.365:.343,a==='panda'?'#262236':fur,a==='panda'?null:a==='bear'?'#63312c':'#d8793c')
  if(a==='fox'||isOwl){
   let g=group(h,.337*s,.285,-.046,true);ears.push(g)
   g.rotation.z=g.userData.z=-s*(isOwl?.45:.208)
   const H=isOwl?.295:.438
   cut(g,fur,0,0,0,[[-.19,-.043],[-.123,.19],[.002,H],[.125,.174],[.173,-.055]],.062,.03)
   cut(g,isOwl?'#773222':'#6d3633',0,.046,.088,[[-.1,0],[0,H*.69],[.105,0]],.015,.013)
   if(!isOwl)cut(g,'#ed986a',0,.068,.113,[[-.064,0],[0,H*.387],[.065,0]],.007,.008)
  }
  if(a==='rabbit'){
   const g=group(h,.175*s,.336,-.029,true);ears.push(g);g.userData.z=s<0?.205:-.117;g.rotation.z=g.userData.z
   plush(g,fur,0,.314,0,.124,.371,.089,560,.015)
   ball(g,'#f69aab',0,.31,.052,.073,.279,.053)
   stitches(g,soft('#ce7381'),.0047,24,u=>[.082*sin(u*tau),.307+.285*cos(u*tau),.067])
   if(s>0)bowTie(g,.021,.168,.11,'#d7486c').scale.setScalar(.9)
  }
  if(a==='dog'){
   const g=group(h,.486*s,.083,-.015,true);ears.push(g);g.userData.z=s*.157;g.rotation.z=g.userData.z
   plush(g,'#643826',0,-.199,0,.155,.342,.129,533,.022)
   cord(g,'#a86645',.009,[[s*.053,.049,.074],[s*.105,-.16,.096],[s*.082,-.394,.061]])
  }
  if(isOwl||a==='penguin'){
   plush(h,cream,s*.187,-.035,.254,isOwl?.31:.265,isOwl?.344:.334,.242,720,.012).rotation.z=-s*.14
   if(isOwl){
    ball(h,'#ebac58',s*.213,.027,.418,.216,.231,.068)
    for(let j=0;j<3;j++)ball(h,'#9e562a',s*(.296+.037*j),-.202+.03*j,.436-j*.024,.014,.024,.009).rotation.z=-s*.345
   }
  }
  if(a==='panda')plush(h,'#252238',s*.211,.037,.356,.171,.224,.118,460,.011).rotation.z=s*.404
  if(a==='fox'){
    plush(h,cream,s*.245,-.153,.311,.276,.145,.092,435,.013).rotation.z=s*.153
    for(let j=0;j<2;j++){
      let g=group(h,s*(.461-.037*j),-.109-.059*j,.251);g.rotation.z=s*(-.64-j*.426)
      cut(g,cream,0,0,0,[[-.081,-.102],[.004,.151],[.073,-.104]],.046,.018)
    }
  }
 }
 if(a==='dog'){
  ball(h,'#9e5c32',.204,.046,.344,.187,.216,.124)
  let cap=group(h,0,.314,-.019);cap.rotation.z=-.06
  const plaid=material('#835537','plaid')
  plush(cap,plaid,0,.017,-.015,.491,.237,.449,968,.012)
  for(let d of [-1,1]){
   ball(cap,plaid,0,-.037,d*.366,.353,.049,.204).rotation.x=d*.122
   ball(cap,plaid,d*.459,-.069,0,.073,.157,.198)
   stitches(cap,thread,.0054,13,t=>[d*(.03+.389*t),.018+.238*sqrt(1-.808*t*t-.088),.135])
  }
  ball(cap,'#543526',0,.269,-.008,.061)
 }
 if(isOwl){
  let g=group(h,-.039,.433,-.052);g.rotation.z=.086;g.rotation.x=.058
  cyl(g,'#282338',0,.017,0,.317,.186,.337)
  cyl(g,'#872f35',0,-.026,0,.332,.052,.342)
  box(g,'#282338',0,.129,0,.681,.071,.679,.026).rotation.y=pi/4
  ball(g,brass,0,.171,0,.032,.018,.032)
  cord(g,gold,.013,[[0,.169,0],[.181,.175,.092],[.369,.152,.122],[.378,.015,.122]])
  cyl(g,amber,.378,-.05,.122,.031,.102,.058,13)
 }
 // Eye whites are porcelain. The dark seed-beads have an iris, rim and two reflected lights.
 const ex=isOwl?.211:.194,ey=isOwl?.027:.045
 const lids=group(h,0,0,0,true);q.lids=lids;lids.visible=false
 let ez=bird?.472:a==='panda'?.453:a==='dog'?.433:.412
 for(let s of [-1,1]){
  let e=group(eyes,s*ex,ey,ez)
  const h1=isOwl?.106:.093
  const seam=group(lids,s*ex,ey,ez+.053)
  cord(seam,'#31212b',.018,[[-h1,-.005,-.022],[-h1*.5,.032,-.006],[0,.04,0],[h1*.5,.032,-.006],[h1,-.005,-.022]])
  const r=isOwl?.151:.126
  ball(e,soft('#543330'),0,0,-.016,r*1.041,r*1.125,r*.613)
  ball(e,pearl,0,0,0,r,r*1.1,r*.657)
  const ii=group(e,-s*.01,.002,r*.46)
  ball(ii,shiny('#211824'),0,0,0,r*.795,r*.83,r*.38,22)
  ball(ii,shiny(o.iris),0,-.005,.009,r*.735,r*.768,r*.355,22)
  ball(ii,shiny('#180f1b'),-.002,.003,.023,r*.631,r*.679,r*.351,22)
  ball(ii,lit('#fffff5'),-.033,.044,r*.465,.029,.031,.013)
  ball(ii,lit('#fff5e5'),.032,-.026,r*.493,.012,.012,.008)
  if(a!=='dog'){
   let b=group(h,s*ex,ey+(isOwl?.212:.181),bird?.441:.377,true)
   b.userData.y=b.position.y;b.userData.s=s;q.brows.push(b)
   const col=a==='penguin'?'#343047':a==='panda'?'#342032':isOwl?'#72381e':'#532933'
   cord(b,col,isOwl?.033:.021,[[-.083,.004,0],[0,.026,.004],[.085,.001,0]])
   for(let j of [-1,1])ball(b,col,j*.083,.003,0,isOwl?.032:.021)
  }
  if(isOwl||a==='rabbit'){
    const frame=isOwl?metal('#bd772e'):shiny('#5c2946'),r=isOwl?.197:.176
    loop(h,frame,s*ex,ey,.63,r,isOwl?.013:.018,46)
    cord(h,frame,.013,[[s*(ex+r),ey,.63],[s*.472,.077,.43],[s*.526,.072,.013]])
  }
  if(!isOwl){
    ball(h,soft(a==='fox'?'#ef794c':'#ed8390'),s*.322,-.111,bird?.465:a==='fox'?.408:.364,.075,.043,.019).rotation.y=s*.54
    for(let j=0;j<2;j++)ball(h,soft('#ffcdab'),s*(.316+.035*j),-.103-j*.016,(bird?.49:.391)-j*.021,.009)
  }
 }
 if(isOwl||a==='rabbit')cord(h,isOwl?brass:shiny('#5c2946'),.014,[[-.041,.034,.632],[0,.061,.656],[.041,.034,.632]])
 if(bird){
   // A curved, tapering shell on top and a shorter hinged cone underneath.
   ball(h,cream,0,-.124,.345,isOwl?.261:.227,.257,.134)
   const g=group(h,0,isOwl?-.139:-.135,.427)
   function mandible(parent,rows,color){
    const points=[],faces=[],n=28
    for(let [z,y,r,v,flat] of rows){
      for(let i=0;i<n;i++){
        const a=spin(i,n),d=sin(a)
        points.push(r*cos(a),y+(d>0?v:flat)*d,z)
      }
    }
    const base=(rows.length-1)*n
    for(let i=0;i<n;i++){
      const j=(i+1)%n
      for(let k=0;k<base;k+=n)faces.push(k+i,k+j,k+n+i,k+j,k+n+j,k+n+i)
      if(i&&i<n-1)faces.push(base,base+i,base+j,0,j,i)
    }
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(points,3))
    geo.setIndex(faces);geo.computeVertexNormals()
    return put(parent,geo,color)
   }
   const bot=group(g,0,0,0,true);q.lower=bot
   mandible(bot,isOwl?
     [[0,-.012,.059,.004,.029],[.064,-.009,.089,.007,.059],[.135,-.027,.068,.006,.061],[.216,-.061,.007,.004,.011]]:
     [[0,-.014,.087,.009,.038],[.071,-.015,.127,.007,.065],[.148,-.037,.095,.004,.041],[.252,-.066,.017,.004,.013]],'#d96723')
   mandible(bot,isOwl?[[0,-.013,.065,.009,.009],[.068,-.011,.092,.012,.011],[.16,-.03,.058,.013,.015],[.224,-.06,.006,.005,.008]]:
     [[0,-.004,.08,.011,.011],[.08,-.011,.133,.011,.01],[.165,-.036,.094,.008,.008],[.254,-.066,.017,.005,.006]],soft('#652e26'))
   mandible(g,isOwl?
    [[0,.004,.064,.081,.012],[.084,.006,.106,.113,.009],[.177,-.018,.078,.094,.006],[.241,-.063,.047,.064,.005],[.264,-.104,.024,.031,.003],[.259,-.131,.004,.002,.002]]:
    [[0,.007,.09,.081,.009],[.084,.003,.141,.097,.007],[.154,-.023,.102,.088,.005],[.238,-.055,.048,.039,.005],[.292,-.079,.006,.009,.003]],isOwl?'#ea8312':'#e36b15')
   if(isOwl)for(let d of [-1,1])ball(g,soft('#a65316'),d*.045,.086,.132,.008,.005,.012)
 }else{
   const s=a==='fox'?1.08:1
   ball(h,cream,0,-.163,.397,.223*s,.153,.119)
   for(let d of [-1,1]){
     ball(h,cream,d*.073,-.126,.442,.129*s,.089,.084*s)
     if(a==='lion'||a==='fox'||a==='dog')for(let [x,y] of [[.114,-.121],[.13,-.152],[.16,-.135]])ball(h,soft('#a66949'),d*x,y,.522-(x-.111)*.5,.008)
   }
   const nose=a==='lion'?'#693739':a==='rabbit'?'#d66b7a':'#2d1c25'
   const n=group(h,0,-.091,.524)
   n.scale.setScalar(a==='rabbit'?.68:a==='dog'?1.16:1)
   ball(n,shiny(nose),0,0,0,.087,.055,.056)
   ball(n,soft(a==='rabbit'?'#f4b3b0':'#785550'),-.016,.025,.049,.031,.009,.006)
   rod(h,soft('#733738'),.007,[0,-.139,.532],[0,-.191,.519])
   if(a==='rabbit')for(const s of [-1,1])box(h,pearl,s*.021,-.215,.534,.04,.052,.023,.006)
 }
 const mouth=group(h,0,-.199,.511,true);mouth.visible=!bird
 q.mouth=mouth
 if(!bird)cord(mouth,soft('#522534'),.012,[[-.084,.019,-.002],[-.062,0,.006],[0,-.003,.013],[.058,.002,.008],[.083,.021,-.002]])
 const jaw=group(mouth,0,-.007,.006,true);q.jaw=jaw
 ball(jaw,'#521b28',0,-.033,.011,.074,.047,.021)
 ball(jaw,'#ed8073',0,-.052,.028,.043,.018,.006)
 jaw.visible=false
}
function props(q){
 const {o,arms,rig,head:h,hy}=q
 const rodWood=wood('#6c3824')
 const angle=(g,x,y,z)=>{g.rotation.set(x,y,z);return g}
 function hold(i,vec){
  const d=new V(...vec).normalize(),rot=new T.Quaternion().setFromUnitVectors(new V(0,-1,0),d)
  const hand=arms[i].position.clone().addScaledVector(d,.489)
  q.pose=a=>a[i].quaternion.copy(rot)
  return group(rig,hand.x,hand.y,hand.z)
 }
 if(o.animal==='owl'){
  const hammer=group(arms[1],0,-.493,.007)
  hammer.rotation.x=1.23
  cyl(hammer,wood('#77321a'),0,0,.251,.036,.786,.04).rotation.x=pi/2
  for(let i=0;i<3;i++)cyl(hammer,brass,0,0,.141+.05*i,.043,.014).rotation.x=pi/2
  ball(hammer,rodWood,0,0,-.144,.058)
  const g=group(hammer,0,0,.613)
  g.rotation.z=-.109
  cyl(g,wood('#75391e'),0,0,0,.127,.426)
  for(let s of [-1,1]){
    cyl(g,wood('#4f241a'),0,.196*s,0,.145,.086)
    cyl(g,brass,0,.136*s,0,.139,.037)
    cyl(g,wood('#9b5227'),0,.239*s,0,.111,.021)
  }
  q.pose=a=>{a[1].rotation.x=-1.764;a[1].rotation.z=.431;a[0].rotation.x=-.603}
 }
 if(o.animal==='fox'){
  for(const [x,y,z,w,l,r,c] of [[.399,.52,-.254,.194,.437,-.821,o.fur],[.659,.723,-.307,.189,.274,-.414,o.cream],[.738,.869,-.351,.109,.214,-.223,o.cream]])
   plush(rig,c,x,y,z,w,l,.164,690,.025).rotation.z=r
  const g=group(arms[1],0,-.5,.038)
  g.rotation.x=1.253;g.rotation.z=-.17
  rod(g,rodWood,.021,[0,-.155,0],[0,1.254,.01])
  for(let i=0;i<4;i++)cyl(g,i%2?gold:bronze,0,.112+i*.044,0,.032,.031)
  badge(g,brass,0,.156,.062,.085,.069)
  badge(g,metal('#6b3323'),0,.156,.109,.045,.03)
  ball(g,brass,.038,.13,.137,.02)
  cord(g,rodWood,.017,[[0,1.246,.01],[.011,1.32,.011],[.076,1.381,.01],[.167,1.391,.013]])
  const lead=group(g,.167,1.391,.013,true);q.line=lead
  rod(lead,soft(ivory),.007,[0,0,0],[0,-.756,0])
  ball(lead,'#de5341',0,-.533,0,.057,.088,.057)
  cyl(lead,thread,0,-.53,0,.058,.038)
  loop(lead,brass,0,-.769,0,.023,.008)
  cord(lead,brass,.015,[[0,-.792,0],[0,-.891,0],[.035,-.933,0],[.114,-.899,0],[.116,-.839,0]])
  q.pose=a=>a[1].rotation.set(-1.253,0,.256)
 }
 if(o.animal==='lion'){
  const g=group(arms[1],0,-.481,.009);g.rotation.x=1.205
  const m=group(g,.05,.208,.068)
  m.rotation.order='YXZ';m.rotation.set(pi/2-.198,.851,-.085)
  cyl(g,rodWood,.023,.083,.039,.045,.216)
  cyl(m,'#ad292a',0,.059,0,.206,.384,.083,32)
  cyl(m,ivory,0,-.081,0,.112,.093)
  cyl(m,brass,0,.258,0,.229,.067)
  cyl(m,'#66212a',0,.292,0,.194,.008)
  cyl(m,'#a22c31',0,.302,0,.123,.017)
  cyl(m,'#391820',0,.316,0,.08,.018)
  q.pose=a=>a[1].rotation.set(-1.205,0,.27)
 }
 if(o.animal==='bear'){
  const g=hold(1,[.48,.96,.28])
  g.rotation.z=-.052
  cyl(g,wood('#96572d'),0,.191,0,.028,.913)
  box(g,wood('#6e361b'),0,.599,0,.948,.504,.082,.04)
  label(g,'WHY?',0,.606,.043,.889,.438,'#2a5749','#ffe4a1', 'Fraunces',.577)
 }
 if(o.animal==='dog'){
  const g=hold(1,[-.167,.39,.83])
  const a=new V(.228,hy+.024,.716).sub(g.position)
  const b=a.clone().multiplyScalar(1-.18/a.length())
  rod(g,rodWood,.035,[0,0,0],b.toArray())
  rod(g,brass,.04,b.clone().multiplyScalar(.87).toArray(),b.toArray())
  const lens=group(g,...a.toArray());lens.rotation.y=-.11
  loop(lens,metal('#a25929'),0,0,0,.199,.029,40)
  loop(lens,brass,0,0,.025,.191,.009,40)
  put(lens,new T.CircleGeometry(.19,42),new T.MeshBasicMaterial({transparent:true,opacity:.135,color:'#92e6f9',depthWrite:false}))
  cord(lens,lit('#ffeabd'),.008,[[-.142,.061,.029],[-.108,.112,.03],[-.057,.147,.03]])
 }
 if(o.animal==='rabbit'){
   q.pose=a=>{a[1].rotation.set(-.25,0,2.613);a[0].rotation.set(-.45,0,-.814)}
   plush(rig,'#fffbe9',-.27,.433,-.284,.227,.213,.23,600,.021)
 }
 if(o.animal==='panda'){
  const g=hold(0,[.054,-.27,.98]);g.position.z+=.09;g.rotation.y=.26
  badge(g,'#8c4927',0,0,0,.35,.099,40)
  badge(g,'#ee7a25',0,0,.054,.33,.035,40)
  loop(g,thread,0,0,.073,.292,.012)
  badge(g,ivory,0,0,.073,.211,.024)
  star(g,'#c64c25',0,0,.089,.151,-.053)
  for(let i=0;i<12;i++)ball(g,brass,.258*cos(spin(i,12)),.258*sin(spin(i,12)),.078,.015)
 }
 if(o.animal==='penguin'){
  const g=hold(1,[.394,-.391,.816]);g.rotation.z=-.973;g.position.z+=.061
  cyl(g,ivory,0,0,0,.077,.614)
  for(const s of [-1,1]){cyl(g,'#d7a767',0,s*.298,0,.083,.019);cyl(g,ivory,0,s*.319,0,.079,.026)}
  cyl(g,'#7b418b',0,.027,0,.09,.072)
  badge(g,'#a82d39',0,.026,.089,.058,.038)
  star(g,gold,0,.027,.111,.031)
 }
}
function makePuppet(o,i){
 const root=group(S,0,-25,0,true),rig=group(root,0,0,0,true)
 const hy=o.animal==='penguin'?1.398:1.438
 const head=group(rig,0,hy,0,true),eyes=group(head,0,0,0,true)
 const q={o,root,rig,head,hy,eyes,arms:[],brows:[],ears:[],boots:[],pos:new V(0,-30,0),mv:null,land:-1,lag:0,air:0,wave:0,dance:0,talk:false,sad:false,shrug:0,shake:0,bang:0,flick:0,blink:1.65+random()*3,ph:random()*tau,scale:1,base:o.size||1,place:'hidden',yaw:0,jump:0,idx:i}
 suit(q);armsFor(q);face(q);props(q)
 o.pose=q.pose
 o.idle=(c,t)=>{
   c.head.rotation.z+=o.lean+.023*sin(t*1.73+i)
   c.rig.rotation.z=.018*sin(t*1.293+i*.38)
   c.head.position.z=o.animal==='dog'?.058*max(0,sin(t*12))*max(0,cos(t*2.82-.82)):.009
   c.rig.scale.y*=1+.009*sin(t*2.68+c.ph)
   c.ears.forEach((e,j)=>e.rotation.z=e.userData.z+(j?-1:1)*(.015*sin(t*3.48+i)+.183*pow(max(0,sin(t*3.89+i)),23)))
 }
 if(i!==7)q.contact=contact(S,0,.047,0,1.55,.902,.77)
 root.visible=false
 batch(rig)
 return q
}
W.chars=models.slice(0,7).map(makePuppet)
W.judge=makePuppet(models[7],7)
Object.assign(W.judge,{scale:1.265,place:'judge'})
W.judge.pos.set(-.3,1.774,-4.75);W.judge.root.position.copy(W.judge.pos);W.judge.root.visible=true

// A miniature courtroom built as a library in a forest. Individual bindings,
// carved panels, skies, rug borders and light bulbs are part of the 3D set.
const set=group(S)
const oak=wood('#864131'),edge=wood('#b76035'),inside=wood('#52292b'),maple=wood('#c77741'),flooring=['#88492e','#79402b','#8a472d','#8f482d','#864332']
const pine='#174842',pineDark='#103c3c',velvet='#7e2632',ochre='#dd8d39'
const bindings=['#6b2333','#ae5431','#133d46','#e29535','#194e47','#63344b','#386c70','#253353','#873730','#48776b']
const border=soft('#e5a65f')
const lights=[]
function lampGlow(p,x,y,z,size,amp=.56){
 const v=halo(p,x,y,z,size,'#ffae4c',amp)
 v.userData.glow=amp;lights.push(v)
}
function book(p,x,y,z,w,h,d,c,t=0){
 const g=group(p,x,y,z)
 g.rotation.y=t
 box(g,ivory,0,h*.5,0,w-.04,h*.734,d-.035,.018)
 for(const s of [-1,1])box(g,c,0,h*(.5+s*.417),0,w,h*.166+.006,d,.024)
 box(g,c,0,h*.5,d*.48,w,h,.052,.02)
 for(const s of [-1,1])box(g,brass,w*.362*s,h*.5,d*.48+.032,w*.024,h*.914,.012,.003)
 box(g,soft('#eed093'),0,h*.5,d*.48+.029,.304*w,.14*h,.009,.002)
}
function pile(p,x,y,z,n,w){
 for(let i=0;i<n;i++){
  let h=between(.144,.191)*w
  book(p,x+between(-.04,.04),y,z,w*between(.892,1.09),h,.671*w,pick(bindings),between(-.22,.22))
  y+=h
 }
}
function standing(p,x,y,z,w,h,side=true){
 const g=group(p,x,y,z)
 const col=pick(bindings)
 g.rotation.z=side?between(-.045,.045):.146
 box(g,col,0,h/2,0,w,h,.39,.042)
 for(let a of [.127,.798])box(g,border,0,h*a,.2,w*.87,.028,.018,.004)
 if(random()<.57)box(g,soft('#eba357'),0,h*.679,.2,w*.46,.076,.012,.004)
}
function shelves(x,width=2.02){
 const g=group(set,x,0,-6.019)
 box(g,inside,0,4.235,-.411,width,8.4,.21)
 for(const s of [-1,1]){
  box(g,oak,s*(width/2-.05),4.191,0,.14,8.379,.771)
  box(g,maple,s*(width/2-.05),4.191,.387,.071,8.389,.053)
 }
 for(let j=0;j<6;j++){
  let y=1.25+j*1.197
  box(g,edge,0,y,0,width, .137,.736)
  box(g,border,0,y+.043,.376,width,.021,.023,.005)
  let X=-width/2+.14
  while(X<width/2-.336){
   let w=between(.136,.263)
   standing(g,X+w*.5,y+.065,.084+between(-.036,.067),w,between(.599,1.023),X<width/2-.55)
   X+=w+.019
  }
 }
 box(g,edge,0,8.011,0,width+.141,.24,.939)
 box(g,inside,0,8.259,0,width+.267,.254,1.083)
 box(g,oak,0,.592,0,width,1.131,.68)
}
function cup(p,x,y,z){
 let g=group(p,x,y,z)
 cyl(g,ocean,0,.214,0,.159,.427,.12)
 cyl(g,brass,0,.418,0,.163,.02)
 cyl(g,soft('#27202a'),0,.428,0,.15,.012)
 star(g,amber,0,.219,.149,.087)
 for(let j=0;j<4;j++){
  const pencil=group(g,-.076+.049*j,.439,between(-.06,.036))
  pencil.rotation.z=.316-j*.189;pencil.rotation.x=between(-.15,.07)
  let h=between(.281,.425)
  cyl(pencil,[amber,ivory,'#d45734',amber][j],0,h*.5,0,.033,h,.033,7)
  cyl(pencil,metal('#bfc4aa'),0,h,0,.036,.067)
  cyl(pencil,'#ed8168',0,h+.045,0,.033,.066)
 }
}
function page(p,x,y,z,angle){
 const g=group(p,x,y,z);g.rotation.y=angle
 box(g,'#e5c69c',0,0,0,.568,.027,.393,.008)
 box(g,ivory,0,.021,0,.554,.019,.381,.006)
 for(let j=0;j<5;j++)box(g,soft('#b49787'),-.025,.034,-.113+j*.048,.383-j*.021,.003,.007,0)
}
function deskLamp(p,x,y,z){
 const g=group(p,x,y,z)
 cyl(g,antique,0,.034,0,.312,.066,.337)
 cyl(g,brass,0,.078,0,.254,.039,.29)
 cyl(g,antique,0,.426,0,.047,.692,.069)
 for(let i of [.15,.207,.66])cyl(g,brass,0,i,0,.098,.048,.106)
 for(let s of [-1,1]){
  cord(g,brass,.021,[[0,.635,0],[s*.232,.659,0],[s*.418,.722,.01],[s*.462,.898,.022]])
  ball(g,brass,s*.449,.889,.07,.056)
 }
 const shade=group(g,0,.921,.067)
 shade.rotation.x=.227
 box(shade,shiny('#146453'),0,.032,0,.863,.274,.427,.117)
 box(shade,brass,0,-.085,0,.877,.037,.421,.016)
 box(shade,lit('#fff4bb'),0,-.111,0,.789,.024,.378,.012)
 lampGlow(shade,0,-.16,.19,1.26,.43)
 const chain=group(g,.313,.738,.181)
 rod(chain,brass,.008,[0,0,0],[0,-.368,0])
 ball(chain,brass,0,-.37,0,.033,.06,.033)
}
function trimPanel(p,x,y,z,w,h){
 box(p,inside,x,y,z,w,h,.115,.052)
 box(p,edge,x,y,z+.053,w-.139,h-.148,.1,.048)
 box(p,wood('#6f3426'),x,y,z+.102,w-.27,h-.281,.095,.037)
 for(let s of [-1,1])box(p,antique,x,y+s*(h*.5-.113),z+.118,w-.227,.025,.022,.008)
}
function crest(p,x,y,z,scale=1){
 const g=group(p,x,y,z);g.scale.setScalar(scale)
 badge(g,inside,0,0,-.073,1.181,.15,56)
 badge(g,'#24534c',0,0,.021,1.057,.083,48)
 loop(g,brass,0,0,.074,1.051,.051,52)
 loop(g,border,0,0,.071,.95,.018,50)
 stitches(g,thread,.009,51,t=>[.867*cos(tau*t),.867*sin(tau*t),.067])
 // A tiny working-scale silhouette in brass with two matching pans.
 cyl(g,brass,0,.021,.132,.029,1.03,.047)
 cyl(g,brass,0,-.508,.133,.23,.066,.297)
 ball(g,gold,0,.519,.128,.071)
 for(let s of [-1,1]){
  cord(g,brass,.033,[[0,.386,.15],[.21*s,.384,.15],[s*.455,.319,.15],[s*.536,.348,.15]])
  for(let j of [-1,1])rod(g,brass,.013,[s*.452,.336,.144],[s*.452+j*.177,-.093,.141])
  ball(g,gold,s*.451,-.105,.15,.211,.064,.116)
  star(g,gold,.684*s,.469,.102,.065,-s*.18)
 }
 star(g,ivory,0,.714,.108,.098,.079)
}
function windowScene(x){
 const p=group(set,x,2.013,-6.26),w=3.14,h=5.892
 box(p,inside,0,h/2,-.039,w+.245,h+.319,.336)
 const a=canvasTex(512,882,(c,W,H)=>{
  const g=c.createLinearGradient(0,0,0,H);g.addColorStop(0,'#4a96ad');g.addColorStop(.62,'#b7d9c8');g.addColorStop(1,'#f7d790')
  c.fillStyle=g;c.fillRect(0,0,W,H)
  c.fillStyle='#fff4bc';c.beginPath();c.arc(x<0?150:662,228,85,0,tau);c.fill()
  for(let j=0;j<3;j++){
   c.fillStyle=['#95c2b7','#679c94','#305e67'][j]
   c.beginPath();c.moveTo(0,H)
   for(let i=0;i<=W;i+=17)c.lineTo(i,416+j*129+78*sin((i+j*147)/114)+19*cos(i/44))
   c.lineTo(W,H);c.fill()
   for(let i=0;i<24;i++){
    let u=random()*W,y=447+134*j+78*sin((u+j*147)/114)+19*cos(u/44),s=between(35,133)*(1+j*.25)
    for(let k=0;k<3;k++){
     c.beginPath();c.moveTo(u,y-s*.99+.273*k*s);c.lineTo(u+s*(.178+.026*k),y-.44*s+.255*k*s);c.lineTo(u-s*(.178+.026*k),y-.44*s+.255*k*s);c.fill()
    }
   }
  }
  for(let j=0;j<95;j++){c.fillStyle='#fff8dca3';c.beginPath();c.arc(random()*W,random()*H,random()*2+.76,0,7);c.fill()}
 })
 put(p,new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:a,toneMapped:false}),0,h*.5,.148)
 for(let s of [-1,1]){
  box(p,edge,s*w/2,h/2,.24,.132,h,.214)
  box(p,brass,s*(w/2-.096),h/2,.22,.048,h,.047)
 }
 box(p,oak,0,h/2,.24,.119,h,.139)
 for(let y of [1.54,3.436,4.955])box(p,oak,0,y,.207,w,.104,.156)
 box(p,maple,0,0,.195,w+.472,.162,.711)
 box(p,brass,0,-.13,.184,w+.26,.07,.551)
 for(let s of [-1,1]){
  let f=group(p,s*(w*.5),h,.456)
  for(let j=0;j<4;j++){
   const g=group(f,s*(-.388+.215*j),-h*.48,.13*sin(j*3.821))
   const geo=new T.CylinderGeometry(.135,.169,h+.413,12,18)
   const pos=geo.attributes.position
   for(let i=0;i<pos.count;i++){
     const dy=(pos.getY(i)/h+.5),dx=pos.getX(i)
     pos.setX(i,dx-s*(.64*dy*dy*dy-.215*sin(dy*pi))*(1-.218*j))
   }
   geo.computeVertexNormals()
   put(g,geo,j%2?'#772639':'#943646',0,0,0)
  }
  ball(f,brass,.197*s,-3.67,.09,.519,.12,.289)
  cord(f,brass,.027,[[.136*s,-3.652,.209],[-.182*s,-3.746,.251],[-.174*s,-3.869,.259]])
  cyl(f,'#dca441',-.174*s,-3.98,.259,.031,.287,.116)
 }
}
// The rug and the courtroom floor sit at different heights so the stitches cast shadows.
box(set,wood('#723b2e'),0,-.201,1,58,.31,72,0)
for(let j=0;j<23;j++){
 let z=-6.15+j*.715
 for(let i=0;i<6;i++){
  const x=-14.7+5.26*i+(j%3)*1.73
  box(set,wood(pick(flooring)),x,-.047,z,5.251,.091,.711,.013).castShadow=false
 }
}
box(set,'#702130',0,.012,2,3.931,.029,13.411,.012).castShadow=false
box(set,'#862032',0,.029,2,3.342,.007,13.337,.003).castShadow=false
for(let s of [-1,1]){
 for(let [x,w] of [[1.906,.032],[1.693,.073],[1.569,.022]])box(set,border,s*x,.035,2,w,.006,13.29,0).castShadow=false
 stitches(set,thread,.008,105,u=>[1.511*s,.036,-4.6+13.178*u])
 for(let j=0;j<43;j++)box(set,'#daa05d',s*1.795,.036,-4.537+.311*j,.088,.006,.088,0).rotation.y=pi/4
 for(let j=0;j<8;j++)box(set,soft('#efbd72'),s*1.294,.036,-3.885+j*1.472,.096,.006,.096,0).rotation.y=pi/4
}
box(set,pineDark,0,16,-6.93,58,34,.443,0).castShadow=false
box(set,oak,0,.952,-6.612,34,1.91,.227,0).castShadow=false
for(let x=-14;x<=14;x+=1.4)trimPanel(set,x,.953,-6.443,1.35,1.674)
for(let y of [1.934,8.489])box(set,edge,0,y,-6.45,34,.206,.42)
for(let x=-15;x<=15;x+=.598)box(set,'#1f514a',x,5.144,-6.682,.58,6.307,.106,.029).castShadow=false
for(let s of [-1,1]){
 windowScene(6.504*s)
 shelves(3.571*s,2.032)
 shelves(9.973*s,2.867)
 shelves(13.02*s,2.856)
 for(let x of [4.926,8.362]){
  const col=group(set,x*s,0,-5.766)
  cyl(col,wood('#965636'),0,4.21,0,.223,8.36,.268)
  for(let j of [.397,2.21,7.62,8.057])cyl(col,brass,0,j,0,.313,.078,.317)
  for(let j of [.108,8.213])box(col,oak,0,j,0,.789,.328,.782)
 }
}
box(set,wood('#5c302b'),0,4.849,-6.328,5.032,6.637,.52,.059)
box(set,'#1c534b',0,4.868,-6.073,4.734,6.321,.123,.056)
for(let s of [-1,1]){
 box(set,brass,2.276*s,4.97,-5.977,.046,5.718,.031)
 for(let j=0;j<3;j++)star(set,'#e0a545',s*(1.59+(j%2)*.285),5.393+j*.566,-5.891,.072+.051*(j%2),.114*j)
}
crest(set,0,5.848,-5.904,1.203)
// A draped cord of glowing grain-of-wheat bulbs.
function stringLights(x0,x1,y,z,dip,n){
 const cordAt=u=>[x0+(x1-x0)*u,y-dip*4*u*(1-u),z+.054*cos(u*pi)]
 cord(set,'#553225',.021,Array.from({length:n+1},(_,i)=>cordAt(i/n)))
 for(let j=0;j<n;j++){
  let [x,y,z]=cordAt((j+.5)/n)
  cyl(set,antique,x,y-.055,z,.042,.112)
  ball(set,lit(pick(['#ffecaa','#ffe39c','#fff5c9'])),x,y-.151,z,.064,.089,.064)
  lampGlow(set,x,y-.164,z+.05,.74,.55)
 }
}
for(let s of [-1,1]){
 stringLights(.015,s*4.91,8.35,-5.302,.881,9)
 stringLights(s*4.91,s*10.52,8.35,-5.312,1.617,10)
 stringLights(s*1.96,s*4.838,5.021,-5.137,.569,6)
}
// The judge's carved bench, leather chair, blotter and nameplate.
const bench=group(set,0,0,-3.928)
box(bench,inside,0,.19,0,7.36,.37,2.396,.074)
box(bench,edge,0,.402,0,6.9,.12,2.215)
box(bench,oak,0,1.297,0,5.817,2.147,1.293)
for(let x of [-1.921,0,1.921])trimPanel(bench,x,1.333,.637,1.75,1.529)
for(let s of [-1,1]){
 for(let x of [1,2.832]){
  cyl(bench,edge,x*s,1.306,.761,.09,1.76,.122)
  for(let y of [.603,2.013])cyl(bench,brass,x*s,y,.133,.075)
 }
 star(bench,brass,1.932*s,1.305,.822,.24,s*.103)
}
box(bench,maple,0,2.214,0,6.034,.111,1.529)
box(bench,inside,0,2.301,0,6.142,.09,1.679)
box(bench,edge,0,2.386,0,6.287,.144,1.774,.061)
box(bench,brass,0,2.293,.848,6.097,.025,.023,.006)
box(bench,brass,0,1.649,.849,1.806,.61,.087,.04)
label(bench,'Judge Owl',0,1.649,.897,1.71,.518,'#283c3e','#ffdd99','Fraunces',.478)
box(bench,'#185043',-.215,2.464,.025,2.143,.021,.995,.01)
box(bench,inside,-.293,3.007,-1.279,1.934,2.148,.282,.118)
box(bench,velvet,-.293,2.982,-1.107,1.782,2.007,.2,.094)
for(let d of [-1,1]){
 let x=-.293+d*.967
 cyl(bench,edge,x,2.885,-1.23,.084,2.385,.092)
 ball(bench,brass,x,4.154,-1.23,.122)
 stitches(bench,thread,.011,18,u=>[x-d*.161,2.18+u*1.624,-.99])
}
deskLamp(bench,-1.978,2.462,.026)
pile(bench,2.204,2.462,-.097,3,.948)
cup(bench,1.553,2.466,-.334)
page(bench,-1.108,2.472,.411,-.194)
W.block=cyl(S,wood('#4a241b'),.849,2.542,-3.458,1,1,1,32)
W.block.scale.set(.245,.107,.245)
cyl(bench,brass,.849,2.485,.47,.278,.034)
cyl(bench,wood('#57251c'),.849,2.509,.47,.266,.036)
for(let s of [-1,1]){
 const p=group(set,5.89*s,0,-.262)
 p.rotation.y=-s*.099
 box(p,inside,0,.532,0,3.551,1.02,.936)
 box(p,oak,0,.607,.412,3.507,.809,.294)
 box(p,edge,0,1.093,0,3.791,.167,1.245)
 box(p,brass,0,1.024,.617,3.625,.038,.035,.008)
 box(p,'#285345',0,1.186,0,3.412,.025,.975,.01)
 box(p,brass,0,.592,.592,2.069,.637,.111,.055)
 label(p,s<0?'Our team':'Other side',0,.592,.655,1.951,.548,s>0?'#90354a':'#21604c','#ffeecb','Fraunces',.489)
 for(let j of [-1,1])button(p,1.405*j,.59,.61,.086)
 pile(p,1.128*s,1.207,.01,2,.683)
 cup(p,-1.199*s,1.203,-.224);page(p,-.346*s,1.218,.13,s*.213)
 contact(set,5.89*s,.007,-.261,5.136,2.81,.834)
}
contact(set,0,.006,-3.873,9,.966,.49)
batch(set)
const glow=put(S,new T.PlaneGeometry(3.43,3.433),new T.MeshBasicMaterial({map:radial,color:'#ffd882',transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:.179}),0,.056,2.2)
glow.rotation.x=-pi/2;W.glow=glow
const DN=reduce?0:116,dp=new Float32Array(DN*3)
for(let i=0;i<DN;i++){dp[i*3]=(random()-.5)*16;dp[i*3+1]=random()*8;dp[i*3+2]=random()*10-3}
const dg=new T.BufferGeometry();dg.setAttribute('position',new T.BufferAttribute(dp,3))
W.dust=new T.Points(dg,new T.PointsMaterial({map:radial,color:'#ffe8b6',size:.035,transparent:true,opacity:.641,depthWrite:false}));S.add(W.dust);W.dp=dp;W.DN=DN
W.puffs=[]
W.puff=function(x,z){
 if(reduce)return
 const mat=new T.MeshBasicMaterial({color:'#ffd985',transparent:true,depthWrite:false}),g=group(S)
 for(let i=0;i<9;i++){
  const a=i/9*tau,m=new T.Mesh(cache('puff',()=>new T.OctahedronGeometry(.923)),mat)
  m.position.set(x+cos(a)*.32,.094,z+sin(a)*.32);m.scale.set(.044,.026,.045);m.userData={vx:cos(a)*1.6,vz:sin(a)*1.8};g.add(m)
 }
 W.puffs.push({g,mat,t:0})
}
W.twinkle=t=>{if(!reduce)for(let i=0;i<lights.length;i++)lights[i].material.opacity=lights[i].userData.glow*(.89+.122*sin(t*1.526+i*2.047))}
W.fontsRedraw=()=>texs.forEach(t=>t.redraw())

// Use actual camera depth for a shallow focus plane. An adaptive direct pass
// keeps the same camera angles on lower-powered classroom hardware.
W.render=()=>R.render(S,C)
W.lens={enabled:false,focus:null,power:1,soft:0}
const lens=W.lens
if(R.capabilities.isWebGL2&&R.extensions.has('EXT_color_buffer_float')){
  const plate=new T.WebGLRenderTarget(2,2,{type:T.HalfFloatType,minFilter:T.LinearFilter,magFilter:T.LinearFilter,depthBuffer:true,stencilBuffer:false})
  plate.depthTexture=new T.DepthTexture(2,2,T.UnsignedIntType)
  plate.samples=Math.min(4,R.capabilities.maxSamples)
  const post=new T.Scene(),eye=new T.OrthographicCamera(-1,1,1,-1,0,1)
  let u={imageA:{value:plate.texture},depthA:{value:plate.depthTexture},pixel:{value:new T.Vector2(1,1)},nf:{value:new T.Vector2(C.near,C.far)},focus:{value:10},power:{value:1},softness:{value:0}}
  const mat=new T.ShaderMaterial({
    uniforms:u,depthTest:false,depthWrite:false,
    vertexShader:'varying vec2 st; void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:`
      varying vec2 st;
      uniform sampler2D imageA,depthA;
      uniform vec2 pixel,nf;
      uniform float focus,power,softness;
      float depth(vec2 p){
        float z=texture2D(depthA,p).r;
        return nf.x*nf.y/(nf.y+z*(nf.x-nf.y));
      }
      void main(){
        vec3 col=texture2D(imageA,st).rgb;
        float d=depth(st);
        float behind=max(0.,d-focus-.8);
        float b=power*smoothstep(.0,4.8,behind)*clamp(.0058/pixel.y,1.3,7.);
        float a=0.;
        vec2 off=vec2(1.,0.);
        if(b>.36){
          vec3 accum=col;
          float total=1.;
          for(int j=1;j<=15;j++){
            float v=float(j)*.06666;
            off=mat2(-.73737,-.67549,.67549,-.73737)*off;
            vec2 p=st+pixel*b*sqrt(v)*off;
            vec3 c=texture2D(imageA,p).rgb;
            float amount=clamp(max(c.r,max(c.g,c.b)),.92,2.2);
            accum+=c*amount;total+=amount;
          }
          col=accum/total;
        }else{
          for(int j=0;j<6;j++){
            off=mat2(.5,-.866,.866,.5)*off;
            float z=d-depth(st+off*pixel*clamp(26./max(d,1.),2.,5.2));
            a+=smoothstep(.015,.094,z)*(1.-smoothstep(.114,.35,z));
          }
        }
        vec2 v=(st-.5)*vec2(1.6,1.65);
        float vignette=1.-.265*smoothstep(.21,1.31,dot(v,v));
        col*=vignette*(1.-a*.049)*(1.-.35*power*smoothstep(.2,5.,behind));
        col=col*vec3(1.006,1.,.98)+vec3(.006,.004,.007);
        gl_FragColor=vec4(col,1.);
        #include <tonemapping_fragment>
        #include <encodings_fragment>
      }
    `})
  post.add(new T.Mesh(new T.PlaneGeometry(2,2),mat))
  const size=new T.Vector2()
  lens.enabled=true
  W.render=function(){
    if(!lens.enabled){R.render(S,C);return}
    R.getDrawingBufferSize(size)
    if(plate.width!==size.x||plate.height!==size.y){
      plate.setSize(size.x,size.y);u.pixel.value.set(1/size.x,1/size.y)
    }
    u.focus.value=lens.focus||C.position.distanceTo(W.cam.l)
    u.power.value=lens.power
    R.setRenderTarget(plate);R.render(S,C)
    R.setRenderTarget(null);R.render(post,eye)
  }
  W.disposeLens=()=>{lens.enabled=false;plate.dispose();mat.dispose()}
}

}
