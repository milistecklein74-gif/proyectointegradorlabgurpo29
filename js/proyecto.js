/* ===== Página "Nuestro TP": filtro y visor de trabajos ===== */
(function () {
  'use strict';
  const chips = [...document.querySelectorAll('.chipf')];
  const works = [...document.querySelectorAll('.work')];
  chips.forEach(c => c.addEventListener('click', () => {
    const f = c.dataset.filter;
    chips.forEach(x => { const on = x === c; x.classList.toggle('is-on', on); x.setAttribute('aria-pressed', String(on)); });
    works.forEach(w => { w.hidden = !(f === 'todos' || w.dataset.type === f); });
  }));

  const viewer = document.querySelector('[data-viewer]');
  const vMedia = document.querySelector('[data-viewer-media]');
  const vTxt = document.querySelector('[data-viewer-txt]');
  let last = null;
  function close() {
    viewer.hidden = true;
    vMedia.querySelectorAll('video').forEach(m => m.pause());
    vMedia.innerHTML = '';
    document.body.style.overflow = '';
    if (last) last.focus({ preventScroll: true });
  }
  document.querySelectorAll('[data-open]').forEach(btn => btn.addEventListener('click', () => {
    last = btn;
    vMedia.innerHTML = '';
    const gallery = btn.dataset.gallery ? JSON.parse(btn.dataset.gallery) : null;
    if (gallery) {
      const alt = btn.querySelector('img') ? btn.querySelector('img').alt : '';
      gallery.forEach((src, i) => {
        const img = document.createElement('img');
        img.src = src; img.loading = 'lazy';
        img.alt = i === 0 ? alt : '';
        vMedia.appendChild(img);
      });
    } else {
      const v = btn.querySelector('video').cloneNode(true);
      v.controls = true; v.muted = false; v.preload = 'auto';
      vMedia.appendChild(v);
      v.play().catch(() => {});
    }
    vTxt.innerHTML = btn.closest('.work').querySelector('.work__body').innerHTML;
    viewer.hidden = false;
    viewer.scrollTop = 0;
    document.body.style.overflow = 'hidden';
    viewer.querySelector('[data-viewer-close]').focus();
  }));
  viewer.querySelector('[data-viewer-close]').addEventListener('click', close);
  viewer.addEventListener('click', e => { if (e.target === viewer) close(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !viewer.hidden) close(); });

  // el video de la tarjeta se reproduce al pasar el mouse
  document.querySelectorAll('.work__media video').forEach(v => {
    const card = v.closest('.work');
    card.addEventListener('mouseenter', () => { v.preload = 'auto'; v.play().catch(() => {}); });
    card.addEventListener('mouseleave', () => v.pause());
  });
})();
