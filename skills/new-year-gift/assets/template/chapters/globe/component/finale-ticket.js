(() => {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const ticketId = "GM0401";
  const destination = window.Journey.content.ticket.destination;
  const ticketMarkup = `
    <button class="ticket-close" type="button" aria-label="返回回忆地球" hidden>×</button>
    <div class="ticket-perspective">
      <div class="ticket-flight" inert>
        <article class="boarding-ticket">
          <section class="ticket-paper ticket-main">
            <header class="ticket-topline">
              <span class="ticket-band-title"><i class="ticket-plane" aria-hidden="true"></i> BOARDING PASS</span>
              <span class="ticket-brand">GIFT MOMENT</span>
            </header>
            <div class="ticket-content">
              <dl class="ticket-fields">
                <div><dt><span>航班 / </span>FLIGHT</dt><dd>GM 0401</dd></div>
                <div><dt><span>登机 / </span>BOARDING</dt><dd>NOW</dd></div>
                <div><dt><span>排 / </span>ROW</dt><dd>01</dd></div>
                <div><dt><span>座位 / </span>SEAT</dt><dd>01A</dd></div>
              </dl>
              <div class="ticket-destination">
                <div>
                  <p>下一站： <span>DESTINATION</span></p>
                  <h2 id="ticket-title"></h2>
                </div>
                <i class="ticket-plane ticket-hero-plane" aria-hidden="true"></i>
              </div>
              <button type="button" class="ticket-accept" disabled>
                <span>收下机票，查看惊喜</span><span aria-hidden="true">↗</span>
              </button>
            </div>
          </section>
          <aside class="ticket-paper ticket-stub" aria-label="票根">
            <header class="ticket-topline"><span>票根 / STUB</span></header>
            <div class="stub-content">
              <div class="stub-code"><span>FLIGHT</span><b>GM0401</b></div>
              <div class="stub-code"><span>SEAT</span><b>01A</b></div>
              <div class="stub-barcode" aria-hidden="true"></div>
              <div class="stub-number" aria-hidden="true">0 4 0 1 0 1</div>
            </div>
          </aside>
        </article>
      </div>
    </div>`;

  const flightPath = [
    {offset:0,opacity:.85,transform:"translate3d(-20%,calc(-62svh - 36%),18px) rotateX(-36deg) rotateY(24deg) rotateZ(-17deg)",easing:"cubic-bezier(.28,.28,.5,1)"},
    {offset:.19,opacity:1,transform:"translate3d(17%,-39svh,40px) rotateX(27deg) rotateY(-24deg) rotateZ(15deg)",easing:"cubic-bezier(.4,.1,.6,.9)"},
    {offset:.37,transform:"translate3d(-13%,-26svh,18px) rotateX(-17deg) rotateY(18deg) rotateZ(-11deg)",easing:"cubic-bezier(.4,.1,.6,.9)"},
    {offset:.57,transform:"translate3d(8%,-12svh,22px) rotateX(13deg) rotateY(-12deg) rotateZ(7deg)",easing:"cubic-bezier(.4,.1,.6,.9)"},
    {offset:.74,transform:"translate3d(-4%,-3svh,5px) rotateX(-8deg) rotateY(7deg) rotateZ(-3.8deg)",easing:"ease-out"},
    {offset:.89,transform:"translate3d(1.1%,.42svh,1px) rotateX(3deg) rotateY(-2deg) rotateZ(1.2deg)",easing:"ease-out"},
    {offset:1,transform:"none",opacity:1},
  ];

  function printBarcode(container) {
    const bars = "211121122112321121121313122131221123132121132112321223112121";
    for (let i = 0; i < bars.length; i++) {
      const line = document.createElement("i");
      line.className = i % 2 ? "barcode-gap" : "barcode-line";
      line.style.flexGrow = bars[i];
      container.append(line);
    }
  }

  const prepared = document.createElement("dialog");
  prepared.innerHTML = ticketMarkup;
  printBarcode(prepared.querySelector(".stub-barcode"));
  const paper = new Image();
  paper.src = new URL("../assets/ticket-paper.png",document.currentScript.src);
  paper.decode().catch(()=>{});
  function create(onClose) {
    let modal;
    let collected = false;

    function present() {
      if (modal?.open) return;
      modal = prepared.cloneNode(true);
      modal.className = "ticket-dialog";
      modal.setAttribute("aria-labelledby", "ticket-title");
      modal.dataset.phase = "arriving";

      document.body.append(modal);
      const current = modal;
      const close = current.querySelector(".ticket-close");
      const wrapper = current.querySelector(".ticket-flight");
      const ticket = current.querySelector(".boarding-ticket");
      const stub = current.querySelector(".ticket-stub");
      const accept = current.querySelector(".ticket-accept");
      current.querySelector("#ticket-title").textContent = destination;
      const calm = reduced.matches;

      if (collected && !calm) stub.classList.add("stub-separated");
      close.addEventListener("click", () => current.close());
      current.addEventListener("cancel", (event) => {
        if (current.dataset.phase === "collecting") event.preventDefault();
      });
      current.showModal();
      if(!calm)window.Journey?.cue?.("ticket");
      const arrival = wrapper.animate(calm ? [{ opacity: 0 }, { opacity: 1 }] : flightPath, {
        duration: calm ? 150 : 1370,
        fill: "both",
      });
      current.addEventListener("close", () => {
        arrival.cancel();
        current.remove();
        modal = undefined;
        onClose();
      }, { once: true });
      arrival.finished.then(() => {
        if (!current.open) return;
        window.Journey?.cue?.("land");
        wrapper.inert = false;
        accept.disabled = false;
        close.hidden = false;
        if (collected) {
          showCollected();
          close.focus({ preventScroll: true });
        } else {
          current.dataset.phase = "landed";
          accept.focus({ preventScroll: true });
        }
      }).catch(() => {});

      function showCollected() {
        current.dataset.phase = "collected";
        accept.setAttribute("aria-disabled", "true");
        accept.querySelector("span").textContent = "机票已收好";
        accept.lastElementChild.textContent = "✓";
      }

      accept.addEventListener("click", async () => {
        if (current.dataset.phase !== "landed") return;
        current.dataset.phase = "collecting";
        close.disabled = true;
        accept.setAttribute("aria-disabled", "true");
        window.Journey?.cue?.("tear");
        const collect = stub.animate(reduced.matches
          ? [{ opacity: .64 }, { opacity: 1 }]
          : [
              { transform: "none" },
              { offset: .3, transform: "translate(3px, 0) rotate(-1.4deg)" },
              { transform: "translate(7px, 4px) rotate(2.6deg)" },
            ], { duration: reduced.matches ? 140 : 370, easing: "cubic-bezier(.18,.72,.26,1)", fill: "both" });
        try { await collect.finished; }
        catch { /* The opened ticket can still hand over if its tear animation is interrupted. */ }
        if (!current.open) return;
        collected = true;
        showCollected();
        current.dispatchEvent(new CustomEvent("memory-globe:ticket-collected", {
          bubbles: true,
          detail: { id: ticketId, destination, ticket, stub },
        }));
      });
    }

    return {
      get open() { return Boolean(modal?.open); },
      present,
    };
  }

  window.MemoryFinaleTicket = { create };
})();
