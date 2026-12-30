(() => {
  const chapterRoot = document.querySelector("#chapters");
  const props = document.querySelector("#props");
  const audio = document.querySelector("#journey-audio");
  const music = document.querySelector("#music");
  const retry = document.querySelector("#retry");
  const status = document.querySelector("#status");
  const content = window.GIFT_JOURNEY_CONTENT;

  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const edition = new URLSearchParams(location.search).get("view");
  const release = new URL(document.currentScript.src).search;
  const layout = edition === "pc" || edition === "mobile" ? edition : matchMedia("(max-width: 680px)").matches ? "mobile" : "pc";
  const flow = ["opening","claw","globe","scratch","fireworks","letter"];
  const titles = {
    opening:"音乐播放器与新年邀请",claw:"回忆抓娃娃机",globe:"回忆地球",
    scratch:"新年幸运卡",fireworks:"许愿烟火",letter:"写给你的信",
  };
  const actions = { opening:"invitation",claw:"golden",globe:"ticket",scratch:"scratch",fireworks:"fireworks" };
  const records = new Map();
  let active;
  let switching = false;
  let resume;
  if (content.opening.bgm) audio.src = new URL(content.opening.bgm,new URL("chapters/opening/",location.href)).href;
  audio.volume = .58;
  if(audio.src) audio.load();

  // Reserve the first requests for the song and card. Warm covers before extra photos.
  let warming=false;
  function warmAlbums(){
    if(warming)return;
    warming=true;
    const covers=[], extras=[];
    for(const key of ["claw","globe"]){
      const base=new URL("chapters/"+key+"/",location.href);
      for(const item of content[key]||[]){
        const pics=item.photos||[];
        const cover=pics[item.cover||0]?.src||item.photo;
        if(cover)covers.push(new URL(cover,base).href);
        for(const pic of pics)if(pic.src)extras.push(new URL(pic.src,base).href);
      }
    }
    const queue=[...new Set([...covers,...extras])];
    async function worker(){
      while(queue.length){
        const src=queue.shift();
        const image=new Image();
        image.fetchPriority="low";
        image.src=src;
        await image.decode().catch(()=>{});
      }
    }
    worker(); worker();
  }
  if(audio.src){
    audio.addEventListener("canplay",warmAlbums,{once:true});
    audio.addEventListener("error",warmAlbums,{once:true});
  }
  setTimeout(warmAlbums,audio.src?4500:500);

  // Offsets and lengths are frames in the mono 22050 Hz master.
  const cues = {
    "play": [0, 3947],
    "paper": [4203, 6567],
    "move": [11026, 2756],
    "miss": [14038, 5865],
    "drop": [20159, 6938],
    "photo": [27353, 11245],
    "gold": [38854, 20947],
    "globe": [60057, 25136],
    "pin": [85449, 12347],
    "mileage": [98052, 14332],
    "type": [112640, 496],
    "ticket": [113392, 26680],
    "land": [140328, 4189],
    "tear": [144773, 3990],
    "toScratch": [149019, 4630],
    "scratch": [153905, 2337],
    "prize": [156498, 15081],
    "slide": [171835, 13340],
    "wish": [185431, 4335],
    "match": [190022, 8820],
    "fuse": [199098, 21168],
    "launch": [220522, 31531],
    "burst": [252309, 34177],
    "spark": [286742, 14050]
  };
  const bankURL=new URL("gift-sounds.wav?v=9",document.currentScript.src);
  const effectsGain=.85;
  const cooldown={move:.145,type:.092,scratch:.11,spark:.47};
  const last=new Map();
  let sound, bus, bank, loading, variation=0;
  const fetchBank=()=>fetch(bankURL).then(r=>r.ok?r.arrayBuffer():null).catch(()=>null);
  let bytes=fetchBank();
  function unlockSound(){
    try {
      if(!bytes&&!bank)bytes=fetchBank();
      if(!sound){
        sound=new (window.AudioContext||window.webkitAudioContext)();
        bus=sound.createGain();
        bus.gain.value=effectsGain;
        const limiter=sound.createDynamicsCompressor();
        limiter.threshold.value=-6;
        limiter.knee.value=4;
        limiter.ratio.value=10;
        limiter.attack.value=.003;
        limiter.release.value=.12;
        bus.connect(limiter).connect(sound.destination);
      }
      sound.resume().catch(()=>{});
      if(!loading)loading=bytes.then(data=>data&&sound.decodeAudioData(data)).then(decoded=>{
        if(!decoded)throw Error("Missing gift audio");
        bank=decoded;
        bytes=null;
      }).catch(()=>{loading=null;bytes=fetchBank();});
    } catch { /* Silent fallback for unsupported browsers. */ }
  }
  // Short mechanical ticks and a bright bell on landing, routed through the SFX bus.
  function newYearSound(name){
    const tick=name==="clockTick";
    const rate=sound.sampleRate;
    const buffer=sound.createBuffer(1,Math.floor(rate*(tick ? .058 : .72)),rate);
    const samples=buffer.getChannelData(0);
    // A glass bell at contact, then a lighter glint on the rebound.
    function bell(t,hz){
      if(t<0)return 0;
      const p=2*Math.PI*hz*t;
      return (1-Math.exp(-1600*t))*(Math.exp(-9*t)*Math.sin(p)
        +.36*Math.exp(-17*t)*Math.sin(2.01*p)+.15*Math.exp(-36*t)*Math.sin(3.83*p));
    }
    for(let i=0;i<samples.length;i++){
      const t=i/rate, wave=x=>Math.sin(2*Math.PI*x);
      const noise=(Math.random()*2-1)*Math.exp(-t*300);
      samples[i]=tick
        ? .09*(noise+Math.exp(-t*105)*(wave(1160*t)+.46*wave(2080*t)))
        : (.135*bell(t,1046.5)+.075*bell(t-.139,1568)+.025*noise)*Math.min(1,(samples.length-i)/(.025*rate));
    }
    const source=sound.createBufferSource();
    source.buffer=buffer;
    source.connect(bus);
    source.start();
  }
  function cue(name){
    if(name==="clockTick"||name==="yearLand"){
      if(bus&&(!audio.src||!audio.paused)&&!audio.muted&&!document.hidden)newYearSound(name);
      return;
    }
    if(!bus||(audio.src&&audio.paused)||audio.muted||document.hidden||!Object.hasOwn(cues,name))return;
    if(!bank){
      const requested=performance.now();
      loading?.then(()=>{if(bank && performance.now()-requested<220)cue(name);});
      return;
    }
    const now=sound.currentTime;
    if(now-(last.get(name)??-1)<(cooldown[name]||.045))return;
    last.set(name,now);
    try {
      const [offset,length]=cues[name];
      const voice=sound.createBufferSource();
      voice.buffer=bank;
      if(cooldown[name]||name==="pin"){
        const pitches=name==="pin"?[1,1.12246,1.33484,1.4983]:[1,.94,1.06,.99];
        voice.playbackRate.value=pitches[variation++%4];
      }
      voice.connect(bus);
      voice.start(now,offset/22050,length/22050);
      // 不做"闪避"(ducking):事件音效播放时不再压低 BGM,背景音乐音量保持稳定。
    } catch { /* A sound must never block a chapter. */ }
  }
  function syncEffects(){
    if(bus)bus.gain.setTargetAtTime((audio.src&&audio.paused)||audio.muted||document.hidden?0:effectsGain,sound.currentTime,.012);
  }
  for(const event of ["play","pause","volumechange"]) audio.addEventListener(event,syncEffects);
  document.addEventListener("visibilitychange",syncEffects);

  async function play() {
    unlockSound();
    music.hidden = false;
    if(audio.src) await audio.play(); else {audio.muted=false;syncEffects();syncMusic()}
  }

  function syncMusic() {
    const playing = (!audio.src||!audio.paused) && !audio.muted && !audio.ended && !audio.error;
    music.setAttribute("aria-pressed", String(playing));
    music.setAttribute("aria-label", playing ? "暂停背景音乐" : "继续播放背景音乐");
  }
  for (const event of ["play","pause","ended","error"]) audio.addEventListener(event,syncMusic);
  music.addEventListener("click", () => {
    if(!audio.src){audio.muted=!audio.muted;syncMusic();return}
    if (!audio.paused) audio.pause();
    else play().catch(() => { status.textContent = "音乐没有播放，请再试一次。"; });
  });

  function cacheFrame(key) {
    if (!key || records.has(key)) return records.get(key);
    const element = document.createElement("iframe");
    element.className = "chapter";
    element.title = titles[key];
    element.allow = "autoplay";
    element.tabIndex = -1;
    element.inert = true;
    element.setAttribute("aria-hidden","true");
    const record = { key,element };
    record.ready = new Promise((resolve,reject) => {
      element.addEventListener("load", async () => {
        try {
          if (!element.contentWindow.Journey) throw Error("Chapter entry did not load.");
          if (key === "scratch" && !element.contentDocument.querySelector("#scratch-board .tile")) {
            throw Error("Scratch card did not initialize.");
          }
          const doc = element.contentDocument;
          if(key!=="opening") for (const img of doc.querySelectorAll("img[src]")) await img.decode().catch(() => {});
          resolve();
        } catch(error) { reject(error); }
      },{once:true});
    });
    if (key === "globe") {
      let resolve;
      record.globeReady = new Promise((done) => { resolve = done; });
      record.resolveGlobe = resolve;
    }
    record.ready.catch(() => {});
    records.set(key,record);
    element.src = `chapters/${key}/${layout}/index.html${release}`;
    chapterRoot.append(element);
    return record;
  }

  function locate(doc) {
    return Array.from(records.values()).find((record) => record.element.contentDocument === doc);
  }

  function captureSphere(doc,canvas,radius,orbit) {
    const record = locate(doc);
    if (!record?.resolveGlobe) return;
    // The globe provides the same renderer for the miniature and the flight.
    record.sphere = { radius,canvas,...orbit };
    record.resolveGlobe();
    record.resolveGlobe = null;
  }

  async function globeModel() {
    const record = cacheFrame("globe");
    await readyFor(record);
    return record.sphere;
  }

  function activate(record) {
    active = record;
    document.body.dataset.chapter = record.key;
    document.body.dataset.transition = "";
    const frame = record.element;
    frame.classList.add("active");
    frame.style.removeProperty("opacity");
    frame.style.removeProperty("transform-origin");
    frame.getAnimations().forEach((animation) => animation.cancel());
    frame.style.zIndex = "1";
    frame.tabIndex = 0;
    frame.inert = false;
    frame.removeAttribute("aria-hidden");
    if(record.key==="fireworks"){
      const sounds={"paper-load":"wish","match-light":"match",fuse:"fuse","lift-off":"launch",burst:"burst"};
      frame.contentDocument.addEventListener("wish-fireworks:cue",event=>cue(sounds[event.detail.name]));
    }
    frame.contentDocument.dispatchEvent(new Event("journey:active"));
    if (record.key !== "letter") {
      frame.contentWindow.focus();
      const focus = frame.contentDocument.querySelector(
        { opening:"#start", claw:"#joystick", scratch:".tile", fireworks:"#wish" }[record.key]
      );
      if (record.key !== "fireworks" && record.key !== "globe") focus?.focus({preventScroll:true});
    }
    status.textContent = titles[record.key];
    cacheFrame(flow[flow.indexOf(record.key)+1]);
  }

  async function readyFor(record) {
    let timer;
    try {
      await Promise.race([
        Promise.all([record.ready,record.globeReady]),
        new Promise((_,reject) => { timer = setTimeout(() => reject(Error("Chapter load timed out.")),10000); }),
      ]);
    } finally { clearTimeout(timer); }
  }

  async function advance(doc,action,payload) {
    const from = locate(doc);
    if (!from || from !== active || switching || actions[from.key] !== action) return;
    switching = true;
    from.element.inert = true;
    retry.hidden = true;
    const nextKey = flow[flow.indexOf(from.key)+1];
    const to = cacheFrame(nextKey);
    try {
      await readyFor(to);
      document.body.dataset.transition = action;
      to.element.style.zIndex = "2";
      cue({invitation:"paper",golden:"globe",ticket:"toScratch",scratch:"slide"}[action]);
      await window.JourneyTransitions[action]({ from,to,payload,props,calm:calm.matches });
      if (payload?.wishField) payload.wishField.value = "";
      from.element.remove();
      records.delete(from.key);
      activate(to);
    } catch(error) {
      to.element.remove();
      records.delete(nextKey);
      from.element.getAnimations().forEach((animation) => animation.cancel());
      from.element.inert = false;
      document.body.dataset.transition = "";
      resume = () => advance(doc,action,payload);
      retry.hidden = false;
      retry.focus();
      status.textContent = "下一章暂时没有载入。";
      console.error(error);
    } finally {
      props.replaceChildren();
      switching = false;
    }
  }

  window.GiftJourney = { content,audio,play,cue,advance,captureSphere,globeModel };
  retry.addEventListener("click", () => resume?.());
  syncMusic();
  const opening = cacheFrame("opening");
  readyFor(opening).then(() => activate(opening)).catch(() => {
    retry.hidden = false;
    retry.textContent = "重新打开礼物";
    resume = () => location.reload();
  });
})();
