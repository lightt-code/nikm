/* ------------------------------------------------------------------ */
/* Falling snow                                                        */
/* ------------------------------------------------------------------ */
const canvas = document.getElementById('snow');
const ctx = canvas.getContext('2d');
let flakes = [];
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = innerWidth * dpr;
  canvas.height = innerHeight * dpr;
  canvas.style.width = innerWidth + 'px';
  canvas.style.height = innerHeight + 'px';
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const count = Math.min(150, Math.floor(innerWidth / 8));
  flakes = Array.from({ length: count }, () => {
    const depth = Math.random();            // 0 = far and small, 1 = near and big
    return {
      x: Math.random() * innerWidth,
      y: Math.random() * innerHeight,
      r: 0.8 + depth * depth * 3.2,
      v: 0.25 + depth * 0.95,
      sway: 6 + Math.random() * 16,
      phase: Math.random() * Math.PI * 2,
      a: 0.35 + depth * 0.55
    };
  });
}

let snowTime = 0;
function drawSnow() {
  ctx.clearRect(0, 0, innerWidth, innerHeight);
  snowTime += 0.012;
  for (const p of flakes) {
    p.y += p.v;
    const x = p.x + Math.sin(snowTime * (0.6 + p.v) + p.phase) * p.sway;
    if (p.y > innerHeight + 6) { p.y = -6; p.x = Math.random() * innerWidth; }
    ctx.beginPath();
    ctx.arc(x, p.y, p.r, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(255,255,255,${p.a})`;
    ctx.fill();
  }
  if (!reduceMotion) requestAnimationFrame(drawSnow);
}
resize();
addEventListener('resize', resize);
drawSnow();

/* ------------------------------------------------------------------ */
/* Christmas lights                                                    */
/* ------------------------------------------------------------------ */
(function garland() {
  const box = document.getElementById('garland');
  if (!box) return;
  const colors = ['#ff3b3f', '#ffc83d', '#2fd97c', '#ffffff', '#4aa8ff'];
  function build() {
    box.innerHTML = '';
    const w = innerWidth, seg = innerWidth < 600 ? 70 : 96, sag = 22;
    const n = Math.ceil(w / seg);
    const step = w / n;
    let d = '', html = '', k = 0;
    for (let i = 0; i < n; i++) {
      const x0 = i * step, x1 = x0 + step;
      d += `M${x0} 0Q${(x0 + x1) / 2} ${sag * 2} ${x1} 0`;
      for (const t of [0.2, 0.5, 0.8]) {
        const x = x0 + step * t;
        const y = 2 * (1 - t) * t * sag * 2;
        const c = colors[k % colors.length];
        html += `<i class="bulb" style="left:${x.toFixed(1)}px;top:${y.toFixed(1)}px;--c:${c};--d:${((k * 0.37) % 2.4).toFixed(2)}s"></i>`;
        k++;
      }
    }
    box.innerHTML = `<svg viewBox="0 0 ${w} 46" preserveAspectRatio="none"><path d="${d}"/></svg>` + html;
  }
  build();
  let t;
  addEventListener('resize', () => { clearTimeout(t); t = setTimeout(build, 150); });
})();

/* ------------------------------------------------------------------ */
/* Music                                                               */
/* ------------------------------------------------------------------ */
const audio = document.getElementById('bgMusic');
const musicButton = document.getElementById('musicToggle');
const musicLabel = document.getElementById('musicText');
musicButton.addEventListener('click', async () => {
  try {
    if (audio.paused) {
      audio.volume = .45;
      await audio.play();
      musicButton.classList.add('playing');
      musicLabel.textContent = 'PAUSE MUSIC';
      musicButton.setAttribute('aria-label', 'Pause music');
    } else {
      audio.pause();
      musicButton.classList.remove('playing');
      musicLabel.textContent = 'PLAY MUSIC';
      musicButton.setAttribute('aria-label', 'Play music');
    }
  } catch (e) {
    musicLabel.textContent = 'AUDIO UNAVAILABLE';
  }
});

audio.addEventListener('ended', () => {
  musicButton.classList.remove('playing');
  musicLabel.textContent = 'PLAY MUSIC';
  musicButton.setAttribute('aria-label', 'Play music');
});

/* ------------------------------------------------------------------ */
/* Interactive Santa — drag / touch / keyboard, same feel as before    */
/*                                                                     */
/* The sleigh exists as four views (front, left, back, right). While   */
/* it turns, the two nearest views are tilted toward each other and    */
/* cross-faded, so it reads as one object spinning around.             */
/* ------------------------------------------------------------------ */
const cardStage = document.getElementById('cardStage');
const santa = document.getElementById('santa');
const layerA = document.getElementById('santaA');
const layerB = document.getElementById('santaB');

// yaw 0 = front, 90 = the sleigh points to the right, 180 = back, 270 = points left
const VIEWS = [
  { src: 'santa-front.webp', flip: false },
  { src: 'santa-side.webp',  flip: true  },
  { src: 'santa-back.webp',  flip: false },
  { src: 'santa-side.webp',  flip: false }
];
const HOME_X = -4;
const HOME_Y = 16;
const MAX_TILT = 22;
let velY = 0;
let velX = 0;
let rotX = HOME_X;
let rotY = HOME_Y;
let targetX = rotX;
let targetY = rotY;
let dragging = false;
let lastX = 0;
let lastY = 0;
let moved = false;
let lastMoveT = 0;

function clamp(value, min, max) { return Math.max(min, Math.min(max, value)); }
function normalizeAngle(angle) {
  return ((angle + 180) % 360 + 360) % 360 - 180;
}
function shortestDelta(from, to) { return normalizeAngle(to - from); }
function smooth(a, b, x) {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
}

const shown = [null, null];
function setLayer(layer, slot, view, opacity, yaw, flipped) {
  if (shown[slot] !== view.src) { layer.src = view.src; shown[slot] = view.src; }
  layer.style.opacity = opacity;
  layer.style.transform = `scaleX(${flipped ? -1 : 1}) rotateY(${flipped ? -yaw : yaw}deg)`;
  layer.style.zIndex = slot;
}

function paintSanta() {
  const a = ((rotY % 360) + 360) % 360;
  const k = Math.floor(a / 90);
  const t = (a - k * 90) / 90;                 // 0..1 between view k and k+1
  const cur = VIEWS[k % 4];
  const nxt = VIEWS[(k + 1) % 4];
  const u = smooth(0.40, 0.60, t);             // how far the cross-fade has gone
  const lean = 0.45;                           // share of the real angle that gets drawn
  setLayer(layerA, 0, cur, u < 0.5 ? 1 : 2 * (1 - u), t * 90 * lean, cur.flip);
  setLayer(layerB, 1, nxt, u < 0.5 ? 2 * u : 1, -(1 - t) * 90 * lean, nxt.flip);
}

function renderSanta() {
  if (!dragging) {
    targetY = normalizeAngle(targetY + velY);
    targetX = clamp(targetX + velX, -MAX_TILT, MAX_TILT);
    velY *= 0.94;
    velX *= 0.9;
    if (Math.abs(velY) < 0.02) velY = 0;
    if (Math.abs(velX) < 0.02) velX = 0;
  }
  rotX += (targetX - rotX) * 0.14;
  rotY += shortestDelta(rotY, targetY) * 0.14;
  santa.style.transform = `scale(var(--ms)) rotateX(${rotX}deg)`;
  paintSanta();
  requestAnimationFrame(renderSanta);
}
renderSanta();

cardStage.addEventListener('pointerdown', (event) => {
  if (event.pointerType === 'mouse' && event.button !== 0) return;
  dragging = true;
  moved = false;
  velX = 0;
  velY = 0;
  lastX = event.clientX;
  lastY = event.clientY;
  cardStage.classList.add('is-dragging');
  try { cardStage.setPointerCapture(event.pointerId); } catch (_) {}
});

cardStage.addEventListener('pointermove', (event) => {
  if (!dragging) return;
  const dx = event.clientX - lastX;
  const dy = event.clientY - lastY;
  if (Math.abs(dx) + Math.abs(dy) > 1) moved = true;
  lastX = event.clientX;
  lastY = event.clientY;
  targetY = normalizeAngle(targetY + dx * 0.55);
  targetX = clamp(targetX - dy * 0.12, -MAX_TILT, MAX_TILT);
  lastMoveT = performance.now();
  velY = dx * 0.35;
  velX = -dy * 0.05;
});

function stopDrag(event) {
  if (!dragging) return;
  dragging = false;
  if (performance.now() - lastMoveT > 90) { velX = 0; velY = 0; }
  cardStage.classList.remove('is-dragging');
  try { cardStage.releasePointerCapture(event.pointerId); } catch (_) {}
}
cardStage.addEventListener('pointerup', stopDrag);
cardStage.addEventListener('pointercancel', stopDrag);
cardStage.addEventListener('lostpointercapture', () => {
  dragging = false;
  cardStage.classList.remove('is-dragging');
});

cardStage.addEventListener('dblclick', () => { targetX = HOME_X; targetY = HOME_Y; });

santa.addEventListener('keydown', (event) => {
  const step = event.shiftKey ? 30 : 15;
  if (event.key === 'ArrowLeft') targetY = normalizeAngle(targetY - step);
  if (event.key === 'ArrowRight') targetY = normalizeAngle(targetY + step);
  if (event.key === 'ArrowUp') targetX = clamp(targetX - 6, -MAX_TILT, MAX_TILT);
  if (event.key === 'ArrowDown') targetX = clamp(targetX + 6, -MAX_TILT, MAX_TILT);
  if (event.key === 'Home') { targetX = HOME_X; targetY = HOME_Y; }
});

/* ------------------------------------------------------------------ */
/* Portfolio grid + detail modal                                       */
/* ------------------------------------------------------------------ */
const portfolioCards = Array.from(document.querySelectorAll('.portfolio-card'));
const portfolioModal = document.getElementById('portfolioModal');
const modalImage = document.getElementById('modalImage');
const modalNumber = document.getElementById('modalNumber');
const modalTitle = document.getElementById('modalTitle');
const modalText = document.getElementById('modalText');
const modalList = document.getElementById('modalList');
let lastFocusedTrigger = null;

function openPortfolioModal(card, trigger) {
  const img = card.querySelector('.portfolio-card-visual img');
  const index = portfolioCards.indexOf(card);
  modalImage.src = img.src;
  modalImage.alt = img.alt;
  modalNumber.textContent = `WORK / ${String(index + 1).padStart(2, '0')}`;
  modalTitle.textContent = card.dataset.title || '';
  modalText.textContent = card.dataset.detail || '';
  modalList.innerHTML = '';
  (card.dataset.points || '').split(';').map((point) => point.trim()).filter(Boolean).forEach((point) => {
    const li = document.createElement('li');
    li.textContent = point;
    modalList.appendChild(li);
  });
  lastFocusedTrigger = trigger;
  portfolioModal.classList.add('is-open');
  portfolioModal.setAttribute('aria-hidden', 'false');
  document.body.classList.add('no-scroll');
  portfolioModal.querySelector('.portfolio-modal-close').focus();
}

function closePortfolioModal() {
  if (!portfolioModal.classList.contains('is-open')) return;
  portfolioModal.classList.remove('is-open');
  portfolioModal.setAttribute('aria-hidden', 'true');
  document.body.classList.remove('no-scroll');
  if (lastFocusedTrigger) lastFocusedTrigger.focus();
}

portfolioCards.forEach((card) => {
  const trigger = card.querySelector('.apple-button');
  if (trigger) trigger.addEventListener('click', () => openPortfolioModal(card, trigger));
});

portfolioModal.querySelectorAll('[data-modal-close]').forEach((el) => {
  el.addEventListener('click', closePortfolioModal);
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') closePortfolioModal();
});

/* ------------------------------------------------------------------ */
/* iPhone-style buttons: grow under the finger, spring, light, lean    */
/* (from the tutorial; every .apple-button on the page gets it)        */
/* ------------------------------------------------------------------ */
const AppleButtons = window.AppleButtons = { grow: 10, lean: 8 };

(function appleButtons() {
  const spring = () => ({ at: 0, to: 0, speed: 0 });
  // The spring is stepped in fixed 4 ms slices, so 60 Hz and 240 Hz screens feel the same.
  function step(s) {
    s.speed += (s.to - s.at) * 0.005 - s.speed * 0.06;
    s.at += s.speed;
  }
  const resting = (s) => s.to === 0 && Math.abs(s.at) < 0.0004 && Math.abs(s.speed) < 0.0004;

  const live = new Set();
  let time = 0;
  let running = false;

  function frame(now) {
    if (now - time > 100) time = now - 100;
    for (; time < now; time += 4) live.forEach((b) => [b.press, b.x, b.y].forEach(step));

    live.forEach((b) => {
      const el = b.el;
      const width = el.offsetWidth || 1;
      const grow = 1 + b.press.at * (AppleButtons.grow * 2) / width;
      // longer, and by as much lower
      const far = Math.abs(b.x.at) - Math.abs(b.y.at);
      const long = 1 + far * 1.2 / width;
      el.style.translate = `${b.x.at}px ${b.y.at}px`;
      el.style.scale = `${grow * long} ${grow / long}`;
      el.style.setProperty('--light', b.press.at * 0.25);
      if (!b.from && [b.press, b.x, b.y].every(resting)) {
        el.style.translate = '';
        el.style.scale = '';
        el.style.removeProperty('--light');
        live.delete(b);
      }
    });

    if (live.size) requestAnimationFrame(frame);
    else running = false;
  }

  function wake(b) {
    live.add(b);
    if (!running) {
      running = true;
      time = performance.now();
      requestAnimationFrame(frame);
    }
  }

  function setup(el) {
    const b = { el, press: spring(), x: spring(), y: spring(), from: null };

    // links are draggable by default; a native drag would cancel the pointer and kill the effect
    el.addEventListener('dragstart', (e) => e.preventDefault());

    el.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      try { el.setPointerCapture(e.pointerId); } catch (_) {}
      b.from = e;
      b.press.to = 1;
      const r = el.getBoundingClientRect();
      el.style.setProperty('--x', (e.clientX - r.left) + 'px');
      el.style.setProperty('--y', (e.clientY - r.top) + 'px');
      wake(b);
    });

    const release = () => {
      b.from = null;
      b.press.to = b.x.to = b.y.to = 0;
      wake(b);
    };
    el.addEventListener('pointerup', release);
    el.addEventListener('pointercancel', release);

    el.addEventListener('pointermove', (e) => {
      // light follows the finger
      const r = el.getBoundingClientRect();
      el.style.setProperty('--x', (e.clientX - r.left) + 'px');
      el.style.setProperty('--y', (e.clientY - r.top) + 'px');
      // and so does the button, the further the less willingly
      if (!b.from) return;
      b.x.to = AppleButtons.lean * Math.tanh((e.clientX - b.from.clientX) / 90);
      b.y.to = AppleButtons.lean * Math.tanh((e.clientY - b.from.clientY) / 90);
    });
  }

  document.querySelectorAll('.apple-button').forEach(setup);
})();
