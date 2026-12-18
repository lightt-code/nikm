/* ------------------------------------------------------------------ */
/* Falling snow: soft dots plus real six-armed crystals, with wind     */
/* ------------------------------------------------------------------ */
const canvas = document.getElementById('snow');
const ctx = canvas.getContext('2d');
let flakes = [];
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

// one six-armed snowflake, used by the page snow and by the snow that falls off buttons
function drawCrystal(c, x, y, r, rot, alpha) {
  c.save();
  c.translate(x, y);
  c.rotate(rot);
  c.strokeStyle = `rgba(255,255,255,${alpha})`;
  c.lineWidth = Math.max(1, r * 0.17);
  c.lineCap = 'round';
  c.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = i * Math.PI / 3;
    const cos = Math.cos(a), sin = Math.sin(a);
    c.moveTo(0, 0);
    c.lineTo(cos * r, sin * r);
    // little branches
    const bx = cos * r * 0.6, by = sin * r * 0.6;
    for (const s of [-1, 1]) {
      const ba = a + s * 0.75;
      c.moveTo(bx, by);
      c.lineTo(bx + Math.cos(ba) * r * 0.34, by + Math.sin(ba) * r * 0.34);
    }
  }
  c.stroke();
  c.restore();
}

function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = innerWidth * dpr;
  canvas.height = innerHeight * dpr;
  canvas.style.width = innerWidth + 'px';
  canvas.style.height = innerHeight + 'px';
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const dots = Math.min(170, Math.floor(innerWidth / 7));
  const crystals = innerWidth < 600 ? 14 : 30;
  flakes = Array.from({ length: dots + crystals }, (_, i) => {
    const depth = Math.random();            // 0 = far and small, 1 = near and big
    const crystal = i >= dots;
    return {
      crystal,
      x: Math.random() * innerWidth,
      y: Math.random() * innerHeight,
      r: crystal ? 4 + depth * 9 : 0.8 + depth * depth * 3.2,
      v: crystal ? 0.3 + depth * 0.7 : 0.25 + depth * 0.95,
      depth,
      sway: 6 + Math.random() * 16,
      phase: Math.random() * Math.PI * 2,
      rot: Math.random() * Math.PI * 2,
      spin: (Math.random() - 0.5) * 0.03,
      a: crystal ? 0.3 + depth * 0.5 : 0.35 + depth * 0.55
    };
  });
}

let snowTime = 0;
let gust = 0;
let lastScroll = scrollY;
addEventListener('scroll', () => {
  // scrolling stirs the snow up a little
  gust = Math.max(-4, Math.min(4, gust + (scrollY - lastScroll) * 0.03));
  lastScroll = scrollY;
}, { passive: true });

