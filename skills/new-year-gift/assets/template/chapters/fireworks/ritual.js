(() => {
  const element = (id) => document.getElementById(id);
  const scene = element("ritual");
  const form = element("wish-form");
  const wish = element("wish");
  const writing = element("writing");
  const vessel = element("vessel");
  const match = element("match");
  const prompt = element("prompt");
  const hint = element("prompt-hint");
  const blessing = element("blessing");
  const gift = element("gift-note");
  const copy = window.Journey.content.fireworks;
  blessing.querySelector("h2").textContent = copy.blessing;
  blessing.querySelector("p").textContent = copy.line;
  // Fit the greeting above the sealed note, without measuring during animation frames.
  const headline = blessing.querySelector("h2");
  function fitBlessing() {
    if (blessing.hidden) return;
    const center = parseFloat(getComputedStyle(blessing).top);
    const noteTop = gift.hidden ? scene.clientHeight * .60 :
      parseFloat(getComputedStyle(gift).top) - gift.offsetHeight / 2 - 28;
    const room = Math.max(64, Math.floor(2 * Math.min(center - 24, noteTop - center)));
    blessing.style.setProperty("--reading-room", room + "px");
    headline.style.removeProperty("font-size");
    const fits = () => blessing.scrollHeight <= room;
    if (fits()) return;
    let min = 18, max = Math.floor(parseFloat(getComputedStyle(headline).fontSize));
    while (min < max) {
      const mid = Math.ceil((min + max) / 2);
      headline.style.fontSize = mid + "px";
      if (!fits()) max = mid - 1;
      else min = mid;
    }
    headline.style.fontSize = min + "px";
  }
  const layoutObserver = new ResizeObserver(fitBlessing);
  layoutObserver.observe(scene);
  layoutObserver.observe(gift);
  const next = element("continue");
  const handoff = element("handoff");
  const announce = element("announce");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const sky = window.WishSky.create(scene, ["landscape", "glass-stain", "pigment", "wet-glass", "sparks"].map(element), reduced);
  const matchOffset = { x: 0, y: 0 };
  let drag;
  let lit = false;

  const stage = () => scene.dataset.state;
  const setState = (state) => { scene.dataset.state = state; };
  const wait = (duration) => new Promise((resolve) => setTimeout(resolve, duration));
  const ease = "cubic-bezier(.2,.74,.28,1)";
  const cue = (name) => scene.dispatchEvent(new CustomEvent("wish-fireworks:cue", { bubbles: true, detail: { name } }));
  const local = (item) => {
    const rect = item.getBoundingClientRect();
    const bounds = scene.getBoundingClientRect();
    return { x: rect.left - bounds.left + rect.width/2, y: rect.top - bounds.top + rect.height/2 };
  };
  const normalized = (p) => ({ x: p.x / scene.clientWidth, y: p.y / scene.clientHeight });
  const fusePoints = () => [local(element("fuse-root")), local(element("fuse-tip"))];

  function fly(item, keyframes, duration) {
    return item.animate(keyframes, { duration, fill: "both", easing: ease });
  }

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (stage() !== "write") return;
    const value = wish.value.trim();
    if (!value) {
      wish.setCustomValidity("请先写下一条愿望。");
      wish.reportValidity();
      return;
    }
    const source = form.getBoundingClientRect();
    const bounds = scene.getBoundingClientRect();
    const paper = document.createElement("div");
    paper.className = "paper-flight";
    paper.setAttribute("aria-hidden", "true");
    paper.style.cssText = `left:${source.left-bounds.left}px;top:${source.top-bounds.top}px;width:${source.width}px;height:${source.height}px`;
    paper.textContent = value;
    scene.append(paper);
    writing.hidden = true;
    setState("load");
    announce.textContent = "正在把愿望装进烟花。";
    cue("paper-load");
    if (reduced.matches) {
      await fly(paper,[{ opacity: .9 },{ opacity: 0 }],280).finished;
    } else {
      const fold = fly(paper,[
        { transform: "rotate(-1.35deg) scale(1)" },
        { offset: .46, transform: "translateY(-6px) rotate(2deg) scale(.61,.9)", borderRadius: "8%" },
        { transform: "translateY(-17px) rotate(13deg) scale(.103,.61)", borderRadius: "41% 40% 28% 27%" },
      ],460);
      await fold.finished;
      const mouth = local(element("socket"));
      const origin = { x: source.left-bounds.left+source.width/2, y: source.top-bounds.top+source.height/2 };
      const dx = mouth.x-origin.x, dy = mouth.y-origin.y;
      await fly(paper,[
        { transform: "translateY(-17px) rotate(13deg) scale(.103,.61)", borderRadius: "41% 40% 28% 27%" },
        { offset: .67, transform: `translate(${dx}px,${dy-24}px) rotate(-9deg) scale(.064,.29)`, borderRadius: "47%", opacity: 1 },
        { transform: `translate(${dx}px,${dy+12}px) rotate(-4deg) scale(.058,.1)`, borderRadius: "48%", opacity: 0 },
      ],475).finished;
    }
    paper.remove();
    scene.setAttribute("data-loaded", "");
    await wait(reduced.matches ? 55 : 195);
    setState("light");
    prompt.textContent = "点燃火柴，把愿望送上天空";
    prompt.hidden = false;
    hint.hidden = false;
    match.hidden = false;
    match.focus({ preventScroll: true });
    sky.setFuse(fusePoints);
  });

  wish.addEventListener("input", () => wish.setCustomValidity(""));

  function moveMatch(x,y) {
    matchOffset.x = x; matchOffset.y = y;
    match.style.setProperty("--match-x-offset", x+"px");
    match.style.setProperty("--match-y-offset", y+"px");
  }

  function kindle() {
    if (lit) return;
    lit = true;
    match.setAttribute("data-lit", "");
    hint.hidden = true;
    prompt.textContent = "让火柴头轻轻碰一下引线";
    cue("match-light");
  }

  function nearFuse() {
    const head = local(element("match-head"));
    const tip = local(element("fuse-tip"));
    return Math.hypot(tip.x-head.x,tip.y-head.y) <= 22;
  }

  async function ignite() {
    if (stage() !== "light" || scene.hasAttribute("data-burning")) return;
    drag = undefined;
    match.removeAttribute("data-dragging");
    scene.setAttribute("data-burning", "");
    prompt.textContent = "愿望，就要出发了。";
    announce.textContent = "引线已点燃。";
    cue("fuse");
    const burnTime = reduced.matches ? 360 : 1160;
    sky.burn(burnTime);
    await fly(match,[{ opacity: 1 }, { opacity: 0 }],reduced.matches ? 120 : 245).finished;
    match.hidden = true;
    await wait(burnTime-(reduced.matches ? 120 : 245));
    sky.setFuse();
    await launch();
  }

  match.addEventListener("pointerdown", (event) => {
    if (event.button !== 0 || drag || scene.hasAttribute("data-burning")) return;
    kindle();
    drag = { id:event.pointerId, x:event.clientX, y:event.clientY, startX:matchOffset.x, startY:matchOffset.y };
    match.setAttribute("data-dragging", "");
    match.setPointerCapture(event.pointerId);
  });
  match.addEventListener("pointermove", (event) => {
    if (event.pointerId !== drag?.id) return;
    moveMatch(drag.startX + event.clientX-drag.x, drag.startY+event.clientY-drag.y);
    if (nearFuse()) ignite();
  });
  for (const name of ["pointerup","pointercancel","lostpointercapture"]) {
    match.addEventListener(name, (event) => {
      if (event.pointerId !== drag?.id) return;
      drag = undefined;
      match.removeAttribute("data-dragging");
      if (name === "pointerup" && nearFuse()) ignite();
      else moveMatch(0,0);
    });
  }
  function activateMatch() {
    if (drag || scene.hasAttribute("data-burning")) return;
    if (!lit) {
      kindle();
      return;
    }
    const head = local(element("match-head"));
    const tip = local(element("fuse-tip"));
    const start = { ...matchOffset };
    moveMatch(start.x+tip.x-head.x,start.y+tip.y-head.y);
    ignite();
  }
  match.addEventListener("keydown", (event) => {
    if (event.key !== "Enter" && event.key !== " ") return;
    event.preventDefault();
    if (!event.repeat) activateMatch();
  });
  match.addEventListener("click", (event) => { if (event.detail === 0) activateMatch(); });

  async function launch() {
    setState("bloom");
    prompt.hidden = true;
    cue("lift-off");
    const from = normalized(local(element("socket")));
    const to = { x: .5, y: .235 };
    if (!reduced.matches) {
      const exhaust = vessel.clientHeight * .97;
      await sky.launch(from,to,1470,exhaust,(head,time) => {
        const baseX = from.x*scene.clientWidth, baseY = from.y*scene.clientHeight;
        const tilt = Math.sin(time*Math.PI*1.6)*6.3;
        vessel.style.transform = `translate(${head.x-baseX}px,${head.y-baseY}px) rotate(${tilt}deg)`;
      });
    } else {
      await fly(vessel,[{ opacity:1 },{ opacity:0 }],290).finished;
    }
    scene.setAttribute("data-lifted", "");
    cue("burst");
    sky.bloom(to.x,to.y,.48,0,true);
    const painted = sky.celebrate();
    await wait(reduced.matches ? 150 : 430);
    blessing.hidden = false;
    blessing.scrollTop = 0;
    fitBlessing();
    fly(blessing,[{ opacity: 0 },{ opacity: 1 }],reduced.matches ? 170 : 650);
    announce.textContent = copy.blessing;
    await painted;
    await wait(reduced.matches ? 290 : 180);
    setState("finale");
    gift.hidden = false;
    fitBlessing();
    cue("finale");
    const calm = reduced.matches;
    fly(gift,calm ? [{opacity:0},{opacity:1}] : [
      { opacity: 0, transform: "translate(-50%,calc(-50% + 18px)) rotate(5deg) scale(.95)" },
      { opacity: 1, transform: "translate(-50%,-50%) rotate(0) scale(1)" },
    ],calm ? 170 : 420);
    next.focus({ preventScroll: true });
  }

  next.addEventListener("click", () => {
    if (stage() !== "finale" || next.disabled) return;
    handoff.hidden = false;
    next.disabled = true;
    window.Journey.advance("fireworks", { scene, note:gift, blessing, wishField:wish });
  });
  element("replay").addEventListener("click", () => {
    [match,vessel,blessing,gift].forEach((item) => item.getAnimations().forEach((animation) => animation.cancel()));
    vessel.style.transform = "";
    sky.reset();
    setState("write");
    for (const flag of ["data-loaded","data-burning","data-lifted"]) scene.removeAttribute(flag);
    match.removeAttribute("data-lit");
    lit = false;
    drag = undefined;
    moveMatch(0,0);
    match.hidden = prompt.hidden = hint.hidden = blessing.hidden = gift.hidden = handoff.hidden = true;
    next.disabled = false;
    announce.textContent = "";
    form.reset();
    writing.hidden = false;
    wish.focus({ preventScroll: true });
  });
  window.addEventListener("scroll", sky.request, { passive: true });
  reduced.addEventListener("change", sky.request);
})();
