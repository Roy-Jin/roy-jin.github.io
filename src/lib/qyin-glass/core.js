/*! Qyin Liquid Glass 3.0.1 | Copyright (c) 2026 Qyin24 | MIT */
(function(global) {
  'use strict';
  if (global.QyinGlass?.version === '3.0.1') return;
  const all = new Set(), byNode = new WeakMap();
  const media = s => global.matchMedia(s);
  const reduce = media('(prefers-reduced-motion: reduce)'), night = media('(prefers-color-scheme: dark)');
  const clamp = (v,a=0,b=1) => Math.min(b,Math.max(a,v));
  const node = x => typeof x==='string' ? document.querySelector(x) : x;
  const off = el => !!el.closest('[inert],[aria-disabled="true"]') || el.matches(':disabled');
  const defaults = {tabMode:'smooth',tabIconScale:1.18,tabTextScale:1.08,tabMask:true,tabAccent:true,contentMotion:'auto', reflection:'soft', appearance:'persistent', quality:'auto', theme:'auto',
    shine:1,ambient:true,glint:true,nesting:"blend",damping:1,thickness:1, refraction:1, frost:1, opacity:1, elasticity:1, follow:1, stretch:1, release:1};
  const localSource=Symbol('local backdrop');
  let settings = {};
  function resolve(type, options) {
    const cfg={...defaults,material:type==="surface"?.82:null}, layers=[settings,settings.components?.[type],options].filter(Boolean);
    const theme=options.theme || settings.components?.[type]?.theme || settings.theme || 'auto';
    const dark=theme==='auto'?night.matches:theme==='dark';
    // An undefined override resumes inheritance, including the active theme.
    for(const layer of layers) {
      for(const src of [layer,layer[dark?'dark':'light']]) {
        if(src)for(const key of Object.keys(src))
          if(key!=='__proto__' && src[key]!==undefined){
            cfg[key]=src[key];
            if(key==='backdrop'&&layer!==settings)cfg[localSource]=true;
          }
      }
    }
    for (const k of ['shine','thickness','refraction','frost','opacity','elasticity','follow','stretch','release'])
      cfg[k]=Number.isFinite(+cfg[k]) ? clamp(+cfg[k],k==='release'||k==='follow'?.35:0,2) : 1;
    for(const key of ['clarity','smoothing'])cfg[key]=Number.isFinite(cfg[key])?clamp(cfg[key]):0;
    if(type==='tabs'){
      cfg.tabIconScale=Number.isFinite(cfg.tabIconScale)?clamp(cfg.tabIconScale,1,1.2):1.18;
      cfg.tabTextScale=Number.isFinite(cfg.tabTextScale)?clamp(cfg.tabTextScale,1,1.15):1.08;
    }
    if(cfg.material!=null)cfg.material=Number.isFinite(cfg.material)?clamp(cfg.material):null;
    cfg.damping=Number.isFinite(cfg.damping)?clamp(cfg.damping,.65,1.5):1;
    cfg.reduced=reduce.matches || !!cfg.reduceMotion;
    return cfg;
  }

  class Spring {
    constructor(x=0,k=28,z=.78){this.reset(x);this.tune(k,z)}
    reset(x){this.x=this.t=x;this.v=0}
    tune(k,z){this.k=k;this.z=z}
    step(dt,damping=1){
      this.v+=dt*((this.t-this.x)*this.k*this.k-2*this.k*this.z*damping*this.v);
      this.x+=this.v*dt;
    }
    settle(){
      if(Math.abs(this.t-this.x)+Math.abs(this.v)*.02<.00065){this.reset(this.t);return false}
      return true;
    }
  }
  class Press {
    constructor(make) {
      this.p=make();this.x=make(0,37);this.y=make(0,37);this.wave=make(0,32,.325);
    }
    touch(reduced) {
      this.wait=false;this.p.tune(28,.78);this.p.t=1;
      if(!reduced)this.wave.v=clamp(this.wave.v+46,23,48);
    }
    move(dx,dy,width,cfg){
      for(const [a,d] of [[this.x,dx],[this.y,dy]]){
        a.tune(37*cfg.follow,.78);
        a.t=cfg.reduced?0:.19*Math.tanh(2.4*d/Math.max(1,width));
      }
    }
    lift(tap,cfg){
      this.wait=tap&&!cfg.reduced;
      if(!this.wait){this.p.tune(28/cfg.release,.78);this.p.t=0}
      this.x.t=this.y.t=0;
    }
    step(cfg){
      if(this.wait&&(this.p.x>=.71||cfg.reduced)){
        this.wait=false;this.p.t=0;this.p.tune(20/cfg.release,.59);
        this.wave.v=Math.max(-41,this.wave.v-19);
      }
    }
    geometry(cfg,play=false){
      const a=cfg.reduced?0:this.p.x,x=this.x.x,y=this.y.x;
      const pulse=cfg.reduced?0:clamp(this.wave.x,-.95,.99)*(1-clamp(Math.hypot(x,y)*8));
      const e=(play?.063:.078)*pulse*cfg.elasticity;
      return {a,x,y,pulse,sx:1+.105*a+(.44*Math.abs(x)-.16*Math.abs(y))*cfg.stretch+e,
        sy:1+.105*a+(.44*Math.abs(y)-.16*Math.abs(x))*cfg.stretch-e,mark:1+.058*a-.013*pulse};
    }
  }

  // A quiet screen never starts a timer. Use sustained frame pressure, not a
  // single dropped frame. The host can supply its actual display rate.
  class Quality {
    constructor(){this.reset()}
    reset(){this.level=(global.navigator?.deviceMemory<=2||global.navigator?.hardwareConcurrency<=2)?1:0;this.bad=this.good=this.cooldown=0;this.period=1000/60;this.samples=[];this.probe=this.retry=0}
    get tier(){return ['high','standard','light'][this.level]}
    rest(){
      if(!this.level)return false;
      this.level--;this.bad=this.good=this.cooldown=this.probe=this.retry=0;
      return true;
    }
    sample(ms,hz,recover=true){
      if(!Number.isFinite(ms)||ms<4||ms>300){this.bad=this.good=0;return false}
      if(hz>=24&&hz<=240)this.period=1000/hz;
      else if(ms>=4){
        this.samples.push(ms);
        if(this.samples.length===16){
          const fast=this.samples.sort((a,b)=>a-b)[4];
          if(fast<this.period*.91)this.period=Math.max(1000/240,fast);
          this.samples.length=0;
        }
      }
      const slow=ms>1.43*this.period;
      this.bad=slow?this.bad+1:Math.max(0,this.bad-2);
      this.good=slow||!recover?0:this.good+1;
      if(this.probe)this.probe--;
      if(this.cooldown>0){this.cooldown--;return false}
      const step=this.bad>=10 && this.level<2?1:this.good>=180+this.retry&&this.level>0?-1:0;
      if(!step)return false;
      // A failed promotion on a continuous workload needs a longer stable window.
      this.retry=step>0&&this.probe?Math.min(2700,720+2*this.retry):0;
      this.probe=step<0?120:0;
      this.level+=step;this.bad=this.good=0;this.cooldown=step<0?48:24;
      return true;
    }
  }
  const auto=new Quality();
  let frameId=0,queue=null;
  function radius(el,cfg,kind,w,h){
    let radii=cfg.radius;
    if(radii==null){
      if(kind!=='panel'&&kind!=='button')return null;
      const cs=getComputedStyle(el);
      radii=['TopLeft','TopRight','BottomRight','BottomLeft'].map(c=>{
        const s=cs['border'+c+'Radius'];
        return parseFloat(s)*(s.includes('%')?Math.min(w,h)*.01:1)||0;
      });
      if(kind==='button'&&radii.every(n=>n===0))return null;
    }
    const r=Array.isArray(radii)?radii:[radii,radii,radii,radii];
    if(r.length!==4||r.some(n=>!Number.isFinite(n)))return null;
    const a=r.map(n=>Math.max(0,n));
    const scale=Math.min(1,w/(a[0]+a[1]||1),w/(a[3]+a[2]||1),h/(a[0]+a[3]||1),h/(a[1]+a[2]||1));
    return a.map(v=>v*scale);
  }
  // Radial contour of the same field as the shader.
  function contour(w,h,radii,s){
    const points=[];
    for(let i=0;i<4;i++){
      const r=radii[i],x=i===0||i===3?r:w-r,y=i<2?r:h-r;
      for(let j=0;j<=20;j++){
        const a=Math.PI*(1+i/2+j/40),dx=Math.cos(a),dy=Math.sin(a);
        const length=r/(1-s+s*Math.sqrt(Math.sqrt(dx**4+dy**4)));
        points.push((x+dx*length).toFixed(2)+'px '+(y+dy*length).toFixed(2)+'px');
      }
    }
    return 'polygon('+points.join(',')+')';
  }
  // Sample only the marked label, before refraction. Never read the output GPU surface.
  function labelGuard(el,wake){
    const shield=document.createElement('span'),tiny=document.createElement('canvas');
    tiny.width=5;tiny.height=3;shield.className='qg-read';el.append(shield);
    const reader=tiny.getContext('2d',{willReadFrequently:true});
    let last=-Infinity,guard=0,timer;
    return {remove:()=>{clearTimeout(timer);shield.remove()},update(cfg){
      const [l,t,r,b]=cfg.readZone;
      shield.style.inset=[t,1-r,1-b,l].map(x=>x*100+'%').join(' ');
      function set(alpha){
        shield.style.setProperty('--qg-under','rgb('+(cfg.darkInk?'255 255 255':'0 0 0')+' / '+alpha+')');
      }
      cfg.sampleLabel=(src,x,y,sw,sh)=>{
        const now=performance.now();
        if(now-last>=150){
          clearTimeout(timer);timer=null;last=now;
          reader.drawImage(src,x+l*sw,y+t*sh,(r-l)*sw,(b-t)*sh,0,0,5,3);
          const data=reader.getImageData(0,0,5,3).data;
          let lo=1,hi=0;
          for(let i=0;i<data.length;i+=4){
            const lum=(.213*data[i]+.715*data[i+1]+.072*data[i+2])/255;
            lo=Math.min(lo,lum);hi=Math.max(hi,lum);
          }
          const risk=(cfg.darkInk?1-lo:hi)+.22*(hi-lo);
          const next=clamp((risk-.33)*1.12,.08,.68);
          if(Math.abs(guard-next)>.045)guard=next;
        }else if(!timer){
          timer=setTimeout(()=>{timer=null;wake()},Math.ceil(155-now+last));
        }
        set(guard);
      };
      return ()=>{last=-Infinity;set(.62)};
    }};
  }
  function parentSurface(el){
    return byNode.get(el.parentElement?.closest('.qg-surface'));
  }

  function refreshChildren(el){
    for(const child of all)if(child.el!==el&&el.contains(child.el))child.refresh();
  }

  // Only running instances schedule frames. Idle lenses redraw on explicit background changes.
  let scrollFrame=-10,restTimer=0,restPending=false;
  function scheduleRest(){
    if(!restPending||!all.size||document.hidden)return;
    clearTimeout(restTimer);
    // The still image may regain detail in two single draws. Never poll an idle page.
    restTimer=setTimeout(()=>{
      restTimer=0;
      if(ticks.size||activeFrame!==null||!all.size||document.hidden)return;
      if(auto.rest()){restPending=auto.level>0;redraw()}
    },560);
  }
  const redraw=event=>{
    if(event?.type==='scroll')scrollFrame=frameId;
    for(const entry of all){
      if(event?.type==='scroll')entry.scrollOwner?.(event.target);
      if(event?.type==='scroll'&&entry.type==='tabs')entry.reposition();
      else entry.refresh()
    }
  };
  // Use one frame timestamp for neighboring controls, including re-grabs during release.
  const ticks=new Set();
  let raf=0,previous=null,activeFrame=null,attached=false;
  function request(fn){
    ticks.add(fn);
    if(!raf)raf=requestAnimationFrame(run);
  }
  function run(time){
    raf=0;
    // Scroll/resize can request one new draw each display frame without a running spring.
    // Wait for scrolling, drags and springs to stop before restoring static detail.
    if(!ticks.size){activeFrame=null;scheduleRest();return}
    frameId++;
    let adaptive=false;
    for(const tick of ticks)if(tick.adaptive()){adaptive=true;break}
    if(adaptive&&activeFrame!==null && auto.sample(time-activeFrame,settings.refreshRate,frameId-scrollFrame>3)){
      restPending=auto.level>0;
      redraw();
    }
    activeFrame=adaptive?time:null;
    const dt=previous===null?.01:clamp((time-previous)*.001,0,.04);
    previous=time;
    const batch=Array.from(ticks);ticks.clear();
    // Delay simple image lenses until all their screen bounds are known. Custom painters
    // still run in place and never share a texture with a different host.
    queue=batch.length>=4&&q.optics?.batch?[]:null;
    try{for(const tick of batch)tick(dt)}
    finally{
      const list=queue;queue=null;
      if(list?.length)q.optics?.batch(list);
    }
    if(!ticks.size){
      previous=null;
      if(all.size&&!raf)raf=requestAnimationFrame(run);
    }
  }
  let signal,mediaSize;
  function watch(enabled) {
    if(enabled===attached)return;
    attached=enabled;
    // Some embedded engines update CSS without firing a MediaQueryList change.
    // A single hidden size signal tracks both media queries without idle polling.
    if(enabled && global.ResizeObserver && document.body){
      signal=document.createElement('span');
      signal.className='qg-media-signal';
      signal.setAttribute('aria-hidden','true');
      document.body.append(signal);
      let dark=night.matches,quiet=reduce.matches;
      mediaSize=new ResizeObserver(()=>{
        if(dark===night.matches && quiet===reduce.matches)return;
        dark=night.matches;quiet=reduce.matches;redraw();
      });
      mediaSize.observe(signal);
    }else if(!enabled){
      mediaSize?.disconnect();signal?.remove();mediaSize=signal=null;
    }
    for(const [target,type] of [[global,'resize'],[global,'pageshow'],[document,'visibilitychange'],[document,'scroll'],[night,'change'],[reduce,'change']])
      target[enabled?'addEventListener':'removeEventListener'](type,redraw,true);
  }
  // A source owns at most one frame callback. Only its visible consumers wake.
  // The producer publishes a completed scene, never a copy of the composed UI.
  const feeds=new WeakMap();
  function feed(source,type,limit=0){
    const clients=new Set();
    let time=-Infinity,state=limit?'missing':'ready',timer,revision=0,stopped=false;
    const wake=()=>{if(!q.optics?.unavailable)for(const m of clients)m.wake()};
    function check(){
      timer=undefined;
      if(state!=='live'||!clients.size)return;
      const left=limit-(performance.now()-time);
      if(left>0)timer=setTimeout(check,Math.ceil(left));
      else{state='late';wake()}
    }
    const record={
      source,type,clients,
      get state(){return state==='live'&&performance.now()-time>=limit?'late':state},
      get revision(){return revision},
      get age(){return Number.isFinite(time)?Math.max(0,performance.now()-time):null},
      get ready(){return ['ready','live','paused'].includes(this.state)},
      add(m){
        clients.add(m);
        if(clients.size===1&&!stopped){
          record.start?.();
          if(state==='live'&&!timer)check();
        }
      },
      remove(m){
        clients.delete(m);
        if(!clients.size){clearTimeout(timer);timer=undefined;record.stop?.()}
      },
      publish(stamp=performance.now()){
        const now=performance.now();
        if(stopped||!Number.isFinite(stamp)||stamp<time||stamp>now||limit&&now-stamp>=limit)return false;
        time=stamp;revision++;state=limit?'live':'ready';
        if(limit&&clients.size&&timer===undefined)check();
        wake();return true
      },
      pause(){
        if(!record.ready)return;
        state='paused';clearTimeout(timer);timer=undefined;wake()
      },
      unavailable(){
        if(stopped)return;
        clearTimeout(timer);timer=undefined;time=performance.now();state='missing';wake()
      },
      dispose(){
        if(stopped)return;
        record.unavailable();stopped=true;state='disposed';record.stop?.();
        record.source=null;clients.clear()
      }
    };
    return record;
  }
  function liveBackdrop(source,{maxAge=200}={}){
    if(!Number.isFinite(maxAge)||maxAge<16||maxAge>60000)throw new RangeError('maxAge in milliseconds');
    if(typeof source!=='function'&&source?.tagName!=='CANVAS')throw new TypeError('Expected canvas or background painter');
    const r=feed(source,'live',maxAge);
    const token={publish:r.publish,pause:r.pause,unavailable:r.unavailable,dispose:r.dispose,
      get status(){return {state:r.state,revision:r.revision,age:r.age,consumers:r.clients.size}}};
    feeds.set(token,r);return token;
  }
  function mediaFeed(el){
    const video=el.tagName==='VIDEO',r=feed(el,video?'video':'image');
    const events=video?['loadeddata','seeked','playing','pause','ended','emptied','error','seeking','waiting','stalled']:['load','error'];
    const native=video&&typeof el.requestVideoFrameCallback==='function'&&typeof el.cancelVideoFrameCallback==='function';
    let id=null,last=-1;
    const cancel=()=>{
      if(id!==null){
        if(native)el.cancelVideoFrameCallback(id);else cancelAnimationFrame(id);
        id=null;
      }
    };
    function next(){
      if(!video||q.optics?.unavailable||q.optics?.denied?.has(el)||document.hidden||el.paused||el.ended||el.error||id!==null||!r.clients.size)return;
      id=native?el.requestVideoFrameCallback(frame):requestAnimationFrame(frame)
    }
    function frame(){
      id=null;
      if(!el.seeking&&el.readyState>=2&&(native||el.currentTime!==last)){
        last=el.currentTime;r.publish()
      }
      next()
    }
    function change(event){
      if(event?.type==='loadeddata'||event?.type==='load')q.optics?.denied?.delete(el);
      // A slow network can still have plenty of buffered video to show.
      if(event?.type==='stalled'&&el.readyState>=3)return;
      cancel();
      const starved=video&&!el.paused&&(event?.type==='waiting'||event?.type==='stalled');
      if(video?starved||el.error||el.readyState<2||el.seeking:!el.complete||!el.naturalWidth)r.unavailable();
      else{r.publish();if(video&&el.paused)r.pause()}
      next()
    }
    r.cancelNext=cancel;
    r.start=()=>{
      q.optics?.denied?.delete(el);
      for(const e of events)el.addEventListener(e,change);
      if(video)document.addEventListener('visibilitychange',change);
      change()
    };
    r.stop=()=>{
      cancel();for(const e of events)el.removeEventListener(e,change);
      if(video)document.removeEventListener('visibilitychange',change);
    };
    feeds.set(el,r);return r;
  }
  function connect(m,bg){
    let stream=feeds.get(bg);
    if(!stream&&(bg?.tagName==='VIDEO'||bg?.tagName==='IMG'))stream=mediaFeed(bg);
    if(m.stream!==stream){
      m.stream?.remove(m);m.stream=stream;stream?.add(m);
    }
    return stream
  }
  // Diagnostic snapshot only. Do not read layout or styles during normal drawing.
  function inspect(target){
    const selected=target==null?all:[byNode.get(node(target))].filter(Boolean);
    return Array.from(selected,m=>{
      const host=m.host||m.el,s=getComputedStyle(host),warnings=[],src=m.stream;
      if(!m.hidden&&(!host.clientWidth||!host.clientHeight))warnings.push('zero-size');
      if(m.type==='button'){
        if([...host.childNodes].some(n=>n.nodeType===3&&n.textContent.trim()))warnings.push('bare-label');
        if(['::before','::after'].some(part=>{
          const pseudo=getComputedStyle(host,part);
          return pseudo.display!=='none'&&!['none','normal'].includes(pseudo.content)&&
            (pseudo.backgroundImage!=='none'||pseudo.backgroundColor!=='rgba(0, 0, 0, 0)'||pseudo.boxShadow!=='none');
        }))warnings.push('check-pseudo-paint');
        if(host.matches(':active')&&(s.transform!=='none'||s.scale!=='none'))warnings.push('check-double-transform');
        if(host.querySelector('input,textarea,select,button,a[href],[contenteditable=true]'))warnings.push('nested-control');
        if(m.cfg.contentMotion!=='fixed'&&s.overflow==='hidden')warnings.push('clipped-motion');
        if(host.classList.contains('qg-lifted')&&(s.boxShadow!=='none'||s.backgroundImage!=='none'||s.backgroundColor!=='rgba(0, 0, 0, 0)'))warnings.push('stationary-paint');
      }
      if(m.type==='surface'&&m.cfg.interactive&&host.querySelector('input,textarea,[contenteditable=true]'))
        warnings.push('check-input-gesture');
      const tabs=m.tabReport?.();
      if(tabs){
        if(tabs.native.length)warnings.push('native-tab-content');
        if(tabs.overflow.length)warnings.push('check-tab-fit');
        if(!tabs.mask&&tabs.mode!=='original'&&m.cfg.highlight!==false)warnings.push('check-tab-mask');
      }
      if(src&&!src.ready)warnings.push('background-'+src.state);
      if(q.optics?.denied?.has(src?.source))warnings.push('background-unreadable');
      else if(m.renderer==='layered'&&m.quality!=='light'&&m.visible&&src?.ready)warnings.push('check-backdrop');
      if(!src&&m.sourceType==='canvas')warnings.push('verify-frame-signal');
      return {type:m.type,id:m.el.id||null,hidden:!!m.hidden,renderer:m.renderer,quality:m.quality,
        ...(tabs?{tabs}:{}),source:src?.type||m.sourceType,state:src?.state,revision:src?.revision,age:src?.age,presented:m.presented,sampleAge:m.sampleAge,warnings}
    })
  }
  const q={liveBackdrop,inspect,
    registerBackdrop(source){
      const r=feed(source,'shared');feeds.set(source,r);return r;
    },
    version:'3.0.1', Spring,Press,clamp,off,Quality,
    get tier(){return auto.tier},get frameId(){return frameId},
    configure(options={}){settings={...settings,...options};redraw()},
    get:target=>byNode.get(node(target)), refresh:redraw,
    destroy(){for(const entry of [...all])entry.destroy()},
    register(type,mount) {
      q[type]=(target,options={})=>{
        const el=node(target);
        if(!el)throw Error('Qyin '+type+' target not found');
        const active=byNode.get(el);
        if(active&&active.type===type){active.update(options);return active}
        active?.destroy();
        let local={...options}, dead=false, needs=true;
        const undo=[], springs=[];
        let positionOnly=false;
        function frame(dt){
          if(dead||m.hidden)return;
          if(needs){
            needs=false;m.cfg=resolve(type,local);
            if(m.cfg.darkInk==null){
              const rgb=getComputedStyle(m.host||el).color.match(/^rgba?\((\d+),\s*(\d+),\s*(\d+)/);
              m.cfg.darkInk=!!rgb&&(.213*rgb[1]+.715*rgb[2]+.072*rgb[3])<128;
            }
            m.measure?.(positionOnly);positionOnly=false;
          }
          // Preview speed affects the spring clock only. Business callbacks stay synchronous.
          if(Number.isFinite(m.cfg.timeScale))dt*=clamp(m.cfg.timeScale,.1,1);
          let moving=false;
          if(m.cfg.reduced){
            m.step?.(0);for(const s of springs)s.reset(s.t);
          } else {
            const n=Math.max(1,Math.ceil(dt*240));
            for(let j=0;j<n;j++){m.step?.(dt/n);for(const s of springs)s.step(dt/n,m.cfg.damping)}
            for(const s of springs)if(s.settle())moving=true;
          }
          m.hasSource=false;
          m.paint?.();
          if(!m.hasSource&&m.stream)connect(m,null);
          if(moving||m.pending?.())m.wake();
        }
        const m={
          el,type,cfg:resolve(type,local), undo(fn){undo.push(fn)},
          spring(...v){const s=new Spring(...v);springs.push(s);return s},
          on(target,event,fn,opts){target.addEventListener(event,fn,opts);undo.push(()=>target.removeEventListener(event,fn,opts))},
          mark(target,name){if(!target.classList.contains(name)){target.classList.add(name);undo.push(()=>target.classList.remove(name))}},
          wake(){if(!dead&&!m.hidden)request(frame)},
          reposition(){if(!needs)positionOnly=true;needs=true;m.wake()},
          refresh(){positionOnly=false;needs=true;m.wake()},
          // An explicit, reversible trial on one existing binding. Do not guess at
          // source ownership, routing, compound layouts or application state.
          tryFix(warning){
            if(dead||!inspect(el)[0]?.warnings.includes(warning))return null;
            const key=type==='tabs'&&warning==='check-tab-mask'?'tabMask':
              type==='button'&&warning==='bare-label'&&!el.isContentEditable&&
              ![...el.children].some(n=>!n.classList.contains('qg-lens'))?'wrapText':null;
            if(!key||m.cfg[key]===true)return null;
            const before=local;
            m.update({[key]:true});
            const trial=local;
            return ()=>{
              if(dead||local!==trial)return false;
              local=before;m.refresh();return true
            }
          },
          update(change){local={...local,...change};m.cfg=resolve(type,local);m.refresh();if(type==='surface')refreshChildren(el)},
          destroy(){
            if(dead)return;
            dead=true;connect(m,null);ticks.delete(frame);
            if(!ticks.size&&raf){cancelAnimationFrame(raf);previous=activeFrame=null;raf=0;scheduleRest()}
            for(const fn of undo.reverse())fn();
            all.delete(m);byNode.delete(el);
            if(type==='surface')refreshChildren(el);
            if(!all.size){clearTimeout(restTimer);restTimer=0;restPending=false;scrollFrame=-10;activeFrame=null;watch(false);auto.reset();q.optics?.dispose()}
          }
        };
        frame.adaptive=()=>!m.hidden&&m.cfg.quality==='auto';
        try {
          mount(m);
          if(global.ResizeObserver){
            const obs=new ResizeObserver(()=>{m.refresh();if(type==='surface')refreshChildren(el)});
            obs.observe(m.host||el);m.undo(()=>obs.disconnect());
          }
          if(global.IntersectionObserver){
            const host=m.host||el,paused=host.classList.contains('qg-paused');
            m.undo(()=>host.classList.toggle('qg-paused',paused));
            const visibility=new IntersectionObserver(([entry])=>{
              if(dead)return;
              const hidden=!entry.isIntersecting;
              if(hidden===!!m.hidden)return;
              m.hidden=hidden;
              host.classList.toggle('qg-paused',hidden);
              if(hidden){connect(m,null);m.cancel?.()}else m.refresh();
            },{rootMargin:'48px'});
            const rect=(m.host||el).getBoundingClientRect();
            m.hidden=rect.bottom < -48 || rect.top > innerHeight+48 || rect.right < -48 || rect.left > innerWidth+48;
            if(m.hidden)host.classList.add('qg-paused');
            visibility.observe(host);m.undo(()=>visibility.disconnect());
          }
          byNode.set(el,m);all.add(m);watch(true);m.refresh();
          if(type==='surface')refreshChildren(el);
          return m;
        } catch(e){m.destroy();throw e}
      };
    },
    host(m,el){
      m.host=el;m.mark(el,'qg-host');
      if(getComputedStyle(el).position==='static')m.mark(el,'qg-relative');
    },
    layer(m,name,host=m.host) {
      const layer=document.createElement('span');
      layer.className=name;layer.setAttribute('aria-hidden','true');
      host.append(layer);m.undo(()=>layer.remove());return layer;
    },
    lens(m,kind='button',parentConfig=p=>p.cfg){
      const el=q.layer(m,'qg-lens qg-'+kind);
      let shapeKey,shape,shield;
      m.undo(()=>shield?.remove());
      const surface=document.createElement('canvas');
      surface.className='qg-optics';el.append(surface);
      return (cx,cy,w,h,sx,sy,pressure,lx=0,ly=0,pulse=0,overlay=null)=>{
        const a=clamp(pressure), interactive=m.cfg.appearance==='interaction';
        const parent=parentSurface(m.host);
        const cfg={...m.cfg};
        if(cfg.quality==='auto'){
          const pressed=a>.08&&kind!=='panel'&&kind!=='base';
          cfg.quality=pressed&&auto.tier==='light'?'standard':auto.tier;
        }
        m.quality=cfg.quality;
        if(parent){
          const base=parentConfig(parent);
          if(!cfg[localSource]){
            for(let next=parent;next;next=parentSurface(next.host)){
              if(next.cfg[localSource]){cfg.backdrop=next.cfg.backdrop;break}
            }
          }
          if(cfg.nesting!=='through' && (base.appearance!=='interaction'||parent.visible)){
            const mix=cfg.nesting==='inherit'?1:1-a;
            cfg.material=(1-mix)*(cfg.material??.1)+mix*(base.material??.82);
            cfg.frost=(1-mix)*cfg.frost+mix*base.frost;
            cfg.parentMix=mix;
            if(cfg.nesting==='blend'&&kind!=='panel')
              cfg.opacity*=1-.22*mix*clamp(base.opacity??1)*(1-clamp(base.clarity||0));
          }
        }
        const visible=interactive?a:1, style=el.style;
        m.visible=visible>0;
        style.opacity=String(visible);
        if(visible<=0||w<1||h<1){
          if(interactive&&cfg.prewarm===true&&w>=1&&h>=1&&cfg.backdrop&&cfg.quality!=='light'&&!cfg.clip)
            q.optics?.prepare?.();
          style.opacity='0';return;
        }
        if(cfg.reduced){lx=0;ly=0;pulse=0}
        style.width=w+'px';style.height=h+'px';
        style.transform='translate3d('+(cx-w/2)+'px,'+(cy-h/2)+'px,0) scale('+sx+','+sy+')';
        const radii=radius(m.host,cfg,kind,w,h);
        style.borderRadius=radii?radii.map(n=>n+'px').join(' '):'';
        const special=cfg.clip||((kind==='panel'||kind==='button')?getComputedStyle(m.host).clipPath:'none');
        const custom=special&&special!=='none';
        // Preserve round ends and release smoothing gradually near a capsule.
        cfg.smoothing=!custom&&radii?cfg.smoothing*clamp((1-2*Math.max(...radii)/Math.min(w,h))*5):0;
        if(cfg.smoothing){
          const key=[w,h,...radii,cfg.smoothing].join(',');
          if(key!==shapeKey){shape=contour(w,h,radii,cfg.smoothing);shapeKey=key}
        }
        style.clipPath=custom?special:cfg.smoothing?shape:'';
        if(custom||cfg.smoothing)style.borderRadius='0';
        const strength=(({crystal:1,soft:.56,subtle:.29})[cfg.reflection]??.56)*cfg.shine;
        const blurred=cfg.material==null?(kind==='thumb'?3:8):1+18*cfg.material;
        const blur=blurred*cfg.frost*(1-(cfg.parentMix||0));
        for(const [k,v] of Object.entries({shine:strength,mask:cfg.opacity,blur:blur+'px',
            heat:(cfg.reduced||!cfg.glint?0:a*strength),hotx:(50+42*lx)+'%',hoty:(50+42*ly)+'%',angle:(145+30*(lx-ly))+'deg'}))
          style.setProperty('--qg-'+k,v);
        let painted=false;
        if(kind==='panel'){
          el.classList.toggle('qg-pale',cfg.darkInk);
          el.classList.toggle('qg-fixed',!cfg.ambient);
          style.setProperty('--qg-shade',String((.23+.17*(cfg.material??.82))*(1-.62*(cfg.parentMix||0))));
        }
        const z=typeof cfg.readZone==='function'?cfg.readZone(w,h):cfg.readZone;
        cfg.readZone=z;
        let fallback;
        if((kind==='panel'||kind==='button')&&Array.isArray(z)&&z.length===4&&
          z.every(x=>Number.isFinite(x)&&x>=0&&x<=1)&&z[2]>z[0]&&z[3]>z[1]){
          shield??=labelGuard(el,m.wake);
          fallback=shield.update(cfg);
        }else if(shield){shield.remove();shield=null}
        el.classList.toggle('qg-clear',cfg.clarity>0);
        if(cfg.clarity)style.setProperty('--qg-clear',cfg.clarity);
        const bg=cfg.backdrop;
        const owner=byNode.get(m.el)||m;
        const stream=q.optics&&!custom&&m.cfg.quality!=='light'?connect(owner,bg):null;
        if(stream)owner.hasSource=true;
        m.sourceType=bg?.tagName?.toLowerCase()||(typeof bg==='function'?'painter':'none');
        if(stream)cfg.backdrop=stream.ready?stream.source:null;
        function present(ok){
          if(stream&&!stream.ready)ok=false;
          if(!ok){
            if(q.optics?.unavailable||q.optics?.denied?.has(bg))stream?.cancelNext?.();
            fallback?.();
          }
          el.classList.toggle('qg-rendered',ok);
          const lite=cfg.quality==='light'||!!stream&&!stream.ready;
          el.classList.toggle('qg-lite',lite);
          if(kind==='base'&&lite&&!ok){
            // Protect the stationary strip only. Never reuse a stale source on the moving lens.
            const haze=blur*(1-cfg.clarity);
            style.setProperty('--qg-base-blur',Math.min(6,haze)+'px');
            style.setProperty('--qg-base-tint',cfg.darkInk?'247 250 255':'12 23 46');
            style.setProperty('--qg-base-weight',String(clamp(haze/6)*cfg.opacity));
          }
          if(!stream){m.presented=0;m.sampleAge=null}
          if(ok&&stream){m.presented=stream.revision;m.sampleAge=stream.age}
          if(!ok){m.presented=0;m.sampleAge=null}
          m.renderer=ok?'webgl':'layered';
        }
        if(!custom&&q.optics&&cfg.quality!=='light'&&cfg.backdrop){
          const rect=el.getBoundingClientRect(),g={w,h,sx,sy,kind,a,lx,ly,pulse,cfg,overlay,radii};
          if(queue&&!overlay&&(kind==='panel'||kind==='button')&&(typeof cfg.backdrop!=='function'||stream?.type==='shared')){
            queue.push({surface,rect,g,present});return;
          }
          painted=q.optics.draw(surface,rect,g);
        }
        present(painted);
      };
    },
    // One pointer owns a gesture. Release capture before invoking host code.
    gesture(m,el,hooks){
      let point=null;
      const finish=e=>{
        if(!point||(e?.pointerId!=null&&point.id!==e.pointerId))return;
        const p=point;point=null;
        if(el.hasPointerCapture?.(p.id))el.releasePointerCapture(p.id);
        hooks.end(e?.type==='pointerup'&&!off(m.el)?e:null,p);m.wake();
      };
      const cancel=()=>finish(null);
      m.cancel=cancel;
      m.on(el,'pointerdown',e=>{
        if(point&&point.id!==e.pointerId){cancel();return}
        if(point||off(m.el)||!e.isPrimary||e.button!==0)return;
        const p={id:e.pointerId,x:e.clientX,y:e.clientY,drag:false};
        if(hooks.start(e,p)===false)return;
        point=p;
        if(!hooks.native)try{el.setPointerCapture(e.pointerId)}catch{}
        m.wake();
      });
      m.on(el,'pointermove',e=>{
        const p=point;if(!p||p.id!==e.pointerId)return;
        const dx=e.clientX-p.x,dy=e.clientY-p.y;
        p.drag ||= Math.hypot(dx,dy)>7;
        if(off(m.el)){cancel();return}
        hooks.move(e,p,dx,dy);m.wake();
      });
      for(const event of ['pointerup','pointercancel'])m.on(window,event,finish,true);
      // A nested scroll taking ownership must not turn release into a click.
      m.scrollOwner=target=>{if(point&&(target===document||target?.contains?.(el)))cancel()};
      m.on(el,'lostpointercapture',finish);m.on(window,'blur',cancel);
      m.on(document,'visibilitychange',()=>{if(document.hidden)cancel()});
      m.on(document,'keydown',e=>{if(e.key==='Escape')cancel()});
      m.undo(cancel);
    }
  };
  global.QyinGlass=q;
})(window);
