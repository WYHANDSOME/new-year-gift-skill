(() => {
  const chapter = document.currentScript.dataset.chapter;
  const entry = window.parent !== window ? window.parent.GiftJourney : undefined;
  if (!entry) return;
  const content = entry.content;
  window.Journey = {
    content,
    get audio() { return entry.audio; },
    play:entry.play, cue:entry.cue,
    advance:(action,payload) => entry.advance(document,action,payload),
    captureSphere:(canvas,radius,orbit) => entry.captureSphere(document,canvas,radius,orbit),
    globeModel:entry.globeModel,
  };
  if(chapter==="scratch" && content.opening?.occasion==="newyear-2027"){
    document.addEventListener("DOMContentLoaded",()=>{
      const title=document.querySelector(".ticket-name");
      if(title)title.textContent="新年幸运卡";
    });
  }
  const variables = {
    opening:"GIFT_CONFIG",claw:"ARCADE_MEMORIES",globe:"GLOBE_MEMORIES",
    scratch:"SCRATCH_REWARDS",letter:"HeartLetter",
  };
  if (variables[chapter]) window[variables[chapter]] = content[chapter];
  document.addEventListener("memory-globe:ticket-collected", (event) => window.Journey.advance("ticket",event.detail));
})();


window.showAlbum = function(img,entry,base){
  const photos=entry.photos?.length?entry.photos:[{src:entry.photo}];
  let index=Math.min(entry.cover||0,photos.length-1);
  // The same dialog is reused for single photos and albums.
  const previousStrip=img.closest(".album-strip");
  if(previousStrip) previousStrip.replaceWith(img);
  const figure=img.parentElement;
  figure.querySelector(".album-nav")?.remove();
  figure.querySelector(".photo-retry")?.remove();
  const retry=document.createElement("button");
  retry.type="button";
  retry.className="photo-retry";
  retry.style.cssText="position:absolute;top:45%;left:50%;transform:translateX(-50%);z-index:5;padding:.6em 1em;background:#fff5e6;color:#452532;border-radius:2em";
  retry.textContent="重新加载照片";
  retry.onclick=e=>{e.stopPropagation();show(0)};
  retry.hidden=true;
  figure.append(retry);
  const nav=document.createElement("div");
  nav.className="album-nav";
  nav.innerHTML='<button type="button" aria-label="上一张">‹</button><span aria-live="polite"></span><button type="button" aria-label="下一张">›</button>';
  const edges=[];
  if(photos.length>1){
    const strip=document.createElement("div");
    strip.className="album-strip";
    img.replaceWith(strip);
    strip.append(img);
    strip.after(nav);
    const depth=Math.min(photos.length-1,3);
    strip.style.setProperty("--depth",depth);
    for(let step=1;step<=depth;step++){
      const button=document.createElement("button");
      button.type="button";
      button.className="album-edge";
      button.style.setProperty("--step",step);
      button.style.zIndex=-step;
      button.setAttribute("aria-label",step===1?"查看下一张照片":"向后翻"+step+"张照片");
      button.onclick=()=>show(step);
      const preview=new Image();
      preview.alt="";
      preview.draggable=false;
      button.append(preview);
      strip.append(button);
      edges.push({step,preview});
    }
  }
  figure.classList.toggle("stacked",photos.length>1);
  function url(i){return new URL(photos[i].src,base).href}

  function show(delta){
    index=(index+delta+photos.length)%photos.length;
    const pic=photos[index], next=url(index);
    const token=img.albumRequest=Symbol();
    img.albumSlide?.cancel();
    nav.querySelector("span").textContent=(index+1)+" / "+photos.length;
    for(const {step,preview} of edges){
      const neighbor=(index+step+photos.length)%photos.length;
      preview.src=url(neighbor);
      preview.style.objectPosition=photos[neighbor].position||"center";
    }
    retry.hidden=true;
    if(!delta)img.style.opacity="0";
    const pre=new Image();
    pre.decoding="async";
    pre.onload=async()=>{
      await pre.decode().catch(()=>{});
      if(token!==img.albumRequest)return;
      img.style.objectFit=pic.fit||"contain";
      img.style.objectPosition=pic.position||"center";
      img.onload=()=>{
        if(token!==img.albumRequest)return;
        figure.classList.toggle("portrait",img.naturalHeight>img.naturalWidth);
        img.style.opacity="1";
        if(delta&&!matchMedia("(prefers-reduced-motion:reduce)").matches)
          img.albumSlide=img.animate([{transform:"translateX("+delta*4+"px)",opacity:.55},{transform:"none",opacity:1}],{duration:220});
      };
      img.onerror=()=>{ if(token===img.albumRequest)retry.hidden=false; };
      img.src=next;
    };
    let retried=false;
    pre.onerror=()=>{
      if(token!==img.albumRequest)return;
      if(retried){retry.hidden=false;return}
      retried=true;
      pre.src=next;
    };
    pre.src=next;
  }
  nav.firstChild.onclick=()=>show(-1);
  nav.lastChild.onclick=()=>show(1);
  let start;
  img.style.touchAction="pan-y";
  img.draggable=false;
  img.onpointerdown=e=>{e.stopPropagation();start=[e.clientX,e.clientY];img.setPointerCapture(e.pointerId)};
  img.onpointercancel=()=>start=null;
  img.onpointerup=e=>{
    if(!start)return;
    const dx=e.clientX-start[0],dy=e.clientY-start[1];start=null;
    if(Math.abs(dx)>32 && Math.abs(dx)>Math.abs(dy)){if(photos.length>1)show(dx<0?1:-1);return}
    if(Math.abs(dx)+Math.abs(dy)>12)return;
    const zoom=document.createElement("dialog");
    zoom.style.cssText="padding:0;background:#17121c;border:none;max-width:96vw;max-height:94dvh";
    const large=new Image();large.src=img.src;large.alt=img.alt;
    large.style.cssText="display:block;max-width:95vw;max-height:92dvh;object-fit:contain";
    zoom.append(large);document.body.append(zoom);
    zoom.onclick=()=>zoom.close();zoom.onclose=()=>zoom.remove();zoom.showModal();
  };
  show(0);
};
