const root = document.documentElement;
const preloader = document.querySelector(".preloader");
const cursor = document.querySelector(".cursor");
const hotTargets = document.querySelectorAll("a, button, input, select, textarea, .tilt, .lab__stage, .project-build__art");
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

window.addEventListener("load", () => {
  setTimeout(() => preloader?.classList.add("is-done"), reduceMotion ? 80 : 950);
});

document.addEventListener("mousemove", (event) => {
  root.style.setProperty("--mx", `${event.clientX}px`);
  root.style.setProperty("--my", `${event.clientY}px`);
});

hotTargets.forEach((target) => {
  target.addEventListener("mouseenter", () => cursor?.classList.add("is-hot"));
  target.addEventListener("mouseleave", () => cursor?.classList.remove("is-hot"));
});

const revealObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
        revealObserver.unobserve(entry.target);
      }
    });
  },
  { threshold: 0.15, rootMargin: "0px 0px -10% 0px" }
);

document.querySelectorAll(".reveal").forEach((item) => revealObserver.observe(item));

function updateScroll() {
  const max = document.body.scrollHeight - window.innerHeight;
  const progress = max <= 0 ? 0 : (window.scrollY / max) * 100;
  root.style.setProperty("--scroll", `${progress}%`);

  document.querySelectorAll("[data-depth]").forEach((item) => {
    const speed = Number(item.dataset.depth || 0);
    const rect = item.getBoundingClientRect();
    const offset = (rect.top - window.innerHeight * 0.5) * speed;
    item.style.transform = `translate3d(0, ${offset}px, 0)`;
  });
}

let scrollTicking = false;

function requestScroll() {
  if (scrollTicking) return;
  window.requestAnimationFrame(() => {
    updateScroll();
    scrollTicking = false;
  });
  scrollTicking = true;
}

window.addEventListener("scroll", requestScroll, { passive: true });
window.addEventListener("resize", requestScroll);
requestScroll();

document.querySelectorAll(".tilt").forEach((card) => {
  card.addEventListener("mousemove", (event) => {
    const rect = card.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    const rotateY = ((x / rect.width) - 0.5) * 8;
    const rotateX = ((y / rect.height) - 0.5) * -8;
    card.style.transform = `perspective(1100px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) translateY(-5px)`;
    card.style.setProperty("--px", `${(x / rect.width) * 100}%`);
    card.style.setProperty("--py", `${(y / rect.height) * 100}%`);
  });

  card.addEventListener("mouseleave", () => {
    card.style.transform = "";
    card.style.removeProperty("--px");
    card.style.removeProperty("--py");
  });
});

document.querySelectorAll(".project-build__art").forEach((art) => {
  art.addEventListener("mousemove", (event) => {
    const rect = art.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    art.style.setProperty("--px", `${(x / rect.width) * 100}%`);
    art.style.setProperty("--py", `${(y / rect.height) * 100}%`);
  });

  art.addEventListener("mouseleave", () => {
    art.style.removeProperty("--px");
    art.style.removeProperty("--py");
  });
});

const labStage = document.querySelector(".lab__stage");

if (labStage) {
  function moveStage(event) {
    const pointer = event.touches ? event.touches[0] : event;
    const rect = labStage.getBoundingClientRect();
    const x = (pointer.clientX - rect.left) / rect.width - 0.5;
    const y = (pointer.clientY - rect.top) / rect.height - 0.5;
    labStage.style.setProperty("--ry", `${18 + x * 36}deg`);
    labStage.style.setProperty("--rx", `${-11 - y * 26}deg`);
  }

  labStage.addEventListener("mousemove", moveStage);
  labStage.addEventListener("touchmove", moveStage, { passive: true });
  labStage.addEventListener("mouseleave", () => {
    labStage.style.setProperty("--ry", "18deg");
    labStage.style.setProperty("--rx", "-11deg");
  });
}

function fitCanvas(canvas) {
  const rect = canvas.getBoundingClientRect();
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  const width = Math.max(1, Math.floor(rect.width * ratio));
  const height = Math.max(1, Math.floor(rect.height * ratio));

  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  }

  const ctx = canvas.getContext("2d");
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  return { ctx, width: rect.width, height: rect.height };
}

const heroCanvas = document.getElementById("heroCanvas");
const reelCanvas = document.getElementById("reelCanvas");
const reelStage = document.querySelector(".reel__stage");
const reelButton = document.querySelector(".play");
const reelStatus = document.querySelector("[data-reel-status]");
let reelPlaying = false;
let reelClock = 0;
let lastFrameTime = 0;
let animationFrameId = null;

function requestAnimationLoop() {
  if (animationFrameId === null) {
    animationFrameId = window.requestAnimationFrame(animate);
  }
}

function setReelState(isPlaying) {
  reelPlaying = isPlaying;
  reelStage?.classList.toggle("is-playing", reelPlaying);
  reelStage?.classList.toggle("is-paused", !reelPlaying);
  reelButton?.setAttribute("aria-pressed", String(reelPlaying));
  reelButton?.setAttribute("aria-label", reelPlaying ? "Pause reel preview" : "Play reel preview");

  if (reelStatus) {
    reelStatus.textContent = reelPlaying ? "Playing reel" : "Paused preview";
  }
}

setReelState(false);

reelButton?.addEventListener("click", () => {
  setReelState(!reelPlaying);
  lastFrameTime = 0;
  requestAnimationLoop();
});

