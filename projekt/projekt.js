/* Projektseite: Slider, Mehr lesen, Handy-Menü, Globus in der Fußzeile. Keine Abhängigkeiten. */
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  // Raster: sichtbare Scrollleiste von 100vw abziehen, sonst rutschen Spalten-Kanten um ihre Breite nach rechts
  const sb = () => document.documentElement.style.setProperty('--sb', (innerWidth - document.documentElement.clientWidth) + 'px');
  sb(); addEventListener('resize', sb); addEventListener('load', sb);
  // Slider: ein Bild sichtbar, < und > blättern (umlaufend), Zähler und Bildunterschrift folgen
  document.querySelectorAll('.pj-sl').forEach(sl => {
    const fs = [...sl.querySelectorAll('.pj-sl-f')], cap = sl.querySelector('.pj-cap'), cnt = sl.querySelector('.pj-count');
    let i = 0;
    const show = n => {
      fs[i].classList.remove('on'); i = (n + fs.length) % fs.length; fs[i].classList.add('on');
      if (cap) cap.textContent = fs[i].querySelector('figcaption').dataset.c || '';
      if (cnt) cnt.textContent = (i + 1) + '/' + fs.length;
    };
    show(0);
    const p = sl.querySelector('.pj-prev'), n = sl.querySelector('.pj-next');
    if (p) p.addEventListener('click', () => show(i - 1));
    if (n) n.addEventListener('click', () => show(i + 1));
    sl.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') show(i - 1); else if (e.key === 'ArrowRight') show(i + 1); });
    // Bild selbst: Maus in Dritteln (links zurück, Mitte Pause/Play, rechts weiter), Touch in Hälften; wischen
    let paused = false, run = () => {};   // run wird unten vom Autoplay gesetzt
    const box = sl.querySelector('.pj-sl-box');
    if (box && fs.length > 1) {
      let x0 = null, y0 = 0, swiped = false;
      const zone = e => { const f = (e.clientX - box.getBoundingClientRect().left) / box.clientWidth, m = (e.pointerType || 'mouse') === 'mouse'; return m && f > 1 / 3 && f < 2 / 3 ? 'm' : f < .5 && !(m && f >= 1 / 3) ? 'l' : m && f <= 1 / 3 ? 'l' : 'r'; };
      const hv = e => { if (e.pointerType !== 'mouse') return; const z = zone(e); box.classList.toggle('pj-l', z === 'l'); box.classList.toggle('pj-m', z === 'm'); };   // Maus: Drittel bestimmt das Symbol im Zeiger
      box.addEventListener('pointermove', hv); box.addEventListener('pointerenter', hv);
      box.addEventListener('pointerdown', e => { x0 = e.clientX; y0 = e.clientY; swiped = false; });
      box.addEventListener('pointerup', e => {
        if (x0 === null) return;
        const dx = e.clientX - x0, dy = e.clientY - y0; x0 = null;
        if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) { swiped = true; show(i + (dx < 0 ? 1 : -1)); }
      });
      box.addEventListener('pointercancel', () => { x0 = null; });
      box.addEventListener('click', e => { if (swiped) return; const z = zone(e); if (z === 'm') { paused = !paused; box.classList.toggle('pj-p', paused); run(); return; } show(i + (z === 'l' ? -1 : 1)); });
    }
    // Auto: alle 4,5 s weiter, nur im Bild, läuft immer weiter, Klick startet die Zeit neu
    if (fs.length > 1) {
      let t = null, vis = false, hold = false;
      run = () => { clearInterval(t); t = null; if (vis && !hold && !paused && !document.hidden) t = setInterval(() => show(i + 1), 2250); };
      new IntersectionObserver(es => { vis = es[0].isIntersecting; run(); }, { threshold: .3 }).observe(sl);
      sl.addEventListener('click', run);
      document.addEventListener('visibilitychange', run);
    }
  });
  // Mehr lesen: klappt den Folgetext auf und zu (Kopf und jedes Modul, Ziel über aria-controls)
  document.querySelectorAll('.pj-tog').forEach(ma => {
    const mt = document.getElementById(ma.getAttribute('aria-controls'));
    if (!mt) return;
    const tog = () => { const o = mt.hidden; mt.hidden = !o; ma.querySelector('.mt').textContent = o ? 'Weniger lesen' : 'Mehr lesen'; ma.querySelector('.fx').classList.toggle('pl', !o); ma.setAttribute('aria-expanded', String(o)); };
    ma.addEventListener('click', tog);
    ma.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tog(); } });
  });
  // Teaser "passendes Projekt": ganze schwarze Fläche klickbar (außer Fußzeile), Ziel = Link der Kachel
  document.querySelectorAll('.pj-dark').forEach(sec => {
    const a = sec.querySelector('.pj-dk-it[href]');
    if (a) sec.addEventListener('click', e => { if (!e.target.closest('.pj-ft, a')) a.click(); });
  });
  // Handy-Menü
  const mb = document.getElementById('pjMenuBtn'), mm = document.getElementById('pjMenu');
  // Handy: der ganze Kopf öffnet und schließt das Menü, auch die Logos
  const top = document.getElementById('pjTop'), desk = matchMedia('(min-width: 1024px), (min-width: 768px) and (orientation: landscape)');
  if (top && mb) top.addEventListener('click', e => { if (desk.matches || e.target.closest('#pjMenuBtn')) return; e.preventDefault(); mb.click(); });
  if (mb && mm) mb.addEventListener('click', () => {
    const o = !mm.classList.contains('open'); mm.classList.toggle('open', o); document.body.classList.toggle('menu-open', o);
    mm.setAttribute('aria-hidden', String(!o)); mb.setAttribute('aria-expanded', String(o));
  });
  // Globus: Oval, Äquator und Breitenkreise stehen, nur die Längenkreise wandern (15 Grad pro Sekunde, nur Vorderseite)
  const gfs = [...document.querySelectorAll('svg.globe .gf')];
  if (gfs.length && !reduce.matches) {
    const RX = 36, CX = 38, TOP = 1.7, BOT = 59.3, RY = 28.8, N = 8, DEG = 15; let t0 = 0;
    const draw = th => { let d = ''; for (let k = 0; k < N; k++) { const lo = th + k * 2 * Math.PI / N; if (Math.cos(lo) <= 0) continue; const rx = RX * Math.sin(lo); d += 'M' + CX + ' ' + TOP + 'A' + Math.abs(rx).toFixed(2) + ' ' + RY + ' 0 0 ' + (rx >= 0 ? 1 : 0) + ' ' + CX + ' ' + BOT; } gfs.forEach(g => g.setAttribute('d', d)); };
    const tick = ts => { if (!t0) t0 = ts; draw((ts - t0) / 1000 * DEG * Math.PI / 180); requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
  } else if (gf) {
    gf.setAttribute('d', 'M38 1.7A0 28.8 0 0 1 38 59.3');
  }
})();
