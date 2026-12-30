(() => {
  const assetBase = new URL(".", document.currentScript.src);
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const desktop = document.body.dataset.edition === "pc";
  const arcade = document.querySelector(".arcade");
  const controlDeck = document.querySelector(".control-deck");
  const tray = document.querySelector("#collection-tray");
  const chamber = document.querySelector("#chamber");
  const capsuleLayer = chamber.querySelector(".capsules");
  const arm = chamber.querySelector(".arm");
  const bridge = chamber.querySelector(".bridge");
  const gripper = arm.querySelector(".gripper");
  const claw = window.createClawRenderer(gripper);
  const reticle = chamber.querySelector(".reticle");
  const stick = document.querySelector(".stick");
  const joystick = document.querySelector("#joystick");
  const miniStick = document.querySelector(".machine-stick");
  const stickPivot = joystick.querySelector(".stick-pivot");
  const grab = document.querySelector("#grab");
  const feedback = document.querySelector("#feedback");
  const count = document.querySelector("#count");
  const dots = document.querySelector(".collection-dots");
  const cabinetExit = document.querySelector(".cabinet-exit");
  const reward = document.querySelector("#reward");
  const rewardShell = reward.querySelector(".reward-shell");
  const memory = document.querySelector("#memory");
  const memoryImage = document.querySelector("#memory-image");
  const memoryTitle = document.querySelector("#memory-title");
  const onward = document.querySelector("#continue");

  function makeSlot(entry) {
    const element = document.createElement("div");
    const mark = document.createElement("span");
    element.className = `capsule ${entry.tone}`;
    element.dataset.memory = entry.id;
    mark.textContent = entry.mark;
    element.append(mark);
    capsuleLayer.append(element);
    const photo = entry.photo && new URL(entry.photo, assetBase).href;
    if (photo && !window.Journey) new Image().src = photo;
    return { ...entry, element, photo, taken:false };
  }
  const slots = window.ARCADE_MEMORIES.map(makeSlot);
  const ordinaryTotal = slots.length;
  tray.style.setProperty("--tray-columns",String(ordinaryTotal));
  const dotItems = slots.map(() => document.createElement("i"));
  dots.replaceChildren(...dotItems);
  let golden;
  let goldModel;
  let goldPreparation;
  const notice = document.createElement("dialog");
  notice.className = "gold-notice";
  notice.setAttribute("aria-labelledby","gold-notice-title");
  notice.innerHTML = `<form method="dialog">
    <p id="gold-notice-title">咦？怎么多了一颗金球？</p>
    <button autofocus type="submit">去抓金球</button>
  </form>`;
  document.body.append(notice);
  notice.addEventListener("close", () => joystick.focus({preventScroll:true}));

  function announceGold() {
    if (notice.open) return;
    notice.showModal();
    window.Journey?.cue?.("gold");
  }

  function setGlobeSkin(element) {
    element.style.setProperty("--globe-skin",`url("${goldModel.skin}")`);
    element.classList.add("journey-gold");
  }
  const traySlots = slots.map(() => {
    const element = document.createElement("span");
    element.className = "tray-slot";
    element.setAttribute("aria-hidden", "true");
    tray.append(element);
    return element;
  });

  const home = { x: 0.51, y: 0.37 };
  const chute = { x: 0.17, y: 0.88 };
  const label = { rose: "爱心球", lilac: "星星球", gold: "月亮球" };
  const keys = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
  const position = { ...home };
  const target = { ...home };
  const direction = { x: 0, y: 0 };
  const stickInput = { x: 0, y: 0 };
  let phase = "aim";
  let joystickPointer;
  let glassPointer;
  let frame = 0;
  let previousFrame = 0;
  let selected;
  let carried;
  let gripping;
  let pendingReward;
  let jaw = 0;
  let descent = 0;
  let swing = 0;
  let collected = 0;
  let width;
  let height;
  let stickLength = 0;
  let stickTravel = 0;

  const clamp = (value, low, high) => Math.max(low, Math.min(value, high));
  const mix = (from, to, amount) => from + (to - from) * amount;
  const travel = (t) => t * t * (3 - 2 * t);
  const easeOut = (t) => 1 - (1 - t) ** 3;
  const floor = (y) => height * (0.55 + 0.375 * y);
  const rail = (y) => height * (0.125 + 0.153 * y);
  const ballInClaw = (railY, line, size) => railY + line + 6 + claw.centerHeight(size) + size * .36;
  const distance = (a, b) => Math.hypot(a.x - b.x, (a.y - b.y) * 0.82);

  function nearest(point) {
    let best;
    let minimum = 0.15;
    for (const prize of slots) {
      if (prize.taken) continue;
      const gap = distance(point, prize);
      if (gap >= minimum) continue;
      best = prize;
      minimum = gap;
    }
    return best;
  }

  function phaseTo(next, message) {
    phase = next;
    arcade.dataset.phase = next;
    controlDeck.dataset.phase = next;
    if (message) feedback.textContent = message;
    grab.setAttribute("aria-disabled", String(next !== "aim" && next !== "complete"));
  }

  function updateTarget() {
    const next = nearest(position);
    if (next === selected) return;
    selected?.element.classList.remove("targeted");
    selected = next;
    selected?.element.classList.add("targeted");
    arcade.dataset.locked = String(Boolean(selected));
    feedback.textContent = selected ? `已对准${selected.bonus ? "神秘金球" : label[selected.tone]}` : "移动至回忆球上方";
  }

  function draw() {
    const railY = rail(position.y);
    const line = height * 0.11 + descent;
    bridge.style.transform = `translateY(${railY}px)`;
    arm.style.transform = `translate(${position.x * width}px, ${railY}px)`;
    arm.style.setProperty("--line", `${line}px`);
    gripper.style.rotate = `${swing}deg`;
    let occluder;
    if (carried) {
      occluder = { x: 0, y: claw.centerHeight(carried.size), radius: carried.size / 2 };
    } else if (gripping && (phase === "down" || phase === "grip")) {
      // The capsule is still on the floor, so its center moves up relative to
      // the descending claw. The two front fingers are always painted over it.
      occluder = {
        x: (gripping.x - position.x) * width,
        y: floor(gripping.y) - gripping.size * .36 - (railY + line + 6),
        radius: gripping.size / 2,
      };
    }
    claw.paint(jaw, gripping?.size ?? slots[0].size, occluder);
    reticle.style.transform = `translate(${position.x * width}px, ${floor(position.y)}px)`;
    if (carried) {
      const angle = swing * Math.PI / 180;
      const radius = claw.centerHeight(carried.size) - claw.swayOrigin();
      const ballX = position.x * width - radius * Math.sin(angle);
      const ballY = ballInClaw(railY, line, carried.size) + radius * (Math.cos(angle) - 1);
      carried.element.style.transform = `translate(${ballX}px, ${ballY}px) rotate(${swing}deg)`;
    }
    if (phase === "aim") updateTarget();
  }

  function measure() {
    width = chamber.clientWidth;
    height = chamber.clientHeight;
    claw.measure();
    for (const prize of slots) {
      prize.size = prize.element.offsetWidth || prize.size || 44;
      if (!prize.taken && prize !== carried) {
        prize.element.style.transform = `translate(${prize.x * width}px, ${floor(prize.y)}px)`;
      }
    }
    draw();
  }

  function moveTarget(x, y) {
    target.x = clamp(x, 0.105, 0.905);
    target.y = clamp(y, 0.08, 0.92);
    requestAim();
  }

  function requestAim() {
    if (frame || phase !== "aim") return;
    previousFrame = 0;
    frame = requestAnimationFrame(stepAim);
  }

  function stepAim(now) {
    frame = 0;
    if (phase !== "aim") return;
    const elapsed = Math.min((now - (previousFrame || now - 16)) / 1000, .034);
    previousFrame = now;
    if (direction.x || direction.y) {
      target.x = clamp(target.x + direction.x * .61 * elapsed, .105, .905);
      target.y = clamp(target.y + direction.y * .82 * elapsed, .08, .92);
    }
    const factor = reduceMotion.matches ? 1 : 1 - Math.exp(-13 * elapsed);
    const dx = target.x - position.x;
    const dy = target.y - position.y;
    if(phase==="aim" && Math.abs(dx)+Math.abs(dy)>.007)window.Journey.cue?.("move");
    position.x = Math.abs(dx) < .0009 ? target.x : position.x + dx * factor;
    position.y = Math.abs(dy) < .0009 ? target.y : position.y + dy * factor;
    swing = reduceMotion.matches ? 0 : mix(swing, clamp(dx * 38, -6, 6), .3);
    draw();
    if (direction.x || direction.y || position.x !== target.x || position.y !== target.y || Math.abs(swing) > .035) {
      frame = requestAnimationFrame(stepAim);
    }
  }

  function aimAt(event) {
    const bounds = chamber.getBoundingClientRect();
    const x = event.clientX - bounds.left;
    const y = event.clientY - bounds.top;
    const clickedCapsule = slots.find((prize) => !prize.taken &&
      Math.hypot(x - prize.x * width, y - (floor(prize.y) - prize.size * .36)) < prize.size * .57);
    if (clickedCapsule) {
      moveTarget(clickedCapsule.x, clickedCapsule.y);
    } else {
      moveTarget(x / width, (y / height - .55) / .375);
    }
  }

  if (desktop) {
    chamber.addEventListener("pointerdown", (event) => {
      if (phase !== "aim" || event.button !== 0 || glassPointer !== undefined) return;
      glassPointer = event.pointerId;
      chamber.focus({ preventScroll: true });
      chamber.setPointerCapture(event.pointerId);
      aimAt(event);
    });
    chamber.addEventListener("pointermove", (event) => {
      if (event.pointerId === glassPointer && phase === "aim") aimAt(event);
    });
    const releaseGlass = (event) => {
      if (event.pointerId !== glassPointer) return;
      if (event.type === "pointerup" && phase === "aim") aimAt(event);
      glassPointer = undefined;
    };
    ["pointerup", "pointercancel", "lostpointercapture"].forEach((event) => {
      chamber.addEventListener(event, releaseGlass);
    });
  }

  function drawStick() {
    const knobX = stickInput.x * stickTravel;
    const knobY = stickInput.y * Math.min(10, stickLength * .82);
    const rise = stickLength - knobY;
    stick.style.transform = `translate(${knobX}px, ${knobY}px)`;
    joystick.style.setProperty("--shaft-length", `${Math.hypot(knobX, rise)}px`);
    joystick.style.setProperty("--shaft-angle", `${Math.atan2(knobX, rise)}rad`);
    const miniX = stickInput.x*5, miniY = stickInput.y*3;
    miniStick.style.setProperty("--mini-stick-x",miniX+"px");
    miniStick.style.setProperty("--mini-stick-y",miniY+"px");
    miniStick.style.setProperty("--mini-shaft-angle",Math.atan2(miniX,8-miniY)+"rad");
    miniStick.style.setProperty("--mini-shaft-length",Math.hypot(miniX,8-miniY)+"px");
  }

  function measureStick() {
    stickLength = stickPivot.offsetTop - stick.offsetTop;
    stickTravel = Math.min(10, joystick.clientWidth * .2);
    drawStick();
  }

  function setStick(x, y, radius = 23) {
    const length = Math.hypot(x, y);
    const limit = Math.max(length, radius);
    const strength = clamp((length - 3) / (radius - 3), 0, 1);
    direction.x = length ? x / length * strength : 0;
    direction.y = length ? y / length * strength : 0;
    stickInput.x = x / limit;
    stickInput.y = y / limit;
    drawStick();
    if (strength) requestAim();
  }

  for (const control of [joystick,miniStick]) {
    control.addEventListener("pointerdown", (event) => {
      if (phase !== "aim" || !event.isPrimary || event.button !== 0 || joystickPointer) return;
      joystickPointer = { id:event.pointerId, x:event.clientX, y:event.clientY, control };
      control.setPointerCapture(event.pointerId);
    });
    control.addEventListener("pointermove", (event) => {
      if (phase !== "aim" || event.pointerId !== joystickPointer?.id) return;
      setStick(event.clientX-joystickPointer.x,event.clientY-joystickPointer.y,control === miniStick ? 17 : 23);
    });
    for (const name of ["pointerup","pointercancel","lostpointercapture"]) {
      control.addEventListener(name, (event) => {
        if (event.pointerId !== joystickPointer?.id) return;
        joystickPointer = undefined;
        setStick(0,0);
      });
    }
  }
  chamber.addEventListener("click", (event) => {
    if (!desktop && phase === "aim" && event.detail) aimAt(event);
  });
  [joystick,miniStick,chamber].forEach((control) => control.addEventListener("keydown", (event) => {
    const axis = keys[event.key];
    if (axis) {
      event.preventDefault();
      if (phase === "aim") moveTarget(target.x + axis[0] * .06, target.y + axis[1] * .085);
    } else if (event.key === " " || event.key === "Enter") {
      event.preventDefault();
      if (!event.repeat) grabPrize();
    }
  }));

  function tween(duration, ease, update) {
    if (reduceMotion.matches) {
      update(1);
      return new Promise((resolve) => setTimeout(resolve, 55));
    }
    return new Promise((resolve) => {
      let started;
      function step(timestamp) {
        started ??= timestamp;
        const progress = Math.min((timestamp - started) / duration, 1);
        update(ease(progress));
        if (progress < 1) requestAnimationFrame(step);
        else resolve();
      }
      requestAnimationFrame(step);
    });
  }

  function glide(to, duration) {
    const from = { ...position };
    return tween(duration, travel, (value) => {
      position.x = mix(from.x, to.x, value);
      position.y = mix(from.y, to.y, value);
      swing = reduceMotion.matches ? 0 : Math.sin(value * Math.PI) * clamp((to.x - from.x) * 13, -6, 6);
      draw();
    });
  }

  function lowerTo(next, duration, ease) {
    const from = descent;
    return tween(duration, ease, (value) => {
      descent = mix(from, next, value);
      draw();
    });
  }

  function gripTo(next, duration) {
    const from = jaw;
    return tween(duration, easeOut, (value) => {
      jaw = mix(from, next, value);
      draw();
    });
  }

  function updateCollection() {
    count.textContent = `${collected} / ${ordinaryTotal}`;
    dotItems.forEach((dot, index) => dot.classList.toggle("filled", index < collected));
  }

  async function rollOutReward(prize) {
    pendingReward = prize;
    phaseTo("roll", "回忆球正在滚出");
    rewardShell.className = `capsule reward-shell ${prize.tone}`;
    rewardShell.firstElementChild.textContent = prize.mark;
    if (prize.bonus) setGlobeSkin(rewardShell);
    reward.setAttribute("aria-label", prize.bonus ? "点亮金球，进入回忆地球" : `打开${label[prize.tone]}里的回忆`);
    reward.disabled = true;
    reward.hidden = false;

    if (!reduceMotion.matches) {
      const opening = cabinetExit.getBoundingClientRect();
      const resting = reward.getBoundingClientRect();
      const x = opening.left + opening.width / 2 - (resting.left + resting.width / 2);
      const y = opening.top + opening.height * .66 - (resting.top + resting.height / 2);
      const direction = Math.sign(-x);
      const duration = desktop ? 950 : 670;
      const revolutions = Math.max(1, Math.min(3, Math.round(Math.abs(x) / (Math.PI * resting.width))));
      const roll = reward.animate([
        { opacity: 0, transform: `translate(${x}px,${y - 2}px) scale(.42)`, easing: "ease-out" },
        { opacity: 1, transform: `translate(${x + direction * 7}px,${y + 8}px) scale(.54)`, offset: .19, easing: "cubic-bezier(.5,.05,.74,.45)" },
        { opacity: 1, transform: `translate(${x * .26}px,${y * .05 + 9}px) scale(.93)`, offset: .57, easing: "ease-out" },
        { opacity: 1, transform: `translate(${direction * 7}px,-5px) scale(1.02)`, offset: .78, easing: "ease-out" },
        { opacity: 1, transform: "translate(0,0) scale(1)" },
      ], { duration });
      rewardShell.animate([
        { transform: `rotate(${direction * -360 * revolutions}deg)` },
        { transform: "rotate(0deg)" },
      ], { duration, easing: "cubic-bezier(.23, 1, .32, 1)" });
      await roll.finished;
    }

    reward.disabled = false;
    phaseTo("ready", prize.bonus ? "点一下金球" : desktop ? "点击右侧回忆球" : "点击机柜出口旁的回忆球");
    reward.focus({ preventScroll: true });
  }

  function openMemory() {
    if (phase !== "ready" || !pendingReward) return;
    const prize = pendingReward;
    if (prize.bonus) {
      window.Journey.advance("golden", { anchor: rewardShell });
      return;
    }
    const source = reward.getBoundingClientRect();
    phaseTo("reveal", "回忆已打开");
    window.showAlbum(memoryImage,prize,assetBase);
    memoryImage.alt = prize.alt;
    memoryTitle.textContent = prize.title || "";
    memoryTitle.hidden = !memoryTitle.textContent;
    memory.setAttribute("aria-labelledby", memoryTitle.hidden ? "memory-index" : "memory-title");
    document.querySelector("#memory-caption").textContent = prize.caption;
    document.querySelector("#memory-text").textContent = prize.text;
    const viewing = collected + 1;
    document.querySelector("#memory-index").textContent = `已打开 ${viewing} / ${ordinaryTotal} 段回忆`;
    onward.firstChild.textContent = viewing === ordinaryTotal ? "回到机台 " : "继续抓取 ";
    memory.showModal();
    window.Journey.cue?.("photo");
    if (viewing === ordinaryTotal && !golden) {
      goldPreparation = window.Journey.globeModel().then((model) => {
        goldModel = model;
        golden = makeSlot({ ...window.Journey.content.goldenCapsule, bonus:true, mark:"" });
        setGlobeSkin(golden.element);
        slots.push(golden);
        measure();
        golden.element.animate([{opacity:0},{opacity:1}],{duration:reduceMotion.matches ? 1 : 460,easing:"ease-out"});
        return true;
      }).catch(() => false);
    }
    if (reduceMotion.matches) return;
    const paper = memory.getBoundingClientRect();
    const fromX = source.left + source.width / 2 - (paper.left + paper.width / 2);
    const fromY = source.top + source.height / 2 - (paper.top + paper.height / 2);
    memory.animate([
      { opacity: 0, transform: `translate(${fromX}px,${fromY}px) scale(.38) rotate(6deg)` },
      { opacity: 1, offset: .38 },
      { opacity: 1, transform: "translate(0,0) scale(1) rotate(0)" },
    ], { duration: 525, easing: "cubic-bezier(.23, 1, .32, 1)" });
  }

  function resumeAiming(message) {
    selected?.element.classList.remove("targeted");
    selected = undefined;
    target.x = position.x;
    target.y = position.y;
    phaseTo("aim", message);
    if (message) arcade.dataset.locked = "false";
    else draw();
  }

  async function grabPrize() {
    if (phase !== "aim") return;
    const prize = nearest(target);
    gripping = prize;
    phaseTo("position", "机械臂定位中");
    cancelAnimationFrame(frame);
    frame = 0;
    setStick(0, 0);
    await glide(prize || target, 190);
    phaseTo("down", "抓爪下降中");
    const size = prize?.size ?? slots[0].size;
    const reach = floor(position.y) - ballInClaw(rail(position.y), height * .11, size);
    await lowerTo(Math.max(0, reach), 510, travel);
    phaseTo("grip", prize ? "抓到了！" : "抓爪合拢");
    await gripTo(1, 165);
    if (!prize) window.Journey.cue?.("miss");

    if (prize) {
      carried = prize;
      prize.element.style.zIndex = "4";
      prize.element.classList.remove("targeted");
    }
    phaseTo("lift", prize ? "抓到了 · 提升中" : "收回抓爪");
    await lowerTo(0, 480, easeOut);
    if (!prize) {
      await gripTo(0, 140);
      resumeAiming("这次抓空了，再试一次");
      return;
    }

    phaseTo("carry", "送往取物口");
    await glide(chute, 550);
    phaseTo("release", "球落进取物口");
    const dropFrom = ballInClaw(rail(position.y), height * .11, prize.size);
    carried = undefined;
    await Promise.all([
      gripTo(0, 160),
      tween(375, (t) => t * t, (value) => {
        const y = mix(dropFrom, height * .88, value);
        const scale = mix(1, .6, value);
        prize.element.style.transform = `translate(${chute.x * width}px, ${y}px) rotate(${value * 34}deg) scale(${scale})`;
        prize.element.style.opacity = String(1 - value ** 3);
      }),
    ]);
    prize.taken = true;
    window.Journey?.cue?.("drop");
    prize.element.hidden = true;
    await rollOutReward(prize);
  }

  grab.addEventListener("click", grabPrize);
  reward.addEventListener("click", openMemory);
  memory.querySelector(".close-memory").addEventListener("click", () => memory.close());
  onward.addEventListener("click", () => memory.close());
  memory.addEventListener("close", async () => {
    if (phase !== "reveal" || !pendingReward) return;
    const prize = pendingReward;
    const source = reward.getBoundingClientRect();
    const slot = traySlots[collected];
    const destination = slot.getBoundingClientRect();
    const saved = rewardShell.cloneNode(true);
    saved.classList.replace("reward-shell", "saved-shell");
    phaseTo("store", "回忆球正在放入盘中");
    pendingReward = undefined;
    reward.hidden = true;
    if (!reduceMotion.matches) {
      const souvenir = rewardShell.cloneNode(true);
      souvenir.classList.add("flying-ball");
      Object.assign(souvenir.style, {
        left: `${source.left}px`, top: `${source.top}px`,
        width: `${source.width}px`, height: `${source.height}px`,
      });
      document.body.append(souvenir);
      const dx = destination.left + destination.width / 2 - source.left - source.width / 2;
      const dy = destination.top + destination.height / 2 - source.top - source.height / 2;
      const scale = destination.width / source.width;
      await souvenir.animate([
        { transform: "translate(0,0) scale(1)" },
        { transform: `translate(${dx * .58}px,${dy * .46 - 21}px) scale(${mix(1, scale, .53)}) rotate(13deg)`, offset: .56 },
        { transform: `translate(${dx}px,${dy}px) scale(${scale}) rotate(0)` },
      ], { duration: 450, easing: "cubic-bezier(.37, 0, .63, 1)", fill: "forwards" }).finished;
      souvenir.remove();
    }
    slot.append(saved);
    slot.removeAttribute("aria-hidden");
    slot.setAttribute("role", "img");
    slot.setAttribute("aria-label", `已收藏：${prize.title || prize.text || prize.alt}`);
    collected += 1;
    updateCollection();
    if (collected === ordinaryTotal) {
      const [available] = await Promise.all([
        goldPreparation,
        new Promise(resolve => setTimeout(resolve,300)),
      ]);
      resumeAiming(available ? "抓住金球" : "地球素材未载入，请重开这份礼物。");
      if (available) announceGold();
    } else {
      resumeAiming("选一个回忆球继续");
    }
    if (!notice.open) grab.focus({ preventScroll: true });
  });
  new ResizeObserver(measure).observe(chamber);
  new ResizeObserver(measureStick).observe(joystick);
  measureStick();
  measure();
  updateCollection();
})();
