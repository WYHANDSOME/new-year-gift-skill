(() => {
  const defaults = window.GIFT_CONFIG;
  const assetBase = new URL(".", document.currentScript.src);
  const params = new URLSearchParams(location.search);
  const name = params.get("name")?.trim().slice(0, 60) || defaults.name;
  const requestedAge = params.get("age");
  const age = /^\d{1,3}$/.test(requestedAge ?? "") ? Number(requestedAge) : defaults.age;
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");

  const opening = document.querySelector("#opening");
  const invitation = document.querySelector("#invitation");
  const screen = document.querySelector("#player-screen");
  const rig = opening.querySelector(".rig");
  const cord = rig.querySelector(".cord");
  const openingCopy = opening.querySelector(".opening-copy");
  const screenWash = screen.querySelector(".lcd-paper");
  const paperCard = invitation.querySelector(".paper-card");
  const start = document.querySelector("#start");
  const masthead = document.querySelector(".masthead");
  const openingChapter = document.querySelector(".opening-chapter");
  const inviteTools = document.querySelector(".invite-tools");
  const lcdState = document.querySelector("#lcd-state");
  const lcdTitle = document.querySelector("#lcd-title");
  const inviteTitle = document.querySelector("#invite-title");
  const theme = document.querySelector('meta[name="theme-color"]');
  const sound = document.querySelector("#sound");
  const soundLabel = document.querySelector("#sound-label");
  const status = document.querySelector("#status");
  const audio = window.Journey.audio;
  const photo = document.querySelector("#photo");
  const photoInput = document.querySelector("#photo-input");
  const giftButton = document.querySelector("#open-gift");
  giftButton.disabled = true;
  const ageLabel = document.querySelector("#age");
  const ageStamp = ageLabel.closest(".age-stamp");
  let currentPhotoUrl;
  let photoSelection = 0;
  let scene = "opening";
  document.querySelectorAll("[data-name]").forEach((element) => {
    element.textContent = name;
  });
  screen.querySelectorAll(".lcd-ticker > span").forEach((element) => {
    element.textContent = `Happy Birthday to ${name} · A little gift prepared for you · `;
  });
  photo.alt = `${name}’s birthday photo`;
  photo.addEventListener("load",()=>{
    const ratio=photo.naturalWidth/photo.naturalHeight;
    photo.closest(".polaroid").dataset.shape=ratio<.92?"portrait":ratio>1.12?"wide":"square";
  });
  photo.loading="lazy";
  photo.src = new URL(defaults.photo, assetBase);
  photo.style.objectFit = defaults.fit || "contain";
  photo.style.objectPosition = defaults.position || "50% 50%";
  ageLabel.classList.toggle("compact", String(age).length > 2);
  ageLabel.setAttribute("aria-label", `Age ${age}`);

  const newYear=defaults.occasion==="newyear-2027";
  const keepsake=newYear || defaults.occasion==="anniversary";
  if(keepsake){
    document.body.classList.add(newYear?"newyear":"anniversary");
    const card=document.createElement("anniversary-card");
    for(const [key,value] of Object.entries({recipient:name,photo:photo.src,date:defaults.date,message:defaults.blessing,fit:defaults.fit,position:defaults.position})){
      if(value)card.setAttribute(key,value);
    }
    if(newYear){
      card.setAttribute("newyear","");
      card.setAttribute("waiting","");
    }
    paperCard.querySelector(".paper-contents").hidden=true;
    card.append(giftButton);
    paperCard.append(card);
    giftButton.textContent="打开礼物　↗";
    start.setAttribute("aria-label",newYear?"播放音乐，打开新年贺卡":"播放音乐，打开纪念日贺卡");
    screen.querySelector(".lcd-top > span").textContent=newYear?"FM: 2027":"FM: TOGETHER";
    screen.querySelectorAll(".lcd-ticker > span").forEach(el=>el.textContent=`${newYear?"Happy New Year":"Happy Anniversary"} · For ${name} · `);
    document.querySelector(".note-sign").textContent=newYear?"Happy New Year!":"Happy anniversary ♡";
  }
  // Start after the frame is interactive so a slow photo cannot block the record.
  const cardPhoto=paperCard.querySelector("anniversary-card")?.shadowRoot.querySelector("figure img")||photo;
  const coverReady=new Promise(resolve=>{
    window.addEventListener("load",async()=>{
      cardPhoto.fetchPriority="high";
      cardPhoto.loading="eager";
      try{await cardPhoto.decode()}
      catch{
        cardPhoto.src=photo.src;
        await cardPhoto.decode().catch(()=>{});
      }
      resolve();
    },{once:true});
  });
  function updateSound() {
    const playing = !audio.paused && !audio.ended && !audio.error;
    sound.dataset.playing = playing;
    soundLabel.textContent = playing ? "Sound on" : "Sound off";
    sound.setAttribute("aria-label", playing ? "Pause music" : "Play music");
  }

  function playMusic() {
    window.Journey.play().catch(() => {
      status.textContent = "Music could not start. You can retry with the Sound button.";
      updateSound();
    });
  }

  function scatterConfetti() {
    const colors = ["#ad3650", "#304397", "#d69b3d", "#7e8c56", "#d87a88"];
    const fragment = document.createDocumentFragment();

    for (let index = 0; index < 12; index += 1) {
      const piece = document.createElement("i");
      piece.style.setProperty("--left", `${3 + (index * 37 % 94)}%`);
      piece.style.setProperty("--size", `${6 + index % 7}px`);
      piece.style.setProperty("--color", colors[index % colors.length]);
      piece.style.setProperty("--delay", `${(index * 59) % 530}ms`);
      piece.style.setProperty("--fall", `${1480 + (index * 131) % 830}ms`);
      piece.style.setProperty("--turn", `${index * 41}deg`);
      piece.style.setProperty("--drift", `${(index * 31) % 113 - 56}px`);
      piece.style.setProperty("--distance", `${148 + (index * 87) % 228}px`);
      fragment.append(piece);
    }

    invitation.querySelector(".confetti").replaceChildren(fragment);
  }

  function showInvitation() {
    opening.hidden = true;
    opening.classList.remove("playing", "is-leaving");
    opening.style.removeProperty("--opening-top");
    opening.inert = true;
    invitation.inert = false;
    openingChapter.hidden = true;
    inviteTools.hidden = false;
    scene = "invitation";
    document.body.dataset.scene = scene;
    theme.content = "#e0e3ce";
    invitation.classList.add("arrived");
    requestAnimationFrame(() => requestAnimationFrame(() => {
      if (scene !== "invitation") return;
      if(keepsake){
        if(newYear){
          const card=paperCard.querySelector("anniversary-card");
          card.removeAttribute("waiting");
          card.setAttribute("playing","");
          const year=card.shadowRoot.querySelector("strong");
          const drop=year.getAnimations().find(a=>a.animationName==="year-drop");
          if(drop){
            const hand=card.shadowRoot.querySelector(".minute").getAnimations()[0];
            let tick=-1, landed=false;
            function syncClock(){
              if(scene!=="invitation"||drop.playState==="idle")return;
              const step=Math.floor((hand?.effect.getComputedTiming().progress??1)*9);
              if(step>tick&&step<9){
                tick=step;
                window.Journey.cue?.("clockTick");
              }
              if(!landed&&drop.currentTime>=2900){
                landed=true;
                window.Journey.cue?.("yearLand");
              }
              if(!landed&&drop.playState!=="finished")requestAnimationFrame(syncClock);
            }
            requestAnimationFrame(syncClock);
            drop.finished.then(()=>{
              if(scene!=="invitation" || !card.hasAttribute("playing"))return;
              invitation.setAttribute("data-age-landed","");
              giftButton.disabled=false;
              giftButton.focus({preventScroll:true});
            }).catch(()=>{});
            return;
          }
        }
        invitation.setAttribute("data-age-landed","");
        giftButton.disabled=false;
        giftButton.focus({preventScroll:true});
        return;
      }
      ageLabel.textContent = age;
      ageStamp.hidden = false;
      invitation.classList.add("age-reveal");
      const calm = reduceMotion.matches;
      const lift = calm ? 27 : Math.max(92,ageStamp.getBoundingClientRect().top-Math.max(32,innerHeight*.10));
      const drop = ageStamp.animate(calm ? [
        {opacity:.72,transform:`translateY(${-lift}px)`},
        {opacity:1,transform:"none"},
      ] : [
        {opacity:1,transform:`translateY(${-lift}px) rotate(-9deg)`,easing:"cubic-bezier(.40,.04,.82,.58)"},
        {offset:.65,transform:"translateY(4%) scale(1.09,.88)"},
        {offset:.78,transform:"translateY(-12%) scale(.99,1.02)"},
        {offset:.90,transform:"translateY(0) scale(1.025,.97)"},
        {transform:"none"},
      ],{duration:calm ? 380 : 980,fill:"both"});
      drop.finished.then(() => {
        if (scene !== "invitation") return;
        invitation.setAttribute("data-age-landed","");
        giftButton.disabled = false;
        drop.cancel();
      }).catch(() => {});
    }));
    window.scrollTo(0, 0);
    inviteTitle.focus({ preventScroll: true });
  }

  async function openInvitation() {
    opening.style.setProperty("--opening-top", `${-window.scrollY}px`);
    opening.classList.add("is-leaving");
    invitation.inert = true;
    invitation.hidden = false;

    if (reduceMotion.matches) {
      const fade = opening.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 230, fill: "forwards" });
      await fade.finished;
      showInvitation();
      fade.cancel();
      return;
    }

    // Keep the relative camera cues while starting the celebration 500 ms sooner.
    const duration = 2030;
    const cameraDuration = 1850;
    const screenBounds = screen.getBoundingClientRect();
    const rigBounds = rig.getBoundingClientRect();
    const targetX = screenBounds.left + screenBounds.width / 2;
    const targetY = screenBounds.top + screenBounds.height / 2;
    const shiftX = innerWidth / 2 - targetX;
    const shiftY = innerHeight / 2 - targetY;
    const zoom = Math.min(2.65, Math.max(1.6,innerWidth/screenBounds.width*1.32));
    const options = { duration: cameraDuration, fill: "forwards" };
    const offset = (ms) => ms / duration;

    invitation.classList.add("in-screen");
    rig.style.transformOrigin = `${targetX - rigBounds.left}px ${targetY - rigBounds.top}px`;

    // Uniform screen-space travel avoids a large jump near the perspective plane.
    const push = rig.animate([
      {transform:"translate3d(0,0,0) rotate(0deg) scale(1)",easing:"cubic-bezier(.22,.65,.4,1)"},
      {offset:.19,transform:"translate3d(-5px,-14px,0) rotate(-3deg) scale(1.04)",easing:"cubic-bezier(.36,0,.22,1)"},
      {offset:.82,transform:`translate3d(${shiftX}px,${shiftY}px,0) rotate(0deg) scale(${zoom})`},
      {transform:`translate3d(${shiftX}px,${shiftY}px,0) rotate(0deg) scale(${zoom})`}
    ], options);
    const cableLag = cord.animate([
      { rotate: "0deg", translate: "0 0" },
      { rotate: "0deg", translate: "0 0", offset: offset(95) },
      { rotate: "4deg", translate: "0 8px", offset: offset(320), easing: "cubic-bezier(.23, 1, .32, 1)" },
      { rotate: "-1deg", translate: "0 -2px", offset: offset(570) },
      { rotate: "0deg", translate: "0 0", offset: offset(775) },
      { rotate: "0deg", translate: "0 0" },
    ], options);
    const exitCopy = openingCopy.animate([
      { opacity: 1, offset: 0 },
      { opacity: 1, offset: offset(215) },
      { opacity: 0, offset: offset(755) },
      { opacity: 0 },
    ], options);
    const exitHeader = masthead.animate([
      { opacity: 1 }, { opacity: 0, offset: offset(740) }, { opacity: 0 },
    ], options);
    const warmPaper = screenWash.animate([
      { opacity: 0 }, { opacity: 0, offset: offset(785) }, { opacity: .83, offset: offset(1630) }, { opacity: .83 },
    ], options);
    const fadeDisplay = [".lcd-top", ".lcd-center", ".lcd-bottom"].map((selector) =>
      screen.querySelector(selector).animate([
        { opacity: 1 },
        { opacity: 1, offset: offset(855) },
        { opacity: .18, offset: offset(1240) },
        { opacity: 0, offset: offset(1460) },
        { opacity: 0 },
      ], options),
    );
    // A full-bleed paper dissolve replaces the animated rectangular mask.
    const reveal = invitation.animate([
      {opacity:0},{opacity:0,offset:.46,easing:"ease-in-out"},
      {opacity:1,offset:.79},{opacity:1}
    ],options);
    const entry = paperCard.animate([
      {transform:"translate3d(0,9px,0) scale(.82)"},
      {transform:"translate3d(0,9px,0) scale(.82)",offset:.45,easing:"cubic-bezier(.22,.6,.28,1)"},
      {transform:"translate3d(0,0,0) scale(1)"}
    ],options);
    const tracks=[push,cableLag,exitCopy,exitHeader,warmPaper,...fadeDisplay,reveal,entry];
    const firstFrame=document.timeline.currentTime;
    tracks.forEach(track=>{track.startTime=firstFrame});
    const appear=setTimeout(()=>invitation.classList.add("arrived"),cameraDuration*.57);
    await push.finished;
    clearTimeout(appear);
    rig.style.removeProperty("will-change");
    scatterConfetti();
    invitation.classList.remove("in-screen");
    invitation.style.removeProperty("clip-path");
    paperCard.style.removeProperty("transform");
    showInvitation();
    tracks.forEach((track) => track.cancel());
    rig.style.removeProperty("transform-origin");
    masthead.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 220 });
  }

  const cueLine=screen.querySelector(".lcd-cue");
  const skip=document.createElement("button");
  skip.type="button";
  skip.className="skip-music";
  skip.textContent="静音继续 →";
  skip.hidden=true;
  openingCopy.append(skip);
  let failed=false, attempt=0;
  function refresh(){
    if(scene!=="opening"&&scene!=="buffering")return;
    const pending=scene==="buffering";
    const error=failed||!!audio.error;
    const target=Math.min(audio.duration||3,3);
    const seconds=audio.buffered.length&&audio.buffered.start(0)<.1?audio.buffered.end(0):0;
    const percent=Math.min(100,Math.floor(seconds/target*100));
    const loading=!!audio.src&&!error&&(pending||audio.readyState<3||percent<100);
    opening.classList.toggle("preparing",loading);
    lcdState.textContent=error?"RETRY":loading?"LOADING "+percent+"%":"STANDBY";
    cueLine.textContent=error?"▶ TAP TO RETRY":pending?"BUFFERING…":loading?"▶ TAP TO START":"▶ READY TO PLAY";
    if(error)skip.hidden=false;
  }
  const events=["progress","canplay","loadedmetadata","error","suspend"];
  events.forEach(type=>audio.addEventListener(type,refresh));
  window.addEventListener("pagehide",()=>events.forEach(type=>audio.removeEventListener(type,refresh)));
  refresh();
  skip.onclick=()=>startOpening(true);
  async function startOpening(silent=false) {
    if(scene!=="opening"&&!(silent&&scene==="buffering"))return;
    const id=++attempt;
    scene="buffering";
    start.setAttribute("aria-disabled","true");
    skip.hidden=true;
    if(silent)audio.pause();
    if(!silent&&!audio.src){await window.Journey.play();window.Journey.cue?.("play")}
    if(!silent&&audio.src){
      if(failed||audio.error)audio.load();
      failed=false;
      refresh();
      let timer;
      const fallback=setTimeout(()=>{skip.hidden=false},3500);
      try{
        await Promise.race([window.Journey.play(),new Promise((_,reject)=>{
          timer=setTimeout(reject,12000);
        })]);
        if(id!==attempt)return;
        window.Journey.cue?.("play");
      }catch{
        if(id!==attempt)return;
        audio.pause();
        failed=true;
        scene="opening";
        start.removeAttribute("aria-disabled");
        refresh();
        return;
      }finally{
        clearTimeout(timer);
        clearTimeout(fallback);
      }
    }
    skip.hidden=true;
    opening.classList.remove("preparing");
    scene = "playing";
    start.setAttribute("aria-disabled", "true");
    opening.classList.add("playing");
    lcdState.textContent = silent||!audio.src?"WELCOME":"NOW PLAYING";
    lcdTitle.textContent = `For ${name}`;
    status.textContent = newYear ? "新年快乐" : keepsake ? "纪念日快乐" : `Happy Birthday to ${name}. Opening your invitation.`;
    if (!reduceMotion.matches) {
      rig.style.willChange = "transform";
    }
    await Promise.race([coverReady,new Promise(resolve=>setTimeout(resolve,2500))]);
    if(id===attempt)window.setTimeout(openInvitation, reduceMotion.matches ? 185 : 350);
  }

  function resetOpening() {
    attempt++; failed=false; skip.hidden=true;
    audio.pause();
    if (audio.readyState > 0) audio.currentTime = 0;
    scene = "opening";
    document.body.dataset.scene = scene;
    theme.content = "#79172e";
    invitation.hidden = true;
    invitation.classList.remove("arrived","age-reveal");
    invitation.removeAttribute("data-age-landed");
    if(newYear){
      const card=paperCard.querySelector("anniversary-card");
      card.removeAttribute("playing");
      card.setAttribute("waiting","");
    }
    ageStamp.hidden = true;
    ageLabel.textContent = "";
    giftButton.disabled = true;
    openingChapter.hidden = false;
    inviteTools.hidden = true;
    opening.hidden = false;
    opening.inert = false;
    start.removeAttribute("aria-disabled");
    refresh();
    window.scrollTo(0, 0);
    start.focus({ preventScroll: true });
  }

  async function replacePhoto() {
    const file = photoInput.files[0];
    if (!file) return;
    const selection = ++photoSelection;
    photoInput.value = "";
    const localUrl = URL.createObjectURL(file);
    const candidate = new Image();
    candidate.src = localUrl;
    try {
      await candidate.decode();
      if (selection !== photoSelection) {
        URL.revokeObjectURL(localUrl);
        return;
      }
      if (currentPhotoUrl) URL.revokeObjectURL(currentPhotoUrl);
      currentPhotoUrl = localUrl;
      photo.src = localUrl;
      status.textContent = "Birthday photo updated for this preview.";
    } catch {
      URL.revokeObjectURL(localUrl);
      if (selection === photoSelection) {
        status.textContent = "This photo could not be opened. Try a browser-supported image such as JPG or PNG.";
      }
    }
  }

  start.addEventListener("click", ()=>startOpening());
  document.querySelector("#replay").addEventListener("click", resetOpening);
  sound.addEventListener("click", () => {
    if (audio.paused) playMusic();
    else audio.pause();
  });
  ["playing", "pause", "error"].forEach((event) => audio.addEventListener(event, updateSound));
  document.querySelector("#change-photo").addEventListener("click", () => photoInput.click());
  photoInput.addEventListener("change", replacePhoto);
  giftButton.addEventListener("click", () => {
    if (invitation.hasAttribute("data-age-landed")) window.Journey.advance("invitation");
  });
  window.addEventListener("pagehide", () => {
    for (const event of ["playing","pause","error"]) audio.removeEventListener(event,updateSound);
    if (currentPhotoUrl) URL.revokeObjectURL(currentPhotoUrl);
  }, {once:true});
  updateSound();
})();
