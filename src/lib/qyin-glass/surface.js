/*! Qyin Liquid Glass 3.0.1 | Copyright (c) 2026 Qyin24 | MIT */
(function(q){
  'use strict';
  const controls='a[href],button,input,select,textarea,label,[contenteditable]:not([contenteditable=false]),[role=button],[role=slider],[role=switch],[role=tab],[role=checkbox],[role=textbox],summary,video[controls],audio[controls],.qg-host,[data-qg-interactive]';
  q.register('surface',m=>{
    const el=m.el;
    if(el.matches('input,textarea,select,img,canvas,video,svg,table,tr,br,hr'))
      throw new TypeError('Use a layout container around this element');
    q.host(m,el);m.mark(el,'qg-surface');
    const draw=q.lens(m,'panel'), light=q.layer(m,'qg-light');
    const lens=light.previousElementSibling;
    // A host may replace its direct text or children without replacing the host.
    const content=new MutationObserver(()=>{
      if(lens.parentNode!==el||light.parentNode!==el){
        el.append(lens,light);m.refresh();
      }
    });
    content.observe(el,{childList:true});
    m.undo(()=>content.disconnect());
    const press=new q.Press(m.spring);
    let pointer=null,lx=0,ly=0,inspecting=false;
    const overChild=e=>{
      const c=e.target.closest?.(controls);
      return c&&c!==el&&el.contains(c);
    };
    function shine(e){
      if(inspecting)return;
      if(!m.cfg.glint||m.cfg.reduced||overChild(e)||q.off(el)||(m.cfg.appearance==='interaction'&&!m.visible)){hide();return}
      const b=el.getBoundingClientRect();
      lx=e.clientX-b.left;ly=e.clientY-b.top;
      light.style.setProperty('--qg-x',lx+'px');light.style.setProperty('--qg-y',ly+'px');
      light.style.opacity=String(q.clamp(m.cfg.shine*.95));
    }
    function hide(){if(!inspecting)light.style.opacity='0'}
    function end(e){
      if(!pointer || e?.pointerId!=null&&pointer.id!==e.pointerId)return;
      const hit=e?.type==='pointerup'&&!pointer.drag&&!overChild(e)&&el.contains(e.target)&&!q.off(el);
      press.lift(!!hit,m.cfg);
      pointer=null;m.wake();hide();
    }
    // Observe only. The host still decides gesture ownership, selection and activation.
    m.on(el,'pointerdown',e=>{
      if(pointer&&pointer.id!==e.pointerId){end();hide();return}
      if(!e.isPrimary||e.button!==0||q.off(el)||overChild(e))return;
      shine(e);
      if(!m.cfg.interactive)return;
      pointer={x:e.clientX,y:e.clientY,id:e.pointerId};
      press.touch(m.cfg.reduced);m.wake();
    },{passive:true});
    m.on(el,'pointermove',e=>{
      if(!e.isPrimary)return;
      shine(e);
      if(pointer&&pointer.id===e.pointerId){
        const dx=e.clientX-pointer.x,dy=e.clientY-pointer.y;
        pointer.drag ||= Math.hypot(dx,dy)>7;
        press.move(dx,dy,Math.min(el.clientWidth,el.clientHeight),m.cfg);m.wake();
      }
    },{passive:true});
    if(m.cfg.inspectable)m.previewPress=on=>{
      if(inspecting===on)return;
      inspecting=on;
      if(on)press.touch(m.cfg.reduced);
      else{press.lift(false,m.cfg);hide()}
      m.wake();
    };
    m.cancel=()=>{end();hide()};
    m.on(el,'pointerleave',m.cancel);
    m.on(el,'pointercancel',m.cancel);
    m.on(el,'pointerup',e=>{end(e);hide()});
    m.on(window,'blur',m.cancel);m.on(document,'scroll',m.cancel,true);
    m.on(el,'focusin',()=>m.wake());
    m.on(el,'focusout',()=>m.wake());
    m.on(el,'click',e=>{
      if(!e.detail&&m.cfg.interactive&&!overChild(e)&&!q.off(el)){
        press.touch(m.cfg.reduced);press.lift(true,m.cfg);m.wake();
      }
    });
    // Use the common frame clock. Layout, focus, ARIA and gesture ownership
    // stay with the host. A re-grab samples the live position, never an endpoint.
    let opening,previous;
    const state=()=>opening??=m.spring(0,19,.92);
    m.expand=open=>{
      const s=state();s.t=open?1:0;
      if(m.cfg.reduced)s.reset(s.t);
      m.wake();
    };
    m.seekExpansion=value=>{
      if(!Number.isFinite(value))throw new TypeError('Expected finite progress');
      state().reset(q.clamp(value));m.wake();
    };
    m.releaseExpansion=(speed=0)=>{
      const s=state();s.v=Number.isFinite(speed)?q.clamp(speed,-4,4):0;
      const open=s.x+s.v*.12>=.5;m.expand(open);return open;
    };
    Object.defineProperty(m,'expansion',{get:()=>q.clamp(opening?.x??0)});
    const moveVars=['--qg-content-x','--qg-content-y'];
    const initial=moveVars.map(k=>[k,el.style.getPropertyValue(k),el.style.getPropertyPriority(k)]);
    let adjusted=false;
    function restore(){if(adjusted)for(const [k,v,priority] of initial)el.style.setProperty(k,v,priority);adjusted=false}
    m.undo(restore);
    m.step=()=>press.step(m.cfg);
    m.pending=()=>press.wait;
    m.paint=()=>{
      if(opening&&m.expansion!==previous){
        previous=m.expansion;
        // The host moves the shell. Content fades at its native scale.
        m.cfg.onExpansion?.(previous,q.clamp((previous-.32)/.68));
      }
      const w=el.clientWidth,h=el.clientHeight;
      if(!w||!h)return;
      if(inspecting){
        lx=w*.35;ly=h*.24;
        light.style.setProperty('--qg-x',lx+'px');light.style.setProperty('--qg-y',ly+'px');
        light.style.opacity=String(m.cfg.glint&&!m.cfg.reduced?q.clamp(m.cfg.shine*.95):0);
      }
      const g=press.geometry(m.cfg);
      const amount=m.cfg.interactive?.24:0;
      const focus=el.matches(':focus-within')?1:0;
      const gain=m.cfg.contentMotion==='follow'?1:m.cfg.contentMotion==='subtle'?.35:0;
      if(gain&&!focus){
        adjusted=true;
        el.style.setProperty(moveVars[0],g.x*9*gain+'px');el.style.setProperty(moveVars[1],g.y*9*gain+'px');
      }else restore();
      const visible=m.cfg.appearance==='interaction'?Math.max(focus,press.p.x):press.p.x;
      if(m.cfg.reduced||!m.cfg.glint)hide();
      draw(w/2+g.x*9,h/2+g.y*9,w,h,1+(g.sx-1)*amount*Math.min(1,160/w),
        1+(g.sy-1)*amount*Math.min(1,160/h),visible,
        g.a*(2*lx/w-1),g.a*(2*ly/h-1),g.pulse*amount);
      if(!m.visible)hide();
      light.style.borderRadius=lens.style.borderRadius;
      light.style.clipPath=lens.style.clipPath;
    };
  });
})(window.QyinGlass);
