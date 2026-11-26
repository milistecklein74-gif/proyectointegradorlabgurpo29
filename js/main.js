/* =========================================================
   FUERA DE JUEGO · interacciones
   ========================================================= */
(function () {
  'use strict';

  /* ---------- Menú mobile ---------- */
  const toggle = document.querySelector('.nav-toggle');
  const nav = document.getElementById('nav');
  toggle.addEventListener('click', () => {
    const open = toggle.getAttribute('aria-expanded') === 'true';
    toggle.setAttribute('aria-expanded', String(!open));
    toggle.setAttribute('aria-label', open ? 'Abrir menú' : 'Cerrar menú');
    nav.classList.toggle('is-open', !open);
  });
  nav.querySelectorAll('a').forEach(a => a.addEventListener('click', () => {
    toggle.setAttribute('aria-expanded', 'false');
    nav.classList.remove('is-open');
  }));

  /* ---------- Header al hacer scroll + link activo ---------- */
  const header = document.getElementById('header');
  const links = [...nav.querySelectorAll('a[href^="#"]')];
  const sections = links.map(l => document.querySelector(l.getAttribute('href'))).filter(Boolean);

  function onScroll() {
    header.classList.toggle('is-scrolled', window.scrollY > 20);
    let current = null;
    sections.forEach(s => { if (s.getBoundingClientRect().top < 140) current = s.id; });
    links.forEach(l => l.classList.toggle('is-current', l.getAttribute('href') === '#' + current));
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- Aparición al scrollear + contadores ---------- */
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function countUp(el) {
    const target = Number(el.dataset.count);
    if (reduce || target < 5) { el.textContent = target; return; }
    const start = performance.now(), dur = 1200;
    (function step(t) {
      const p = Math.min((t - start) / dur, 1);
      el.textContent = Math.round(target * (1 - Math.pow(1 - p, 3)));
      if (p < 1) requestAnimationFrame(step);
    })(start);
  }

  const io = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (!e.isIntersecting) return;
      e.target.classList.add('is-visible');
      e.target.querySelectorAll('[data-count]').forEach(countUp);
      io.unobserve(e.target);
    });
  }, { threshold: 0.15 });
  document.querySelectorAll('.reveal').forEach(el => io.observe(el));

  /* ---------- Slider de testimonios ---------- */
  const slider = document.querySelector('[data-slider]');
  if (slider) {
    const track = slider.querySelector('.slider__track');
    const items = [...track.children];
    const dotsBox = slider.querySelector('[data-dots]');

    items.forEach((_, i) => {
      const b = document.createElement('button');
      b.setAttribute('aria-label', 'Ir al testimonio ' + (i + 1));
      b.addEventListener('click', () => goTo(i));
      dotsBox.appendChild(b);
    });
    const dots = [...dotsBox.children];

    function goTo(i) {
      i = Math.max(0, Math.min(i, items.length - 1));
      track.scrollTo({ left: items[i].offsetLeft - track.offsetLeft, behavior: reduce ? 'auto' : 'smooth' });
    }
    function currentIndex() {
      const x = track.scrollLeft;
      let best = 0;
      items.forEach((it, i) => {
        if (Math.abs(it.offsetLeft - track.offsetLeft - x) < Math.abs(items[best].offsetLeft - track.offsetLeft - x)) best = i;
      });
      return best;
    }
    function updateDots() {
      const c = currentIndex();
      dots.forEach((d, i) => d.classList.toggle('is-active', i === c));
    }
    slider.querySelector('[data-prev]').addEventListener('click', () => goTo(currentIndex() - 1));
    slider.querySelector('[data-next]').addEventListener('click', () => {
      const c = currentIndex();
      const atEnd = track.scrollLeft + track.clientWidth >= track.scrollWidth - 4;
      goTo(atEnd ? 0 : c + 1);
    });
    track.addEventListener('scroll', () => requestAnimationFrame(updateDots), { passive: true });
    updateDots();
  }

  /* ---------- Autotest ---------- */
  // Preguntas adaptadas del autotest del Gobierno de Santa Fe (juego compulsivo)
  const QUESTIONS = [
    { q: '¿Sentís que necesitás apostar cada vez más plata para sentir la misma emoción?' },
    { q: '¿Te ponés nervioso/a o de mal humor cuando intentás apostar menos o dejar?' },
    { q: '¿Intentaste controlar o dejar las apuestas y no pudiste?', key: true },
    { q: '¿Apostás para olvidarte de problemas o cuando estás triste, ansioso/a o aburrido/a?' },
    { q: '¿Seguís apostando para recuperar lo que perdiste antes?' },
    { q: '¿Mentiste a tu familia o a tus amigos para ocultar que apostás o cuánto apostás?', key: true },
    { q: '¿Usaste plata que era para otra cosa, pediste prestado o vendiste algo para apostar?', key: true },
    { q: '¿Pasás mucho tiempo pensando en apuestas: cuotas, resultados o cómo conseguir plata?' },
    { q: '¿Dejaste de lado la escuela, el deporte o cosas que te gustaban por apostar?' },
    { q: '¿Te cuesta mirar un partido sin haber apostado algo?' }
  ];
  const OPTIONS = ['Nunca', 'Rara vez', 'A veces', 'Frecuentemente'];

  const RESULTS = {
    low: {
      badge: 'Bajo riesgo',
      title: 'Por ahora, la pelota la tenés vos',
      text: 'Tus respuestas muestran baja probabilidad de un comportamiento compulsivo con las apuestas. Igual, mantenete atento/a a tus hábitos y a los de tus amigos: las apuestas están diseñadas para engancharte de a poco.'
    },
    mid: {
      badge: 'Atención',
      title: 'Hay señales para prestarles atención',
      text: 'Algunas respuestas muestran que las apuestas empiezan a ocupar un lugar que no deberían. Es un buen momento para frenar y hablarlo con alguien de confianza. Si querés, podés consultar gratis y sin dar tu nombre.'
    },
    high: {
      badge: 'Pedí ayuda',
      title: 'No tenés que resolverlo solo/a',
      text: 'Tus respuestas muestran señales de que las apuestas te están afectando. No es falta de voluntad: es un problema que tiene tratamiento. Contale a un adulto de confianza y comunicate con el equipo de APRECOD, que te escucha de forma gratuita todos los días de 8 a 24 h.'
    }
  };

  const quiz = document.getElementById('quiz');
  if (!quiz) return;

  const screens = {
    start: quiz.querySelector('[data-screen="start"]'),
    questions: quiz.querySelector('[data-screen="questions"]'),
    result: quiz.querySelector('[data-screen="result"]')
  };
  const qEl = quiz.querySelector('[data-question]');
  const optsEl = quiz.querySelector('[data-options]');
  const bar = quiz.querySelector('[data-bar]');
  const countLabel = quiz.querySelector('[data-count-label]');
  const backBtn = quiz.querySelector('[data-back]');
  const resultBox = quiz.querySelector('[data-result]');

  let index = 0;
  let answers = [];

  function show(name) {
    Object.values(screens).forEach(s => s.classList.remove('is-active'));
    screens[name].classList.add('is-active');
  }

  function renderQuestion() {
    const item = QUESTIONS[index];
    qEl.textContent = item.q;
    countLabel.textContent = `Pregunta ${index + 1} de ${QUESTIONS.length}`;
    bar.style.width = (index / QUESTIONS.length * 100) + '%';
    backBtn.disabled = index === 0;
    optsEl.innerHTML = '';
    OPTIONS.forEach((label, value) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'quiz__opt' + (answers[index] === value ? ' is-selected' : '');
      b.textContent = label;
      b.setAttribute('aria-pressed', String(answers[index] === value));
      b.addEventListener('click', () => choose(value, b));
      optsEl.appendChild(b);
    });
    qEl.setAttribute('tabindex', '-1');
    qEl.focus({ preventScroll: true });
  }

  function choose(value, btn) {
    answers[index] = value;
    optsEl.querySelectorAll('.quiz__opt').forEach(o => o.classList.remove('is-selected'));
    btn.classList.add('is-selected');
    setTimeout(() => {
      if (index < QUESTIONS.length - 1) { index++; renderQuestion(); }
      else finish();
    }, 260);
  }

  function finish() {
    bar.style.width = '100%';
    const score = answers.reduce((a, b) => a + b, 0);
    const keyHit = QUESTIONS.some((q, i) => q.key && answers[i] >= 2);

    let level = 'low';
    if (score >= 15) level = 'high';
    else if (score >= 6 || keyHit) level = 'mid';

    const r = RESULTS[level];
    resultBox.className = 'result level-' + level;
    resultBox.querySelector('[data-result-badge]').textContent = r.badge;
    resultBox.querySelector('[data-result-title]').textContent = r.title;
    resultBox.querySelector('[data-result-text]').textContent = r.text;
    show('result');
    quiz.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
  }

  quiz.querySelector('[data-start]').addEventListener('click', () => {
    index = 0; answers = [];
    show('questions'); renderQuestion();
  });
  backBtn.addEventListener('click', () => {
    if (index > 0) { index--; renderQuestion(); }
  });
  quiz.querySelector('[data-restart]').addEventListener('click', () => {
    index = 0; answers = [];
    show('questions'); renderQuestion();
  });
})();

