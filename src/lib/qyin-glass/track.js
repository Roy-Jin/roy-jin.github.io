/*! Qyin Liquid Glass 3.0.1 | Copyright (c) 2026 Qyin24 | MIT */
(function(q){
  'use strict';
  // Keep the native input as the single keyboard, form and accessibility target.
  q.track=(m,toggle)=>{
    const el=m.el;
    if(el.type!==(toggle?'checkbox':'range'))throw TypeError('Use an input[type='+(toggle?'checkbox':'range')+']');
    const host=document.createElement('span'), focused=el===document.activeElement;
    host.className=toggle?'qg-switch':'qg-slider';
    if(!el.parentNode)throw Error('Mount the input in its form before applying Qyin glass');
    el.before(host);host.append(el);q.host(m,host);
    m.undo(()=>{if(el.parentNode===host&&host.parentNode)host.before(el);host.remove()});
    if(focused)el.focus({preventScroll:true});
    const bar=q.layer(m,'qg-bar'),fill=q.layer(m,'qg-fill',bar),lens=q.lens(m,'thumb');
    const resting=q.layer(m,'qg-resting');
    const pos=m.spring(0,toggle?27:55,toggle?.82:.92),press=m.spring();
    let rect,rtl,first=true,drag=null,changed=false,waiting=false,value=0;
    const lo=()=>el.min===''?0:+el.min;
    const hi=()=>el.max===''?100:+el.max;
    const percent=()=>toggle?Number(el.checked):q.clamp((el.valueAsNumber-lo())/(hi()-lo()||1));
    function readValue(){
      if(!drag)pos.t=percent();
      host.classList.toggle('qg-disabled',q.off(el));
    }
    function sync(){readValue();m.wake()}
    m.sync=sync;
    function measure(){
      rect=host.getBoundingClientRect();rtl=getComputedStyle(el).direction==='rtl';
      host.classList.toggle('qg-rtl',rtl);
      if(first){pos.reset(percent());first=false}
      readValue();
    }
    m.measure=measure;
    const tw=()=>toggle?Math.min(rect.height-6,rect.width*.52):Math.min(m.cfg.thumbWidth??42,rect.width*.45);
    const margin=()=>tw()/2+(toggle?3:0);
    const span=()=>Math.max(1,rect.width-2*margin());
    const at=e=>{
      const t=q.clamp((e.clientX-rect.left-margin())/span());
      return rtl?1-t:t;
    };
    const fire=name=>el.dispatchEvent(new Event(name,{bubbles:true}));
    const probe=document.createElement('input');probe.type='range';
    function range(t,commit=false){
      for(const name of ['min','max','step'])probe[name]=el[name];
      probe.valueAsNumber=lo()+t*(hi()-lo());
      value=probe.valueAsNumber;
      pos.t=q.clamp((value-lo())/(hi()-lo()||1));
      if(!commit)m.cfg.onPreview?.(value);
      if((!m.cfg.defer||commit)&&el.value!==probe.value){
        // Controlled inputs can track writes through an instance property.
        // Use the browser setter so the framework observes the native input event.
        const setter=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set;
        setter.call(el,probe.value);changed=true;fire('input');
      }
    }
    q.gesture(m,host,{
      start(e,p){
        if(q.off(el))return false;
        e.preventDefault();el.focus({preventScroll:true});measure();
        drag=p;changed=false;waiting=false;p.value=percent();
        pos.tune(toggle?39:55,toggle?.86:.92);press.tune(28,.78);press.t=1;
        if(!toggle)range(at(e));
      },
      move(e,p,dx){
        if(toggle)pos.t=q.clamp(p.value+dx*(rtl?-1:1)/span());
        else range(at(e));
      },
      end(e,p){
        if(!drag)return;
        if(toggle){
          if(e&&Math.abs(e.clientY-(rect.top+rect.height/2))<=rect.height/2+72&&!q.off(el)){
            const target=p.drag?pos.t>=.5:!Boolean(p.value);
            if(target!==el.checked)el.click();
          }
          pos.tune(27/m.cfg.release,.82);waiting=true;
        }else{
          if(e&&Math.abs(e.clientY-(rect.top+rect.height/2))<=rect.height/2+72&&!q.off(el)){
            range(at(e),true);if(changed)fire('change');
          } else m.cfg.onCancel?.(el.valueAsNumber);
          press.tune(28/m.cfg.release,.78);press.t=0;
        }
        drag=null;sync();queueMicrotask(sync);
      }
    });
    // aria-disabled retains focus. Block native activation, including an associated label.
    const activationKeys=toggle?[' ','Enter']:['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End','PageUp','PageDown'];
    function guard(e){
      if(q.off(el) && (e.type==='click'||activationKeys.includes(e.key))){
        e.preventDefault();e.stopImmediatePropagation();
      }
    }
    for(const event of ['click','keydown','keyup'])m.on(el,event,guard,true);
    m.on(host,'click',e=>{if(e.target!==el){e.preventDefault();e.stopPropagation()}});
    for(const evt of ['change','input'])m.on(el,evt,sync);
    if(el.form)m.on(el.form,'reset',()=>queueMicrotask(sync));
    const obs=new MutationObserver(()=>{if(q.off(el))m.cancel();m.refresh()});
    obs.observe(el,{attributeFilter:['min','max','step','dir','disabled','aria-disabled','checked','value']});
    m.undo(()=>obs.disconnect());
    m.step=()=>{
      if(waiting&&(m.cfg.reduced||Math.abs(pos.x-pos.t)<.105&&Math.abs(pos.v)<2.8)){
        waiting=false;press.tune(18.5/m.cfg.release,.72);press.t=0;
      }
    };
    if(m.cfg.inspectable)m.previewPress=on=>{
      if(drag)return;
      waiting=false;press.tune(on?28:28/m.cfg.release,.78);press.t=on?1:0;m.wake();
    };
    m.pending=()=>waiting;
    m.paint=()=>{
      const w=rect.width,h=rect.height;if(!w||!h)return;
      const t=q.clamp(pos.x),a=m.cfg.reduced?0:press.x,v=Math.min(1,Math.abs(pos.v)/8)*m.cfg.stretch;
      const x=margin()+span()*(rtl?1-t:t);
      const thumbW=tw(),thumbH=toggle?thumbW:Math.min(m.cfg.thumbHeight??29,h);
      host.style.setProperty('--qg-value',t);host.style.setProperty('--qg-pad',margin()+'px');
      bar.style.backgroundColor=toggle?'color-mix(in srgb,var(--qg-accent,#78dcd2) '+(t*85)+'%,var(--qg-track,#ffffff35))':'';
      fill.style.width=(100*t)+'%';
      resting.hidden=m.cfg.appearance!=='interaction';
      resting.style.opacity=1-press.x;
      resting.style.left=x+'px';
      resting.style.width=resting.style.height=(toggle?thumbW:Math.min(thumbH,16))+'px';
      const sx=1+a*((toggle?.18:.29)+.25*v),sy=1+a*((toggle?.15:.29)-.12*v);
      lens(x,h/2,thumbW,thumbH,sx,sy,press.x,q.clamp(pos.v/12,-1,1),0,0,(c)=>{
        for(const part of toggle?[bar]:[bar,fill]){
          const r=part.getBoundingClientRect();if(r.width<=0)continue;
          c.fillStyle=getComputedStyle(part).backgroundColor;c.beginPath();
          if(c.roundRect)c.roundRect(r.left,r.top,r.width,r.height,r.height/2);
          else c.rect(r.left,r.top,r.width,r.height);
          c.fill();
        }
      });
    };
  };
})(window.QyinGlass);
