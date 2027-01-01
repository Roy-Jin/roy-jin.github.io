/*! Qyin Liquid Glass 3.0.1 | Copyright (c) 2026 Qyin24 | MIT */
(function(q){
  'use strict';
  const fragment=`precision highp float;
varying vec2 uvScreen;
uniform sampler2D scene,frosted;
uniform vec4 box,corners;
uniform float shine,amount,ambient,glint;
uniform vec2 stretch,light,atlasSize;
uniform float kind,power,pulse,pixel,bend,focus,finish,thickness,frost,coat,darkInk,clarity,smoothing;
const vec3 L=vec3(.2126,.7152,.0722);
float sq(float a){return a*a;}
float sat(float a){return clamp(a,0.,1.);}
float band(float x,float w){return exp(-sq(x/w));}
vec3 rich(vec3 rgb,float k){
 float y=dot(rgb,L);
 vec3 v=rgb-y;
 // Increase chroma without throwing away the dark detail in the photograph.
 float headroom=min(y/(.0001-min(0.,min(v.r,min(v.g,v.b)))),
                    (1.-y)/(.0001+max(0.,max(v.r,max(v.g,v.b)))));
 return y+v*min(k,max(1.,headroom));
}

// Only the reflected light goes through this curve.
vec3 temper(vec3 body,vec3 gleam,vec3 tint,float daylight,float pressure,float thin,float faint){
 float energy=max(0.,dot(gleam,L));
 float peak=mix(.563,.317,faint)+mix(.24,.187,faint)*daylight;
 peak+=pressure*mix(.16,.119,faint)*(1.-.48*daylight);
 float lobe=mix(mix(.395,.16,faint),1.,thin);
 float intensity=(1.-exp(-energy*mix(1.41,1.23,faint)))*peak*lobe;
 vec3 silver=tint+.13*(gleam-vec3(energy));
 return body+max(vec3(0.),1.-body)*intensity*silver;
}
vec4 lens(vec2 local){
 bool panel=kind>3.5,thumb=kind>2.5&&kind<3.5,button=kind<.5||thumb,base=kind>.5&&kind<1.5,tab=kind>1.5&&kind<2.5;
 float down=sat(power);
 // The material follows the exact resting silhouette after the button's transform.
 vec2 b=box.zw/stretch;
 vec2 u=local/box.zw;
 vec2 model=local/stretch;
 float r=min(b.x,b.y);
 // Rounded rectangle with independently normalized corners. This also handles
 // a radius extending beyond a quadrant, e.g. a single large top corner.
 vec2 q=model+b;
 vec2 gap=b-abs(model);
 float d=min(gap.x,gap.y);
 vec2 normal=gap.x<gap.y?vec2(sign(model.x),0.):vec2(0.,sign(model.y));
 float rad=-1.;
 vec2 delta=vec2(0.);
 if(q.x<corners.x&&q.y<corners.x){rad=corners.x;delta=q-vec2(rad);}
 else if(2.*b.x-q.x<corners.y&&q.y<corners.y){rad=corners.y;delta=q-vec2(2.*b.x-rad,rad);}
 else if(2.*b.x-q.x<corners.z&&2.*b.y-q.y<corners.z){rad=corners.z;delta=q-2.*b+vec2(rad);}
 else if(q.x<corners.w&&2.*b.y-q.y<corners.w){rad=corners.w;delta=q-vec2(rad,2.*b.y-rad);}
 if(rad>0.){
  float dist=length(delta);
  normal=delta;
  if(smoothing>0.){
   // Blend circular and fourth-order corner distances. Differentiate the
   // same field for the reflected light, including anisotropic press scale.
   vec2 v=delta/max(rad,.0001);
   float n4=sqrt(sqrt(dot(v*v,v*v)));
   normal=mix(delta/max(dist,.00001),v*v*v/max(n4*n4*n4,.00001),smoothing);
   dist=mix(dist,rad*n4,smoothing);
  }
  d=rad-dist;normal/=stretch;normal/=max(length(normal),.00001);
 }
 float aa=.62*pixel;
 if(d < -aa){
  return vec4(0.);
 }
 vec2 world=local+box.xy;
 // A spacious flat centre, then a rolled lip. Height controls the extent,
 // optical travel controls how much scenery is visible inside the lip.
 float height=min(.52*r,27.)*(1.+.20*down-.09*pulse);
 float travel=min(.86*r,49.)*(1.+.12*down-.08*pulse);
 if(panel){height=min(.38*r,15.);travel=min(.58*r,24.);}
 if(base){height=min(24.,r*.68);travel=23.;}
 if(tab){height=6.+6.*down;travel=4.+11.*down;}
 height=max(0.01,min(r,height*thickness*(1.-.36*clarity)));
 travel*=1.-.48*clarity;
 float t=sat(1.-max(0.,d)/height);
 float arc=t*(1.+(button?.68:.22)*(1.-t));
 float roll=1.-sqrt(max(0.,1.-arc*arc));
 float path=bend*travel*roll;
 vec2 ray=world-normal*path;
 if(thumb)ray=box.xy+(ray-box.xy)*vec2(1.-bend*down*.09,1.-bend*down*(.39-.16*u.x*u.x));
 vec2 uv=(ray)/atlasSize;
 // Blur before displacement. Even through a moving lens all samples
 // belong to the underlying photo, never to the button's transform.
 vec3 soft=texture2D(frosted,uv).rgb;
 vec3 clear=texture2D(scene,uv).rgb;
 vec3 c=mix(soft,clear,(.438+.13*down)*(1.-.44*t));
 if(thumb)c=mix(soft,clear,.78+.22*down);
 if(base||tab){
  vec2 off=vec2(4.3)/atlasSize;
  c=.28*soft+.18*(texture2D(frosted,uv+off).rgb+texture2D(frosted,uv-off).rgb+
    texture2D(frosted,uv+vec2(off.x,-off.y)).rgb+texture2D(frosted,uv+vec2(-off.x,off.y)).rgb);
  c=mix(c,soft,.20+(tab?.28*down:0.));
 }
 c=mix(clear,c,clamp(frost,0.,1.));
 if(amount>=0.){
  float mixIn=sat((.045+.955*amount)*frost);
  c=mix(clear,soft,mixIn);
  if(thumb)c=mix(c,clear,.45+.53*down);
 }
 // Preserve scene colours in the centre. Only the outer roll carries
 // the directional coating. Unknown materials retain their legacy blur.
 vec3 neutral=amount<0.?c:mix(clear,soft,sat(amount*frost)*(thumb?.55-.53*down:1.));
 neutral=mix(neutral,vec3(.5),min(1.,max(0.,coat-1.)*.22));
 c=rich(c,panel?1.11:button?1.40:1.29);
 // Neutral density rises on white clouds, surf and snow. Edge glints are added later.
 float bright=smoothstep(.29,.93,dot(c,L));
 c*=1.-ambient*bright*mix(button?.34:.38,.055,darkInk);
 vec2 sun=normalize(vec2(-.69,-.74)+light*.52);
 float cosine=dot(normal,sun);
 float alignment=abs(cosine);
 float head=max(cosine,0.),tail=max(-cosine,0.);
 float sheen=max(0.,dot(u,sun));
 float rim=band(d-.58,aa+.43);
 float sub=band(d-1.35,1.84);
 float nd=1.-t;
 float tilt=dot(normal,vec2(-sun.y,sun.x));
 float edgeWidth=.72+.22*tilt+.23*down-.07*pulse;
 float line1=band(d-1.35*edgeWidth,.48+.35*pixel);
 float line2=band(d-height*(.23+.048*tilt+.03*down),.65+.032*height);
 float meniscus=band(d-height*.21,height*.205);
 // Compress two nearby bands from this patch into the curved reflective edge.
 float scan=nd*2.25+.08*tilt+.05*pulse-.06*down;
 float glancing=band(.025+normal.y*(.484-scan*1.03)-.24*normal.x,.155);
 vec2 eye=box.xy+vec2(.96*local.x,0.);
 vec3 horizon=texture2D(frosted,(eye+vec2(0.,-22.+6.*normal.y))/atlasSize).rgb;
 vec3 lake=texture2D(frosted,(eye+vec2(0.,19.-5.*normal.y))/atlasSize).rgb;
 vec3 wall=mix(lake*.72,horizon,glancing);
 float haze=dot(c,L);
 vec2 spot=u-light;
 float touch=exp(-3.2*dot(spot,spot))*down*glint;
 float mirror=band(nd-.215,.13);
 float facet=pow(alignment,4.);
 vec3 reflection=texture2D(frosted,(eye+vec2(4.*normal.x,-15.*normal.y))/atlasSize).rgb;
 bool toned=finish>.5;
 float faint=step(1.5,finish);
 // Integrate colours on both sides of the bevel. A continuous curve and
 // prefiltered samples avoid a light/dark mode flip during a fast scroll.
 vec3 field=.34*soft+.22*horizon+.22*lake+.22*reflection;
 float day=mix(.45,smoothstep(.048,.82,dot(field,L)),ambient);
 vec3 tint=clamp(vec3(.944,.974,1.)+(field-dot(field,L))*.52*ambient,.74,1.115);
 float thin=max(band(d-.90,1.04+.45*aa),.56*line2);
 float lift=toned?mix(.64,.36,faint):1.;
 if(button){
  float large=smoothstep(34.,68.,r);
  // A narrow secondary reflection samples the environment opposite the light.
  vec2 envPoint=box.xy+vec2(.91*local.x,-1.4*local.y)-sun*(7.+r*.14);
  vec3 env=texture2D(frosted,(envPoint)/atlasSize).rgb;
  vec2 spectral=normal*bend*roll*(2.4+2.9*large)/atlasSize;
  vec3 through=vec3(texture2D(frosted,uv+spectral).r,soft.g,texture2D(frosted,uv-spectral).b);

  c+=(through-soft)*t*1.4;
  vec3 transparentBody=c;
  if(toned){
   c=mix(c,tint,mix(.032,.019,faint)+mix(.033,.015,faint)*sheen*sheen);
   c+=tint*(1.-day)*mix(.029,.020,faint);
  }else c=mix(c,vec3(.92,.96,1.),.032+.058*sheen*sheen);
  c=mix(transparentBody,c,coat);
  if(thumb)c=mix(c,tint,(.13-.09*down)*coat);
  c*=1.-.135*t*t-.075*band(nd-.32,.21);
  c=mix(c,env,.19*t*t*bend);
  c=mix(c,wall,(.465+.065*down)*meniscus*bend);
  // Fingertip light, with a soft shoulder to preserve the white symbols.
  c+=lift*(.046*down+.34*touch)*(1.-.72*smoothstep(.25,.93,haze));
  c*=1.-(.12-.09*darkInk)*exp(-dot(u,u)*2.8)*smoothstep(.38,.93,haze);
  vec3 material=c;
  float spark=pow(max(0.,dot(normal,normalize(vec2(-.82,-.49)+.38*light))),22.);
  float pool=pow(max(0.,dot(normal,normalize(vec2(.26,.96)-.4*light))),7.);
  c+=vec3(.92,.97,1.)*(.035+.27*head*head+.07*tail)*sub;
  c+=vec3(.65,.86,1.)*(.03+.22*pool)*band(nd-.235-.035*pulse,.073);
  c+=vec3(.93,.98,1.)*.55*spark*band(d-height*.17,1.27);
  c+=vec3(.62,.75,1.)*pool*(.17+.05*down)*band(nd-.51,.27);
  c+=rim*(.06+.81*facet);
  float entry=pow(head,5.);
  float exitLight=pow(tail,11.);
  c+=reflection*mirror*(.062+.068*(1.-alignment));
  c+=vec3(1.,.99,.95)*line1*(.64*entry+.12*exitLight);
  c+=vec3(.83,.91,1.)*line2*(.55*exitLight+.21*spark);
  c+=vec3(.86,.95,1.)*.125*sheen*sheen;
  c+=.14*band(nd-.47,.048)*spark;
  c+=vec3(1.,.92,.83)*band(d-1.35,1.08)*(.36*pow(tail,15.));
  c+=vec3(.82,.92,1.)*band(nd-.49,.20)*.19*pow(max(0.,dot(normal,normalize(vec2(-.92,-.34)+.25*light))),9.);
  if(toned){
   vec3 bounce=tint*pool*band(nd-.32,.13)*mix(.031,.016,faint)*(1.-day);
   c=temper(material+bounce,c-material,tint,day,down,thin,faint);
  }
  c=mix(material,c,shine);
 }
 if(base||tab){
  float proximity=band((world.x-focus)/max(1.,box.w*2.),1.22);
  c=mix(c,vec3(.055,.066,.127),(.19-.102*darkInk)*coat);
  if(toned){
   c+=tint*(mix(.048,.033,faint)+mix(.025,.014,faint)*sheen*sheen);
  }else c+=vec3(.88,.93,1.)*(.044+.066*sheen*sheen);
  c+=reflection*(base?.11:.13)*(t*t+.37*mirror);
  c=mix(c,wall,bend*meniscus*(base?.175:.18+.18*down));
  vec3 dockBody=c;
  if(!toned)c+=line1*facet*.19;
  if(base){
   c+=lift*power*proximity*.24;
   c*=1.-.14*t;
   dockBody=c;
   if(toned)c+=line1*facet*.19;
   c+=vec3(.88,.92,1.)*(rim*(.045+.59*alignment*alignment)+sub*(.04+.065*alignment));
   c+=vec3(.6,.78,1.)*band(nd-.16,.165)*.16*tail;
   if(toned)c=temper(dockBody,c-dockBody,tint,day,down,thin,faint);

  }else{
   // Foreground components draw their original text and glyphs independently.
   if(toned)c=mix(c,tint,mix( .142,.102,faint)*coat-.067*down*coat);
   else c=mix(c,vec3(.85,.92,1.),(.14-.11*down)*coat);
   // Move the soft edge highlight with the fingertip. Leave the central reading area alone.
   float drift=glint*down*light.x;
   float glimmer=band(u.y+.40+(.23-.085*drift)*u.x,.47);
   c+=lift*horizon*(.046+.09*down)*glimmer;
   c+=lift*vec3(.82,.91,1.)*(.035*glimmer+down*(.036+.245*exp(-3.7*dot(spot,spot))));
   dockBody=c;
   if(toned)c+=line1*facet*.19;
   c+=vec3(.68,.88,1.)*line2*(.055+.27*tail*down);
   c+=tint*sub*.062*max(0.,normal.x*drift);
   c*=1.-(.16+.24*down)*band(d-2.,3.+2.*down);
   c+=vec3(.91,.96,1.)*(rim*(.035+alignment*alignment*(.61+.27*down))+
      sub*(.05+(.08+.1*down)*head));
   c+=vec3(.65,.83,1.)*band(d-4.1,2.4)*(.19+.15*down)*tail;
   if(toned){
    dockBody*=1.-(.16+.24*down)*band(d-2.,3.+2.*down);
    c=temper(dockBody,c-dockBody,tint,day,down,thin,faint);
   }
  }
  c=mix(dockBody,c,shine);
 }
 if(panel){
  float veil=(.08+.135*max(amount,0.))*coat;
  vec3 tone=mix(vec3(.028,.065,.13),vec3(.974,.985,1.),darkInk);
  c=mix(c,tone,sat(veil+ambient*mix(.26*bright,.44*(1.-bright),darkInk)*coat));
  c=mix(c,wall,bend*meniscus*.17);
  c*=1.-.13*t*t;
  float edge=rim*(.15+.76*facet)+line1*(.12+.28*head)+.075*line2;
  vec3 gleam=edge*tint+.052*sub+.12*meniscus*tail;
  vec3 effect=toned?temper(c,gleam,tint,day,down,thin,faint):c+gleam;
  c=mix(c,effect,shine);
 }
 if(clarity>0.){
  float edge=max(smoothstep(.08,.94,t),1.-smoothstep(.3,2.6,d));
  c=mix(c,neutral,clarity*(1.-edge*.82));
 }
 c*=1.-darkInk*day*(.105*rim+.058*sub); float alpha=smoothstep(-aa,aa,d);
 return vec4(clamp(c,0.,1.)*alpha,alpha);
}
void main(){
 gl_FragColor=lens((uvScreen-.5)*box.zw*2.);
}`;
  const vertex=`attribute vec2 pos;varying vec2 uvScreen;
  void main(){uvScreen=.5+pos*vec2(.5,-.5);gl_Position=vec4(pos,0.,1.);}`;
  // A single context services visible patches. No DOM screenshot or full-screen texture.
  let gpu,failed=false,warm=null;
  // Only interaction-only glass with a background needs an idle start.
  // No sampling, screen copy, repaint loop or frame submission.
  function prepare(){
    if(gpu||failed||warm!==null||!window.requestIdleCallback||document.hidden)return;
    warm=requestIdleCallback(()=>{
      warm=null;
      if(!gpu&&!failed&&!document.hidden)try{gpu=start()}catch{failed=true}
    })
  }
  function start(){
    const canvas=document.createElement('canvas');
    const gl=canvas.getContext('webgl',{alpha:true,premultipliedAlpha:true,antialias:false,depth:false,stencil:false});
    if(!gl)throw Error('WebGL unavailable');
    const program=gl.createProgram();
    for(const [type,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
      const sh=gl.createShader(type);gl.shaderSource(sh,source);gl.compileShader(sh);
      if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));
      gl.attachShader(program,sh);gl.deleteShader(sh);
    }
    gl.bindAttribLocation(program,0,'pos');gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    const buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
    gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);gl.enableVertexAttribArray(0);
    const U={};
    for(const k of ['box','corners','amount','ambient','glint','shine','stretch','light','atlasSize','kind','power','pulse','pixel','bend','focus','finish','thickness','frost','coat','darkInk','clarity','smoothing','scene','frosted'])
      U[k]=gl.getUniformLocation(program,k);
    const textures=['scene','frosted'].map((key,i)=>{
      const t=gl.createTexture();gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,t);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
      for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);
      gl.uniform1i(U[key],i);return t;
    });
    canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();q.refresh()});
    canvas.addEventListener('webglcontextrestored',()=>{
      if(gpu?.canvas===canvas){gpu=null;failed=false;q.refresh()}
    });
    return {gl,U,canvas,close(){
      for(const t of textures)gl.deleteTexture(t);
      gl.deleteBuffer(buf);gl.deleteProgram(program);
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    }};
  }
  let patch=document.createElement('canvas'), blur=document.createElement('canvas');
  const warned=new WeakSet(),denied=new WeakSet();
  function resize(canvas,w,h){
    // Shrink first so a change of orientation never allocates the two long edges together.
    if(canvas.height>h)canvas.height=h;
    if(canvas.width!==w)canvas.width=w;
    if(canvas.height!==h)canvas.height=h;
  }
  // Pack adjacent output rectangles into a bounded scratch surface. Reading it
  // only after several draws avoids a GPU/2D handoff for each individual lens.
  const border=32,limit=2097152;
  let sheet=null;
  function flush(){
    if(!sheet?.copies.length)return;
    const {canvas,gl}=gpu;
    for(const [out,x,y,w,h,present] of sheet.copies){
      try{
        if(gl.isContextLost()){present(false);continue}
        resize(out,w,h);
        const display=out.getContext('2d');
        display.globalCompositeOperation='copy';
        display.drawImage(canvas,x,canvas.height-h-y,w,h,0,0,w,h);
        present(true);
      }catch{present(false)}
    }
    sheet.copies.length=sheet.x=sheet.y=sheet.row=0;
  }
  function place(canvas,w,h){
    const side=sheet&&w<=1024&&h<=1024?1024:0;
    let width=Math.max(w,side,canvas.width),height=Math.max(h,side,canvas.height);
    if(width*height>limit){width=w;height=h}
    if(canvas.width!==width||canvas.height!==height){
      flush();
      resize(canvas,width,height);
    }
    if(!sheet)return;
    if(sheet.x+w>width){sheet.x=0;sheet.y+=sheet.row;sheet.row=0}
    if(sheet.y+h>height)flush();
  }
  // A tile lives for this one frame only. A new source, blur radius, scale,
  // overlay or clear colour always requires a fresh sample.
  function batch(list){
    if(list.length<3){
      for(const d of list)d.present(q.optics.draw(d.surface,d.rect,d.g));
      return;
    }
    // Bring interleaved independent buttons together. Each lens has its own
    // output canvas. Drawing order within this queue does not change DOM stacking.
    // Group *all* sample settings, even when two galleries are interleaved.
    // Move the whole active group forward, keeping its shared tile intact.
    const groups=new Map(),buckets=[];
    for(const d of list){
      const c=d.g.cfg;
      let sources=groups.get(c.backdrop);
      if(!sources)groups.set(c.backdrop,sources=new Map());
      const key=[c.material,c.frost,c.quality,c.backgroundColor].join('|');
      let bucket=sources.get(key);
      if(!bucket){bucket={active:false,rows:[]};sources.set(key,bucket);buckets.push(bucket)}
      if(d.g.a>.08)bucket.active=true;
      bucket.rows.push(d)
    }
    let cursor=0;
    for(const active of [true,false])for(const bucket of buckets)
      if(bucket.active===active)for(const row of bucket.rows)list[cursor++]=row;
    sheet={x:0,y:0,row:0,copies:[]};
    try{
      for(let i=0;i<list.length;){
        const first=list[i],{cfg}=first.g,b=first.rect;
        let end=i+1;
        const rect={left:b.left-border,top:b.top-border,width:b.width+2*border,height:b.height+2*border};
        if(b.width>0&&b.height>0&&rect.width<=512&&rect.height<=1216){
          while(end<list.length){
            const next=list[end],c=next.g.cfg,r=next.rect;
            if(c.backdrop!==cfg.backdrop||c.material!==cfg.material||c.frost!==cfg.frost||
                c.quality!==cfg.quality||c.backgroundColor!==cfg.backgroundColor)break;
            const x=Math.min(rect.left,r.left-border),y=Math.min(rect.top,r.top-border);
            const width=Math.max(rect.left+rect.width,r.right+border)-x;
            const height=Math.max(rect.top+rect.height,r.bottom+border)-y;
            if(width>512||height>1216)break;
            Object.assign(rect,{left:x,top:y,width,height});
            end++;
          }
        }
        // Keep the allocation stable as a row enters or leaves a scrolling column.
        if(end-i>1){
          rect.width=Math.ceil(rect.width/64)*64;
          rect.height=rect.height>600?1216:Math.ceil(rect.height/128)*128;
        }
        const tile=end-i>1?{rect,ready:false}:null;
        while(i<end){
          const d=list[i++];
          if(!q.optics.draw(d.surface,d.rect,d.g,tile,d.present))d.present(false);
        }
      }
    }finally{
      try{flush()}finally{sheet=null}
    }
  }
  function draw(out,rect,g,tile,present){
    if(!rect.width||!rect.height||rect.width>4096||rect.height>4096||failed)return false;
    if(!gpu)try{gpu=start()}catch(err){
      failed=true;console.warn('Qyin glass: using layered appearance.',err.message);return false;
    }
    const {gl,U,canvas}=gpu;
    if(gl.isContextLost())return false;
    const {cfg,kind,a}=g;
    const d=Math.min(devicePixelRatio||1,cfg.quality==='standard'?1.25:3,Math.sqrt(limit/(rect.width*rect.height)),4096/Math.max(rect.width,rect.height));
    const w=rect.width,h=rect.height;
    const bounds=tile?.rect||{left:rect.left-border,top:rect.top-border,width:w+2*border,height:h+2*border};
    const W=Math.ceil(w*d),H=Math.min(Math.ceil(h*d),Math.floor(limit/W)),rate=Math.min(d,cfg.quality==='standard'?1:1.4);
    const bg=cfg.backdrop,amount=cfg.material??-1;
    if(denied.has(bg))return false;
    const radius=amount<0?1.7*cfg.frost:(.8+15*amount)*cfg.frost;
    const scale=Math.min(rate,.8,1.7/Math.max(1,radius));
    // Register the prefilter with the viewport, independent of batch membership.
    const step=Math.max(1,Math.round(rate/scale)),pitch=step/rate;
    const left=Math.floor(bounds.left/pitch)*pitch,top=Math.floor(bounds.top/pitch)*pitch;
    const bw=Math.ceil((bounds.width+pitch)/pitch),bh=Math.ceil((bounds.height+pitch)/pitch);
    const tw=bw*pitch,th=bh*pitch;
    const r={left,top,width:tw,height:th};
    if(tw*th*rate*rate>3276800)return false;
    try{
      if(!tile?.ready){
        resize(patch,bw*step,bh*step);
        const c=patch.getContext('2d',{alpha:false});
        c.save();
        try{
          c.setTransform(patch.width/tw,0,0,patch.height/th,0,0);
          c.fillStyle=cfg.backgroundColor||'#17222c';c.fillRect(0,0,tw,th);
          c.translate(-r.left,-r.top);
          if(typeof bg==='function'){c.save();try{if(bg(c,r)===false)return false}finally{c.restore()}}
          else{
            const b=bg.getBoundingClientRect();
            if(!b.width||!b.height||bg.complete===false)return false;
            // Respect centred cover/contain for a borderless photo or video.
            // Arbitrary transforms and layered backgrounds need a host painter.
            if(bg.tagName==='VIDEO'||bg.tagName==='IMG'){
              const css=getComputedStyle(bg),fit=css.objectFit;
              const iw=bg.videoWidth||bg.naturalWidth,ih=bg.videoHeight||bg.naturalHeight;
              if(!iw||!ih)return false;
              if(fit==='cover'||fit==='contain'){
                const scale=(fit==='cover'?Math.max:Math.min)(b.width/iw,b.height/ih);
                const [px,py]=css.objectPosition.split(' ');
                const offset=(token,space)=>token?.endsWith('%')?parseFloat(token)*space/100:
                  token?.endsWith('px')?parseFloat(token):space/2;
                c.beginPath();c.rect(b.left,b.top,b.width,b.height);c.clip();
                c.drawImage(bg,b.left+offset(px,b.width-iw*scale),b.top+offset(py,b.height-ih*scale),iw*scale,ih*scale);
              }else c.drawImage(bg,b.left,b.top,b.width,b.height);
            }else c.drawImage(bg,b.left,b.top,b.width,b.height);
          }
          g.overlay?.(c,rect);
        }finally{c.restore()}
        // Downsample into a small filtered texture before displacing the ray.
        resize(blur,bw,bh);
        const f=blur.getContext('2d',{alpha:false});
        f.globalCompositeOperation='copy';
        f.filter=radius>0?'blur('+Math.max(.4,radius/pitch)+'px)':'none';
        f.drawImage(patch,0,0,blur.width,blur.height);
        for(const [i,src] of [patch,blur].entries()){
          gl.activeTexture(gl.TEXTURE0+i);
          gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,src);
        }
        if(tile)tile.ready=true;
      }
      cfg.sampleLabel?.(patch,(rect.left-r.left)*rate,(rect.top-r.top)*rate,w*rate,h*rate);
      place(canvas,W,H);
      if(gl.drawingBufferWidth<canvas.width||gl.drawingBufferHeight<canvas.height)return false;
      gl.viewport(sheet?.x||0,sheet?.y||0,W,H);
      const centerX=rect.left-r.left+w/2;
      gl.uniform4f(U.box,centerX,rect.top-r.top+h/2,w/2,h/2);
      const scaleX=w/(g.w*g.sx),scaleY=h/(g.h*g.sy);
      const rr=Math.min(w/g.sx,h/g.sy)/2;
      gl.uniform4f(U.corners,...(g.radii?g.radii.map(n=>n*Math.min(scaleX,scaleY)):[rr,rr,rr,rr]));
      gl.uniform1f(U.shine,cfg.shine);gl.uniform1f(U.amount,amount);
      gl.uniform1f(U.ambient,cfg.ambient?1:0);gl.uniform1f(U.glint,cfg.glint&&!cfg.reduced?1:0);
      gl.uniform2f(U.atlasSize,tw,th);gl.uniform2f(U.stretch,g.sx,g.sy);gl.uniform2f(U.light,g.lx,g.ly);
      gl.uniform1f(U.power,a);gl.uniform1f(U.pixel,1/d);gl.uniform1f(U.pulse,g.pulse);
      gl.uniform1f(U.focus,centerX);gl.uniform1f(U.bend,cfg.refraction);
      gl.uniform1f(U.kind,({base:1,pill:2,thumb:3,panel:4})[kind]||0);
      gl.uniform1f(U.finish,({crystal:0,soft:1,subtle:2})[cfg.reflection]??1);
      gl.uniform1f(U.thickness,cfg.thickness);gl.uniform1f(U.frost,cfg.frost);gl.uniform1f(U.coat,cfg.opacity);
      gl.uniform1f(U.clarity,cfg.clarity);gl.uniform1f(U.smoothing,cfg.smoothing);
      gl.uniform1f(U.darkInk,cfg.darkInk?1:0);
      gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
      if(sheet){
        sheet.copies.push([out,sheet.x,sheet.y,W,H,present]);
        sheet.x+=W;sheet.row=Math.max(sheet.row,H);
        return true;
      }
      resize(out,W,H);
      const display=out.getContext('2d');
      display.globalCompositeOperation='copy';
      display.drawImage(canvas,0,canvas.height-H,W,H,0,0,W,H);
      return !gl.isContextLost();
    } catch(err){
      // Cross-origin resources can taint a canvas. Do not contaminate the next lens.
      // Don't attempt another upload on every video frame after a denied read.
      // The next media load or a fresh subscription clears this source only.
      if(err.name==='SecurityError'&&!g.overlay&&(bg?.tagName==='VIDEO'||bg?.tagName==='IMG'))denied.add(bg);
      patch.width=1;blur.width=1;
      if(!warned.has(out)){warned.add(out);console.warn('Qyin glass: unavailable background.',err.message)}
      return false;
    }
  }
  // Draw a complex, registered backdrop once per revision. The host only
  // supplies its background layer. Device pixels and lifetime are bounded.
  q.sharedBackdrop=(host,paint)=>{
    const canvas=document.createElement('canvas');
    let dirty=true,disposed=false,box,frame=-1;
    function source(ctx){
      if(disposed)return false;
      if(frame!==q.frameId||dirty){
        frame=q.frameId;
        const rect=host.getBoundingClientRect();
        if(!rect.width||!rect.height){dirty=true;return false}
        const {left,top,width:w,height:h}=rect;
        if(dirty||!box||box.width!==w||box.height!==h){
          const ratio=Math.min(devicePixelRatio||1,2,Math.sqrt(2097152/(w*h)),4096/Math.max(w,h));
          resize(canvas,Math.ceil(w*ratio),Math.ceil(h*ratio));
          const layer=canvas.getContext('2d');
          layer.save();
          try{
            layer.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);
            layer.clearRect(0,0,w,h);
            if(paint(layer,w,h)===false){dirty=true;return false}
            dirty=false;
          }catch(e){dirty=true;throw e}
          finally{layer.restore()}
        }
        box={left,top,width:w,height:h};
      }
      ctx.drawImage(canvas,box.left,box.top,box.width,box.height);
    }
    const cache=q.registerBackdrop(source);
    source.invalidate=()=>{if(!disposed){dirty=true;cache.publish()}};
    source.dispose=()=>{disposed=true;cache.dispose();canvas.width=canvas.height=1};
    return source;
  };
  q.optics={draw,batch,prepare,denied,get unavailable(){return failed},dispose(){if(warm!==null){cancelIdleCallback(warm);warm=null}const old=gpu;gpu=null;old?.close();failed=false;patch.width=blur.width=1},
    get canvas(){return gpu?.canvas}};
  q.refresh();
})(window.QyinGlass);
