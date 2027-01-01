/*! Qyin Liquid Glass 3.0.1 | Copyright (c) 2026 Qyin24 | MIT */
(function(q){
  'use strict';
  q.register('tabs',m=>{
    const el=m.el;
    q.host(m,el);m.mark(el,'qg-tabs');
    const base=q.lens(m,'base'),pill=q.lens(m,'pill');
    const pos=m.spring(0,39,.86),press=m.spring(),speed=m.spring(0,41,.9),width=m.spring(0,39,.86);
    const ink=q.layer(m,'qg-ink');
    ink.inert=true;
    let items=[],available=[],chosen=null,rect,origin,stride,hold=null,first=true,suppressed=false;
    const selector=()=>m.cfg.items||'[data-qg-tab],[role="tab"]';
    function getActual(){
      const index=m.cfg.getSelected?.();
      if(Number.isInteger(index))return items[index];
      return items.find(i=>i.node.matches('[aria-selected="true"],[aria-current]:not([aria-current="false"])'));
    }
    const u=e=>(e.clientX-rect.left-origin)/stride;
    function closest(x,prefer){
      let next=available[0];
      for(const it of available){
        const d=Math.abs(x-it.x),last=Math.abs(x-next.x);
        if(d<last-.00001||(Math.abs(d-last)<.00001&&prefer&&Math.abs(prefer.x-it.x)<Math.abs(prefer.x-next.x)))next=it;
      }
      return next;
    }
    function setTarget(it,immediate=false){
      if(!it)return;
      pos.t=it.x;width.t=it.w;
      if(immediate){pos.reset(it.x);width.reset(it.w)}
    }
    function select(it,notify){
      if(!it||q.off(it.node))return;
      const changed=chosen?.node!==it.node;
      chosen=it;
      if(notify&&changed){
        if(m.cfg.onSelect)m.cfg.onSelect(it.index,it.node);
        else it.node.click();
      }
      chosen=getActual()||it;
      if(!hold){setTarget(chosen);m.wake()}
    }
    m.sync=()=>{if(!hold)select(getActual()||items[chosen?.index]||available[0],false)};
    m.select=i=>{select(items[i],false)};
    const children=()=>Array.from(el.querySelectorAll(selector())).filter(n=>!ink.contains(n)&&!n.closest('[data-qg-action]'));
    // Real controls remain in place. Only inert, validated foreground fragments
    // are projected into the two complementary clips. No optical resampling.
    let dirty=true,faces=[],lightOffset=0,builds=0;
    const native=[],limited=[],overflow=[];
    m.tabReport=()=>({builds,native:native.slice(),limited:limited.slice(),overflow:overflow.slice(),
      mask:m.cfg.tabMask!==false,mode:m.cfg.tabMode});
    if(document.fonts?.addEventListener)m.on(document.fonts,'loadingdone',m.refresh);
    const hidden=new Set();
    const contrast=matchMedia('(forced-colors: active)');
    if(contrast.addEventListener)m.on(contrast,'change',m.refresh);
    function restore(){
      for(const n of hidden)n.classList.remove('qg-label-source');
      hidden.clear()
    }
    m.undo(restore);
    const ease=t=>{t=q.clamp(t);return t*t*(3-2*t)};
    function shape(x,y,w,h,rx,ry){
      const l=x-w/2,t=y-h/2,r=x+w/2,b=y+h/2,a='A'+rx+' '+ry+' 0 0 1 ';
      return 'M'+(l+rx)+' '+t+'H'+(r-rx)+a+r+' '+(t+ry)+'V'+(b-ry)+a+(r-rx)+' '+b+
        'H'+(l+rx)+a+l+' '+(b-ry)+'V'+(t+ry)+a+(l+rx)+' '+t+'Z'
    }
    function span(name,host){
      const n=document.createElement('span');n.className=name;host.append(n);return n
    }
    function parts(node){
      return [...node.querySelectorAll('.qg-label-icon,.qg-label-text')].map(n=>[n,n.classList.contains('qg-label-icon')])
    }
    function fragment(it){
      const src=it.node,cs=getComputedStyle(src);
      if(!it.w||!it.h||src.isContentEditable||src.hasAttribute('data-qg-native')||
        src.querySelector('button,a,input,video,audio,canvas,iframe,style,script,object,[contenteditable],[tabindex],[role=button]'))return;
      // Generated icons and SVG references may depend on host selectors or IDs.
      // Keep the original foreground visible when it cannot be projected safely.
      const generated=n=>['::before','::after'].some(p=>{
        const v=getComputedStyle(n,p).content;
        return v&&v!=='normal'&&v!=='none'&&v!=='""'&&v!=="''"
      });
      if(cs.display.includes('grid')||generated(src)||src.querySelector('svg [id],svg use,svg defs,svg image,svg a'))return;
      const mark=document.createElement('span');
      mark.className='qg-ink-item';
      const style=mark.style;
      for(const k of ['font','fontSize','fontWeight','fontFamily','fontStyle','lineHeight','letterSpacing','textAlign',
        'textIndent','textTransform','whiteSpace','alignItems','justifyContent','flexDirection','gap','padding',
        'fontVariantNumeric','fontFeatureSettings','wordSpacing','direction','opacity','textShadow'])
        style[k]=cs[k];
      if(!cs.display.includes('flex')){
        style.alignItems='center';style.justifyContent=cs.textAlign==='center'?'center':
          ['end','right'].includes(cs.textAlign)?'flex-end':'flex-start'
      }
      const px=k=>parseFloat(cs[k])||0;
      const l=px('borderLeftWidth'),t=px('borderTopWidth');
      style.left=it.cx-it.w/2+l+'px';style.top=it.top+t+'px';
      style.width=it.w-l-px('borderRightWidth')+'px';style.height=it.h-t-px('borderBottomWidth')+'px';
      for(const child of src.childNodes){
        if(child.nodeType===3){
          if(child.textContent.trim())span('qg-label-text',mark).textContent=child.textContent;
          continue
        }
        if(child.nodeType!==1)continue;
        if(!child.matches('svg,span,b,i,strong,small,em')||child.querySelector('foreignObject,animate,set,animateTransform'))return;
        const originals=[child,...child.querySelectorAll('*')];
        if(originals.some(n=>!n.matches('svg,svg *,span,b,i,strong,small,em')||n.localName.includes('-')||
          [...n.attributes].some(a=>/^(href|xlink:href|src|is)$/i.test(a.name)&&!a.value.startsWith('#'))))return;
        const copy=child.cloneNode(true),nodes=[copy,...copy.querySelectorAll('*')];
        let tagged=false;
        for(const [j,node] of nodes.entries()){
          const orig=originals[j],role=orig.hasAttribute('data-qg-icon')?'icon':orig.hasAttribute('data-qg-text')?'text':'';
          if(role){node.classList.add('qg-label-'+role);tagged=true}
          for(const attr of [...node.attributes])
            if(/^(id|name|role|tabindex|autofocus|on.*|aria-.*|data-qg-.*)$/i.test(attr.name))node.removeAttribute(attr.name);
          if(node instanceof HTMLElement){
            if(generated(orig))return;
            const s=getComputedStyle(orig);
            for(const k of ['fontSize','fontWeight','fontFamily','lineHeight','letterSpacing','whiteSpace',
              'alignItems','justifyContent','flexDirection','gap','overflow','textOverflow','opacity','textTransform'])
              node.style[k]=s[k];
            if(s.display!=='inline')node.style.display=s.display;
            if(s.color!==getComputedStyle(orig.parentElement).color)node.style.color=s.color;
            for(const k of ['fontStyle','fontVariantNumeric','fontFeatureSettings','wordSpacing','padding','margin','textAlign','verticalAlign','textShadow','borderRadius','boxShadow','backgroundColor'])
              node.style[k]=s[k];
            if(s.position==='absolute'||s.position==='relative'){
              node.style.position=s.position;
              if(s.position==='absolute')for(const k of ['top','left','width','height'])node.style[k]=s[k]
            }
            if(orig.hasAttribute('data-qg-icon')&&s.display!=='inline'){
              node.style.width=s.width;node.style.height=s.height
            }
          }
          if(node instanceof SVGElement && !node.matches('svg')){
            // Keep colour changes from host-only selectors, including two-tone strokes.
            const s=getComputedStyle(orig),parent=getComputedStyle(orig.parentElement);
            for(const k of ['fill','stroke','strokeWidth','fillOpacity','strokeOpacity','opacity','strokeLinecap','strokeLinejoin']){
              if(s[k]!==parent[k]||k==='opacity')node.style[k]=s[k]===s.color?'currentColor':s[k]
            }
          }
          if(node.matches('svg')){
            const s=getComputedStyle(orig);
            for(const k of ['width','height','strokeWidth','strokeLinecap','strokeLinejoin','display','flexShrink'])node.style[k]=s[k];
            for(const k of ['fill','stroke'])node.style[k]=s[k]===s.color?'currentColor':s[k];
          }
        }
        if(!tagged)copy.classList.add(child.matches('svg,i')||(!child.textContent.trim()&&child.querySelector('svg'))?'qg-label-icon':'qg-label-text');
        mark.append(copy)
      }
      return mark.childElementCount?{mark,color:cs.color}:null
    }
    function plane(cfg,side,divider){
      const half=span('qg-ink-plane',ink);
      if(side)half.style.clipPath=side<0?'inset(-50% '+(100-divider)+'% -50% -50%)':'inset(-50% -50% -50% '+divider+'%)';
      const lower=span('qg-ink-plane',half),upper=span('qg-ink-plane',half);
      upper.style.color=cfg.accent||'var(--qg-accent,currentColor)';
      return {lower,upper,cfg,list:[]}
    }
    function updateInk(){
      restore();ink.replaceChildren();faces=[];dirty=false;
      builds++;native.length=limited.length=overflow.length=0;
      if(m.cfg.highlight===false||!globalThis.CSS?.supports('clip-path','path(evenodd,"M0 0H1V1Z")')||
          contrast.matches)return;
      const compare=m.cfg.tabComparison?.(el);
      const legacy=!compare&&m.cfg.tabMode==='original';
      if(legacy&&m.cfg.tabAccent===false)return;
      if(compare)faces.push(plane(compare.style,-1,compare.percent));
      faces.push(plane(m.cfg,compare?1:0,compare?.percent));
      // Read all original styles together before concealing any source.
      const fragments=items.map(fragment);
      for(const [i,it] of items.entries()){
        const f=fragments[i];
        if(!f){if(it.enabled&&it.w&&it.h)native.push(i);continue}
        if(!legacy&&!it.node.classList.contains('qg-label-source')){
          hidden.add(it.node);it.node.classList.add('qg-label-source')
        }
        for(const view of faces){
          const low=legacy?null:f.mark.cloneNode(true),high=f.mark.cloneNode(true);
          if(low)low.style.color=f.color;
          if(!it.enabled||view.cfg.tabAccent===false)high.style.color=f.color;
          if(!legacy)view.lower.append(low);
          view.upper.append(high);
          if(!legacy)view.list.push({it,low:parts(low),high:parts(high),active:false})
        }
      }
      // Measure projected content only when it changes. Never shrink the host's font.
      for(const view of faces)for(const slot of view.list){
        const {it,high,low}=slot;
        if(!it.enabled)continue;
        for(const [i,part] of high.entries()){
          const [n,icon]=part,box=n.getBoundingClientRect(),width=box.width;
          const clipped=!icon&&(n.scrollWidth>n.clientWidth+1||box.height>it.h+1);
          const mid=box.left+width/2-rect.left-el.clientLeft;
          const spare=it.w*.94-width-2*Math.abs(mid-it.cx);
          const cap=clipped?0:width>0?Math.max(0,spare/width):0;
          part[2]=low[i][2]=cap;
          if(view.cfg===m.cfg&&m.cfg.tabMode!=='original'){
            if(cap+.001<(icon?m.cfg.tabIconScale:m.cfg.tabTextScale)-1&&!limited.includes(it.index))limited.push(it.index);
            if((clipped||width>it.w+1)&&!overflow.includes(it.index))overflow.push(it.index)
          }
        }
      }
    }
    function zoom(parts,art,text,offset){
      for(const [n,icon,cap=0] of parts){
        const amount=Math.min(icon?art:text,cap);
        n.style.translate=amount&&offset?amount*offset+'px':'';
        n.style.scale=amount?String(1+amount):''
      }
    }
    function paintInk(w,h,cx,W,H,sx,sy,focus){
      if(dirty){
        appearance.disconnect();
        updateInk();
        for(const it of items)appearance.observe(it.node,{subtree:true,attributeFilter:['class','style']})
      }
      const tw=W*sx,th=H*sy,r=Math.min(W,H)/2;
      if(!faces.length)return;
      const path=shape(cx,h/2,tw,th,r*sx,r*sy);
      for(const {cfg,lower,upper,list} of faces){
        const intensity=available.length?(cfg.appearance==='interaction'?focus:1):0;
        const original=cfg.tabMode==='original',lens=cfg.tabMode==='lens';
        const enabled=intensity>0&&tw>0;
        lower.style.clipPath=!original&&enabled&&cfg.tabMask!==false?
          'path(evenodd,"M-100 -100H'+(w+100)+'V'+(h+100)+'H-100Z'+path+'")':'';
        upper.style.opacity=original?(cfg.tabAccent===false?0:intensity):+enabled;
        upper.style.clipPath=original?'inset('+((h-th)/2)+'px '+(w-cx-tw/2)+'px '+((h-th)/2)+'px '+(cx-tw/2)+'px round 999px)':'path("'+path+'")';
        if(original)continue;
        if(cfg.appearance==='interaction'&&cfg.tabAccent!==false)
          upper.style.color='color-mix(in srgb,'+(cfg.accent||'var(--qg-accent,currentColor)')+' '+(100*intensity)+'%,currentColor)';
        for(const slot of list){
          const {it,low,high}=slot,dx=it.cx-cx,gap=Math.abs(dx),reach=(tw+it.w)/2;
          if(!enabled||!it.enabled||gap>reach+6){
            if(slot.active){zoom(low,0,0,0);zoom(high,0,0,0);slot.active=false}
            continue
          }
          slot.active=true;
          const edge=lens?ease((gap/Math.max(1,tw/2)-.28)/.69):0;
          const gain=intensity*(lens?1-.61*edge:ease(1-gap/Math.max(1,reach)));
          const art=(cfg.tabIconScale-1)*gain,text=(cfg.tabTextScale-1)*gain;
          zoom(high,art,text,lens?dx*(1-.90*edge):0);
          if(!lens&&cfg.tabMask!==false)zoom(low,art,text,0)
        }
      }
    }
    m.measure=(reuse=false)=>{
      const previous=chosen?.node,prior=items;
      rect=el.getBoundingClientRect();
      const before=el.clientLeft,top=el.clientTop;
      items=children().map((node,index)=>{
        const b=node.getBoundingClientRect();
        return {node,index,enabled:!q.off(node),cx:b.left-rect.left-before+b.width/2,w:b.width,h:b.height,top:b.top-rect.top-top}
      });
      available=items.filter(it=>it.w&&it.h&&!q.off(it.node)).sort((a,b)=>a.cx-b.cx);
      origin=available[0]?.cx??0;stride=Math.max(1,available[0]?.w||1);
      for(const it of items)it.x=(it.cx-origin)/stride;
      origin+=before;
      chosen=getActual()||items.find(it=>it.node===previous)||items[m.cfg.selected??0]||available[0];
      if(!hold&&chosen&&available.length)setTarget(chosen,first);
      if(available.length)first=false;
      if(!reuse||items.length!==prior.length||items.some((it,i)=>{
        const old=prior[i];
        return old.node!==it.node||old.enabled!==it.enabled||old.cx!==it.cx||old.top!==it.top||old.w!==it.w||old.h!==it.h
      }))dirty=true;
      if(!dirty)for(const view of faces)for(const slot of view.list)slot.it=items[slot.it.index];
    };
    let inspecting=false;
    if(m.cfg.inspectable)m.previewPress=on=>{
      if(hold)return;
      inspecting=on;
      if(on){press.tune(28,.78);press.t=1}
      m.wake();
    };
    m.step=()=>{
      if(!inspecting&&!hold&&press.t&&(m.cfg.reduced||(Math.abs(pos.x-pos.t)<.105&&Math.abs(pos.v)<2.8))){
        press.tune(18.5/m.cfg.release,.72);press.t=0;
      }
      speed.t=Math.min(1,Math.abs(pos.v)/8);
    };
    m.pending=()=>!inspecting&&!hold&&!!press.t;
    m.paint=()=>{
      const w=el.clientWidth,h=el.clientHeight;
      const a=m.cfg.reduced?0:press.x,stretch=speed.x*m.cfg.stretch;
      const sx=1+a*(.15+.28*stretch),sy=1+a*(.29-.24*stretch);
      const cx=origin-el.clientLeft+pos.x*stride,W=width.x,H=Math.max(1,h-2*(m.cfg.inset??6));
      const focus=q.clamp(press.x);
      const reveal=m.cfg.appearance==='interaction';
      base(w/2,h/2,w,h,1,1,reveal?focus:.35*focus);
      let light=q.clamp(pos.v/12,-1,1);
      if(m.cfg.glint&&!m.cfg.reduced&&m.cfg.tabMode!=='original')
        light+=lightOffset*focus*(1-Math.abs(light));
      pill(cx,h/2,available.length?W:0,H,sx,sy,focus,light);
      paintInk(w,h,cx,W,H,sx,sy,focus);
    };
    q.gesture(m,el,{
      start(e,p){
        if(e.target.closest('[data-qg-action],.qg-button'))return false;
        m.measure(true);
        if(!available.length||items.some(it=>it.node.contains(e.target)&&q.off(it.node)))return false;
        const t=u(e),near=closest(t,chosen);
        const pick=Math.abs(t-pos.x)<.51?pos.x:near.x;
        hold={offset:t-pick,from:chosen};
        lightOffset=q.clamp(hold.offset*1.6,-.72,.72);
        press.tune(28,.78);press.t=1;
        pos.tune(39*m.cfg.follow,.86);width.tune(39,.86);
        pos.t=pick;width.t=near.w;
        e.preventDefault();suppressed=false;
      },
      move(e,p,dx){
        const weight=Math.max(0,1-Math.abs(dx)/stride*2);
        lightOffset=q.clamp(hold.offset*1.6,-.72,.72)*weight;
        const t=u(e)-hold.offset*weight;
        const bounded=q.clamp(t,available[0].x,available[available.length-1].x);
        pos.t=bounded+.18*Math.tanh(t-bounded);
        width.t=closest(t,hold.from).w;
      },
      end(e,p){
        const from=hold.from;hold=null;
        const valid=e&&e.clientY>=rect.top-72&&e.clientY<=rect.bottom+72;
        const it=valid?closest(u(e),from):null;
        const picked=it&&!q.off(it.node)?it:getActual()||chosen;
        const cap=.55+6.8*Math.abs((picked?.x??0)-pos.x);
        pos.v=cap*Math.tanh(pos.v/cap);
        pos.tune((valid?17.8:23)/m.cfg.release,.85);width.tune(pos.k,.85);
        suppressed=true;
        if(it?.node===chosen?.node&&!p.drag&&m.cfg.reselect){
          if(m.cfg.onSelect)m.cfg.onSelect(it.index,it.node);else it.node.click();
        }
        select(picked,!!it);
        setTarget(getActual()||chosen);
      }
    });
    m.on(el,'click',e=>{
      if(e.target.closest('[data-qg-action],.qg-button'))return;
      if(suppressed&&e.detail){e.stopImmediatePropagation();e.preventDefault();suppressed=false;return}
      const item=items.find(it=>it.node.contains(e.target));
      if(!item)return;
      if(q.off(item.node)){e.preventDefault();e.stopImmediatePropagation();return}
      // Native keyboard and accessibility clicks also reach callback-only integrations.
      if(m.cfg.onSelect&&item.node!==chosen?.node)m.cfg.onSelect(item.index,item.node);
      queueMicrotask(()=>select(getActual()||item,false));
    },true);
    m.on(el,'keydown',e=>{
      if(!m.cfg.keyboard||!['ArrowRight','ArrowLeft','Home','End'].includes(e.key))return;
      const i=available.findIndex(it=>it.node.contains(e.target));
      if(i<0)return;
      const n=available.length;
      const j=e.key==='Home'?0:e.key==='End'?n-1:(i+(e.key==='ArrowLeft'?-1:1)+n)%n;
      e.preventDefault();available[j].node.focus();select(available[j],true);
    });
    // Only observe host style mutations, never the per-frame transforms in the mirrors.
    const appearance=new MutationObserver(()=>{dirty=true;m.refresh()});
    const watch=new MutationObserver(records=>{
      if(records.every(r=>ink.contains(r.target)))return;
      dirty=true;
      if(hold&&records.some(r=>!ink.contains(r.target)&&(r.type==='childList'||['disabled','aria-disabled','hidden'].includes(r.attributeName))))m.cancel();
      m.refresh();
    });
    watch.observe(el,{subtree:true,childList:true,characterData:true,attributeFilter:['aria-selected','aria-current','disabled','aria-disabled','hidden','data-qg-native','data-qg-icon','data-qg-text','d','fill','stroke','viewBox']});
    m.undo(()=>{watch.disconnect();appearance.disconnect()});
  });
})(window.QyinGlass);
