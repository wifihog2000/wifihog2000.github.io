/* YO — Road to $1B simulator. All amounts in $ millions unless noted. */
'use strict';

const MAX_QUARTER = 32;
const TARGET_M = 1000; // $1B in millions

const els = {
  quarter: document.getElementById('simQuarter'),
  year: document.getElementById('simYear'),
  thermo: document.getElementById('simThermo'),
  valuation: document.getElementById('statValuation'),
  cash: document.getElementById('statCash'),
  growth: document.getElementById('statGrowth'),
  burn: document.getElementById('statBurn'),
  revenue: document.getElementById('statRevenue'),
  runway: document.getElementById('statRunway'),
  actions: document.getElementById('simActions'),
  log: document.getElementById('simLog'),
  restart: document.getElementById('simRestart')
};

let state;
const fmtM = n => Math.abs(n) >= 1000 ? `$${(n / 1000).toFixed(2)}B` : `$${n.toFixed(1)}M`;
const rand = (min, max) => min + Math.random() * (max - min);
const pick = arr => arr[(Math.random() * arr.length) | 0];

function freshState() {
  return {
    quarter: 1, cash: 25, valuation: 180,
    growth: 3.0, burn: 6.0, revenue: 2.0,
    raisesUsed: 0, over: false, won: false
  };
}

const ACTIONS = [
  {
    title: '🚢 Ship a killer feature',
    desc: 'Costs $8M. 75% chance of +1.4% growth; a famous 25% chance of “we broke yo”.',
    canUse: s => s.cash >= 8,
    apply(s) {
      s.cash -= 8;
      if (Math.random() < 0.75) {
        s.growth = Math.min(12, s.growth + 1.4);
        s.valuation *= 1.04;
        return ['good', 'Shipped! Growth +1.4%. The changelog had one word, as it should.'];
      }
      s.growth = Math.min(12, s.growth + 0.2);
      return ['bad', 'The feature shipped. Nobody noticed. Growth +0.2%. Morale: complicated.'];
    }
  },
  {
    title: '📣 Marketing blitz',
    desc: 'Costs $5M. +10–16% immediate valuation via pure narrative velocity.',
    canUse: s => s.cash >= 5,
    apply(s) {
      s.cash -= 5;
      const bump = rand(0.10, 0.16);
      s.valuation *= 1 + bump;
      return ['good', `Every billboard in Fürstenwalde now says YO. Valuation +${(bump * 100).toFixed(0)}%.`];
    }
  },
  {
    title: '💸 Raise prices',
    desc: '+$1.5M revenue per quarter, forever. Slight growth drag (-0.3%) as the people grumble.',
    canUse: () => true,
    apply(s) {
      s.revenue += 1.5;
      s.growth = Math.max(0.5, s.growth - 0.3);
      return ['info', 'Prices raised. Revenue +$1.5M/qtr. The subreddit is furious. Growth -0.3%.'];
    }
  },
  {
    title: '✂️ Cut burn',
    desc: 'Burn drops $1.5M per quarter (min $2M). The office loses the kombucha tap.',
    canUse: s => s.burn > 2,
    apply(s) {
      s.burn = Math.max(2, s.burn - 1.5);
      return ['info', 'Burn -$1.5M/qtr. The kombucha tap is gone. We survive on vibes and tap water.'];
    }
  },
  {
    title: '🧠 Hire the dream team',
    desc: 'Costs $12M + raises burn $1M/qtr. Growth +2.2%. They yo in unison now.',
    canUse: s => s.cash >= 12,
    apply(s) {
      s.cash -= 12;
      s.burn += 1.0;
      s.growth = Math.min(12, s.growth + 2.2);
      return ['good', 'Signed three staff engineers and a really confident PM. Growth +2.2%.'];
    }
  },
  {
    title: '💼 Raise a hyped round',
    desc: '+$30M cash and +8% valuation (momentum begets momentum). Max 2 times.',
    canUse: s => s.raisesUsed < 2,
    apply(s) {
      s.raisesUsed += 1;
      s.cash += 30;
      s.valuation *= 1.08;
      return ['good', `Series ${'EF'[s.raisesUsed - 1]} closed in 11 days flat. +$30M cash, +8% valuation.`];
    }
  }
];

