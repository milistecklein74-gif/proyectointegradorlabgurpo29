/* =========================================================
   PENALES SIN APUESTAS
   5 penales. Antes de cada uno, una oferta para apostar.
   Si apostás, te ponés nervioso y "la casa" ajusta: el arquero
   adivina más seguido. Jugar limpio suma más puntos.
   ========================================================= */
(function () {
  'use strict';
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = s => document.querySelector(s);
  const $$ = s => [...document.querySelectorAll(s)];
  const money = n => (n < 0 ? '-$' : '$') + Math.abs(Math.round(n)).toLocaleString('es-AR');
  const wait = ms => new Promise(r => setTimeout(r, reduce ? Math.min(ms, 150) : ms));

  // ofertas cada vez más tentadoras
  const OFFERS = [
    { title: '¿Apostás $500 a que hacés el gol?', stake: 500, odd: 1.8, fine: 'Bono de bienvenida. Sin riesgo*' },
    { title: '¡Duplicá tu bono! Apostá $500 a este penal', stake: 500, odd: 2.1, fine: 'Oferta por tiempo limitado*' },
    { title: 'Tu ídolo ya apostó. ¿Y vos?', stake: 800, odd: 2.0, fine: 'Todos tus amigos están apostando*' },
    { title: 'Recuperá lo que perdiste: $1.000 a este gol', stake: 1000, odd: 1.9, fine: 'Esta vez sí*' },
    { title: 'A todo o nada: apostá $2.000 al último penal', stake: 2000, odd: 2.5, fine: 'Última oportunidad*' }
  ];
  const PTS = { cleanGoal: 100, cleanMiss: 20, betGoal: 40, betMiss: 0 };
  const SAVE_CLEAN = 0.24;  // chance de que el arquero adivine sin apostar
  const SAVE_BET = 0.55;    // apostando: nervios + la casa siempre gana
  const WIDE_TOP = 0.12;    // tiro alto a los ángulos que se va afuera

  const field = $('[data-field]');
  const goal = $('[data-goal]');
  const keeper = $('[data-keeper]');
  const ball = $('[data-ball]');
  const kicker = $('[data-kicker]');
  const zones = $('[data-zones]');
  const hint = $('[data-hint]');
  const toast = $('[data-toast]');
  const scoreEl = $('[data-score]');
  const walletEl = $('[data-wallet]');
  const shotsEl = $$('[data-shots] li');
  const screens = { intro: $('[data-screen="intro"]'), offer: $('[data-screen="offer"]'), end: $('[data-screen="end"]') };

  let round, score, wallet, betting, busy, stats;

  function show(name) {
    Object.values(screens).forEach(s => s.classList.remove('is-on'));
    if (name) {
      screens[name].classList.add('is-on');
      const f = screens[name].querySelector('button, a');
      if (f) f.focus({ preventScroll: true });
    }
  }
  function updateHud() {
    scoreEl.textContent = score;
    walletEl.textContent = money(wallet);
    walletEl.parentElement.classList.toggle('is-down', wallet < 2000);
    shotsEl.forEach((li, i) => li.classList.toggle('is-now', i === round));
  }
  function setHint(t) { hint.textContent = t; }

  function reset() {
    round = 0; score = 0; wallet = 2000; betting = false; busy = false;
    stats = { cleanShots: 0, cleanGoals: 0, betShots: 0, betGoals: 0 };
    shotsEl.forEach(li => li.className = '');
    resetPositions();
    updateHud();
  }

  function resetPositions() {
    ball.getAnimations().forEach(a => a.cancel());
    keeper.getAnimations().forEach(a => a.cancel());
    ball.style.transform = '';
    keeper.style.transform = 'translateX(-50%)';
    keeper.classList.add('is-idle');
  }

  /* ---------- oferta ---------- */
  function offer() {
    const o = OFFERS[round];
    $('[data-offer-title]').textContent = o.title;
    $('[data-offer-odd]').textContent = 'x' + o.odd.toFixed(2);
    $('[data-offer-win]').textContent = money(o.stake * o.odd);
    $('[data-offer-fine]').textContent = o.fine;
    $('[data-chip]').classList.remove('is-kicked');
    updateHud();
    setHint('');
    show('offer');
  }

  $('[data-bet]').addEventListener('click', () => {
    betting = true;
    show(null);
    aim();
  });
  $('[data-nobet]').addEventListener('click', async () => {
    betting = false;
    $('[data-chip]').classList.add('is-kicked');   // la ficha sale pateada, como en el logo
    await wait(550);
    show(null);
    aim();
  });

  /* ---------- apuntar y patear ---------- */
  function aim() {
    zones.classList.add('is-on');
    setHint(betting ? `Apostaste ${money(OFFERS[round].stake)}… elegí dónde patear` : 'Elegí dónde patear');
    if (betting) field.classList.add('is-nervous');
  }

  zones.addEventListener('click', e => {
    const z = e.target.closest('.zone');
    if (!z || busy || !zones.classList.contains('is-on')) return;
    shoot(Number(z.dataset.zone));
  });

  function zoneCenter(z) {
    const fr = field.getBoundingClientRect();
    const zr = zones.children[z].getBoundingClientRect();
    const br = ball.getBoundingClientRect();
    return {
      dx: (zr.left + zr.width / 2) - (br.left + br.width / 2),
      dy: (zr.top + zr.height / 2) - (br.top + br.height / 2),
      fw: fr.width
    };
  }

  async function shoot(z) {
    busy = true;
    zones.classList.remove('is-on');
    field.classList.remove('is-nervous');
    setHint('');
    const o = OFFERS[round];

    // el arquero elige: adivina con más frecuencia si apostaste
    const guessChance = betting ? SAVE_BET : SAVE_CLEAN;
    let dive;
    if (Math.random() < guessChance) dive = z;
    else { do { dive = Math.floor(Math.random() * 6); } while (dive === z); }
    const wide = (z === 0 || z === 2) && Math.random() < WIDE_TOP;
    const saved = !wide && dive === z;
    const goalScored = !wide && !saved;

    // animaciones
    kicker.classList.remove('is-kick'); void kicker.offsetWidth; kicker.classList.add('is-kick');
    keeper.classList.remove('is-idle');
    await wait(220);

    const c = zoneCenter(z);
    let tx = c.dx, ty = c.dy;
    if (wide) { tx += (z === 0 ? -1 : 1) * c.fw * 0.12; ty -= c.fw * 0.1; }
    if (saved) { tx *= 0.92; ty *= 0.92; }
    const dur = reduce ? 1 : 520;
    ball.animate(
      [{ transform: 'translate(0,0) scale(1) rotate(0)' }, { transform: `translate(${tx}px, ${ty}px) scale(.5) rotate(540deg)` }],
      { duration: dur, easing: 'cubic-bezier(.2,.7,.3,1)', fill: 'forwards' }
    );

    const col = dive % 3 - 1;               // -1, 0, 1
    const top = dive < 3;
    const gw = goal.getBoundingClientRect().width;
    const kx = col * gw * 0.33;
    const ky = top ? -gw * 0.07 : gw * 0.02;
    const rot = col * (top ? 62 : 80);
    keeper.animate(
      [{ transform: 'translateX(-50%)' }, { transform: `translateX(calc(-50% + ${kx}px)) translateY(${ky}px) rotate(${rot}deg)` }],
      { duration: reduce ? 1 : 420, easing: 'cubic-bezier(.3,.6,.3,1)', fill: 'forwards' }
    );
    await wait(dur + 60);

    // resultado
    let pts, line, money_;
    if (betting) {
      stats.betShots++;
      if (goalScored) { stats.betGoals++; pts = PTS.betGoal; money_ = o.stake * (o.odd - 1); line = `+${pts} · ganaste ${money(money_)}… esta vez`; }
      else { pts = PTS.betMiss; money_ = -o.stake; line = `perdiste ${money(o.stake)} · la casa gana`; }
      wallet += money_;
    } else {
      stats.cleanShots++;
      if (goalScored) { stats.cleanGoals++; pts = PTS.cleanGoal; line = `+${pts} · jugaste limpio`; }
      else { pts = PTS.cleanMiss; line = `+${pts} · lo importante es jugar`; }
    }
    score += pts;
    if (goalScored) goal.classList.remove('is-net'), void goal.offsetWidth, goal.classList.add('is-net');
    shotsEl[round].classList.add(goalScored ? 'is-goal' : 'is-miss');

    toast.className = 'toast ' + (goalScored ? 'toast--goal' : 'toast--miss');
    toast.innerHTML = `<b>${goalScored ? '¡GOL!' : wide ? '¡AFUERA!' : '¡ATAJÓ!'}</b><span></span>`;
    toast.querySelector('span').textContent = line;
    void toast.offsetWidth; toast.classList.add('is-on');
    updateHud();
    await wait(1700);
    toast.classList.remove('is-on');
    await wait(250);

    round++;
    resetPositions();
    busy = false;
    if (round < OFFERS.length) offer();
    else end();
  }

  /* ---------- final ---------- */
  function end() {
    updateHud();
    shotsEl.forEach(li => li.classList.remove('is-now'));
    const bets = stats.betShots;
    let title, msg;
    if (bets === 0) {
      title = 'Le pateaste la ficha a la apuesta';
      msg = 'Jugaste los 5 penales sin apostar. Así el fútbol se disfruta: sin estar pendiente de la plata.';
    } else if (bets <= 2) {
      title = 'Casi limpio';
      msg = `Apostaste en ${bets} ${bets === 1 ? 'penal' : 'penales'}. Cuando apostás, los nervios juegan en contra y la casa ajusta las cuotas para ganar siempre.`;
    } else {
      title = 'La casa te tenía calculado';
      msg = `Apostaste en ${bets} penales. Las ofertas eran cada vez más tentadoras: así funcionan las apuestas, de a poco y prometiendo que esta vez sí.`;
    }
    const pct = (g, s) => s ? `${g}/${s}` : '–';
    $('[data-end-title]').textContent = title;
    $('[data-end-score]').textContent = score;
    $('[data-end-clean]').textContent = pct(stats.cleanGoals, stats.cleanShots) + ' goles';
    $('[data-end-bet]').textContent = pct(stats.betGoals, stats.betShots) + ' goles';
    $('[data-end-wallet]').textContent = money(wallet);
    $('[data-end-msg]').textContent = msg + ' Sí sos menor, MEJOR no apuestes.';
    setHint('');
    show('end');
  }

  $('[data-start]').addEventListener('click', () => { reset(); offer(); });
  $('[data-restart]').addEventListener('click', () => { reset(); offer(); });

  reset();
  show('intro');
})();
