(() => {
  const soft = "cubic-bezier(.23,1,.32,1)";
  const glide = "cubic-bezier(.57,.05,.24,1)";
  const rect = (element) => element.getBoundingClientRect();
  const center = (box) => ({ x:box.left+box.width/2, y:box.top+box.height/2 });
  const px = (point) => `${point.x}px ${point.y}px`;
  const frame = () => new Promise((done) => requestAnimationFrame(done));

  function animate(element,keyframes,duration,easing=soft) {
    return element.animate(keyframes,{duration,easing,fill:"both"}).finished;
  }

  function expose(to,keyframes,duration,easing) {
    return animate(to.element,keyframes,duration,easing);
  }

  async function cross({to}) {
    await expose(to,[{opacity:0},{opacity:1}],180);
  }

  function prop(tag,classes,box,layer) {
    const element = document.createElement(tag);
    element.className = classes;
    Object.assign(element.style,{
      left:`${box.left}px`,top:`${box.top}px`,width:`${box.width}px`,height:`${box.height}px`,
    });
    layer.append(element);
    return element;
  }

  async function invitation({to,props,calm}) {
    const curtain = document.createElement("div");
    curtain.className = "wish-curtain";
    const lid = (direction) => {
      const panel = document.createElement("div");
      panel.className = "eyelid "+direction;
      curtain.append(panel);
      return panel;
    };
    const top = lid("upper"), bottom = lid("lower");
    const line = document.createElement("p");
    line.textContent = "现在闭上眼睛许个愿吧";
    line.setAttribute("role","status");
    curtain.append(line);
    props.append(curtain);

    const open = ["translateY(-104%)","translateY(104%)"];
    const lids = (closing,duration,ease) => Promise.all([top,bottom].map((part,i) => {
      const closed = "translateY(0)";
      return animate(part,closing ? [{transform:open[i]},{transform:closed}] :
        [{transform:closed},{transform:open[i]}],duration,ease);
    }));
    await lids(true,calm ? 1 : 410,"cubic-bezier(.46,.03,.74,.52)");
    await animate(line,[{opacity:0},{opacity:1}],calm ? 100 : 290);
    await new Promise(resolve => setTimeout(resolve,calm ? 1180 : 1380));
    await animate(line,[{opacity:1},{opacity:0}],160);
    to.element.style.opacity = "1";
    await lids(false,calm ? 1 : 540,soft);
  }

  async function golden(context) {
    const {from,to,payload,props,calm} = context;
    if (calm) return cross(context);
    const source = rect(payload.anchor);
    const {radius,canvas,frames} = to.sphere;
    const box = rect(canvas), target = center(box);
    const size = box.width*radius;
    const orb = prop("canvas","gold-pass",{left:target.x-size/2,top:target.y-size/2,width:size,height:size},props);
    const side = Math.round(Math.min(470,Math.max(200,size*(devicePixelRatio || 1))));
    orb.width = orb.height = side;
    const ink = orb.getContext("2d");
    const start = center(source);
    const s0 = source.width/size;
    const duration = 1810;
    canvas.style.visibility = "hidden";

    const draw=index=>{
      ink.clearRect(0,0,side,side);
      ink.drawImage(frames[index],0,0,side,side);
    };
    draw(0);
    const poses = Array.from({length:61},(_,i)=>{
      const t=i/60, travel=t*t*(3-2*t), curve=Math.sin(Math.PI*travel);
      const scale=1/(1+(1/s0-1)*(1-travel)**1.35);
      const x=(start.x-target.x)*(1-travel)+innerWidth*.032*curve;
      const y=(start.y-target.y)*(1-travel)-Math.min(68,size*.17)*curve;
      return {transform:`translate3d(${x}px,${y}px,0) scale(${scale})`};
    });
    const flight=orb.animate(poses,{duration,easing:"linear",fill:"both"});
    const traverse=flight.finished;
    let last=0, request;
    function spin(){
      const t=Math.min(1,Math.max(0,Number(flight.currentTime)/duration));
      const index=Math.round(t*(frames.length-1));
      if(index!==last){draw(index);last=index;}
      if(t<1)request=requestAnimationFrame(spin);
    }
    spin();
    try {
      await Promise.all([
        traverse,
        animate(payload.anchor,[{opacity:0},{opacity:0}],duration),
        animate(from.element,[
          {opacity:1},{offset:.4,opacity:.76},{opacity:0},
        ],duration,"cubic-bezier(.34,.12,.48,1)"),
        expose(to,[{opacity:0},{offset:.39,opacity:0},{offset:.69,opacity:.56},{opacity:1}],duration,"linear"),
      ]);

      cancelAnimationFrame(request);
      draw(frames.length-1);
      canvas.style.visibility = "";
      await frame();
      await animate(orb,[{opacity:1},{opacity:0}],110,"linear");
    } finally {
      cancelAnimationFrame(request);
      frames.length=0;
      canvas.style.visibility = "";
    }
  }

  async function ticket(context) {
    if (context.calm) return cross(context);
    try {
      await flipTicket(context);
    } catch {
      // The prepared scratch card is the destination even when its decorative flip is interrupted.
      const destination = context.to.element;
      destination.getAnimations().forEach(animation => animation.cancel());
      destination.style.removeProperty("transform-origin");
      destination.style.opacity = "1";
      await frame();
    }
  }

  async function flipTicket(context) {
    const {to,payload} = context;
    const stub = payload.stub;
    const close = payload.ticket.closest("dialog").querySelector(".ticket-close");
    const card = to.element.contentDocument.querySelector(".ticket-wrap");
    const first = rect(stub),last = rect(card);
    if (!first.width || !first.height || !last.width || !last.height) throw Error("Invalid ticket geometry");
    const origin = center(first), target = center(last);
    const dx = target.x-origin.x,dy = target.y-origin.y;
    const clip = `inset(${last.top}px ${Math.max(0,innerWidth-last.right)}px ${Math.max(0,innerHeight-last.bottom)}px ${last.left}px round 4px)`;
    to.element.style.transformOrigin = px(target);
    const sx = first.width/last.width,sy = first.height/last.height;
    await Promise.all([
      animate(close,[{opacity:1},{opacity:0}],160),
      animate(payload.ticket.querySelector(".ticket-main"),[
        {opacity:1},{offset:.33,opacity:.82},{opacity:0,transform:"translateX(-28px) rotate(-4deg)"},
      ],575,glide),
      // Animate the actual detached stub, keeping its perforations and barcode on the front face.
      animate(stub,[
        {transform:"translate(7px,4px) rotate(2.6deg)",opacity:1},
        {offset:.22,transform:"translate(22px,-5px) rotate(7deg)",opacity:1},
        {offset:.54,transform:`translate(${dx*.68}px,${dy*.68-17}px) perspective(850px) rotateY(54deg) scale(1.23)`,opacity:1},
        {offset:.64,transform:`translate(${dx*.80}px,${dy*.80-13}px) perspective(850px) rotateY(89deg) scale(1.44)`,opacity:0},
        {opacity:0},
      ],1140,glide),
      expose(to,[
        {transform:`translate(${-dx*.2}px,${-dy*.2-13}px) perspective(850px) rotateY(-89deg) scale(${sx*1.44},${sy*1.44})`,opacity:0,clipPath:clip},
        {offset:.48,transform:`translate(${-dx*.2}px,${-dy*.2-13}px) perspective(850px) rotateY(-89deg) scale(${sx*1.44},${sy*1.44})`,opacity:0,clipPath:clip},
        {offset:.64,transform:`translate(${-dx*.13}px,${-dy*.13-6}px) perspective(850px) rotateY(-64deg) scale(${Math.max(.42,sx*1.6)},${Math.max(.56,sy*1.4)})`,opacity:1,clipPath:clip},
        {transform:"none",opacity:1,clipPath:clip},
      ],1140,glide),
    ]);
    await expose(to,[{clipPath:clip},{clipPath:"inset(0px 0px 0px 0px round 0px)"}],370,soft);
  }

  function copyScratchCard(source,layer) {
    const box = rect(source);
    const host = prop("div","scratch-fold",box,layer);
    const shadow = host.attachShadow({mode:"closed"});
    const card = source.cloneNode(true);
    const copiedCanvases = card.querySelectorAll("canvas");
    source.querySelectorAll("canvas").forEach((canvas,i) => {
      copiedCanvases[i].getContext("2d").drawImage(canvas,0,0);
    });
    card.style.width = box.width+"px";
    card.style.height = box.height+"px";
    const css = [...source.ownerDocument.querySelectorAll('link[rel="stylesheet"]')]
      .filter(link => !new URL(link.href).pathname.endsWith("/chapter.css"))
      .map(link => {
        const clone = document.createElement("link");
        clone.rel = "stylesheet";
        clone.href = link.href;
        return clone;
      });
    const computed = source.ownerDocument.defaultView.getComputedStyle(source);
    for (const name of ["--ink","--berry","--rule","--paper","--ease","--star-cut"]) {
      host.style.setProperty(name,computed.getPropertyValue(name));
    }
    const loaded = css.map(link => new Promise(resolve => {
      link.addEventListener("load",resolve,{once:true});
      link.addEventListener("error",resolve,{once:true});
    }));
    shadow.append(...css,card);
    return {host,ready:Promise.all(loaded)};
  }

  async function scratch(context) {
    const {to,payload,props,calm} = context;
    if (calm) return cross(context);
    const doc = to.element.contentDocument;
    const paper = doc.querySelector(".wish-note"), title = doc.querySelector(".writing h1");
    const source = rect(payload.card), last = rect(paper);
    const origin = center(source),target = center(last);
    const dx = target.x-origin.x,dy = target.y-origin.y;
    const fold = copyScratchCard(payload.card,props);
    fold.host.style.visibility = "hidden";
    const hearts = payload.hearts.map((tile,i) => {
      const box = rect(tile), middle = center(box);
      const token = prop("div","wish-heart",{left:middle.x-24,top:middle.y-24,width:48,height:48},props);
      const face = tile.querySelector(".score");
      const jewel = document.createElement("canvas");
      jewel.width = jewel.height = 100;
      const inset = face.width*.19;
      const edge = face.width-2*inset;
      jewel.getContext("2d").drawImage(face,inset,inset,edge,edge,0,0,100,100);
      const star = document.createElement("i");
      token.append(jewel,star);
      token.style.opacity = "0";
      const x = (innerWidth*(.32+i*.175))-middle.x;
      const y = Math.min(innerHeight*.29,target.y-65) - middle.y - 25*Math.sin(i*1.5);
      return {token,star,jewel,x,y,i};
    });
    await Promise.race([fold.ready,new Promise(resolve=>setTimeout(resolve,200))]);
    fold.host.style.visibility = "";
    paper.style.visibility = "hidden";
    title.style.visibility = "hidden";
    const sx = last.width/source.width, sy = last.height/source.height;
    const aperture = `at ${innerWidth*.5}px ${innerHeight*.25}px`;
    try {
      await Promise.all([
        animate(payload.card,[{opacity:0},{opacity:0}],1290),
        ...hearts.flatMap(({token,star,jewel,x,y,i})=>[
          animate(token,[
            {opacity:0,transform:"scale(.55)"},
            {offset:.15,opacity:1,transform:"translateY(-12px) scale(.84)"},
            {offset:.60,opacity:1,transform:`translate(${x*.68}px,${y*.91-15}px) rotate(${(i-1)*15}deg)`},
            {offset:.84,opacity:1,transform:`translate(${x}px,${y}px) scale(.68)`},
            {opacity:0,transform:`translate(${x}px,${y-6}px) scale(.27)`},
          ],1240+i*83,soft),
          animate(jewel,[{opacity:1},{offset:.58,opacity:1},{offset:.88,opacity:0},{opacity:0}],1240+i*83,"linear"),
          animate(star,[{opacity:0},{offset:.59,opacity:0},{offset:.88,opacity:1},{opacity:0}],1240+i*83,"linear"),
        ]),
        animate(fold.host,[
          {transform:"none",opacity:1},
          {offset:.29,transform:"perspective(1000px) translateY(-14px) rotateX(-6deg) rotateZ(-2deg) scale(.97)",opacity:1},
          {offset:.72,transform:`translate(${dx*.9}px,${dy*.9-5}px) perspective(950px) rotateX(66deg) rotateZ(-2deg) scale(${sx},${sy*1.15})`,opacity:1},
          {offset:.82,transform:`translate(${dx}px,${dy}px) perspective(950px) rotateX(89deg) scale(${sx},${sy})`,opacity:0},
          {opacity:0},
        ],1270,glide),
        expose(to,[
          {opacity:1,clipPath:`ellipse(0 0 ${aperture})`},
          {offset:.16,opacity:1,clipPath:`ellipse(0 0 ${aperture})`},
          {offset:.77,opacity:1,clipPath:`ellipse(145vmax 127vmax ${aperture})`},
          {opacity:1,clipPath:`ellipse(145vmax 127vmax ${aperture})`},
        ],1640,glide),
        new Promise(resolve => setTimeout(resolve,980)).then(() => {
          paper.style.visibility = "";
          title.style.visibility = "";
          return Promise.all([
            animate(paper,[{opacity:0,transform:"perspective(950px) rotateX(-79deg) scale(.98,.95)"},
              {offset:.27,opacity:1},{opacity:1,transform:"perspective(950px) rotateX(0deg) scale(1)"}],475,soft),
            animate(title,[{opacity:0,transform:"translateY(5px)"},{opacity:1,transform:"none"}],585,soft),
          ]);
        }),
      ]);
    } finally {
      paper.style.visibility = "";
      title.style.visibility = "";
    }
  }

  async function livePaint(scene) {
    const box = rect(scene);
    const w = innerWidth,h = innerHeight;
    const canvas = document.createElement("canvas");
    const scale = Math.min(devicePixelRatio || 1,1.75);
    canvas.width = Math.round(w*scale);
    canvas.height = Math.round(h*scale);
    const ink = canvas.getContext("2d");
    ink.scale(scale,scale);
    ink.fillStyle = "#18162d";
    ink.fillRect(0,0,w,h);
    const night = ink.createLinearGradient(w*.46,box.top,w*.54,box.bottom);
    night.addColorStop(0,"#18162d");
    night.addColorStop(.6,"#352441");
    night.addColorStop(1,"#4d3043");
    ink.fillStyle = night;
    ink.fillRect(0,box.top,w,box.height);
    ink.save();
    ink.translate(box.left+box.width*.58,box.top+box.height*.82);
    ink.scale(box.width*.57,box.height*.57);
    const glow = ink.createRadialGradient(0,0,0,0,0,1);
    glow.addColorStop(0,"#844c6354");
    glow.addColorStop(1,"#844c6300");
    ink.fillStyle = glow;
    ink.fillRect(-1,-1,2,2);
    ink.restore();
    const layer = (id) => {
      const item = scene.querySelector("#"+id);
      const bounds = rect(item);
      ink.drawImage(item,bounds.left,bounds.top,bounds.width,bounds.height);
    };
    for (const id of ["landscape","glass-stain","pigment","wet-glass"]) layer(id);
    const grain = new Image();
    grain.src = new URL("../assets/paper.png",scene.ownerDocument.location.href);
    try {
      await grain.decode();
      ink.save();
      ink.globalAlpha = .17;
      ink.translate(box.left,box.top);
      ink.fillStyle = ink.createPattern(grain,"repeat");
      ink.fillRect(0,0,box.width,box.height);
      ink.restore();
    } catch { /* The wet and dry paint remain complete without the paper grain. */ }
    layer("sparks");
    // Carry the actual firework deposits into the letter. Preserve their
    // hue at the margins, with a soft indigo wash only where text is drawn.
    const veil=ink.createLinearGradient(0,0,0,h);
    veil.addColorStop(0,"#20152c99");
    veil.addColorStop(.18,"#24172d8c");
    veil.addColorStop(.37,"#24172d2e");
    veil.addColorStop(.76,"#24172d21");
    veil.addColorStop(1,"#20152c66");
    ink.fillStyle=veil;
    ink.fillRect(0,0,w,h);
    return canvas.toDataURL("image/png");
  }

  async function fireworks({to,payload,calm}) {
    const backdrop = await livePaint(payload.scene);
    await to.element.contentWindow.Journey.receivePaint(backdrop);
    await Promise.all([
      animate(payload.note,calm ? [{opacity:1},{opacity:0}] :
        [{opacity:1,transform:"translate(-50%,-50%)"},{opacity:0,transform:"translate(-50%,calc(-50% + 27px)) rotate(-3deg)"}],
        calm ? 110 : 300),
      animate(payload.blessing,[{opacity:1},{opacity:0}],calm ? 100 : 230),
    ]);
    await frame();
    await animate(to.element,[{opacity:0},{opacity:1}],calm?100:520,"ease-out");
    to.element.style.opacity = "1";
  }

  window.JourneyTransitions = { invitation,golden,ticket,scratch,fireworks };
})();