function drawHero(time) {
  if (!heroCanvas) return;
  const { ctx, width, height } = fitCanvas(heroCanvas);
  const t = time * 0.00055;
  ctx.clearRect(0, 0, width, height);

  const bg = ctx.createLinearGradient(0, 0, width, height);
  bg.addColorStop(0, "#030304");
  bg.addColorStop(0.4, "#120907");
  bg.addColorStop(0.72, "#061012");
  bg.addColorStop(1, "#030304");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  for (let i = 0; i < 18; i += 1) {
    const y = height * (0.1 + i * 0.052) + Math.sin(t * 2 + i) * 28;
    const x = width * (0.48 + Math.sin(t + i * 1.2) * 0.32);
    const line = ctx.createLinearGradient(x - 520, y, x + 520, y + 40);
    line.addColorStop(0, "rgba(217,180,102,0)");
    line.addColorStop(0.3, "rgba(217,180,102,0.18)");
    line.addColorStop(0.58, "rgba(114,239,255,0.16)");
    line.addColorStop(1, "rgba(255,106,169,0)");
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-0.19 + Math.sin(t + i) * 0.05);
    ctx.fillStyle = line;
    ctx.fillRect(-540, -1, 1080, 2 + (i % 4) * 0.45);
    ctx.restore();
  }

  ctx.globalCompositeOperation = "screen";
  for (let i = 0; i < 120; i += 1) {
    const angle = i * 0.618 + t * 1.6;
    const radius = 70 + (i % 28) * 14;
    const x = width * 0.72 + Math.cos(angle) * radius;
    const y = height * 0.46 + Math.sin(angle * 0.68) * radius * 0.48;
    const alpha = 0.15 + (i % 7) * 0.055;
    ctx.fillStyle = i % 5 === 0 ? `rgba(217,180,102,${alpha})` : `rgba(247,240,230,${alpha})`;
    ctx.fillRect(x, y, 1.2 + (i % 3), 1.2 + (i % 3));
  }

  ctx.save();
  ctx.translate(width * 0.72, height * 0.46);
  ctx.rotate(t * 0.22);
  for (let i = 0; i < 7; i += 1) {
    ctx.strokeStyle = i % 2 ? "rgba(114,239,255,0.12)" : "rgba(217,180,102,0.13)";
    ctx.lineWidth = 1;
    ctx.strokeRect(-235 + i * 26, -235 + i * 18, 470 - i * 52, 470 - i * 36);
  }
  ctx.restore();
  ctx.globalCompositeOperation = "source-over";
}

function drawReel(time) {
  if (!reelCanvas) return;
  const { ctx, width, height } = fitCanvas(reelCanvas);
  const t = time * 0.001;
  ctx.clearRect(0, 0, width, height);

  const bg = ctx.createLinearGradient(0, 0, width, height);
  bg.addColorStop(0, "#060405");
  bg.addColorStop(0.4, "#1b0d08");
  bg.addColorStop(0.72, "#061216");
  bg.addColorStop(1, "#030304");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  for (let i = 0; i < 12; i += 1) {
    const x = (i / 12) * width + Math.sin(t + i) * 38;
    const w = width * (0.06 + (i % 4) * 0.012);
    const grad = ctx.createLinearGradient(x, 0, x + w, height);
    grad.addColorStop(0, "rgba(255,255,255,0)");
    grad.addColorStop(0.45, i % 2 ? "rgba(217,180,102,0.18)" : "rgba(114,239,255,0.15)");
    grad.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = grad;
    ctx.fillRect(x - w, 0, w * 2, height);
  }

  ctx.save();
  ctx.translate(width / 2, height / 2);
  ctx.rotate(Math.sin(t * 0.42) * 0.07);
  for (let i = 0; i < 9; i += 1) {
    ctx.strokeStyle = `rgba(247,240,230,${0.18 - i * 0.012})`;
    ctx.lineWidth = 1;
    ctx.strokeRect(-width * 0.28 - i * 22, -height * 0.18 - i * 14, width * 0.56 + i * 44, height * 0.36 + i * 28);
  }
  ctx.restore();

  for (let row = 0; row < 4; row += 1) {
    for (let col = 0; col < 7; col += 1) {
      const x = width * 0.12 + col * width * 0.115;
      const y = height * 0.18 + row * height * 0.15;
      const pulse = Math.sin(t * 1.8 + row + col) * 0.5 + 0.5;
      ctx.strokeStyle = `rgba(247,240,230,${0.09 + pulse * 0.08})`;
      ctx.strokeRect(x, y, width * 0.075, height * 0.085);
    }
  }
}

function animate(time) {
  animationFrameId = null;
  drawHero(time);

  if (!lastFrameTime) {
    lastFrameTime = time;
  }

  if (reelPlaying) {
    reelClock += Math.min(time - lastFrameTime, 34);
  }

  drawReel(reelClock);
  lastFrameTime = time;

  if (!reduceMotion || reelPlaying) {
    requestAnimationLoop();
  }
}

requestAnimationLoop();
window.addEventListener("resize", () => {
  lastFrameTime = 0;
  requestAnimationLoop();
});

document.querySelector("form")?.addEventListener("submit", (event) => {
  event.preventDefault();
  const button = event.currentTarget.querySelector("button");
  const original = button.textContent;
  button.textContent = "Brief sent";
  setTimeout(() => {
    button.textContent = original;
  }, 1800);
});
