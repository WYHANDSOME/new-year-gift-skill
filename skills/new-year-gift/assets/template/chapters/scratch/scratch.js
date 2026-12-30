(() => {
  const { edge, pen, foil, heart, charm } = window.ScratchPrint;
  const prizeCount = 3;
  const panels = [
    { kind: "star", name: "星星" },
    { kind: "heart", name: "爱心", variant: 0 },
    { kind: "bow", name: "丝带结" },
    { kind: "heart", name: "爱心", variant: 1 },
    { kind: "moon", name: "月亮" },
    { kind: "heart", name: "爱心", variant: 2 },
  ];
  const brush = 10;
  const revealAt = .37;
  const sampleSide = 36;
  const sampleStep = edge / sampleSide;
  const allSamples = Array.from({ length: sampleSide ** 2 }, (_, i) => ({
    x: (i % sampleSide + .5) * sampleStep,
    y: (Math.floor(i / sampleSide) + .5) * sampleStep,
  }));
  const foilSamples = allSamples.reduce((total, sample) =>
    total + (Math.hypot(sample.x - edge / 2, sample.y - edge / 2) < edge / 2 ? 1 : 0), 0);
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const board = document.querySelector("#scratch-board");
  const ticket = document.querySelector(".ticket");
  const counter = document.querySelector(".heart-counter");
  const marks = Array.from(counter.children);
  const resultTitle = document.querySelector("#result-title");
  const resultNote = document.querySelector("#result-note");
  const announce = document.querySelector("#announce");
  const progress = document.querySelector("#progress");
  const replay = document.querySelector("#replay");
  const completion = document.querySelector("#completion");
  function syncContinue() {
    const ready = opened.size === panels.length && !rewardQueue.length && !rewardTimer && !currentReward;
    replay.hidden = !ready;
  }
  const rewardDialog = document.querySelector("#reward-dialog");
  const rewardCard = rewardDialog.querySelector(".reward-card");
  const rewardTitle = document.querySelector("#reward-title");
  const rewardMessage = document.querySelector("#reward-message");
  function alignReward() {
    if (!rewardDialog.open) return;
    const line = parseFloat(getComputedStyle(rewardMessage).lineHeight);
    rewardMessage.classList.toggle("long-copy", rewardMessage.offsetHeight > 3.5 * line);
  }
  new ResizeObserver(alignReward).observe(rewardMessage);
  const rewardClose = document.querySelector("#reward-close");
  const opened = new Set();
  const rewardQueue = [];
  let rewardTimer = 0;
  let currentReward;

  function offerReward(index, trigger, delay) {
    if ((rewardDialog.open && currentReward?.index === index) || rewardQueue.some((entry) => entry.index === index)) return;
    const variant = panels[index].variant;
    rewardQueue.push({ index, trigger, reward: window.SCRATCH_REWARDS[variant] });
    syncContinue();
    showNextReward(delay);
  }

  function showNextReward(delay = 0) {
    if (currentReward || rewardTimer || !rewardQueue.length) return;
    rewardTimer = setTimeout(() => {
      rewardTimer = 0;
      currentReward = rewardQueue.shift();
      rewardTitle.textContent = currentReward.reward.title;
      rewardMessage.textContent = currentReward.reward.message;
      rewardDialog.showModal();
      alignReward();

      window.Journey.cue?.("prize");
      const calm = reduced.matches;
      rewardCard.animate(calm
        ? [{ opacity: .5 }, { opacity: 1 }]
        : [{ opacity: .28, transform: "translateY(8px) scale(.98)" }, { opacity: 1, transform: "none" }],
      { duration: calm ? 130 : 220, easing: "cubic-bezier(.2,.78,.27,1)" });
    }, delay);
  }

  rewardClose.addEventListener("click", () => rewardDialog.close());
  rewardDialog.addEventListener("click", (event) => {
    if (event.target === rewardDialog) rewardDialog.close();
  });
  rewardDialog.addEventListener("close", () => {
    const trigger = currentReward?.trigger;
    currentReward = undefined;
    if (rewardQueue.length) showNextReward(reduced.matches ? 0 : 80);
    else {
      syncContinue();
      (replay.hidden ? trigger : replay)?.focus({preventScroll:true});
    }
  });

  function scatter(layer, point, count, spread, speed) {
    if (reduced.matches) return;
    for (let i = 0; i < count; i++) {
      const mote = document.createElement("i");
      const angle = Math.random() * Math.PI * 2;
      const distance = spread * (.48 + Math.random() * .52);
      mote.style.setProperty("--x", point.x + "%");
      mote.style.setProperty("--y", point.y + "%");
      mote.style.setProperty("--size", 1.6 + Math.random() * 2.8 + "px");
      mote.style.setProperty("--color", ["#8e9bb4", "#c6d0df", "#fff7f3", "#d97396"][i % 4]);
      layer.append(mote);
      mote.animate([
        { transform: "none", opacity: .96 },
        { transform: `translate(${Math.cos(angle) * distance}px,${Math.sin(angle) * distance + 8}px) rotate(${angle * 47}deg)`, opacity: 0 },
      ], { duration: speed + Math.random() * 90, easing: "ease-out" }).finished.then(() => mote.remove()).catch(() => {});
    }
  }

  function status(last) {
    const hearts = Array.from(opened).filter((index) => panels[index].kind === "heart").length;
    const done = opened.size === panels.length;
    counter.setAttribute("aria-label", `已找到 ${hearts} 颗爱心`);
    marks.forEach((mark, index) => mark.classList.toggle("found", index < hearts));
    progress.textContent = `${opened.size} / ${panels.length}`;
    progress.hidden = done;
    syncContinue();
    ticket.classList.toggle("complete", done);
    resultTitle.textContent = done ? `你刮出了 ${hearts} 颗爱心` : hearts ? `已找到 ${hearts} 颗爱心` : "每一格都有小惊喜";
    resultNote.textContent = done ? "今天的好运，都留给你。" : hearts === prizeCount ? "爱心已找齐，再看看剩下的惊喜。" : "轻轻划过银箔就能开始。";
    if (!last) return hearts;

    announce.textContent = done
      ? `六格都刮开了。你刮出了 ${hearts} 颗爱心。今天的好运，都留给你。`
      : `第 ${last.number} 格，${last.name}。已刮开 ${opened.size} 格，找到 ${hearts} 颗爱心。`;
    if (last.kind === "heart" && !reduced.matches) {
      marks[hearts - 1].animate([{ transform: "scale(.82)" }, { offset: .58, transform: "scale(1.17)" }, { transform: "none" }],
        { duration: 300, easing: "ease-out" });
    }
    if (done) {
      completion.animate([{ opacity: .61 }, { opacity: 1 }], { duration: 260, easing: "ease-out" });
      completion.dispatchEvent(new CustomEvent("scratch-surprise:complete", {
        bubbles: true, detail: { hearts, total: panels.length },
      }));
    }
    return hearts;
  }

  function createTile(prize, index) {
    const number = index + 1;
    const tile = document.createElement("button");
    const face = document.createElement("canvas");
    const coating = document.createElement("canvas");
    const flecks = document.createElement("span");
    tile.type = "button";
    tile.className = "tile";
    tile.setAttribute("aria-label", `刮开第 ${number} 格`);
    face.className = "score";
    coating.className = "coat";
    flecks.className = "flecks";
    [face, coating, flecks].forEach((item) => item.setAttribute("aria-hidden", "true"));
    tile.append(face, coating, flecks);

    const silver = pen(coating);
    const print = pen(face);
    foil(silver, number);
    const win = prize.kind === "heart";
    if (win) heart(print, prize.variant);
    else charm(print, prize.kind);
    silver.globalCompositeOperation = "destination-out";
    silver.strokeStyle = silver.fillStyle = "#000";
    const seen = new Uint8Array(allSamples.length);
    let erased = 0;
    let stroke;
    let lastDebris = 0;

    function reveal() {
      if (opened.has(index)) return;
      opened.add(index);
      stroke = undefined;
      tile.dataset.heart = String(win);
      tile.classList.add("revealed");
      if (win) {
        tile.setAttribute("aria-haspopup", "dialog");
        tile.setAttribute("aria-label", `第 ${number} 格，爱心，查看奖励`);
      } else {
        tile.setAttribute("aria-disabled", "true");
        tile.setAttribute("aria-label", `第 ${number} 格，${prize.name}，已刮开`);
      }
      const found = status({ ...prize, number });
      if (!reduced.matches) {
        if (win) {
          face.animate([{ transform: "scale(.84)" }, { offset: .57, transform: "scale(1.11)" }, { transform: "none" }],
            { duration: 370, easing: "cubic-bezier(.2,.72,.23,1)" });
          scatter(flecks, { x: 50, y: 49 }, 7 + 3 * found, 24 + 5 * found, 290);
        } else {
          face.animate([{ opacity: .64 }, { opacity: 1 }], { duration: 210, easing: "ease-out" });
          scatter(flecks, { x: 50, y: 49 }, 4, 19, 205);
        }
      }
      if (win) offerReward(index, tile, reduced.matches ? 0 : 240);
    }

    function sample(point) {
      const left = Math.max(0, Math.floor((point.x - brush) / sampleStep));
      const right = Math.min(sampleSide - 1, Math.floor((point.x + brush) / sampleStep));
      const top = Math.max(0, Math.floor((point.y - brush) / sampleStep));
      const bottom = Math.min(sampleSide - 1, Math.floor((point.y + brush) / sampleStep));
      for (let y = top; y <= bottom; y++) {
        for (let x = left; x <= right; x++) {
          const i = y * sampleSide + x;
          const p = allSamples[i];
          if (seen[i] || Math.hypot(p.x - edge / 2, p.y - edge / 2) >= edge / 2
            || Math.hypot(p.x - point.x, p.y - point.y) >= brush) continue;
          seen[i] = 1;
          erased++;
        }
      }
    }

    function wipe(from, to) {
      silver.lineWidth = brush * 2;
      window.Journey.cue?.("scratch");
      silver.beginPath();
      if (from.x === to.x && from.y === to.y) {
        silver.arc(to.x, to.y, brush, 0, Math.PI * 2);
        silver.fill();
      } else {
        silver.moveTo(from.x, from.y);
        silver.lineTo(to.x, to.y);
        silver.stroke();
      }
      const segments = Math.max(1, Math.ceil(Math.hypot(to.x - from.x, to.y - from.y) / 3));
      for (let i = 1; i <= segments; i++) {
        sample({ x: from.x + (to.x - from.x) * i / segments, y: from.y + (to.y - from.y) * i / segments });
      }
    }

    function local(event, rect) {
      return { x: (event.clientX - rect.left) / rect.width * edge, y: (event.clientY - rect.top) / rect.height * edge };
    }

    tile.addEventListener("pointerdown", (event) => {
      if (opened.has(index) || stroke || event.button !== 0) return;
      const rect = coating.getBoundingClientRect();
      const point = local(event, rect);
      tile.classList.add("has-scratch");
      stroke = { id: event.pointerId, point };
      tile.setPointerCapture(event.pointerId);
      wipe(point, point);
      if (erased / foilSamples >= revealAt) reveal();
    });

    tile.addEventListener("pointermove", (event) => {
      if (stroke?.id !== event.pointerId) return;
      const rect = coating.getBoundingClientRect();
      const samples = event.getCoalescedEvents?.();
      for (const input of samples?.length ? samples : [event]) {
        const point = local(input, rect);
        wipe(stroke.point, point);
        stroke.point = point;
        if (erased / foilSamples >= revealAt) {
          reveal();
          return;
        }
      }
      if (event.timeStamp - lastDebris > 42 && Math.hypot(stroke.point.x - 50, stroke.point.y - 50) < 49) {
        lastDebris = event.timeStamp;
        scatter(flecks, stroke.point, 2, 11, 130);
      }
    });
    for (const type of ["pointerup", "pointercancel", "lostpointercapture"]) {
      tile.addEventListener(type, (event) => {
        if (stroke?.id === event.pointerId) stroke = undefined;
      });
    }
    tile.addEventListener("keydown", (event) => {
      if (event.key !== "Enter" && event.key !== " ") return;
      event.preventDefault();
      if (event.repeat) return;
      if (opened.has(index) && win) offerReward(index, tile, 0);
      else reveal();
    });
    tile.addEventListener("click", (event) => {
      if (opened.has(index) && win) offerReward(index, tile, 0);
      else if (event.detail === 0) reveal();
    });
    return tile;
  }

  board.replaceChildren(...panels.map(createTile));
  status();
  replay.addEventListener("click", () => {
    if (!replay.hidden) window.Journey.advance("scratch", { card:ticket.closest(".ticket-wrap"), hearts:[...board.querySelectorAll('[data-heart="true"]')] });
  });
})();
