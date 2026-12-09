/* YO — main.js: ticker, theme, counters, cap table, FAQ, newsletter, confetti */
'use strict';

const $ = (s, ctx = document) => ctx.querySelector(s);
const $$ = (s, ctx = document) => [...ctx.querySelectorAll(s)];
const prefersReduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const fmtMoney = n => '$' + Math.round(n).toLocaleString('en-US');
const TARGET = 1_000_000_000;

/* ============ Theme toggle (persisted) ============ */
(function initTheme() {
  const saved = localStorage.getItem('yo-theme');
  const theme = saved || (window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark');
  document.documentElement.dataset.theme = theme;
  const btn = $('#themeToggle');
  const sync = () => { btn.textContent = document.documentElement.dataset.theme === 'dark' ? '🌙' : '☀️'; };
  sync();
  btn.addEventListener('click', () => {
    const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    localStorage.setItem('yo-theme', next);
    sync();
  });
})();

$('#year').textContent = new Date().getFullYear();

/* ============ Confetti engine (tiny canvas, no deps) ============ */
const confetti = (() => {
  const canvas = $('#confetti');
  const ctx = canvas.getContext('2d');
  let pieces = [], raf = null;
  const COLORS = ['#7c5cff', '#00e0b8', '#ffd166', '#ff5d5d', '#a78bff', '#34f5c5', '#ffffff'];
  function resize() { canvas.width = innerWidth; canvas.height = innerHeight; }
  resize();
  addEventListener('resize', resize);
  function burst(count = 160) {
    if (prefersReduced()) return;
    for (let i = 0; i < count; i++) {
      pieces.push({
        x: Math.random() * canvas.width,
        y: -30 - Math.random() * canvas.height * 0.3,
        w: 6 + Math.random() * 8, h: 8 + Math.random() * 12,
        vx: (Math.random() - 0.5) * 3.2, vy: 1.5 + Math.random() * 2.5,
        rot: Math.random() * Math.PI, vr: (Math.random() - 0.5) * 0.18,
        color: COLORS[(Math.random() * COLORS.length) | 0]
      });
    }
    if (!raf) tick();
  }
  function tick() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    pieces.forEach(p => {
      p.x += p.vx; p.y += p.vy; p.rot += p.vr; p.vy += 0.02;
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
      ctx.fillStyle = p.color; ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      ctx.restore();
    });
    pieces = pieces.filter(p => p.y < canvas.height + 40);
    if (pieces.length) raf = requestAnimationFrame(tick);
    else { ctx.clearRect(0, 0, canvas.width, canvas.height); raf = null; }
  }
  return { burst };
})();

/* ============ Toast ============ */
const toastEl = $('#toast');
let toastTimer = null;
function toast(msg) {
  toastEl.textContent = msg;
  toastEl.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('show'), 3400);
}

/* Expose for the simulator */
window.yoConfetti = confetti.burst;
window.yoToast = toast;

/* ============ Live valuation ticker — asymptotically approaching $1B forever ============ */
(function initTicker() {
  const valueEl = $('#tickerValue');
  const deltaEl = $('#tickerDelta');
  const bar = $('#tickerProgress');
  const progressWrap = bar.closest('.progress');
  let value = 847_213_355;
  let dayDelta = 0;

  function render() {
    valueEl.textContent = fmtMoney(value);
    deltaEl.textContent = (dayDelta >= 0 ? '+' : '-') + fmtMoney(Math.abs(dayDelta));
    bar.style.width = Math.min(100, (value / TARGET) * 100).toFixed(2) + '%';
    progressWrap.setAttribute('aria-valuenow', String(Math.round(value)));
  }
  // Small, mean-reverting random walk that never reaches the moon. On purpose.
  setInterval(() => {
    const drift = (TARGET - value) * 0.000004;          // decays as we "approach"
    const noise = (Math.random() - 0.48) * 190_000;     // mostly upward, often sideways
    const change = drift + noise;
    value = Math.min(value + change, TARGET - 1);
    value = Math.max(value, 700_000_000);
    dayDelta += change;
    render();
  }, 1200);
  render();
})();

/* ============ Animated counters (on view) ============ */
(function initCounters() {
  const els = $$('[data-count]');
  if (!els.length) return;
  const io = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      const el = entry.target;
      io.unobserve(el);
      const target = parseFloat(el.dataset.count);
      const decimals = parseInt(el.dataset.decimals || '0', 10);
      const prefix = el.dataset.prefix || '';
      const suffix = el.dataset.suffix || '';
      const dur = 1400, start = performance.now();
      function frame(now) {
        const t = Math.min(1, (now - start) / dur);
        const eased = 1 - Math.pow(2, -8 * t) + (t === 1 ? 0.003 : 0); // easeOutExpo-ish
        const cur = target * Math.min(1, eased);
        el.textContent = prefix + cur.toFixed(decimals) + suffix;
        if (t < 1) requestAnimationFrame(frame); else el.textContent = prefix + target.toFixed(decimals) + suffix;
      }
      requestAnimationFrame(frame);
    });
  }, { threshold: 0.6 });
  els.forEach(el => io.observe(el));
})();

