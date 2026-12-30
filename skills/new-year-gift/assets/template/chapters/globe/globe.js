(() => {
  const assets = new URL(".", document.currentScript.src);
  const stops = window.GLOBE_MEMORIES;
  const globe = window.MemorySphere;
  const countries = window.MemoryCountries;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const viewport = document.querySelector("#globe-viewport");
  const globeStart = document.querySelector("#globe-start");
  const start = document.querySelector("#story-start");
  const again = document.querySelector("#ticket-again");
  const map = document.querySelector(".story-map");
  const mapInk = map.getContext("2d");
  const marks = document.querySelector(".footprints");
  const markInk = marks.getContext("2d");
  const dialog = document.querySelector("#memory-dialog");
  const card = document.querySelector("#memory-card");
  const photo = document.querySelector("#memory-image");
  const city = document.querySelector("#memory-city");
  const note = document.querySelector("#memory-photo-note");
  const date = document.querySelector("#memory-date");
  const title = document.querySelector("#memory-title");
  const text = document.querySelector("#memory-text");
  const next = document.querySelector("#memory-next");
  const nextLabel = next.firstElementChild;
  const live = document.querySelector("#announcement");
  const credit = document.querySelector("#map-attribution");
  const travelNote = document.querySelector("#travel-note");
  const noteForm = document.querySelector("#next-destination-form");
  const destinationField = document.querySelector("#next-destination");
  const distance = document.querySelector("#travel-distance");
  const material = new Image();
  const radius = .872;
  const regions = stops.map((stop) => countries.pick(stop.countryPoint ?? stop)?.name);
  const positions = stops.map(({ lat, lon }) => globe.toUnit(lat, lon));
  const footprints = [];
  const routeKm = positions.slice(1).reduce((sum, point, i) =>
    sum + 6371.0088 * Math.acos(Math.max(-1, Math.min(1, globe.dot(positions[i], point)))), 0);
  distance.textContent = new Intl.NumberFormat("zh-CN", { maximumFractionDigits: 0 }).format(routeKm);

  const heart = new Path2D("M0 6 C-1 5 -8 1 -8 -3 C-8 -7 -3 -8 0 -4 C3 -8 8 -7 8 -3 C8 1 1 5 0 6Z");
  const pictures = new Map();

  let surface = viewport.querySelector(".sphere");
  let renderer;
  let size = 0;
  let raf = 0;
  let active = false;
  let captured = false;
  let index = 0;
  let phase = "intro";
  let motion;
  let lastMap;
  let idleAt = performance.now();
  let view = { lat: stops[0].lat - 8, lon: stops[0].lon - 17, radius, span: .17, flatten: 0, paper: 0 };
  const finale = window.MemoryFinaleTicket.create(() => {
    delete document.body.dataset.finale;
    phase = "review";
    requestFrame();
    again.hidden = false;
    again.focus({ preventScroll: true });
  });

  const clamp = (n) => Math.max(0, Math.min(1, n));
  const ease = (n) => n * n * (3 - 2 * n);
  const glide = (n) => n * n * n * (n * (6 * n - 15) + 10);
  const lerp = (a, b, n) => a + (b - a) * n;
  const wrap = (angle) => ((angle + 180) % 360 + 360) % 360 - 180;
  const localSpan = (stop) => stop.mapSpan ?? .22;
  const matchingRadius = (stop) => Math.cos(stop.lat * Math.PI / 180) / localSpan(stop);

  function mode(value) {
    viewport.dataset.mode = value;
    credit.hidden = value !== "region";
  }

  function preload(i) {
    if (!stops[i] || pictures.has(i)) return;
    const image = new Image();
    image.src = new URL(stops[i].photo, assets);
    pictures.set(i, image);
  }

  function fly(destination, duration, curve = glide) {
    return new Promise((resolve) => {
      const from = { ...view };
      const to = { ...from, ...destination };
      to.lon = from.lon + wrap(to.lon - from.lon);
      motion = { from, to, start: performance.now(), duration, curve, resolve };
      requestFrame();
    });
  }

  function updateCamera(now) {
    if (!motion) return;
    const { from, to, start, duration, curve, resolve } = motion;
    const fraction = reduced.matches ? 1 : clamp((now - start) / duration);
    const t = curve(fraction);
    for (const prop of ["lon", "radius", "span", "flatten", "paper"]) view[prop] = lerp(from[prop], to[prop], t);
    view.lat = from.paper && to.paper
      ? globe.fromMercator(lerp(globe.mercator(from.lat), globe.mercator(to.lat), t))
      : lerp(from.lat, to.lat, t);
    if (fraction < 1) return;
    view = { ...to, lon: wrap(to.lon) };
    motion = undefined;
    resolve();
  }

  function paintFootprints(basis, now) {
    markInk.clearRect(0, 0, size, size);
    const groups = [];
    const onPaper = view.flatten >= .5;
    for (const { stop, since } of footprints) {
      const point = globe.project(positions[stop], basis, view.radius, size, onPaper, view.span);
      if (point.z < .12 || point.x < 14 || point.y < 14 || point.x > size - 14 || point.y > size - 14) continue;
      const progress = reduced.matches ? 1 : ease(clamp((now - since) / 450));
      const group = groups.find(({ x, y }) => Math.hypot(x - point.x, y - point.y) < 18);
      if (group) {
        group.cluster = true;
      } else {
        groups.push({ ...point, progress });
      }
    }
    for (const { x, y, cluster, progress } of groups) {
      markInk.save();
      markInk.globalAlpha = progress * (1 - .83 * Math.sin(Math.PI * view.flatten));
      markInk.translate(x, y);
      markInk.scale(.65 + .35 * progress, .65 + .35 * progress);
      markInk.lineJoin = "round";
      markInk.lineWidth = 1.55;
      markInk.strokeStyle = "#ffebbc";
      if (cluster) {
        markInk.save();
        markInk.translate(4, -3);
        markInk.rotate(.24);
        markInk.scale(.78, .78);
        markInk.fillStyle = "#bf7891";
        markInk.fill(heart);
        markInk.stroke(heart);
        markInk.restore();
      }
      const enamel = markInk.createLinearGradient(-4, -7, 4, 7);
      enamel.addColorStop(0, "#cb7887");
      enamel.addColorStop(.4, "#a74765");
      enamel.addColorStop(1, "#71283e");
      markInk.fillStyle = enamel;
      markInk.fill(heart);
      markInk.stroke(heart);
      markInk.restore();
    }
  }

  async function captureArrival(basis) {
    const icon = document.createElement("canvas");
    const tile = 144;
    icon.width = icon.height = tile;
    const arrival = { lat: view.lat, lon: view.lon };
    const departure = { lat: arrival.lat, lon: arrival.lon - 48 };
    function paint(t, output) {
      renderer.draw(globe.viewBasis(departure.lat + 5 * Math.sin(Math.PI * t), lerp(departure.lon, arrival.lon, t)), radius);
      const side = surface.width * radius;
      const inset = (surface.width - side) / 2;
      const edge = output.canvas.width;
      output.clearRect(0, 0, edge, edge);
      output.drawImage(surface, inset, inset, side, side, 0, 0, edge, edge);
    }
    // Prepare the turn while the claw chapter is still active. Read each
    // WebGL frame before yielding so no discarded drawing buffer is sampled.
    const frames = [];
    const steps = reduced.matches ? 1 : (surface.dataset.renderer === "webgl" ? 90 : 54);
    const edge = surface.dataset.renderer === "webgl" ? 240 : 144;
    const density=surface.dataset.renderer === "webgl" ? Math.min(devicePixelRatio || 1,1.9) : 1;
    for (let i=0;i<=steps;i++) {
      const snapshot=document.createElement("canvas");
      const t=i/steps;
      // Small early poses need fewer pixels than the landing.
      const resolution=t<.48 ? 96 : t<.72 ? 144 : edge;
      if (surface.width!==resolution) renderer.resize(resolution/density);
      snapshot.width=snapshot.height=resolution;
      paint(t*t*(3-2*t),snapshot.getContext("2d"));
      frames.push(snapshot);
      if(i<steps) await new Promise(resolve=>setTimeout(resolve,12));
    }
    icon.getContext("2d").drawImage(frames[0],0,0,tile,tile);
    renderer.resize(size);
    renderer.draw(basis,radius);
    window.Journey.captureSphere(surface,radius,{frames,skin:icon.toDataURL()});
  }

  function drawFrame(now) {
    raf = 0;
    if (!renderer || !size) return;
    updateCamera(now);
    const idle = active && !reduced.matches && (phase === "intro" || phase === "writing" || phase === "review");
    const drift = idle ? Math.sin((now - idleAt) / 3300) * 5 : 0;
    const basis = globe.viewBasis(view.lat, view.lon + drift);
    if (view.paper < 1) {
      renderer.draw(basis, view.radius, view.flatten, view.span);
      if (!active && !captured) {
        captured = true;
        captureArrival(basis);
      }
    }
    if (view.paper > 0) {
      const key = [size, view.lat, view.lon, view.span, regions[index]].join("/");
      if (key !== lastMap) {
        mapInk.clearRect(0, 0, size, size);
        countries.drawMap(mapInk, { ...basis, lon: wrap(basis.lon) }, view.span, size, regions[index], { story: true });
        lastMap = key;
      }
    }
    viewport.style.setProperty("--paper-mix", view.paper);
    viewport.style.setProperty("--base-mix", 1 - ease(clamp((view.radius - radius) / .62)));
    paintFootprints(basis, now);
    if (motion || idle || (!reduced.matches && footprints.at(-1)?.since + 450 > now)) requestFrame();
  }

  function requestFrame() {
    if (!raf) raf = requestAnimationFrame(drawFrame);
  }

  let canvasTransform;
  function measure() {
    const extent = viewport.clientWidth;
    if (extent && extent !== size) {
      size = extent;
      const density = Math.min(devicePixelRatio || 1, 2);
      canvasTransform = [density, 0, 0, density, 0, 0];
      map.width = map.height = marks.width = marks.height = Math.round(size * density);
      for (const context of [mapInk, markInk]) context.setTransform(...canvasTransform);
      renderer?.resize(size);
      lastMap = undefined;
    }
    requestFrame();
  }

  async function unfold(stop) {
    mode("unfolding");
    live.textContent = "正在前往下一段回忆";
    const { lat, lon } = stop;
    const span = localSpan(stop);
    const enlarged = matchingRadius(stop);
    await fly({ lat, lon, radius: 1.45, span }, 960);
    await fly({ radius: enlarged, flatten: 1 }, 700);
    await fly({ paper: 1 }, 400, ease);
    mode("region");
  }

  async function fold() {
    mode("folding");
    await fly({ paper: 0 }, 335, ease);
    await fly({ radius: 1.37, flatten: 0 }, 650);
    await fly({ radius }, 390, ease);
    mode("globe");
  }

  function cardMotion(opening) {
    const resting = { opacity: 1, transform: "none" };
    const offset = { opacity: 0, transform: reduced.matches ? "none" : "translateY(14px) rotate(-1.2deg)" };
    return card.animate(opening ? [offset, resting] : [resting, offset], {
      duration: reduced.matches ? 90 : opening ? 380 : 235,
      easing: opening ? "cubic-bezier(.17,.76,.25,1)" : "cubic-bezier(.38,0,.64,1)",
      fill: "both",
    });
  }

  async function showMemory() {
    const stop = stops[index];
    preload(index);
    window.showAlbum(photo,stop,assets);
    photo.alt = stop.alt;
    city.textContent = stop.city;
    note.textContent = stop.note || "";
    note.hidden = !note.textContent || note.textContent.trim() === stop.city.trim();
    date.dateTime = stop.date;
    date.textContent = stop.date.replaceAll("-", ".");
    title.textContent = stop.title || "";
    title.hidden = !title.textContent || title.textContent.trim() === stop.city.trim();
    text.textContent = stop.text;
    nextLabel.textContent = index === stops.length - 1 ? "回望这段旅程" : "下一段回忆";
    next.disabled = false;
    phase = "memory";
    dialog.showModal();
    window.Journey.cue?.("pin");
    cardMotion(true);
    preload(index + 1);
  }

  async function begin() {
    if (!renderer || phase !== "intro") return;
    phase = "travelling";
    if (!reduced.matches) view.lon += Math.sin((performance.now() - idleAt) / 3300) * 5;
    document.body.dataset.travelling = "true";
    globeStart.hidden = start.hidden = true;
    viewport.focus({ preventScroll: true });
    await unfold(stops[0]);
    await showMemory();
  }

  function showTicket() {
    phase = "finale";
    again.hidden = true;
    document.body.dataset.finale = "true";
    finale.present();
  }

  function revealMileage(){
    if(reduced.matches)return;
    const animations=[];
    const ticks=[];
    let delay=80;
    for(const id of ["travel-note-heading","travel-note-question"]){
      const line=document.getElementById(id);
      line.setAttribute("aria-label",line.textContent);
      const walker=document.createTreeWalker(line,NodeFilter.SHOW_TEXT);
      const nodes=[];
      while(walker.nextNode())nodes.push(walker.currentNode);
      for(const node of nodes){
        const fragment=document.createDocumentFragment();
        for(const char of node.data){
          const span=document.createElement("span");
          span.textContent=char;
          span.setAttribute("aria-hidden","true");
          fragment.append(span);
          if(animations.length%2===0 && char.trim())ticks.push(setTimeout(()=>window.Journey.cue?.("type"),delay));
          animations.push(span.animate([{opacity:0},{opacity:1}],{duration:135,delay,fill:"backwards"}));
          delay+=/[，。？]/.test(char)?215:/[0-9]/.test(char)?45:73;
        }
        node.replaceWith(fragment);
      }
      delay+=200;
    }
    function finish(){
      ticks.forEach(clearTimeout);
      animations.forEach(a=>a.cancel());
      travelNote.removeEventListener("pointerdown",finish);
      travelNote.removeEventListener("keydown",finish);
    }
    travelNote.addEventListener("pointerdown",finish);
    travelNote.addEventListener("keydown",finish);
    travelNote.addEventListener("close",finish,{once:true});
  }

  async function continueTravel() {
    if (phase !== "memory") return;
    phase = "travelling";
    next.disabled = true;
    const closing = cardMotion(false);
    await closing.finished.catch(() => {});
    dialog.close();
    closing.cancel();
    viewport.focus({ preventScroll: true });
    footprints.push({ stop: index, since: performance.now() });
    requestFrame();
    if (!reduced.matches) await new Promise((resolve) => setTimeout(resolve, 360));
    if (index === stops.length - 1) {
      await fold();
      const first = stops[0];
      const last = stops[index];
      await fly({ lat: (first.lat + last.lat) / 2 - 5, lon: last.lon + wrap(first.lon - last.lon) / 2 }, 780);
      phase = "writing";
      delete document.body.dataset.travelling;
      idleAt = performance.now();
      requestFrame();
      if (!reduced.matches) await new Promise((resolve) => setTimeout(resolve, 630));
      travelNote.showModal();
      window.Journey.cue?.("mileage");
      revealMileage();
      return;
    }
    const destination = index + 1;
    const stop = stops[destination];
    const sameCountry = regions[index] && regions[index] === regions[destination];
    if (sameCountry) {
      live.textContent = "正在沿地图前往下一段回忆";
      await fly({ lat: stop.lat, lon: stop.lon, radius: matchingRadius(stop), span: localSpan(stop) }, 870);
      index = destination;
    } else {
      await fold();
      index = destination;
      await unfold(stop);
    }
    await showMemory();
  }

  globeStart.addEventListener("click", begin);
  start.addEventListener("click", begin);
  next.addEventListener("click", continueTravel);
  again.addEventListener("click", showTicket);
  destinationField.addEventListener("input", () => destinationField.setCustomValidity(""));
  noteForm.addEventListener("submit", (event) => {
    event.preventDefault();
    if (phase !== "writing") return;
    const answer = destinationField.value.trim();
    if (!answer) {
      destinationField.setCustomValidity("请写下你想去的地方。");
      destinationField.reportValidity();
      return;
    }
    destinationField.value = answer;
    phase = "finale";
    destinationField.blur();
    travelNote.close();
    const viewport = window.visualViewport;
    const startTime = performance.now();
    let height, stable = 0;
    function settle(now) {
      const current = viewport?.height || innerHeight;
      stable = current === height ? stable+1 : 0;
      height = current;
      if ((stable >= 4 && now-startTime > 220) || now-startTime > 650) showTicket();
      else requestAnimationFrame(settle);
    }
    requestAnimationFrame(settle);
  });
  travelNote.addEventListener("cancel", (event) => event.preventDefault());
  dialog.addEventListener("cancel", (event) => event.preventDefault());
  reduced.addEventListener("change", requestFrame);
  window.addEventListener("memory-map-data", () => {
    lastMap = undefined;
    requestFrame();
  });
  new ResizeObserver(measure).observe(viewport);

  document.addEventListener("journey:active", () => {
    active = true;
    idleAt = performance.now();
    requestFrame();
  }, { once: true });
  preload(0);
  material.onload = () => {
    try {
      renderer = globe.create(surface, countries.withBorders(material));
      surface = viewport.querySelector(".sphere");
      measure();
      if (size) renderer.resize(size);
      globeStart.disabled = start.disabled = false;
      requestFrame();
    } catch {
      document.querySelector(".render-error").hidden = false;
    }
  };
  material.onerror = () => { document.querySelector(".render-error").hidden = false; };
  material.src = window.MEMORY_LAND_TEXTURE;
})();
