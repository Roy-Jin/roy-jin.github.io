/*! Qyin Liquid Glass 3.0.1 | Copyright (c) 2026 Qyin24 | MIT */
(function(q) {
  'use strict';
  q.register('button',m=>{
    const el=m.el;
    q.host(m,el);m.mark(el,'qg-button');
    const press=new q.Press(m.spring);
    const lens=q.lens(m),decoration=el.lastElementChild;
    // The application may update a text-only label after an action.
    // Only opt in for plain DOM buttons. Leave framework-owned children alone.
    const wrapped=new Set();
    function syncLabel(){
      for(const span of wrapped){
        if(span.parentNode!==el||!m.cfg.wrapText){
          if(span.parentNode===el)span.replaceWith(...span.childNodes);
          wrapped.delete(span);
        }
      }
      if(!m.cfg.wrapText||el.isContentEditable)return;
      for(const text of Array.from(el.childNodes)){
        if(text.nodeType!==3||!text.data.trim())continue;
        const span=document.createElement('span');span.setAttribute('data-qg-glyph','');
        span.style.display='inline-block';text.replaceWith(span);span.append(text);wrapped.add(span);
      }
    }
    m.undo(()=>{for(const span of wrapped)if(span.parentNode===el)span.replaceWith(...span.childNodes)});
    const content=new MutationObserver(()=>{
      syncLabel();
      if(decoration.parentNode!==el){el.append(decoration);m.refresh()}
    });
    const hadIsolation=el.classList.contains('qg-isolate-press');
    m.measure=()=>{
      syncLabel();
      el.classList.toggle('qg-isolate-press',hadIsolation||!!m.cfg.isolatePress);
    };
    m.undo(()=>el.classList.toggle('qg-isolate-press',hadIsolation));
    content.observe(el,{childList:true});
    m.undo(()=>content.disconnect());
    let localX=0,localY=0,block=false,held=false,stopTimer;
    const initial=['--qg-tx','--qg-ty','--qg-scale'].map(k=>[k,el.style.getPropertyValue(k),el.style.getPropertyPriority(k)]);
    // Keep the hit target stationary. Only the visual layer follows the spring.
    // Host decoration is ambiguous (badges can be pseudo-elements). Only
    // suppress known duplicate paint and press transforms on explicit opt-in.
    const hadLift=el.classList.contains('qg-lifted');
    function lift(active){
      el.classList.toggle('qg-lifted',active && !m.cfg.keepHostPaint);
    }
    m.undo(()=>el.classList.toggle('qg-lifted',hadLift));
    const hadBare=el.classList.contains('qg-bare');
    const inside=e=>{
      const r=el.getBoundingClientRect();
      return e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom;
    };
    function suppress(){
      block=true;clearTimeout(stopTimer);stopTimer=setTimeout(()=>block=false,600);
    }
    function keyboardPulse(){localX=localY=0;press.touch(m.cfg.reduced);press.lift(true,m.cfg);m.wake()}
    m.pulse=keyboardPulse;
    // An opt-in visual inspection. Never synthesize a pointer, focus or click.
    if(m.cfg.inspectable)m.previewPress=on=>{
      if(on){localX=localY=0;press.touch(m.cfg.reduced)}
      else press.lift(false,m.cfg);
      m.wake();
    };
    q.gesture(m,el,{
      start(e){
        const b=el.getBoundingClientRect();
        localX=q.clamp(2*(e.clientX-b.left)/b.width-1,-1,1);
        localY=q.clamp(2*(e.clientY-b.top)/b.height-1,-1,1);
        block=held=false;lift(true);
        press.touch(m.cfg.reduced);
      },
      move(e,p,dx,dy){
        const r=el.getBoundingClientRect();
        press.move(dx,dy,Math.min(r.width,r.height*1.45),m.cfg);
      },
      end(e,p){
        const tap=e&&inside(e)&&!p.drag&&!held;
        if(!tap)suppress();
        press.lift(!!tap,m.cfg);
      }
    });
    // Existing long-press handlers can indicate that their menu consumed this tap.
    m.consume=()=>{held=true;suppress()};
    m.on(el,'click',e=>{
      if(q.off(el)||(block&&e.detail)){
        e.preventDefault();e.stopImmediatePropagation();block=false;return;
      }
      if(!e.detail)keyboardPulse();
    },true);
    m.undo(()=>{clearTimeout(stopTimer);for(const [k,v,p] of initial)el.style.setProperty(k,v,p)});
    m.step=()=>press.step(m.cfg);
    m.pending=()=>press.wait;
    m.paint=()=>{
      const w=el.clientWidth,h=el.clientHeight, t=press.geometry(m.cfg,!!m.cfg.play);
      const span=Math.min(w,h*1.45),dx=span*t.x,dy=span*t.y;
      lift(press.p.x>0||press.p.t>0||dx!==0||dy!==0||t.pulse!==0);
      const ratio=span/Math.max(w,1);
      const lx=q.clamp(t.x*4+localX*(1-ratio)*t.a,-1,1);
      const ly=q.clamp(t.y*4+localY*(1-ratio)*t.a,-1,1);
      const gain=m.cfg.contentMotion==='fixed'?0:m.cfg.contentMotion==='subtle'?.35:1;
      el.style.setProperty('--qg-tx',dx*gain+'px');el.style.setProperty('--qg-ty',dy*gain+'px');
      el.style.setProperty('--qg-scale',gain===1?t.mark:1+(t.mark-1)*gain);
      el.classList.toggle('qg-bare',m.cfg.appearance==='interaction');
      lens(w/2+dx,h/2+dy,w,h,1+(t.sx-1)*ratio,t.sy,press.p.x,lx,ly,t.pulse);
    };
    m.undo(()=>el.classList.toggle('qg-bare',hadBare));
  });
})(window.QyinGlass);
