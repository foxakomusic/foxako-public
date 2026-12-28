'use strict';
(function () {
  const racine = new URL('..', document.currentScript.src).href;
  if (window.top !== window.self) { document.documentElement.hidden = true; return; }
  const calme = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const etroit = matchMedia('(max-width: 760px)');

  // Images and drawings are not for the taking: no context menu or drag on them (text and links keep theirs).
  const garde = (e) => { if (e.target.closest('img,canvas,video,.artwork-button')) e.preventDefault(); };
  addEventListener('contextmenu', garde); addEventListener('dragstart', garde);

  // Hero film: computers only, phones keep the still image.
  const film = document.querySelector('.hero video.bg');
  if (film && !calme && !etroit.matches) {
    film.src = film.dataset.src;
    new IntersectionObserver((e) => { e[0].isIntersecting ? film.play().catch(() => {}) : film.pause(); }).observe(film);
  }

  // Floating objects: pre-drawn frames only, there is no 3D model on this site.
  const F = { clim: [138, 118, 96], caisse: [106, 95, 96], avatar: [90, 218, 48], nuagea: [113,60,1], nuagec: [116,49,1], distributeur: [128, 205, 120], 'st-bsi': [116, 111, 1], 'st-chat': [112, 112, 1], 'st-bbeul': [126, 95, 1], 'st-n4': [136, 70, 1], 'st-little': [125, 65, 1] };
  const K = [61, 170, 23, 204, 91, 7, 146], cache = {};
  const lire = (n) => cache[n] || (cache[n] = fetch(racine + 'assets/' + n + '.nvl').then((r) => r.arrayBuffer()).then((a) => { const b = new Uint8Array(a); for (let i = 0; i < b.length; i++) b[i] ^= (K[i % 7] + i * 31) & 255; return createImageBitmap(new Blob([b], { type: 'image/webp' })); }));
  // Stickers: one flat drawing, turned and given some thickness on the fly.
  const EP = 9, TOUR = 48;
  const tourner = (o, i) => {
    const w = o.w - EP - 2, c = o.el.getContext('2d'), a = i / TOUR * Math.PI * 2, l = Math.max(1, Math.round(w * Math.abs(Math.cos(a)))), d = Math.sin(a) * EP / 2 * (Math.cos(a) < 0 ? -1 : 1);
    if (!o.tranche) {
      const p = o.tranche = document.createElement('canvas'); p.width = w; p.height = o.h;
      const q = p.getContext('2d'); q.drawImage(o.img, 0, 0); q.globalCompositeOperation = 'source-in'; q.fillStyle = '#93a3e6'; q.fillRect(0, 0, w, o.h);
      o.face = document.createElement('canvas'); o.face.width = w; o.face.height = o.h;
    }
    const f = o.face.getContext('2d'); f.globalCompositeOperation = 'copy'; f.drawImage(o.img, 0, 0); f.globalCompositeOperation = 'source-atop'; f.fillStyle = 'rgba(7,10,28,' + ((1 - Math.abs(Math.cos(a))) * .4).toFixed(2) + ')'; f.fillRect(0, 0, w, o.h);
    c.imageSmoothingEnabled = false; c.clearRect(0, 0, o.w, o.h);
    const n = Math.ceil(Math.abs(d) * 2);
    for (let k = 0; k <= n; k++) { const x = Math.round((o.w - l) / 2 - d + (n ? 2 * d * k / n : 0)); c.drawImage(k === n ? o.face : o.tranche, x, 0, l, o.h); }
  };
  const actifs = [];
  document.querySelectorAll('canvas[data-objet]').forEach((el, r) => {
    const n = el.dataset.objet, [w, h, nb] = F[n], o = { el, w, h, nb, r, vu: false, der: -1, vite: +(el.dataset.tour || 1), flotte: el.classList.contains('objet'), profond: +(el.dataset.profondeur || 0) };
    if (n.startsWith('st-')) { o.mince = true; o.nb = TOUR; o.w = w + EP + 2; }
    el.width = o.w; el.height = h;
    if (o.flotte) { const e = +el.dataset.taille * (etroit.matches ? .6 : 1); el.style.width = o.w * e + 'px'; el.style.height = h * e + 'px'; }
    new IntersectionObserver((e) => { o.vu = e[0].isIntersecting; if (o.vu && !o.img) lire(n).then((i) => { o.img = i; }).catch(() => {}); }, { rootMargin: '200px' }).observe(el);
    actifs.push(o);
  });
  
  // Canvases drawn elsewhere that only need the depth.
  document.querySelectorAll('canvas[data-glisse]').forEach((el, r) => {
    const o = { el, r, flotte: true, seul: true, vu: false, balance: +(el.dataset.balance || 0), profond: +el.dataset.glisse };
    new IntersectionObserver((e) => { o.vu = e[0].isIntersecting; }, { rootMargin: '200px' }).observe(el);
    actifs.push(o);
  });

  let avant = 0;
  const vivre = (t) => {
    if (!calme) requestAnimationFrame(vivre); else setTimeout(() => vivre(0), 400);
    const pas = 1 - Math.exp(-Math.min(100, t - avant) / 340); avant = t; // the drift settles about a second after the scroll stops
    
    for (const o of actifs) {
      if (!o.vu || !(o.img || o.seul)) continue;
      // objects and stickers turn continuously, the avatar keeps its 12 poses per second
      if (!o.seul) {
      const tour = calme ? 0 : (t / 1000 * 12 * o.vite + o.r * 9) / 48, part = tour - Math.floor(tour), i = o.mince ? part * TOUR : Math.floor(part * o.nb);
      if (o.mince ? Math.abs(i - o.der) > .12 : i !== o.der) { o.der = i; if (o.mince) { tourner(o, i); } else { const c = o.el.getContext('2d'); c.clearRect(0, 0, o.w, o.h); c.drawImage(o.img, (i % 8) * o.w, (i / 8 | 0) * o.h, o.w, o.h, 0, 0, o.w, o.h); } }
      }
      if (o.flotte && !calme) {
        const large = o.el.classList.contains('derriere') ? Math.sin(t / 19000 + o.r) * 24 : 0, haut = o.el.parentElement.getBoundingClientRect().top + o.el.offsetTop, loin = o.el.classList.contains('derriere') ? 80 : 48, cible = Math.max(-loin, Math.min(loin, (haut + o.el.offsetHeight / 2 - innerHeight / 2) * o.profond * (etroit.matches ? .6 : 1)));
        o.glisse = o.glisse === undefined ? cible : o.glisse + (cible - o.glisse) * pas; // parallax: always up when scrolling down, near objects a lot, far ones barely
        const y = Math.sin(t / 2600 + o.r * 1.7) * (o.balance === undefined ? 6 : o.balance) + o.glisse;
        o.el.style.transform = `translate3d(${large.toFixed(2)}px,${y.toFixed(2)}px,0)`;
      }
    }
  };
  requestAnimationFrame(vivre);

  // Silent loops play only while on screen.
  document.querySelectorAll('[data-boucle]').forEach((v) => { if (calme) { v.controls = true; return; } new IntersectionObserver((e) => { e[0].isIntersecting ? v.play().catch(() => {}) : v.pause(); }).observe(v); });


})();