const EVENTS = [
  { text: 'TechCrunch: “YO is the most important word of 2026.” Valuation +6%.', cls: 'good', fx: s => { s.valuation *= 1.06; } },
  { text: 'A rival launches “YO but blue”. Growth -0.6%.', cls: 'bad', fx: s => { s.growth = Math.max(0.5, s.growth - 0.6); } },
  { text: 'AWS bill arrives. It is addressed to “The Yo Company”. Cash -$4M.', cls: 'bad', fx: s => { s.cash -= 4; } },
  { text: 'Aunt Glennis doubles down. Cash +$8M.', cls: 'good', fx: s => { s.cash += 8; } },
  { text: 'Churn spikes after the price rise. Revenue -$0.6M/qtr.', cls: 'bad', fx: s => { s.revenue = Math.max(0, s.revenue - 0.6); } },
  { text: 'Your intern’s side project “HEY” goes viral. Everyone rethinks everything. Valuation +3%.', cls: 'good', fx: s => { s.valuation *= 1.03; } },
  { text: 'Quiet quarter. The board sends a single “yo”. No notes.', cls: 'info', fx: () => {} }
];

function log(cls, msg) {
  const p = document.createElement('p');
  p.className = cls;
  p.textContent = msg;
  els.log.appendChild(p);
  els.log.scrollTop = els.log.scrollHeight;
}

function render() {
  els.quarter.textContent = Math.min(state.quarter, MAX_QUARTER);
  els.year.textContent = `Year ${Math.ceil(Math.min(state.quarter, MAX_QUARTER) / 4)}`;
  els.valuation.textContent = fmtM(state.valuation);
  els.cash.textContent = fmtM(state.cash);
  els.growth.textContent = `+${state.growth.toFixed(1)}%`;
  els.burn.textContent = fmtM(state.burn);
  els.revenue.textContent = fmtM(state.revenue);
  const net = state.burn - state.revenue;
  els.runway.textContent = net <= 0 ? '∞' : `${Math.max(0, Math.floor(state.cash / net))} qtrs`;
  const pct = Math.min(100, (state.valuation / TARGET_M) * 100);
  els.thermo.style.width = pct.toFixed(1) + '%';
  els.thermo.parentElement.setAttribute('aria-valuenow', String(Math.round(state.valuation)));
  [...els.actions.children].forEach((btn, i) => { btn.disabled = state.over || !ACTIONS[i].canUse(state); });
}

function checkEnd() {
  if (state.valuation >= TARGET_M) return endGame(true, '🎉 VALUATION: $1.00B. The board is weeping. Aunt Glennis is framed on the wall. YO has officially reached a billion.');
  if (state.cash < 0) return endGame(false, '💀 Cash hit zero. The lawyers repossess the kombucha tap. YO is no more. A historic word, honestly.');
  if (state.quarter > MAX_QUARTER) return endGame(false, `⏳ 8 years pass. YO grows to ${fmtM(state.valuation)} but never hits $1B. The board “re-evaluates”. The word survives; the cap table does not.`);
  return false;
}

function endGame(won, msg) {
  state.over = true;
  state.won = won;
  log(won ? 'good' : 'bad', msg);
  if (won && typeof window.yoConfetti === 'function') window.yoConfetti(240);
  if (typeof window.yoToast === 'function') window.yoToast(won ? 'YO reached $1B. Legend.' : 'Back to the pitch deck…');
  render();
  return true;
}

function takeAction(index) {
  if (state.over) return;
  const action = ACTIONS[index];
  if (!action.canUse(state)) return;

  const [cls, msg] = action.apply(state);
  log(cls, msg);

  // Resolve the quarter: growth compounds, revenue lands, burn is paid.
  state.valuation *= 1 + state.growth / 100;
  state.cash += state.revenue - state.burn;

  // ~35% chance of a boardroom event after the dust settles.
  if (Math.random() < 0.35 && state.valuation < TARGET_M && state.cash >= 0) {
    const ev = pick(EVENTS);
    ev.fx(state);
    log(ev.cls, `⚡ ${ev.text}`);
  }

  state.quarter += 1;
  checkEnd();
  render();
}

function buildActionButtons() {
  els.actions.innerHTML = '';
  ACTIONS.forEach((a, i) => {
    const btn = document.createElement('button');
    btn.className = 'sim-action';
    btn.innerHTML = `<b>${a.title}</b><small>${a.desc}</small>`;
    btn.addEventListener('click', () => takeAction(i));
    els.actions.appendChild(btn);
  });
}

function restart() {
  state = freshState();
  els.log.innerHTML = '';
  log('info', 'Q1. The founder hands you one word and a term sheet. “Grow it,” they say. Easy enough.');
  log('info', 'Goal: reach a $1.00B valuation before the cash runs out or 32 quarters pass.');
  buildActionButtons();
  render();
}

if (els.actions && els.log) restart();
if (els.restart) els.restart.addEventListener('click', restart);