function drawSnow() {
  ctx.clearRect(0, 0, innerWidth, innerHeight);
  snowTime += 0.012;
  gust *= 0.96;
  const wind = Math.sin(snowTime * 0.35) * 0.35 + Math.sin(snowTime * 0.9) * 0.15 + gust;
  for (const p of flakes) {
    p.y += p.v;
    p.x += wind * (0.3 + p.depth);
    const x = p.x + Math.sin(snowTime * (0.6 + p.v) + p.phase) * p.sway;
    if (p.y > innerHeight + 14) { p.y = -14; p.x = Math.random() * innerWidth; }
    if (p.x < -30) p.x += innerWidth + 60;
    if (p.x > innerWidth + 30) p.x -= innerWidth + 60;
    if (p.crystal) {
      p.rot += p.spin + wind * 0.004;
      drawCrystal(ctx, x, p.y, p.r, p.rot, p.a);
    } else {
      ctx.beginPath();
      ctx.arc(x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255,255,255,${p.a})`;
      ctx.fill();
    }
  }
  if (!reduceMotion) requestAnimationFrame(drawSnow);
}
resize();
addEventListener('resize', resize);
drawSnow();

/* ------------------------------------------------------------------ */
/* Snowflakes scattered over the whole page (not only the screen)      */
/* ------------------------------------------------------------------ */
(function decor() {
  const box = document.getElementById('decor');
  if (!box) return;
  // fixed seed, so the flakes stay where they are when the page is rebuilt
  let seed = 20261218;
  const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  function build() {
    const h = Math.max(document.documentElement.scrollHeight, innerHeight);
    box.style.height = h + 'px';
    seed = 20261218;
    const n = Math.round(h / (innerWidth < 600 ? 150 : 105));
    let html = '';
    for (let i = 0; i < n; i++) {
      const big = rnd() < 0.25;
      const s = big ? 26 + rnd() * 22 : 9 + rnd() * 15;
      html += `<i class="dflake" style="--x:${(rnd() * 98).toFixed(1)};--y:${(rnd() * (h - 40)).toFixed(0)};--s:${s.toFixed(0)};` +
        `--o:${(big ? 0.12 + rnd() * 0.14 : 0.22 + rnd() * 0.3).toFixed(2)};--r:${(rnd() * 360).toFixed(0)}deg;` +
        `--d:${(9 + rnd() * 10).toFixed(1)}s;--dl:${(-rnd() * 12).toFixed(1)}s;--sw:${(-18 + rnd() * 36).toFixed(0)}"></i>`;
    }
    box.innerHTML = html;
  }
  build();
  let t;
  const later = () => { clearTimeout(t); t = setTimeout(build, 200); };
  addEventListener('resize', later);
  addEventListener('load', later);
  if (window.ResizeObserver) new ResizeObserver(later).observe(document.body);
})();

