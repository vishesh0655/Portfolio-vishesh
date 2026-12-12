(() => {
  const background = document.querySelector(".aurora");
  if (!background) return;

  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d");
  if (!context) return;
  background.append(canvas);

  // Each small mesh stays near a margin, leaving open space around the copy.
  const points = [[-1, .12], [-.54, -.63], [-.32, .43], [.13, -.27],
    [.37, .83], [.65, -.69], [1, .18]];
  const links = [[0, 1], [0, 2], [1, 2], [1, 3], [2, 3], [2, 4],
    [3, 4], [3, 5], [3, 6], [4, 6], [5, 6]];
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  let width, height, meshes, timer, elapsed = 0, lastPaint = 0;

  function draw() {
    context.clearRect(0, 0, width, height);
    for (const [cx, cy, span, seed] of meshes) {
      const nodes = points.map(([x, y], i) => {
        const phase = seed + i * 2.4;
        return [
          width * cx + span * (x + .085 * Math.sin(elapsed * .14 + phase)),
          height * cy + span * (.58 * y + .075 * Math.cos(elapsed * .17 + phase))
        ];
      });
      context.beginPath();
      for (const [from, to] of links) {
        context.moveTo(...nodes[from]);
        context.lineTo(...nodes[to]);
      }
      context.strokeStyle = "rgba(156, 193, 223, .18)";
      context.lineWidth = .8;
      context.stroke();
      for (const [x, y] of nodes) {
        context.beginPath();
        context.arc(x, y, 3.8, 0, Math.PI * 2);
        context.fillStyle = "rgba(144, 204, 218, .08)";
        context.fill();
        context.beginPath();
        context.arc(x, y, 1.55, 0, Math.PI * 2);
        context.fillStyle = "rgba(186, 222, 232, .52)";
        context.fill();
      }
    }
  }

  function update() {
    clearInterval(timer);
    width = background.clientWidth;
    height = background.clientHeight;
    const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    const span = Math.min(156, width * .15);
    meshes = width < 700
      ? [[.99, .47, 74, 2], [.02, .78, 68, 5]]
      : [[.84, .18, span, 2], [.015, .83, span * .7, 5], [.97, .72, span * .67, 8]];
    draw();
    if (reducedMotion.matches || document.hidden) return;
    lastPaint = performance.now();
    timer = setInterval(() => {
      const now = performance.now();
      elapsed += Math.min(now - lastPaint, 150) / 1000;
      lastPaint = now;
      draw();
    }, 1000 / 20);
  }

  new ResizeObserver(update).observe(background);
  reducedMotion.addEventListener("change", update);
  document.addEventListener("visibilitychange", update);
  update();
})();