/* ============ Cap table (animated bars) ============ */
(function initCapTable() {
  const rows = [
    ['The Founder', 42, '#7c5cff'],
    ['Employee Yo-lpool', 21, '#a78bff'],
    ['Y⁰ Ventures', 14, '#00e0b8'],
    ['Aunt Glennis', 11, '#ffd166'],
    ['Advisors & Vibes', 8, '#ff8a8a'],
    ['The Word “Yo” Itself', 4, '#34f5c5']
  ];
  const chart = $('#capChart');
  rows.forEach(([name, pct, color]) => {
    const row = document.createElement('div');
    row.className = 'cap-row';
    row.innerHTML = `<span class="mono" style="font-size:.85rem">${name}</span>
      <div class="cap-bar"><div class="cap-fill" style="background:${color}" data-w="${pct}"></div></div>
      <span class="mono" style="text-align:right">${pct}%</span>`;
    chart.appendChild(row);
  });
  const io = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (e.isIntersecting) {
        e.target.style.width = e.target.dataset.w + '%';
        io.unobserve(e.target);
      }
    });
  }, { threshold: 0.4 });
  $$('.cap-fill', chart).forEach(bar => io.observe(bar));
})();

/* ============ FAQ (rendered from data, accessible accordion) ============ */
(function initFaq() {
  const faqs = [
    ['What does YO actually do?', 'YO says “yo”. Once. With conviction. It is the entire product, and it is complete, not minimal.'],
    ['Is this a real company?', 'As real as your desire to wire us money. Legally it is a Delaware C-corp, a registered trademark, and a dream.'],
    ['How is YO worth almost a billion dollars?', 'Multiple expansion, narrative velocity, and a mascot. The unit economics are being circle-backed.'],
    ['Can I acquire YO?', 'Only at the $1B tier. Smaller offers will be framed and hung in the break room.'],
    ['What is the exit strategy?', 'We intend to become so essential that someone pays $1B for the pleasure of saying yo to everyone on Earth.'],
    ['Is the road to $1B in the simulator beatable?', 'Yes — but it takes discipline, luck, and refusing to spend $14M on the espresso machine. Ask the founders.']
  ];
  const list = $('#faqList');
  faqs.forEach(([q, a], i) => {
    const item = document.createElement('div');
    item.className = 'faq-item';
    item.dataset.open = i === 0 ? 'true' : 'false';
    item.innerHTML = `
      <button class="faq-q" aria-expanded="${i === 0}" aria-controls="faq-a-${i}">${q}<span class="chev" aria-hidden="true">＋</span></button>
      <div class="faq-a" id="faq-a-${i}" role="region"><p>${a}</p></div>`;
    $('.faq-q', item).addEventListener('click', () => {
      const open = item.dataset.open === 'true';
      item.dataset.open = String(!open);
      $('.faq-q', item).setAttribute('aria-expanded', String(!open));
    });
    list.appendChild(item);
  });
})();

/* ============ Marquee: duplicate track for seamless loop ============ */
(function initMarquee() {
  const track = $('#marqueeTrack');
  track.innerHTML += track.innerHTML;
})();

/* ============ Newsletter / waitlist (localStorage) ============ */
(function initNewsletter() {
  const form = $('#newsletterForm');
  const input = $('#emailInput');
  const countEl = $('#waitlistCount');
  const BASE = 12_483; // founding believers
  const stored = JSON.parse(localStorage.getItem('yo-waitlist') || '[]');
  const render = () => {
    countEl.textContent = `${(BASE + stored.length).toLocaleString('en-US')} believers on the waitlist · ${stored.length} from this device.`;
  };
  const emailOk = v => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim());
  form.addEventListener('submit', e => {
    e.preventDefault();
    const email = input.value.trim();
    if (!emailOk(email)) {
      input.classList.add('invalid');
      toast('That email fails our rigorous YO-grade validation.');
      return;
    }
    input.classList.remove('invalid');
    const list = JSON.parse(localStorage.getItem('yo-waitlist') || '[]');
    if (list.includes(email)) {
      toast('You are already on the cap table of believers.');
    } else {
      list.push(email);
      localStorage.setItem('yo-waitlist', JSON.stringify(list));
      toast('Welcome to the waitlist. The deck will find you.');
      confetti.burst(80);
    }
    input.value = '';
    render();
  });
  input.addEventListener('input', () => input.classList.remove('invalid'));
  render();
})();

/* ============ Pricing Easter egg: “Pay $1B” ============ */
$$('[data-billion]').forEach(btn => btn.addEventListener('click', () => {
  confetti.burst(220);
  toast('Transaction declined: insufficient billion. Please acquire more YO (stock) first.');
}));

/* ============ Logo beep (Web Audio, because every startup needs a sound) ============ */
$('#logoBtn').addEventListener('click', () => {
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    const ac = new AC();
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = 'square'; o.frequency.setValueAtTime(392, ac.currentTime);
    o.frequency.exponentialRampToValueAtTime(784, ac.currentTime + 0.09);
    g.gain.setValueAtTime(0.12, ac.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + 0.35);
    o.connect(g).connect(ac.destination);
    o.start(); o.stop(ac.currentTime + 0.36);
  } catch (_) { /* audio unavailable — the yo heard it anyway */ }
  toast('YO.');
});
