/* EKODE — Digital, beyond ordinary

Scripts: scroll reveal → preview scaling → dashboard → hero torus */
/* ============================================================
   1. SCROLL REVEAL
   Adds `.in` to elements the first time they enter the viewport.
   ============================================================ */
const revealObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('in');
      revealObserver.unobserve(entry.target);
    });
  },
  { threshold: 0.15 }
);

document
  .querySelectorAll('.rv, .ln, .thumb')
  .forEach((el) => revealObserver.observe(el));


/* ============================================================
   2. PROJECT PREVIEW SCALING
   Previews are authored at 624px wide and scaled to fit the card.
   ============================================================ */
function fitPreviews() {
  document.querySelectorAll('.thumb').forEach((thumb) => {
    thumb.style.setProperty('--s', thumb.clientWidth / 624);
  });
}

fitPreviews();
addEventListener('resize', fitPreviews);


/* ============================================================
   3. ORBIT DASHBOARD
   ============================================================ */

/* 3a. Cash-flow chart: gridlines + animated bars */
const cashFlow = document.getElementById('cf');
const barHeights = [20.3, 27.3, 23.8, 37.1, 28.7, 45.5, 40.6, 55.3, 43.4, 58.8, 51.1, 65.8];

[45, 65, 85, 105].forEach((y) => {
  const line = document.createElement('div');
  line.style.cssText = `left:14px;top:${y}px;width:214px;height:1px;background:#26314a`;
  cashFlow.prepend(line);
});

barHeights.forEach((height, i) => {
  const bar = document.createElement('div');
  const isLast = i === barHeights.length - 1;
  bar.className = 'bar';
  bar.style.cssText = `
    --i:${i};
    left:${17 + i * 18}px;
    top:${115 - height}px;
    width:10px;
    height:${height}px;
    border-radius:2px;
    background:${isLast ? '#a8c2ff' : '#3d64f5'}`;
  cashFlow.appendChild(bar);
});

/* 3b. Balance count-up (runs once when visible) */
const balance = document.getElementById('bal');
const BALANCE_TARGET = 84250;
let balanceStarted = false;

function countUp(now, start) {
  const progress = Math.min(1, (now - start) / 1600);
  const eased = 1 - Math.pow(1 - progress, 3);
  balance.textContent =
    '$' +
    (BALANCE_TARGET * eased).toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  if (progress < 1) requestAnimationFrame((t) => countUp(t, start));
}

new IntersectionObserver((entries) => {
  if (!entries[0].isIntersecting || balanceStarted) return;
  balanceStarted = true;
  const start = performance.now();
  countUp(start, start);
}).observe(balance);


/* ============================================================
   4. HERO TORUS (canvas wireframe)
   58 meridians + 16 latitudes, slowly rotating, eased toward the pointer.
   ============================================================ */
const canvas = document.getElementById('torus');
const ctx = canvas.getContext('2d');

const MAJOR_RADIUS = 1;
const MINOR_RADIUS = 0.42;
const MERIDIANS = 58;
const LATITUDES = 16;
const SEGMENTS = 70;

let pointerX = 0, pointerY = 0;   // raw pointer position (-0.5 … 0.5)
let tiltX = 0, tiltY = 0;         // eased values used for drawing

addEventListener('pointermove', (e) => {
  pointerX = e.clientX / innerWidth - 0.5;
  pointerY = e.clientY / innerHeight - 0.5;
});

/* Point on the torus at angles (u, v), rotated by (a, b) */
function torusPoint(u, v, a, b) {
  const ring = MAJOR_RADIUS + MINOR_RADIUS * Math.cos(v);
  const x = ring * Math.cos(u);
  const y = ring * Math.sin(u);
  const z = MINOR_RADIUS * Math.sin(v);

  const y1 = y * Math.cos(a) - z * Math.sin(a);
  const z1 = y * Math.sin(a) + z * Math.cos(a);

  return [
    x * Math.cos(b) + z1 * Math.sin(b),
    y1,
    -x * Math.sin(b) + z1 * Math.cos(b),
  ];
}

function drawTorus(canvas, ctx, time) {
  const { width, height } = canvas;
  ctx.clearRect(0, 0, width, height);

  const a = 1.05 + tiltY * 0.8;
  const b = time * 0.00022 + tiltX * 1.2;
  const scale = width * 0.285;
  const cx = width * 0.52;
  const cy = height * 0.5;

  /* Strokes one closed curve; `point(t)` returns a rotated 3D point */
  const strokeCurve = (point, color) => {
    ctx.beginPath();
    for (let i = 0; i <= SEGMENTS; i++) {
      const p = point((i / SEGMENTS) * Math.PI * 2);
      const px = cx + p[0] * scale;
      const py = cy + p[1] * scale;
      i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
    }
    ctx.strokeStyle = color;
    ctx.stroke();
  };

  ctx.lineWidth = 1.6;

  for (let m = 0; m < MERIDIANS; m++) {
    const u = (m / MERIDIANS) * Math.PI * 2;
    const depth = torusPoint(u, 0, a, b)[2];
    const alpha = 0.35 + (0.4 * (depth + 1.4)) / 2.8;
    strokeCurve((v) => torusPoint(u, v, a, b), `rgba(70,110,255,${alpha})`);
  }

  for (let l = 0; l < LATITUDES; l++) {
    const v = (l / LATITUDES) * Math.PI * 2;
    const alpha = 0.4 + 0.35 * Math.sin(v + b * 2) * 0.5 + 0.2;
    strokeCurve((u) => torusPoint(u, v, a, b), `rgba(90,130,255,${alpha})`);
  }
}

