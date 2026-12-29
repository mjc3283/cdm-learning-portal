(function(){
 const path=location.pathname;const subject=path.startsWith("/rm")?"RM":path.startsWith("/ms")?"MS":null;if(!subject)return;
 const get=(k,n)=>{try{return localStorage.getItem(k)||(()=>{const v=Array.from(crypto.getRandomValues(new Uint8Array(n)),x=>x.toString(16).padStart(2,"0")).join("");localStorage.setItem(k,v);return v;})();}catch{return Array.from(crypto.getRandomValues(new Uint8Array(n)),x=>x.toString(16).padStart(2,"0")).join("");}};
 const anon=get("cdm_anon_v1",16),session=get("cdm_session_v1",12);let lesson=null,last=Date.now(),sent=0;
 function send(type,extra={}){const now=Date.now();const duration=Math.min(3600,Math.floor((now-last)/1000));last=now;const data={subject,event_type:type,lesson_id:lesson,anon_id:anon,session_id:session,...extra};try{fetch("/api/events",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(data),keepalive:true}).catch(()=>{});}catch{}}
 function label(){const h=document.querySelector("h1");return (h&&h.textContent||document.title).trim().slice(0,150);}
 send("page_view");
 let previous=label();const observer=new MutationObserver(()=>{const next=label();if(next&&next!==previous){previous=next;lesson=next;send("lesson_open");}});observer.observe(document.body,{subtree:true,childList:true,characterData:true});
 document.addEventListener("click",e=>{const el=e.target.closest("button,a");if(!el)return;const t=(el.innerText||el.getAttribute("aria-label")||"").trim().toLowerCase();if(/check answer|submit answer|check response|submit quiz/.test(t)){send("quiz_attempt");}else if(/next lesson|previous lesson|prev lesson/.test(t)){lesson=label();send("lesson_open");}},true);
 document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="hidden"){const d=Math.min(3600,Math.floor((Date.now()-last)/1000));if(d>0)send("engagement",{duration_seconds:d});}});
 window.addEventListener("pagehide",()=>{const d=Math.min(3600,Math.floor((Date.now()-last)/1000));if(d>0)send("engagement",{duration_seconds:d});});
})();