/* ------------------------------------------------------------------ */
/* Christmas lights                                                    */
/* ------------------------------------------------------------------ */
(function garland() {
  const box = document.getElementById('garland');
  if (!box) return;
  const colors = ['#ff4a4d', '#ffe6b0'];          // red and warm white only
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
/* Snow that falls off the buttons                                     */
/* ------------------------------------------------------------------ */
const fx = document.getElementById('fx');
const fctx = fx.getContext('2d');
let bits = [];
let fxRunning = false;
let fxLast = 0;

function resizeFx() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  fx.width = innerWidth * dpr;
  fx.height = innerHeight * dpr;
  fctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
resizeFx();
addEventListener('resize', resizeFx);

function emitSnow(el, count, power = 1) {
  if (reduceMotion) return;
  const r = el.getBoundingClientRect();
  for (let i = 0; i < count; i++) {
    const crystal = Math.random() < 0.38;
    bits.push({
      x: r.left + r.width * (0.1 + Math.random() * 0.8),
      y: r.top + (Math.random() * 6 - 3),
      vx: (Math.random() - 0.5) * 1.8 * power,
      vy: -(0.3 + Math.random() * 1.6) * power,       // a small pop upwards, then it falls
      g: 0.05 + Math.random() * 0.04,
      crystal,
      r: crystal ? 3.5 + Math.random() * 3.5 : 1.2 + Math.random() * 2,
      rot: Math.random() * 6.28,
      spin: (Math.random() - 0.5) * 0.18,
      ph: Math.random() * 6.28,
      age: 0,
      life: 1100 + Math.random() * 900
    });
  }
  if (bits.length > 260) bits.splice(0, bits.length - 260);
  if (!fxRunning) {
    fxRunning = true;
    fxLast = performance.now();
    requestAnimationFrame(fxFrame);
  }
}

function fxFrame(now) {
  const elapsed = Math.min(now - fxLast, 100);
  const dt = elapsed / 16.67;
  fxLast = now;
  fctx.clearRect(0, 0, innerWidth, innerHeight);
  for (const p of bits) {
    p.age += elapsed;
    p.vy += p.g * dt;
    p.vx *= 1 - 0.015 * dt;
    p.vy = Math.min(p.vy, 2.2);                       // snow never falls fast
    p.x += (p.vx + Math.sin(p.age * 0.008 + p.ph) * 0.35) * dt;
    p.y += p.vy * dt;
    p.rot += p.spin * dt;
    const alpha = Math.min(1, (1 - p.age / p.life) * 1.5);
    if (alpha <= 0) continue;
    if (p.crystal) {
      drawCrystal(fctx, p.x, p.y, p.r, p.rot, alpha);
    } else {
      fctx.beginPath();
      fctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      fctx.fillStyle = `rgba(255,255,255,${alpha})`;
      fctx.fill();
    }
  }
  bits = bits.filter((p) => p.age < p.life && p.y < innerHeight + 20);
  if (bits.length) requestAnimationFrame(fxFrame);
  else { fxRunning = false; fctx.clearRect(0, 0, innerWidth, innerHeight); }
}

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
      // the snow cap sways with the same spring
      el.style.setProperty('--press', b.press.at.toFixed(4));
      el.style.setProperty('--lx', b.x.at.toFixed(3));
      if (!b.from && [b.press, b.x, b.y].every(resting)) {
        el.style.translate = '';
        el.style.scale = '';
        ['--light', '--press', '--lx'].forEach((v) => el.style.removeProperty(v));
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

  // where the little flakes lie on each kind of button (left %, top %, size px)
  const SLOTS = {
    pill:  [[9, 56, 11], [90, 30, 9], [76, 86, 7], [30, 12, 6]],
    round: [[72, 64, 8], [22, 72, 6]],
    music: [[96, 22, 8], [3, 74, 6], [70, 88, 6]],
    card:  [[86, 70, 14], [55, 20, 9], [62, 82, 8], [96, 14, 7]]
  };
  function addFlakes(el) {
    const kind = el.classList.contains('round') ? 'round'
      : el.classList.contains('music-toggle') ? 'music'
      : el.classList.contains('project-card') ? 'card' : 'pill';
    SLOTS[kind].forEach(([l, t, s], i) => {
      const f = document.createElement('i');
      f.className = 'sf';
      f.setAttribute('aria-hidden', 'true');
      const away = 16 + Math.random() * 14;           // on press they fly away from the middle
      const ang = Math.atan2(t - 50, l - 50) + (Math.random() - 0.5) * 0.8;
      f.style.cssText = `--l:${l};--t:${t};--s:${s};--dx:${(Math.cos(ang) * away).toFixed(1)};--dy:${(Math.sin(ang) * away).toFixed(1)};` +
        `--rt:${Math.round(100 + Math.random() * 140) * (i % 2 ? -1 : 1)}deg;--sp:${(14 + Math.random() * 10).toFixed(1)}s;` +
        `--tw:${(3 + Math.random() * 3).toFixed(1)}s;--dl:${(-Math.random() * 4).toFixed(1)}s`;
      el.appendChild(f);
    });
  }

  function knockOffSnow(el) {
    if (reduceMotion) return;
    el.classList.remove('shaken');
    void el.offsetWidth;                              // restart the animation
    el.classList.add('shaken');
  }

  function setup(el) {
    const b = { el, press: spring(), x: spring(), y: spring(), from: null, trickle: 0 };
    addFlakes(el);
    el.addEventListener('animationend', (e) => {
      if (e.target === el && e.animationName === 'capShake') el.classList.remove('shaken');
    });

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
      el.classList.add('pressing');
      knockOffSnow(el);
      emitSnow(el, Math.round(Math.min(26, 8 + r.width / 40)));
      wake(b);
    });

    const release = () => {
      if (b.from) emitSnow(el, 5, 0.6);              // the cap springs back and shakes a bit more loose
      b.from = null;
      b.press.to = b.x.to = b.y.to = 0;
      el.classList.remove('pressing');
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
      // dragging it about shakes a few more flakes off
      const now = performance.now();
      if (now - b.trickle > 90) { b.trickle = now; emitSnow(el, 2, 0.5); }
    });
  }

  document.querySelectorAll('.apple-button').forEach(setup);
})();
