(() => {
  const get = (id) => document.getElementById(id);
  const { reference, recognize, trace } = window.HeartGesture;
  const config = window.HeartLetter;
  const article = get("letter");
  const page = get("letter-page");
  const paper = article.querySelector(".paper-surface");
  const contour = get("paper-contour");
  const attachments = [...article.querySelectorAll(".foil-star, .paperclip")];
  const drawUI = get("draw-ui");
  const instructions = get("draw-instructions");
  const status = get("status");
  const clear = get("clear-heart");
  const surface = get("drawing-surface");
  const image = get("settled-paint");
  const cover = get("ink-cover").getContext("2d");
  const glow = get("heart-glow").getContext("2d");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const hint = instructions.textContent;
  const state = () => document.body.dataset.state;
  const limit = (t) => Math.min(1,Math.max(0,t));
  let width = 0, height = 0, dpr = 1, frame = 0, resizeFrame = 0;
  const traceDuration = 930;
  const traceHold = 120;
  let points = [], pointer, tracing, wipe, sheet = [], track;

  get("salutation").textContent = config.salutation || `亲爱的${window.Journey.content.opening.name}：`;
  get("signature").textContent = config.signature;
  const paragraphs = config.paragraphs.map((text) => {
    const p = document.createElement("p");
    p.textContent = text;
    return p;
  });
  get("paragraphs").append(...paragraphs);
  if (config.date?.text) {
    const date = get("letter-date");
    if (config.date.value) date.dateTime = config.date.value;
    date.textContent = config.date.text;
    date.hidden = false;
  }

  function seeded(seed) {
    return () => {
      seed = (Math.imul(1664525,seed)+1013904223)>>>0;
      return seed/4294967296;
    };
  }

  function createBrush(seed) {
    const rng = seeded(seed);
    const stamp = document.createElement("canvas");
    stamp.width = 112;
    stamp.height = 76;
    const bristles = stamp.getContext("2d");
    bristles.fillStyle = "#000";
    bristles.beginPath();
    bristles.ellipse(56,38,37,26,-.1,0,Math.PI*2);
    bristles.fill();
    bristles.lineCap = "round";
    for (let i=0;i<43;i++) {
      const y = 38+(rng()-.5)*69;
      const length = (16+rng()*45)*Math.sqrt(1-((y-38)/38)**2);
      bristles.globalAlpha = .24+rng()*.76;
      bristles.lineWidth = 1.2+rng()*5.1;
      bristles.beginPath();
      bristles.moveTo(56-length,y);
      bristles.quadraticCurveTo(54,y+(rng()-.5)*15,56+length,y+(rng()-.5)*10);
      bristles.stroke();
    }
    for (let i=0;i<16;i++) {
      bristles.globalAlpha = rng()*.42;
      bristles.fillRect(rng()*112,rng()*76,1+rng()*4,.6+rng()*2);
    }
    return stamp;
  }

  const brushes = [24,59,97,191].map(createBrush);

  function basePaint() {
    cover.globalCompositeOperation = "source-over";
    cover.globalAlpha = 1;
    cover.fillStyle = "#382534";
    cover.fillRect(0,0,width+1,height+1);
    if (!image.naturalWidth) return;
    const scale = Math.max(width/image.naturalWidth,height/image.naturalHeight);
    const w = image.naturalWidth*scale, h = image.naturalHeight*scale;
    cover.drawImage(image,(width-w)*.5,(height-h)*.5,w,h);
  }

  function shapePaper() {
    const { width:w, height:h } = paper.getBoundingClientRect();
    if (!w || !h) return;
    const closed = reference({left:0,top:0,width:w,height:h});
    sheet = closed.slice(0,-1);
    contour.setAttribute("points", sheet.map(({x,y}) => x/w+","+y/h).join(" "));
    const lengths = [0];
    for (let i=1;i<closed.length;i++) {
      lengths.push(lengths[i-1]+Math.hypot(closed[i].x-closed[i-1].x,closed[i].y-closed[i-1].y));
    }
    track = { points:closed, lengths };
    updateReadingScroll();
  }

  function updateReadingScroll() {
    const remaining = page.scrollHeight-page.clientHeight;
    page.dataset.moreAbove = page.scrollTop > 1;
    page.dataset.moreBelow = remaining-page.scrollTop > 1;
    const scrollable = remaining > 1;
    page.tabIndex = scrollable ? 0 : -1;
    if (scrollable) {
      page.setAttribute("role","region");
      page.setAttribute("aria-label","信件正文，可滚动");
    } else {
      page.removeAttribute("role");
      page.removeAttribute("aria-label");
    }
  }

  function sizeCanvases() {
    const nextWidth = document.documentElement.clientWidth;
    const nextHeight = window.innerHeight;
    if (width && height && points.length && (nextWidth !== width || nextHeight !== height)) {
      points = points.map((p) => ({ x:p.x*nextWidth/width, y:p.y*nextHeight/height }));
    }
    width = nextWidth;
    height = nextHeight;
    dpr = Math.min(window.devicePixelRatio || 1,2);
    document.body.style.setProperty("--covered-height",height+"px");
    for (const ctx of [cover,glow]) {
      ctx.canvas.width = Math.ceil(width*dpr);
      ctx.canvas.height = Math.ceil(height*dpr);
      ctx.setTransform(dpr,0,0,dpr,0,0);
    }
    shapePaper();
    basePaint();
    if (wipe) {
      wipe.plan = planWipe();
      wipe.index = 0;
      eraseTo(state() === "reading" ? 1 : wipe.progress);
    }
    renderGlow(wipe?.progress ?? 0);
  }

  function renderGlow(progress = 0) {
    glow.clearRect(0,0,width,height);
    if (!["drawing","tracing","wiping"].includes(state())) return;
    glow.lineJoin = "round";
    glow.lineCap = "round";
    if (state() === "drawing") {
      const {left,top} = paper.getBoundingClientRect();
      const {stroke} = paperTrack(left,top,1);
      glow.lineWidth = 1.6;
      glow.setLineDash([2,6.5]);
      glow.strokeStyle = points.length ? "rgba(255,247,226,.41)" : "rgba(255,247,226,.80)";
      glow.shadowColor = "rgba(39,21,32,.8)";
      glow.shadowBlur = 3*dpr;
      glow.stroke(stroke);
      glow.shadowBlur = 0;
      glow.setLineDash([]);
      if (!points.length) return;
    }

    if (state() === "drawing" || (state() === "tracing" && tracing.progress < .18 && !reduced.matches)) {
      const freehand = new Path2D();
      trace(freehand,points);
      if (points.length === 1) freehand.arc(points[0].x,points[0].y,1.15,0,Math.PI*2);
      drawLight(freehand,state() === "drawing" ? 1 : 1-limit(tracing.progress/.18));
    }
    if (state() === "drawing") return;

    const completion = state() === "tracing" ? tracing.progress : 1;
    const { left,top } = paper.getBoundingClientRect();
    const { stroke, tip } = paperTrack(left,top,completion);
    const opacity = state() === "wiping" ? 1-limit((progress-.24)/.47) : 1;
    drawLight(stroke,opacity);
    if (completion > 0 && completion < 1 && !reduced.matches) {
      const head = new Path2D();
      head.arc(tip.x,tip.y,width < 600 ? 2.15 : 2.7,0,Math.PI*2);
      glow.save();
      glow.fillStyle = "#fffdf3";
      glow.shadowColor = "#fff2db";
      glow.shadowBlur = 15*dpr;
      glow.fill(head);
      glow.restore();
    }
  }

  // Both the moving light and the eraser use the same polygon that clips the actual paper.
  function paperTrack(left,top,progress) {
    const { points:line, lengths } = track;
    const end = progress*lengths.at(-1);
    const stroke = new Path2D();
    stroke.moveTo(left+line[0].x,top+line[0].y);
    let i = 1;
    for (;i<line.length && lengths[i]<=end;i++) stroke.lineTo(left+line[i].x,top+line[i].y);
    if (i===line.length) {
      stroke.closePath();
      return {stroke};
    }
    const a = line[i-1], b = line[i];
    const fraction = (end-lengths[i-1])/Math.max(.001,lengths[i]-lengths[i-1]);
    const tip = { x:left+a.x+(b.x-a.x)*fraction, y:top+a.y+(b.y-a.y)*fraction };
    stroke.lineTo(tip.x,tip.y);
    return {stroke,tip};
  }

  function drawLight(stroke,opacity) {
    const weight = width < 600 ? 2.75 : 3.3;
    glow.save();
    glow.shadowColor = "#fff6e2";
    glow.shadowBlur = 16*dpr;
    glow.globalAlpha = opacity*.62;
    glow.strokeStyle = "#fff0df";
    glow.lineWidth = weight*1.85;
    glow.stroke(stroke);
    glow.shadowBlur = 6*dpr;
    glow.globalAlpha = opacity*.84;
    glow.lineWidth = weight*1.27;
    glow.stroke(stroke);
    glow.shadowBlur = 0;
    glow.globalAlpha = opacity;
    glow.strokeStyle = "#fffefa";
    glow.lineWidth = weight;
    glow.stroke(stroke);
    glow.restore();
  }

  function planWipe() {
    const rand = seeded(810);
    const rect = paper.getBoundingClientRect();
    const scroll = window.scrollY;
    const {stroke:heart} = paperTrack(rect.left,rect.top+scroll,1);
    const center = {left:rect.left,top:rect.top+scroll,width:rect.width,height:rect.height};
    const anchor = {x:center.left+center.width*.49,y:center.top+center.height*.46};
    const decor = attachments.map((item) => item.getBoundingClientRect());
    function distanceFromPaper(x,y) {
      const px = x-rect.left, py = y-rect.top-scroll;
      let inside = false, distance = Infinity;
      for (let i=0,j=sheet.length-1;i<sheet.length;j=i++) {
        const a=sheet[j], b=sheet[i], dx=b.x-a.x, dy=b.y-a.y;
        if ((a.y>py)!==(b.y>py) && px<(dx*(py-a.y))/dy+a.x) inside=!inside;
        const t=limit(((px-a.x)*dx+(py-a.y)*dy)/(dx*dx+dy*dy));
        distance=Math.min(distance,(px-a.x-t*dx)**2+(py-a.y-t*dy)**2);
      }
      if (inside) return 0;
      const decoration = Math.min(...decor.map((d) => Math.hypot(
        Math.max(0,d.left-x,x-d.right), Math.max(0,d.top+scroll-y,y-d.bottom-scroll)
      )));
      return Math.max(0,Math.min(Math.sqrt(distance),decoration)-16);
    }
    const pitch = Math.max(12,Math.min(20,width*.039));
    const fringe = Math.max(31,Math.min(93,width*.095));
    const plan = [];

    function arrange(x,y,time,inside,alpha) {
      plan.push({
        x:x+(rand()-.5)*pitch*.32,y:y+(rand()-.5)*pitch*.32,time,inside,alpha,
        angle:(rand()-.5)*.65+.14*Math.sin(y/31),
        w:pitch*(3.2+rand()*1.34),h:pitch*(2.85+rand()*.49),
        brush:brushes[Math.floor(rand()*brushes.length)],
      });
    }

    // First pass follows the actual closed stroke. Outside the heart the paint is still intact.
    const span = Math.max(center.width,center.height);
    for (let y=center.top-pitch;y<=Math.min(center.top+center.height+pitch,height+pitch);y+=pitch) {
      for (let x=center.left-pitch;x<=center.left+center.width+pitch;x+=pitch) {
        const ripple = Math.hypot((x-anchor.x)*.72,y-anchor.y)/span;
        arrange(x,y,.10+ripple*.715+rand()*.125,true,1);
      }
    }

    // Neighboring brush passes overlap over the paper, with drier, staggered marks at the perimeter.
    const top = rect.top+scroll, bottom = Math.min(rect.bottom+scroll,height+pitch);
    const radiusX = Math.max(Math.abs(rect.left-anchor.x),Math.abs(rect.right-anchor.x),.5*center.width);
    const radiusY = Math.max(Math.abs(top-anchor.y),Math.abs(bottom-anchor.y),.5*center.height);
    for (let y=Math.max(-pitch,top-fringe);y<=Math.min(height+pitch,bottom+fringe);y+=pitch) {
      for (let x=Math.max(-pitch,rect.left-fringe);x<=Math.min(width+pitch,rect.right+fringe);x+=pitch) {
        const edge = distanceFromPaper(x,y)/fringe;
        if (edge && edge > .46+rand()*.60) continue;
        const distance = Math.hypot((x-anchor.x)/radiusX,(y-anchor.y)/radiusY);
        const time = .57+.345*limit(distance*.72)+rand()*.079;
        arrange(x,y,time,false,1-edge*.76);
      }
    }
    return { heart, marks:plan.sort((a,b) => a.time-b.time) };
  }

  function eraseTo(progress) {
    const { heart, marks } = wipe.plan;
    cover.globalCompositeOperation = "destination-out";
    while (wipe.index < marks.length && marks[wipe.index].time <= progress) {
      const mark = marks[wipe.index++];
      cover.save();
      if (mark.inside) cover.clip(heart);
      cover.globalAlpha = mark.alpha;
      cover.translate(mark.x,mark.y);
      cover.rotate(mark.angle);
      cover.drawImage(mark.brush,-mark.w*.5,-mark.h*.5,mark.w,mark.h);
      cover.restore();
    }
    cover.globalCompositeOperation = "source-over";
  }

  function display(ms) {
    frame = 0;
    if (state() === "tracing") {
      const elapsed = ms-tracing.start;
      tracing.progress = reduced.matches ? 1 : limit(elapsed/traceDuration);
      if (elapsed >= (reduced.matches ? traceHold : traceDuration+traceHold)) {
        document.body.dataset.state = "wiping";
        status.textContent = "爱心描好了，正在揭开信件。";
        wipe = { start:performance.now(), progress:0, index:0, plan:planWipe() };
      }
      renderGlow();
      request();
      return;
    }
    if (!wipe) {
      renderGlow();
      return;
    }
    if (state() !== "wiping") return;
    wipe.progress = reduced.matches ? 1 : limit((ms-wipe.start)/1560);
    eraseTo(wipe.progress);
    renderGlow(wipe.progress);
    if (wipe.progress < 1) {
      request();
      return;
    }
    document.body.dataset.state = "reading";
    drawUI.hidden = true;
    article.inert = false;
    updateReadingScroll();
    article.removeAttribute("aria-hidden");
    status.textContent = "信件已揭开，可以阅读。";
    get("salutation").focus({ preventScroll:true });
    glow.canvas.hidden = true;
  }

  function request() { if (!frame) frame = requestAnimationFrame(display); }

  function reject(message) {
    instructions.textContent = message;
    status.textContent = message;
    clear.hidden = !points.length;
    request();
  }

  function release() {
    const id = pointer;
    pointer = undefined;
    if (id !== undefined && surface.hasPointerCapture(id)) surface.releasePointerCapture(id);
  }

  function clearStroke() {
    points = [];
    release();
    reject(hint);
  }

  function beginReveal() {
    if (state() !== "drawing") return;
    if (document.activeElement?.closest("#draw-ui")) document.activeElement.blur();
    release();
    document.body.dataset.state = "tracing";
    status.textContent = "正在描出信纸的爱心轮廓。";
    surface.hidden = true;
    drawUI.inert = true;
    const exit = drawUI.animate([{opacity:1},{opacity:0}],{duration:reduced.matches ? 90 : 220,fill:"both",easing:"ease-out"});
    exit.finished.then(() => { drawUI.hidden = true; });
    tracing = { start:performance.now(), progress:0 };
    request();
  }

  function addPoint(event) {
    const latest = points.at(-1);
    if (!latest || Math.hypot(event.clientX-latest.x,event.clientY-latest.y) >= 1.5) {
      points.push({ x:event.clientX, y:event.clientY });
    }
  }

  function showDrawing() {
    document.body.dataset.state = "drawing";
    surface.hidden = drawUI.hidden = false;
    drawUI.animate([{opacity:0},{opacity:1}],{
      duration:reduced.matches ? 90 : 220,easing:"ease-out",
    });
    get("draw-title").focus({preventScroll:true});
    request();
  }

  window.Journey.receivePaint = async (src) => {
    image.src = src;
    await image.decode();
    sizeCanvases();
  };
  document.addEventListener("journey:active", () => {
    showDrawing();
  }, {once:true});

  surface.addEventListener("pointerdown", (event) => {
    if (state() !== "drawing" || !event.isPrimary || event.button !== 0 || pointer !== undefined) return;
    clearStroke();
    pointer = event.pointerId;
    surface.setPointerCapture(pointer);
    addPoint(event);
    request();
  });
  surface.addEventListener("pointermove", (event) => {
    if (event.pointerId !== pointer) return;
    const samples = event.getCoalescedEvents?.();
    if (samples?.length) samples.forEach(addPoint);
    else addPoint(event);
    request();
  });
  surface.addEventListener("pointerup", (event) => {
    if (event.pointerId !== pointer) return;
    addPoint(event);
    release();
    if (recognize(points,paper.getBoundingClientRect())) beginReveal();
    else reject("沿这颗爱心的虚线画一圈，回到起点附近。");
  });
  surface.addEventListener("pointercancel", clearStroke);
  surface.addEventListener("lostpointercapture", (event) => {
    if (event.pointerId === pointer) clearStroke();
  });
  clear.addEventListener("click", clearStroke);
  get("assist").addEventListener("click", beginReveal);
  window.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && state() === "drawing") clearStroke();
  });
  window.addEventListener("resize", () => {
    cancelAnimationFrame(resizeFrame);
    resizeFrame = requestAnimationFrame(() => {
      if (pointer !== undefined) clearStroke();
      sizeCanvases();
    });
  });
  reduced.addEventListener("change", request);
  page.addEventListener("scroll",updateReadingScroll,{passive:true});
  new ResizeObserver(shapePaper).observe(article);
  image.addEventListener("load",sizeCanvases);
  sizeCanvases();
  document.body.classList.add("paint-ready");
})();