function drawFrame(time) {
  tiltX += (pointerX - tiltX) * 0.05;
  tiltY += (pointerY - tiltY) * 0.05;

  drawTorus(canvas, ctx, time);
  if (pfTorusOn) drawTorus(pfTorus, pfCtx, time);   // mini torus only while on screen

  requestAnimationFrame(drawFrame);
}

requestAnimationFrame(drawFrame);


/* ============================================================
   5. WEBSITE PORTFOLIO
   Browser-window previews, scaled to fit; "View more" expands extras.
   ============================================================ */
const PF_CHROME =
  '<div class="pf-top"><i style="left:12px"></i><i style="left:22px"></i><i style="left:32px"></i><p class="mono">WEBSITE PREVIEW</p></div>';

const PF_EXTRA = [
  { brand: 'forma.', tag: 'RETAIL / SAMPLE CONCEPT', name: 'Forma', desc: 'A considered storefront for everyday objects.',
    h: ['Objects for', 'everyday living.'], cta: 'EXPLORE THE COLLECTION  →', bg: '#e8e3d8', ink: '#292d28', accent: '#b1b7a3' },
  { brand: 'noma.', tag: 'CREATIVE / SAMPLE CONCEPT', name: 'Noma', desc: 'An expressive home for a creative studio.',
    h: ['A new rhythm', 'for your brand.'], cta: 'MEET THE STUDIO  →', bg: '#2a1f36', ink: '#f3d8e9', accent: '#7f558c' },
  { brand: 'solis.', tag: 'TRAVEL / SAMPLE CONCEPT', name: 'Solis', desc: 'A quieter take on travel and discovery.',
    h: ['Find your', 'slower pace.'], cta: 'EXPLORE OUR STAYS  →', bg: '#edf0de', ink: '#203d37', accent: '#a3b8a1' },
];

document.getElementById('pf-extra').innerHTML = PF_EXTRA.map((c, i) => `
  <a class="pf-card rv" data-key="${c.name.toLowerCase()}" style="--d:${i * 0.1}s">
    <div class="pf-win" aria-hidden="true"><div class="pf-in"><div class="pf-pv" style="background:${c.bg};color:${c.ink}">
      <p class="sg" style="left:20px;top:17px;font-size:17px;line-height:1.35">${c.brand}</p>
      <p class="mono" style="left:324px;top:21px;font-size:8px;line-height:1.35;white-space:pre">MENU  +</p>
      <p class="sg" style="left:20px;top:70px;font-size:34px;line-height:1.35">${c.h[0]}<br>${c.h[1]}</p>
      <div style="left:294px;top:66px;width:90px;height:150px;background:${c.accent};border-radius:2px"></div>
      <div style="left:314px;top:96px;width:49px;height:120px;background:${c.bg};border-radius:24px"></div>
      <p class="mono" style="left:20px;top:192px;font-size:8px;line-height:1.35;white-space:pre">${c.cta}</p>
    </div></div></div>
    <div class="pf-info"><p class="mono">${c.tag}</p><h3 class="sg">${c.name}</h3><p>${c.desc}</p></div>
  </a>`).join('');

/* Orbit + Aera previews reuse the live mock-ups from the Selected Work cards */
document.querySelectorAll('.pf-pv[data-src]').forEach((pv) => {
  const clone = document.querySelector(pv.dataset.src).cloneNode(true);
  clone.removeAttribute('id');
  clone.querySelectorAll('[id]').forEach((n) => n.removeAttribute('id'));
  clone.style.cssText += ';left:0;top:0;transform:scale(.7457);transform-origin:0 0';
  pv.appendChild(clone);
});

document.querySelectorAll('.pf-in').forEach((el) => el.insertAdjacentHTML('afterbegin', PF_CHROME));

function fitPortfolio() {
  document.querySelectorAll('.pf-win').forEach((win) => {
    win.style.setProperty('--s', win.clientWidth / 408.667);
  });
}
fitPortfolio();
addEventListener('resize', fitPortfolio);

/* Mini torus (EKODE card) — animates only while visible */
const pfTorus = document.getElementById('pfTorus');
const pfCtx = pfTorus.getContext('2d');
let pfTorusOn = false;
new IntersectionObserver((entries) => {
  pfTorusOn = entries[0].isIntersecting;
}).observe(pfTorus);

/* Clickable cards — put each project's live URL here.
   Empty = falls back to the contact section. */
const PF_LINKS = {
  orbit: '',
  aera: '',
  ekode: 'https://ekode-tau.vercel.app/',
  forma: '',
  noma: '',
  solis: '',
};

document.querySelectorAll('.pf-card').forEach((card) => {
  const url = PF_LINKS[card.dataset.key];
  card.href = url || '#contact';
  if (url) { card.target = '_blank'; card.rel = 'noopener noreferrer'; }
  card.setAttribute('aria-label', card.querySelector('h3').textContent + (url ? ' — open website' : ' — get in touch'));
  card.querySelector('.pf-info').insertAdjacentHTML('beforeend', '<span class="pf-ar" aria-hidden="true"><i class="ri-arrow-right-up-line"></i></span>');
});

/* View more / View less */
const pfMore = document.getElementById('pf-more');
const pfToggle = document.getElementById('pf-toggle');
pfMore.inert = true;

pfToggle.addEventListener('click', () => {
  const open = pfMore.classList.toggle('open');
  pfToggle.setAttribute('aria-expanded', open);
  pfToggle.firstElementChild.textContent = open ? 'View less' : 'View more';
  pfToggle.lastElementChild.textContent = open ? '↑' : '↓';
  pfMore.inert = !open;
  if (open) pfMore.querySelectorAll('.rv').forEach((el) => el.classList.add('in'));
});