/* =========================================================
   v2 · recorrido por perfil, logo animado y botón flotante
   ========================================================= */
(function () {
  'use strict';
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Recorrido por perfil ---------- */
  const NAMES = {
    test: 'autotest', problema: 'el problema', futbol: 'fútbol + apuestas', senales: 'síntomas',
    testimonios: 'testimonios', ayuda: 'pedir ayuda'
  };
  const PATHS = {
    joven:   { title: 'tu recorrido · tengo menos de 18', order: ['test', 'testimonios', 'senales', 'ayuda', 'futbol', 'problema'] },
    familia: { title: 'tu recorrido · familias y docentes', order: ['senales', 'ayuda', 'problema', 'test', 'futbol', 'testimonios'] },
    info:    { title: 'tu recorrido · informarme', order: ['problema', 'futbol', 'senales', 'testimonios', 'test', 'ayuda'] }
  };
  const DEFAULT = ['test', 'problema', 'futbol', 'senales', 'testimonios', 'ayuda'];

  const flow = document.querySelector('.flow');
  if (flow && document.querySelector('[data-route]')) {
  const doors = [...document.querySelectorAll('.door')];
  const route = document.querySelector('[data-route]');
  const routeTitle = document.querySelector('[data-route-title]');
  const routeSteps = document.querySelector('[data-route-steps]');

  function store(key, val) { try { val === null ? localStorage.removeItem(key) : localStorage.setItem(key, val); } catch (e) {} }
  function read(key) { try { return localStorage.getItem(key); } catch (e) { return null; } }

  function applyOrder(order) {
    flow.querySelectorAll('[data-fixed]').forEach(el => { el.style.order = el.dataset.fixed; });
    order.forEach((key, i) => {
      const el = flow.querySelector(`[data-key="${key}"]`);
      if (el) el.style.order = i + 1;
    });
  }

  function choose(path, scroll) {
    const p = PATHS[path];
    if (!p) return;
    applyOrder(p.order);
    doors.forEach(d => d.setAttribute('aria-pressed', String(d.dataset.path === path)));
    routeTitle.textContent = p.title;
    routeSteps.innerHTML = '';
    p.order.forEach(key => {
      const li = document.createElement('li');
      const a = document.createElement('a');
      a.href = '#' + key;
      const s = document.createElement('span');
      s.textContent = NAMES[key];
      a.appendChild(s);
      li.appendChild(a);
      routeSteps.appendChild(li);
    });
    route.hidden = false;
    store('fdj-path', path);
    if (scroll) {
      setTimeout(() => document.getElementById(p.order[0]).scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' }), 450);
    }
  }

  doors.forEach(d => d.addEventListener('click', () => choose(d.dataset.path, true)));
  document.querySelector('[data-route-reset]').addEventListener('click', () => {
    applyOrder(DEFAULT);
    doors.forEach(d => d.setAttribute('aria-pressed', 'false'));
    route.hidden = true;
    store('fdj-path', null);
  });

  applyOrder(DEFAULT);
  const saved = read('fdj-path');
  if (saved && PATHS[saved]) choose(saved, false);

  }

  /* ---------- Logo: la persona patea la ficha ---------- */
  const kick = document.querySelector('.logo-kick');
  if (kick && !reduce) {
    const play = () => {
      kick.classList.remove('is-kicking');
      void kick.offsetWidth;            // reinicia la animación
      kick.classList.add('is-kicking');
    };
    kick.addEventListener('click', play);
    kick.addEventListener('animationend', e => {
      if (e.target.classList.contains('logo-anim__chip')) kick.classList.remove('is-kicking');
    });
    setTimeout(play, 1400);
    setInterval(() => { if (!document.hidden) play(); }, 9000);
  }

  /* ---------- Botón flotante de ayuda ---------- */
  const fab = document.querySelector('.fab');
  const ayuda = document.getElementById('ayuda');
  if (fab && ayuda) {
    const check = () => {
      const r = ayuda.getBoundingClientRect();
      const inAyuda = r.top < window.innerHeight && r.bottom > 0;
      fab.classList.toggle('is-visible', window.scrollY > window.innerHeight * .8 && !inAyuda);
    };
    window.addEventListener('scroll', check, { passive: true });
    check();
  }
})();
