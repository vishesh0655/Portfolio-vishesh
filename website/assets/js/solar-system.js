(() => {
  const sky = document.querySelector(".cosmos");
  if (!sky) return;
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  sky.append(canvas);

  // Distances and periods are compressed so every orbit fits in the sky.
  const planets = [
    { name: "Mercury", color: "#a49a91", orbit: 52, radius: 3, period: 21, phase: 2.3 },
    { name: "Venus", color: "#e6bc89", orbit: 82, radius: 6, period: 32, phase: 4.7 },
    { name: "Earth", color: "#417fc0", orbit: 113, radius: 7, period: 44, phase: 0.2 },
    { name: "Mars", color: "#c6704e", orbit: 143, radius: 4, period: 56, phase: 3.5 },
    { name: "Jupiter", color: "#cba488", orbit: 202, radius: 17, period: 78, phase: 2.9 },
    { name: "Saturn", color: "#d4bd97", orbit: 257, radius: 13, period: 99, phase: 5.9 },
    { name: "Uranus", color: "#93ccd4", orbit: 305, radius: 9, period: 124, phase: 4.2 },
    { name: "Neptune", color: "#477cc9", orbit: 350, radius: 9, period: 154, phase: 0.9 }
  ];
  const tau = Math.PI * 2;
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const tilt = -0.13;
  let elapsed = 0, previous = 0, frame = 0;

  // Paint surface detail once, then shade each sphere from the Sun as it moves.
  function makeSurface(name, color) {
    const tile = document.createElement("canvas");
    tile.width = tile.height = 120;
    const p = tile.getContext("2d");
    p.translate(60, 60);
    p.beginPath();
    p.arc(0, 0, 60, 0, tau);
    p.clip();
    p.fillStyle = color;
    p.fillRect(-60, -60, 120, 120);
    let seed = 7321 + name.charCodeAt(0);
    const random = () => ((seed = (1664525 * seed + 1013904223) >>> 0) / 4294967296);
    const banded = ["Jupiter", "Saturn", "Venus", "Neptune", "Uranus"].includes(name);
    if (banded) {
      p.rotate(-0.14);
      for (let y = -60; y < 65; y += 4) {
        p.strokeStyle = random() > .52 ? "#fff2db" : "#805747";
        p.globalAlpha = (name === "Jupiter" ? .48 : .17) * random();
        p.lineWidth = 1 + random() * 7;
        p.beginPath();
        p.moveTo(-70, y);
        p.bezierCurveTo(-30, y + 7, 25, y + 7, 70, y - 2);
        p.stroke();
      }
    }
    if (name === "Earth") {
      p.fillStyle = "#8aaa77";
      for (const [x,y] of [[-23,-17],[0,20],[32,-12]]) {
        p.beginPath();
        for (let i = 0; i < 48; i++) {
          const a = i * tau / 48, r = 8 + random() * 12;
          p.lineTo(x + r * Math.cos(a), y + 1.4 * r * Math.sin(a));
        }
        p.fill();
      }
    }
    p.globalAlpha = 1;
    for (let i = 0; i < 2200; i++) {
      p.fillStyle = random() < .48 ? "#ffffff2a" : "#281d3426";
      p.fillRect(random()*120-60, random()*120-60, 1 + random()*2, 1.5);
    }
    return tile;
  }
  for (const planet of planets) planet.surface = makeSurface(planet.name, planet.color);
  const sun = makeSurface("Sun", "#ffc56a");
  function body(planet) {
    const {x,y,radius:r} = planet;
    ctx.save();
    ctx.translate(x,y);
    function ring(front) {
      ctx.save();
      ctx.rotate(-.36);
      for (const [size, color, width] of [[1.92,"#cdbb9b",2.2],[1.68,"#aa9786",1.3],[2.08,"#dfceaa",.65]]) {
        ctx.beginPath();
        ctx.ellipse(0,0,r*size,r*size*.27,0,front ? 0 : Math.PI,front ? Math.PI : tau);
        ctx.strokeStyle=color;
        ctx.lineWidth=width;
        ctx.stroke();
      }
      ctx.restore();
    }
    if (planet.name === "Saturn") ring(false);
    ctx.drawImage(planet.surface,-r,-r,2*r,2*r);
    const direction = Math.atan2(-y,-x);
    ctx.rotate(direction);
    const shade=ctx.createRadialGradient(.65*r,0,0,.50*r,0,1.55*r);
    shade.addColorStop(0,"#fff4ce44");
    shade.addColorStop(.45,"#17223810");
    shade.addColorStop(.82,"#090c24bd");
    shade.addColorStop(1,"#080b1cf5");
    ctx.fillStyle=shade;
    ctx.beginPath(); ctx.arc(0,0,r,0,tau); ctx.fill();
    ctx.rotate(-direction);
    if (planet.name === "Saturn") ring(true);
    ctx.restore();
  }
  function paint() {
    const w=canvas.width, h=canvas.height;
    ctx.setTransform(1,0,0,1,0,0);
    ctx.clearRect(0,0,w,h);
    const scale=Math.min(w/752,h/302);
    ctx.setTransform(scale,0,0,scale,w/2,h/2);
    ctx.rotate(tilt);
    for (const p of planets) {
      ctx.beginPath();
      ctx.ellipse(0,0,p.orbit,p.orbit*.35,0,0,tau);
      ctx.strokeStyle="#c4cafa38"; ctx.lineWidth=.8; ctx.stroke();
      const angle=p.phase + elapsed*tau/p.period;
      p.x=p.orbit*Math.cos(angle); p.y=p.orbit*.35*Math.sin(angle);
    }
    const sorted=planets.slice().sort((a,b)=>a.y-b.y);
    for (const p of sorted) if (p.y<0) body(p);
    const glow=ctx.createRadialGradient(0,0,16,0,0,89);
    glow.addColorStop(0,"#ffce86ef"); glow.addColorStop(.25,"#ff994c70");
    glow.addColorStop(.58,"#f87d3c26"); glow.addColorStop(1,"#ff804500");
    ctx.fillStyle=glow; ctx.fillRect(-89,-89,178,178);
    ctx.drawImage(sun,-21,-21,42,42);
    for (const p of sorted) if (p.y>=0) body(p);
  }
  function tick(now) {
    if (now-previous >= 32 || !previous) {
      if (previous) elapsed += Math.min(now-previous,100)/1000;
      previous=now; paint();
    }
    frame=requestAnimationFrame(tick);
  }
  function update() {
    cancelAnimationFrame(frame);
    previous=0;
    const dpr=Math.min(devicePixelRatio || 1,2);
    canvas.width=Math.round(canvas.clientWidth*dpr);
    canvas.height=Math.round(canvas.clientHeight*dpr);
    paint();
    if (!motion.matches && !document.hidden) frame=requestAnimationFrame(tick);
  }
  new ResizeObserver(update).observe(canvas);
  document.addEventListener("visibilitychange",update);
  motion.addEventListener("change",update);
  update();
})();