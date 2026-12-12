if (location.pathname.endsWith("/") || location.pathname.endsWith("/index.html")) {
  const legacy = { "#contact": "contact.html", "#about": "about.html" };
  if (legacy[location.hash]) location.replace(legacy[location.hash]);
}

const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
const deck = document.querySelector(".project-deck");
if (deck) {
  const stage = deck.querySelector(".deck-stage");
  const cards = [...deck.querySelectorAll(".deck-card")];
  const controls = deck.querySelector(".deck-controls");
  const status = controls.querySelector("[aria-live]");
  const shelf = deck.querySelector(".project-shelf");
  const selectors = cards.map((card, position) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = card.classList[1];
    button.textContent = card.dataset.title;
    button.setAttribute("aria-pressed", String(position === 0));
    button.addEventListener("click", () => {
      if (position !== index) turn(position - index);
    });
    shelf.append(button);
    return button;
  });
  shelf.hidden = false;
  let index = 0;
  let gesture = null;
  let suppressClick = false;
  controls.hidden = false;
  let frame = 0;
  let offset = 0;
  let transition;

  function dragTransform(distance) {
    return "translateX(" + distance + "px) rotate(" + distance / 18 + "deg)";
  }

  function paintDrag() {
    frame = 0;
    cards[index].style.transform = dragTransform(offset);
  }

  function clearDrag() {
    cancelAnimationFrame(frame);
    frame = 0;
    offset = 0;
    cards[index].style.transform = "";
  }


  function turn(step) {
    const previous = cards[index];
    if (previous.contains(document.activeElement)) deck.focus({preventScroll:true});
    transition?.cancel();
    clearDrag();
    previous.hidden = true;
    selectors[index].setAttribute("aria-pressed", "false");
    index = (index + step + cards.length) % cards.length;
    selectors[index].setAttribute("aria-pressed", "true");
    const current = cards[index];
    current.hidden = false;
    status.textContent = (index + 1) + " / " + cards.length + " · " + current.dataset.title;
    if (!motionPreference.matches) {
      transition = current.animate([
        {transform: "translateX(" + (Math.sign(step) * 12) + "%) rotate(" + (Math.sign(step) * 2) + "deg)", opacity: .6},
        {transform: "none", opacity: 1}
      ], {duration: 245, easing: "ease-out"});
    }
  }
  for (const button of controls.querySelectorAll("[data-step]")) {
    button.addEventListener("click", () => turn(Number(button.dataset.step)));
  }
  deck.addEventListener("keydown", event => {
    if (!["ArrowLeft","ArrowRight"].includes(event.key) || event.altKey || event.ctrlKey || event.metaKey) return;
    event.preventDefault();
    turn(event.key === "ArrowLeft" ? -1 : 1);
    if (shelf.contains(event.target)) selectors[index].focus();
  });
  stage.addEventListener("pointerdown", event => {
    if (!event.isPrimary || event.button !== 0) return;
    suppressClick = false;
    gesture = {id:event.pointerId, x:event.clientX, y:event.clientY, dragging:false};
  });
  stage.addEventListener("pointermove", event => {
    if (gesture?.id !== event.pointerId) return;
    const dx = event.clientX - gesture.x;
    const dy = event.clientY - gesture.y;
    if (!gesture.dragging) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 8) return;
      if (Math.abs(dy) > Math.abs(dx)) { gesture = null; return; }
      transition?.cancel();
      stage.setPointerCapture(event.pointerId);
      gesture.dragging = true;
    }
    if (!motionPreference.matches) {
      const limit = stage.clientWidth * .32;
      offset = Math.max(-limit, Math.min(limit, dx * .8));
      if (!frame) frame = requestAnimationFrame(paintDrag);
    }
  });
  function finish(event) {
    if (gesture?.id !== event.pointerId) return;
    const dx = event.clientX - gesture.x;
    const dragging = gesture.dragging;
    gesture = null;
    const releasedOffset = offset;
    clearDrag();
    if (stage.hasPointerCapture(event.pointerId)) stage.releasePointerCapture(event.pointerId);
    if (dragging && event.type === "pointerup") {
      suppressClick = true;
      if (Math.abs(dx) >= Math.min(50, stage.clientWidth * .15)) {
        turn(dx < 0 ? 1 : -1);
      } else if (releasedOffset && !motionPreference.matches) {
        transition = cards[index].animate(
          [{transform: dragTransform(releasedOffset)}, {transform: "none"}],
          {duration: 160, easing: "ease-out"}
        );
      }
    }
  }
  motionPreference.addEventListener("change", () => {
    if (motionPreference.matches) {
      transition?.cancel();
      clearDrag();
    }
  });
  stage.addEventListener("pointerup", finish);
  stage.addEventListener("pointercancel", finish);
  stage.addEventListener("lostpointercapture", event => {
    // A touched child releases implicit capture when the stage takes over.
    if (event.target === stage) finish(event);
  });
  stage.addEventListener("dragstart", event => event.preventDefault());
  stage.addEventListener("click", event => {
    if (suppressClick && event.detail !== 0) event.preventDefault();
    suppressClick = false;
  }, true);
}
