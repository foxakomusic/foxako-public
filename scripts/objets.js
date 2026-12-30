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
  const F = { clim: [138, 118, 96], caisse: [106, 95, 96], nuagea: [113,60,1], nuagec: [116,49,1], distributeur: [128, 205, 120], 'st-bsi': [116, 111, 1], 'st-chat': [112, 112, 1], 'st-bbeul': [126, 95, 1], 'st-n4': [136, 70, 1], 'st-little': [125, 65, 1], 'st-sigle': [112, 93, 1], 'st-foxako': [250, 36, 1] };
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
  // Logo in the menu: the same turning stickers. The flat logo stays until they are ready, and for screen readers.
  document.querySelectorAll('nav .brand img').forEach((im) => { const c = document.createElement('canvas'), m = im.classList.contains('mark'); c.className = 'marque' + (m ? ' mark' : ' logotype'); c.dataset.objet = m ? 'st-sigle' : 'st-foxako'; c.setAttribute('aria-hidden', 'true'); im.parentElement.append(c); });
  const actifs = [];
  document.querySelectorAll('canvas[data-objet]').forEach((el, r) => {
    const n = el.dataset.objet, [w, h, nb] = F[n], o = { el, w, h, nb, r, vu: false, der: -1, vite: +(el.dataset.tour || 1), flotte: el.classList.contains('objet'), profond: +(el.dataset.profondeur || 0) };
    if (n.startsWith('st-')) { o.mince = true; o.nb = TOUR; o.w = w + EP + 2; }
    el.width = o.w; el.height = h;
    if (o.flotte) { const e = +el.dataset.taille * (etroit.matches ? .6 : 1); el.style.width = o.w * e + 'px'; el.style.height = h * e + 'px'; }
    if (el.classList.contains('marque')) {
      const b = el.parentElement; o.marque = true; o.vu = true; lire(n).then((i) => { o.img = i; b.classList.add('relief'); }).catch(() => {});
      b.addEventListener('pointerenter', () => { const t = performance.now(); if (!(t - o.vrille < 1100)) o.vrille = t; });
    } else new IntersectionObserver((e) => { o.vu = e[0].isIntersecting; if (o.vu && !o.img) lire(n).then((i) => { o.img = i; }).catch(() => {}); }, { rootMargin: '200px' }).observe(el);
    actifs.push(o);
  });
  
  // Canvases drawn elsewhere that only need the depth.
  document.querySelectorAll('canvas[data-glisse]').forEach((el, r) => {
    const o = { el, r, flotte: true, seul: true, vu: false, balance: +(el.dataset.balance || 0), profond: +el.dataset.glisse };
    new IntersectionObserver((e) => { o.vu = e[0].isIntersecting; }, { rootMargin: '200px' }).observe(el);
    actifs.push(o);
  });

  // Hit an object: it is thrown into the distance, then comes back with the same dither rise as the buttons.
  // data-vol objects leave by the right edge instead and return from the left; the value is their side-view frame.
  const scenes = [], borne = (v) => Math.max(0, Math.min(1, v)), doux = (v) => v * v * (3 - 2 * v);
  let ciel;
  const centre = (el) => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
  const dessus = (e) => {
    if (surPetit(e)) return { o: petit.o, petit: true, x: 0, y: 0 };
    if (e.target.closest && e.target.closest('nav,.dossier-nav,dialog,iframe,video')) return null;
    for (let k = actifs.length - 1; k >= 0; k--) {
      const o = actifs[k], el = o.el;
      if (o.pris || !o.vu || !(el.dataset.vol || o.fiche || (o.img && o.flotte && !el.classList.contains('derriere')))) continue;
      const [cx, cy] = centre(el), a = -(parseFloat(getComputedStyle(el).rotate) || 0) * Math.PI / 180, dx = e.clientX - cx, dy = e.clientY - cy, L = el.offsetWidth, H = el.offsetHeight;
      const x = (dx * Math.cos(a) - dy * Math.sin(a)) / L + .5, y = (dx * Math.sin(a) + dy * Math.cos(a)) / H + .5;
      if (x < 0 || x > 1 || y < 0 || y > 1) continue;
      const mx = o.mince ? el.width * .3 : 5, d = el.getContext('2d').getImageData(Math.round(x * el.width - mx), Math.round(y * el.height - 5), Math.round(mx * 2), 10).data;
      for (let i = 3; i < d.length; i += 4) if (d[i] > 40) return { o, x: x - .5, y: y - .5 };
    }
    return null;
  };
  const doubler = (o) => {
    if (!ciel) { ciel = document.createElement('div'); ciel.className = 'ciel'; ciel.setAttribute('aria-hidden', 'true'); document.body.append(ciel); }
    const c = document.createElement('canvas'); c.width = o.el.width; c.height = o.el.height; c.style.width = o.el.offsetWidth + 'px'; c.style.height = o.el.offsetHeight + 'px';
    ciel.append(c); o.el.style.opacity = '0'; return c;
  };
  const poser = (s, x, y, tourne, ex, ey) => {
    const c = s.c.getContext('2d'); c.clearRect(0, 0, s.c.width, s.c.height); c.drawImage(s.o.el, 0, 0);
    s.c.style.transform = `translate3d(${(x - s.o.el.offsetWidth / 2).toFixed(1)}px,${(y - s.o.el.offsetHeight / 2).toFixed(1)}px,0) rotate(${tourne.toFixed(2)}deg) scale(${ex.toFixed(4)},${(ey === undefined ? ex : ey).toFixed(4)})`;
  };
  const tramer = (el, y) => { const v = y === null ? '' : `url(${racine}assets/trame_hover.png) 0 ${y}px repeat-x,linear-gradient(#000 0 0) 0 ${y + 40}px no-repeat`; el.style.webkitMask = v; el.style.mask = v; };

  const lancer = ({ o, x, y }) => {
    o.pris = true;
    const [cx, cy] = centre(o.el), s = { o, c: doubler(o) }, a0 = parseFloat(getComputedStyle(o.el).rotate) || 0, sens = x > 0 ? -1 : 1;
    const fx = cx + (innerWidth / 2 - cx) * .45, fy = cy + (innerHeight * .42 - cy) * .45, vx = -x * 2600, vy = -y * 1500 - 700, y0 = scrollY;
    let t0;
    s.pas = (t) => {
      t0 = t0 || t; const d = (t - t0) / 1000;
      if (d < 1.4) {
        const u = Math.max(0, d - .07) / 1.33, z = 1 + 17 * Math.pow(u, 1.5), choc = d < .07 ? Math.sin(d / .07 * Math.PI) * .14 : 0;
        o.elan = sens * 2 * (1 - Math.pow(1 - u, 2)); // two whole extra turns, so nothing jumps on return
        poser(s, fx + (cx - fx + vx * u) / z, fy + (cy - fy + vy * u + 900 * u * u) / z - (scrollY - y0), a0 + sens * 150 * u, 1 / z + choc, 1 / z - choc);
        s.c.style.opacity = (1 - borne((u - .62) / .38)).toFixed(2);
        return true;
      }
      if (s.c.parentNode) { s.c.remove(); o.elan = 0; }
      if (d < 2.2) return true;
      const h = o.el.offsetHeight, m = borne((d - 2.2) / .75);
      tramer(o.el, Math.round((h + 4) * (1 - doux(m)) - 44 * doux(m))); o.el.style.opacity = '';
      if (m < 1) return true;
      tramer(o.el, null); o.pris = false; return false;
    };
    scenes.push(s);
  };

  const survoler = ({ o }) => {
    o.pris = true;
    const el = o.el, s = { o, c: doubler(o) }, profil = +el.dataset.vol, nb = +el.dataset.cases.split(',')[2], p0 = el.cran || 0;
    let ecart = (profil - p0) % nb; if (ecart > nb / 2) ecart -= nb; if (ecart < -nb / 2) ecart += nb;
    const vire = .35 + Math.abs(ecart) / nb * 1.3, part = 1.15, vide = .35, revient = 1.7;
    let t0;
    s.pas = (t) => {
      t0 = t0 || t; const [cx, cy] = centre(el), L = el.offsetWidth, d = (t - t0) / 1000, sortie = innerWidth - cx + L * .7, entree = -cx - L * .7;
      const leve = L * .06 * doux(borne((d - vire * .5) / .8));
      if (d < vire) { el.pose = ((p0 + ecart * doux(d / vire)) % nb + nb) % nb; poser(s, cx, cy - leve, 0, 1); return true; }
      el.pose = profil;
      let k = d - vire;
      if (k < part) { // a short step back, then full speed to the right
        const u = k / part, recul = -L * .07 * Math.sin(borne(u / .42) * Math.PI);
        poser(s, cx + recul + sortie * Math.pow(borne((u - .22) / .78), 2.4), cy - leve, -5 * doux(borne(u / .5)), 1); return true;
      }
      k -= part;
      if (k < vide) { s.c.style.opacity = '0'; return true; }
      k -= vide; s.c.style.opacity = '';
      if (k < revient) { // back from the left, slightly past its place, then settles
        const u = k / revient, f = 1 - Math.pow(1 - u, 3) * (1 - 2 * u);
        poser(s, cx + entree * (1 - f), cy - L * .06 * (1 - doux(u)), 4 * Math.sin(u * Math.PI) * u, 1); return true;
      }
      if (s.c.parentNode) { s.c.remove(); el.style.opacity = ''; }
      delete el.pose;
      el.elan = doux(borne((k - revient) / .9)); // picks up its slow turn again
      if (el.elan < 1) return true;
      o.pris = false; return false;
    };
    scenes.push(s);
  };

  // Pick the avatar up and drop it: it sits on the first edge below it, and with nothing below it falls out of the page and comes back to its place.
  // The extra poses (one file) are only fetched when someone reaches for it.
  const PETIT = {"t":[141,322],"c":[141,322,0,0],"h":[33,14],"col":[71,62],"bas":[80,211],"n":42,"d":[0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,1,1,1,1,1,1,1,1,1,1,1,8,97,8,97,8,97,8,97,8,97,8,97,8,97,8,97,8,97,8,97,8,97,8,97,8,97,8,98,8,98,8,98,8,98,8,98,8,98,8,98,8,98,8,98,8,98,8,98,8,98,8,98,8,98,8,98]};
  const REBORDS = '.pose,.titre-hero,h1,h2,h3,.btn,.hero-discord-icon,.arc .go,.hero .logo,.bord,.art,.plat,.disc .ic,.arc .ph,.social a,.gallery,.portraits .artwork-button,.son,.provisoire';
  const POSES = { tenu: [0, 8], chute: [8, 6], assis: [14, 28] }, ASSISE = 17; // px from the hips to the edge it sits on
  let petit = null, planche = null;
  const preparer = () => lire('avatar_b').then((i) => (planche = i));
  const taille = () => { const b = petit && petit.bord; return b && b.dataset.e ? b.dataset.e * b.parentElement.offsetWidth / 960 : etroit.matches ? .85 : 1.25; }; // in the room, the size follows the place he sits on
  const ancre = (i) => [PETIT.col[0] + PETIT.d[i * 2], PETIT.col[1] + PETIT.d[i * 2 + 1]]; // the collar: held there, and the head turns there
  const versAssise = PETIT.bas[1] + ASSISE - ancre(20)[1];
  const placer = (p, ax, ay, x, y, ang, ex, ey) => { p.c.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) rotate(${ang.toFixed(2)}deg) scale(${ex.toFixed(4)},${ey.toFixed(4)}) translate(${-ax}px,${-ay}px)`; };
  const etat = (p, e) => { p.etat = e; p.t0 = p.der; p.n = 0; p.q = -1; };
  const dessinerPetit = (p, t) => {
    const q = Math.floor(t / 1000 * 12); if (q === p.q) return; p.q = q;
    const [de, nb] = POSES[p.etat] || POSES.tenu, i = de + p.n++ % nb, f = p.o.fiche, d = f[6], [tw, th, tx, ty, nx, ny, bas] = f[3], [g0, g1, h0, h1] = f[4], k = p.n % f[1][0];
    let a = d[k * 4 + 2], b = d[k * 4 + 3];
    if (p.etat === 'chute') { a = 0; b = 24; } else if (p.etat === 'tenu') { a = Math.sin(t / 420) * 26; b = 8; }
    else if (t - vise.t < vise.tient) { const r = p.c.getBoundingClientRect(), dx = vise.x - r.left - r.width * .55, dy = vise.y - r.top - r.height * .42; a = Math.atan2(dx, 150) * 57.3; b = -Math.atan2(dy, Math.hypot(150, dx)) * 57.3; }
    a = Math.max(g0, Math.min(g1, a)); b = Math.max(h0, Math.min(h1, b)); p.a += (a - p.a) * .42; p.b += (b - p.b) * .42;
    const c = p.c.getContext('2d'), [cw, ch, cx, cy] = PETIT.c, u = Math.round((p.a - g0) / (g1 - g0) * (nx - 1)), v = Math.round((p.b - h0) / (h1 - h0) * (ny - 1));
    c.clearRect(0, 0, p.c.width, p.c.height); c.drawImage(planche, (i % 9) * cw, (i / 9 | 0) * ch, cw, ch, cx, cy, cw, ch);
    c.drawImage(p.o.el.planche, u * tw, bas + v * th, tw, th, PETIT.h[0] + PETIT.d[i * 2], PETIT.h[1] + PETIT.d[i * 2 + 1], tw, th);
  };
  const surPetit = (e) => { // is the pointer on the seated avatar?
    if (!petit || petit.etat !== 'assis') return false;
    const r = petit.c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * petit.c.width, y = (e.clientY - r.top) / r.height * petit.c.height;
    if (x < 0 || y < 0 || x > petit.c.width || y > petit.c.height) return false;
    const d = petit.c.getContext('2d').getImageData(Math.round(x - 5), Math.round(y - 5), 10, 10).data; for (let i = 3; i < d.length; i += 4) if (d[i] > 40) return true;
    return false;
  };
  const chez = (o) => { if (o.repos) { const r = o.el.getBoundingClientRect(), k = r.width / o.repos.b[2]; return [r.left + (o.repos.c[0] - o.repos.b[0]) * k, r.top + (o.repos.c[1] - o.repos.b[1]) * k, k]; } const r = o.el.getBoundingClientRect(), e = r.width / o.fiche[0][0], d = o.fiche[6], i = o.i * 4; return [r.left + (o.fiche[5][0] + d[i]) * e, r.top + (o.fiche[5][1] + d[i + 1]) * e, e]; };
  const ligne = document.createRange();
  const rebord = (el) => {
    if (/^H\d$/.test(el.tagName) && !el.querySelector('img')) { // titles: the top of the letters of the first line
      ligne.selectNodeContents(el); const q = [...ligne.getClientRects()].filter((r) => r.width > 2); if (!q.length) return [0, 0, -1e4];
      const t = Math.min(...q.map((r) => r.top)), u = q.filter((r) => r.top < t + r.height * .4), l = Math.min(...u.map((r) => r.left)); return [l, Math.max(...u.map((r) => r.right)) - l, t + u[0].height * .22];
    }
    const r = el.getBoundingClientRect(); return [r.left, r.width, r.top + (el.classList.contains('bord') ? r.height * .6 : 0)];
  };
  const surBord = (p) => { const [l, w, y] = rebord(p.bord), e = taille(); return [Math.max(80 * e, Math.min(document.documentElement.clientWidth - 64 * e, l + w * p.part)), y]; };
  const revenir = (o) => { // same dither rise as the thrown objects
    let t0; o.parti = false;
    scenes.push({ pas: (t) => { t0 = t0 || t; const m = borne((t - t0 - 450) / 750), h = o.el.offsetHeight; tramer(o.el, Math.round((h + 4) * (1 - doux(m)) - 44 * doux(m))); o.el.style.opacity = ''; if (m < 1) return true; tramer(o.el, null); o.pris = false; return false; } });
  };
  const ranger = (p) => { p.c.remove(); petit = null; };
  const attraper = (a) => {
    let p = petit;
    if (!p) {
      const o = a.o, [x, y, e] = chez(o), c = doubler(o); o.pris = o.parti = true;
      [c.width, c.height] = PETIT.t; c.style.width = c.width + 'px'; c.style.height = c.height + 'px'; c.style.transformOrigin = '0 0';
      p = petit = { o, c, x, y, e, a: 0, b: 0, ang: 0, va: 0, vx: 0, vy: 0, der: performance.now() };
      scenes.push({ pas: (t) => porter(p, t) });
      if (!attraper.pret) { attraper.pret = true; addEventListener('touchmove', (e) => { if (petit && petit.etat === 'tenu' && e.cancelable) e.preventDefault(); }, { passive: false }); }
    } else { const [x, y] = surBord(p); p.x = x; p.y = y - versAssise * p.e; p.bord = null; p.c.classList.remove('assis'); ciel.append(p.c); }
    p.mx = a.mx; p.my = a.my; p.saute = 0; etat(p, 'tenu'); document.documentElement.style.cursor = 'grabbing';
  };
  const lacher = () => {
    const p = petit, e = taille(), r = p.o.el.getBoundingClientRect(); document.documentElement.style.cursor = '';
    const vif = Math.hypot(p.vx, p.vy) > 1500; // thrown hard: nothing catches it
    if (!vif && p.mx > r.left && p.mx < r.right && p.my > r.top && p.my < r.top + r.height * (p.o.repos ? 1 : .6)) { p.x0 = p.x; p.y0 = p.y; p.e0 = p.e; p.ang0 = p.ang; etat(p, 'rentre'); return; }
    let mieux = 1e9; p.bord = null;
    const lecteurs = [...document.querySelectorAll('iframe[src*=youtube]')].map((f) => f.getBoundingClientRect()); // never sits in front of a YouTube player
    if (!vif) document.querySelectorAll(REBORDS).forEach((el) => {
      const [l, w, y] = rebord(el), dy = y - p.y - versAssise * e; if (w < 60 || y < 150 || y > innerHeight - 20 || p.x < l - 25 || p.x > l + w + 25 || dy < -100) return; // the first edge below catches it, however far down the screen
      if (lecteurs.some((v) => p.x > v.left - 60 * e && p.x < v.right + 60 * e && y + 96 * e > v.top && y - 120 * e < v.bottom)) return;
      const n = Math.abs(dy) + (dy < 0 ? 30 : 0); if (n < mieux) { mieux = n; p.bord = el; p.part = Math.max(.02, Math.min(.98, (p.x - l) / w)); }
    });
    p.x0 = p.x; p.y0 = p.y; p.e0 = p.e; p.ang0 = p.ang; p.vy = Math.max(-900, Math.min(900, p.vy)); p.vx = Math.max(-1300, Math.min(1300, p.vx));
    etat(p, 'chute');
    if (p.bord) { const dy = surBord(p)[1] - versAssise * e - p.y; p.duree = Math.max(.2, Math.sqrt(2 * Math.abs(dy) / 2600)); if (dy < 60) p.etat = 'pose'; }
  };
  const porter = (p, t) => {
    const dt = Math.min(.05, Math.max(.001, (t - p.der) / 1000)), d = (t - p.t0) / 1000, e = taille(); p.der = t;
    if (p.etat === 'tenu') {
      const k = 1 - Math.exp(-dt / .04), x = p.x, y = p.y; p.x += (p.mx - p.x) * k; p.y += (p.my + 6 - p.y) * k; p.e += (e - p.e) * (1 - Math.exp(-dt / .07));
      p.vx += ((p.x - x) / dt - p.vx) * .35; p.vy += ((p.y - y) / dt - p.vy) * .35;
      p.va += ((Math.max(-38, Math.min(38, p.vx * .035)) - p.ang) * 95 - p.va * 6) * dt; p.ang += p.va * dt; // hangs and swings
      const haut = p.my - 120, basse = p.my - innerHeight + 90; if (d > .6 && (haut < 0 || basse > 0)) scrollBy({ top: Math.max(-90, Math.min(90, haut < 0 ? haut : basse)) * 9 * dt, behavior: 'instant' });
    } else if (p.etat === 'rentre') {
      const u = doux(borne(d / .32)), [x, y, eh] = chez(p.o); p.x = p.x0 + (x - p.x0) * u; p.y = p.y0 + (y - p.y0) * u; p.e = p.e0 + (eh - p.e0) * u; p.ang = p.ang0 * (1 - u);
      if (u >= 1) { p.o.parti = p.o.pris = false; p.o.el.style.opacity = ''; ranger(p); return false; }
    } else if (p.bord && p.etat !== 'assis') {
      const u = borne(d / p.duree), [x, y] = surBord(p), yf = y - versAssise * e, dy = yf - p.y0; p.x = p.x0 + (x - p.x0) * doux(u); p.y = p.y0 + dy * (dy > 0 ? u * u : u) - (dy > 0 ? 0 : 70 * u * (1 - u)); p.ang = p.ang0 * (1 - u); p.e = p.e0 + (e - p.e0) * doux(u);
      if (u >= 1) { etat(p, 'assis'); p.c.classList.add('assis'); document.body.append(p.c); p.t0 = t; }
    } else if (p.etat === 'chute') {
      p.vy += 2600 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.ang += (p.vx * .05 + 25) * dt; p.e = e;
      if (p.y > innerHeight + 260 * e) { const o = p.o; ranger(p); revenir(o); return false; }
    }
    dessinerPetit(p, t);
    if (p.etat === 'assis') { // lives in the page itself, so it scrolls with the edge it sits on
      if (!p.bord.isConnected || !p.bord.getClientRects().length) { const o = p.o; ranger(p); revenir(o); return false; }
      const [x, y] = surBord(p), s = (t - p.t0) / 1000, z = .13 * Math.exp(-7 * s) * Math.cos(20 * s), j = borne((t - (p.saute || -1e9)) / 340), h = Math.sin(j * Math.PI) * 16;
      placer(p, PETIT.bas[0], PETIT.bas[1] + ASSISE, x + scrollX, y + scrollY - h, 0, e * (1 + z * .6), e * (1 - z));
    } else { const [ax, ay] = ancre(POSES[p.etat] ? POSES[p.etat][0] : 0); placer(p, ax, ay, p.x, p.y, p.ang, p.e, p.e); }
    return true;
  };

  if (!calme) {
    let appui = null, tape = false, souris = null;
    addEventListener('pointerdown', (e) => { tape = false; appui = e.button === 0 && dessus(e); if (appui) { appui.px = e.clientX; appui.py = e.clientY; appui.t = e.timeStamp; appui.id = e.pointerId; appui.mx = e.clientX; appui.my = e.clientY; if (appui.o.fiche) { preparer().catch(() => {}); if (e.pointerType !== 'mouse') { const a = appui; a.garde = setTimeout(() => prendre(a), 260); } } } }, true);
    // mouse: drag it. Touch: hold it a moment first, so that swiping over it still scrolls the page.
    const prendre = (a) => { if (a.veut || !a.o.el.planche) return; a.veut = true; preparer().then(() => { if (appui === a) { a.tenu = true; attraper(a); } }).catch(() => {}); };
    addEventListener('pointermove', (e) => {
      const a = appui; if (!a || e.pointerId !== a.id || !a.o.fiche) return;
      a.mx = e.clientX; a.my = e.clientY; const loin = Math.hypot(a.mx - a.px, a.my - a.py);
      if (a.tenu) { petit.mx = a.mx; petit.my = a.my; } else if (e.pointerType === 'mouse') { if (loin > 6) prendre(a); } else if (loin > 10 && !a.veut) clearTimeout(a.garde);
    }, { passive: true });
    addEventListener('mousedown', (e) => { if (appui) e.preventDefault(); }, true); // no text selection behind the object
    addEventListener('pointerup', (e) => {
      const a = appui; appui = null; if (a) clearTimeout(a.garde);
      if (a && a.tenu) { tape = true; lacher(); return; }
      if (a && a.petit) { tape = true; petit.saute = performance.now(); return; }
      if (!a || a.o.pris || Math.hypot(e.clientX - a.px, e.clientY - a.py) > 12 || e.timeStamp - a.t > 600) return;
      tape = true; document.documentElement.style.cursor = ''; if (a.o.fiche) { a.o.poke = a.x > 0 ? a.o.fiche[1][1] : 0; a.o.q = -1; } else (a.o.el.dataset.vol ? survoler : lancer)(a);
    }, true);
    addEventListener('pointercancel', () => { const a = appui; appui = null; if (a) { clearTimeout(a.garde); if (a.tenu) lacher(); } }, true);
    addEventListener('click', (e) => { if (tape && e.detail) { e.preventDefault(); e.stopPropagation(); } tape = false; }, true); // the object was hit, not the link under it
    addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      if (!souris) requestAnimationFrame(() => { if (!(appui && appui.tenu)) { const v = dessus(souris); document.documentElement.style.cursor = v ? (v.o.fiche ? 'grab' : 'pointer') : ''; if (v && v.o.fiche) preparer().catch(() => {}); } souris = null; });
      souris = e;
    }, { passive: true });
  }

  // The avatar looks at the cursor: a body without its head plus one small head per direction, still at 12 poses per second.
  // When nothing moves it goes back to looking around, and a tap gives it a little poke.
  const vise = { x: 0, y: 0, t: -1e9, tient: 0 }, tetes = [];
  document.querySelectorAll('canvas[data-regard]').forEach((el) => {
    let o = actifs.find((q) => q.el === el);
    if (!o) { o = { el, seul: true, vu: false }; actifs.push(o); new IntersectionObserver((e) => { o.vu = e[0].isIntersecting; if (o.vu && !el.planche) lire('avatar').then((i) => { el.planche = i; }).catch(() => {}); }, { rootMargin: '200px' }).observe(el); }
    o.fiche = JSON.parse(el.dataset.regard); [el.width, el.height] = o.fiche[0]; o.i = 0; o.poke = -1; o.q = -1; tetes.push(o);
  });
  const regarder = (o, t) => {
    const q = Math.floor(t / 1000 * 12), im = o.el.planche; if (!im || !o.vu || o.parti || q === o.q) return; o.q = q;
    const [[W, H], [n, np], [cw, ch, cx, cy], [tw, th, tx, ty, nx, ny, bas], [g0, g1, h0, h1], [ox, oy], d] = o.fiche;
    let i = o.i;
    if (o.poke >= 0) { i = n + o.poke++; if (o.poke % np === 0) { o.poke = -1; o.i = 0; } } else o.i = (i + 1) % n;
    let a = d[i * 4 + 2], b = d[i * 4 + 3];
    if (t - vise.t < vise.tient) {
      const r = o.el.getBoundingClientRect(), e = r.width / W, loin = r.height * .45, dx = vise.x - r.left - (ox + d[i * 4]) * e, dy = vise.y - r.top - (oy + d[i * 4 + 1] - 17) * e;
      a = Math.atan2(dx, loin) * 57.3; b = -Math.atan2(dy, Math.hypot(loin, dx)) * 57.3;
    }
    a = Math.max(g0, Math.min(g1, a)); b = Math.max(h0, Math.min(h1, b));
    o.a = o.a === undefined ? a : o.a + (a - o.a) * .42; o.b = o.b === undefined ? b : o.b + (b - o.b) * .42;
    const c = o.el.getContext('2d'), k = Math.round((o.a - g0) / (g1 - g0) * (nx - 1)), l = Math.round((o.b - h0) / (h1 - h0) * (ny - 1));
    c.clearRect(0, 0, W, H); c.drawImage(im, (i % 9) * cw, (i / 9 | 0) * ch, cw, ch, cx, cy, cw, ch); c.drawImage(im, k * tw, bas + l * th, tw, th, tx + d[i * 4], ty + d[i * 4 + 1], tw, th);
  };
  if (!calme) {
    const voir = (e) => { vise.x = e.clientX; vise.y = e.clientY; vise.t = performance.now(); vise.tient = e.pointerType === 'mouse' ? 6000 : 2500; };
    addEventListener('pointermove', voir, { passive: true }); addEventListener('pointerdown', voir, { passive: true });
  }

  // Hero: lying on the sofa, one drawing for the body and one small head per direction, over a picture of the empty room.
  const couches = [];
  document.querySelectorAll('canvas[data-repos]').forEach((el) => {
    const ref = document.querySelector('canvas[data-regard]'), f = JSON.parse(el.dataset.repos), o = { el, repos: f, fiche: ref && JSON.parse(ref.dataset.regard), seul: true, vu: false, a: -14, b: 10, q: -1, poke: -1 };
    [el.width, el.height] = f.b.slice(2); actifs.push(o); couches.push(o);
    lire('repos').then((i) => { o.dessin = i; return lire('avatar'); }).then((i) => { el.planche = i; }).catch(() => {});
    new IntersectionObserver((e) => { o.vu = e[0].isIntersecting; }).observe(el);
  });
  const reposer = (o, t) => {
    const q = Math.floor(t / 1000 * 12); if (!o.dessin || o.parti || (o.q >= 0 && (!o.vu || q === o.q))) return; o.q = q;
    const { b: [bx, by, bw, bh], t: [tx, ty, tw, th], n: [nx, ny], g: [g0, g1, h0, h1], c: [cx, cy] } = o.repos;
    let a = -14 + Math.sin(t / 2900) * 12, b = 10 + Math.sin(t / 4300) * 7;
    if (!calme && t - vise.t < vise.tient) { const r = o.el.getBoundingClientRect(), k = r.width / bw, dx = vise.x - r.left - (cx - bx) * k, dy = vise.y - r.top - (cy - by - 14) * k, loin = r.height * 1.1; a = Math.atan2(dx, loin) * 57.3; b = -Math.atan2(dy, Math.hypot(loin, dx)) * 57.3; }
    if (o.suit) { const dx = o.suit[0] - cx, dy = o.suit[1] - cy + 14; a = Math.atan2(dx, 150) * 57.3; b = -Math.atan2(dy, Math.hypot(150, dx)) * 57.3; } // his eyes follow the fairy
    if (o.poke >= 0) { o.hoche = t; o.poke = -1; } const d = t - (o.hoche || -1e9); if (d < 700) b = -26 * Math.sin(d / 700 * Math.PI); // a tap: he nods
    a = Math.max(g0, Math.min(g1, a)); b = Math.max(h0, Math.min(h1, b)); o.a += (a - o.a) * .42; o.b += (b - o.b) * .42;
    const c = o.el.getContext('2d'), u = Math.round((o.a - g0) / (g1 - g0) * (nx - 1)), v = Math.round((o.b - h0) / (h1 - h0) * (ny - 1));
    c.clearRect(0, 0, bw, bh); c.drawImage(o.dessin, 0, 0, bw, bh, 0, 0, bw, bh); c.clearRect(tx - bx, ty - by, tw, th); c.drawImage(o.dessin, u * tw, bh + v * th, tw, th, tx - bx, ty - by, tw, th);
  };

  // The little Moata on the table: a click raises one headlight, and it winks.
  document.querySelectorAll('.moata').forEach((b) => {
    const el = b.parentElement.querySelector('.clin'), c = el.getContext('2d'), w = el.width, h = el.height, SUITE = calme ? [3, 3, 3, 3, 3, 3] : [0, 1, 2, 3, 3, 2, 1, 1, 2, 3, 3, 3, 2, 1, 0]; let occupe = false;
    const eclat = (n) => { c.fillStyle = '#fff3d0'; const x = 54, y = 43; for (let k = 1; k <= n; k++) { const e = k < n / 2 ? 1 : 0; [[k, 0], [-k, 0], [0, k], [0, -k]].forEach(([i, j]) => c.fillRect(x + i - (j ? e : 0), y + j - (i ? e : 0), j ? 1 + e : 1, i ? 1 + e : 1)); } c.fillRect(x - 1, y - 1, 3, 3); };
    b.addEventListener('click', () => {
      if (occupe) return; occupe = true;
      lire('clin' + (el.parentElement.dataset.jour ? '_jour' : '')).then((im) => { let k = 0; const pas = () => { c.clearRect(0, 0, w, h); if (k >= SUITE.length) { occupe = false; return; } const i = SUITE[k++]; c.drawImage(im, i * w, 0, w, h, 0, 0, w, h); if (i === 3 && !calme) eclat(SUITE[k] === 3 ? 13 : 8); setTimeout(pas, 83); }; pas(); }).catch(() => { occupe = false; });
    });
  });

  // The lamp: off, it is day; on again, it is night. The old picture dissolves in dither over the new one.
  document.querySelectorAll('.lampe').forEach((b) => {
    const piece = b.parentElement, fond = piece.querySelector('.fond'), o = couches.find((q) => q.el.parentElement === piece), nuit = fond.src; let occupe = false;
    const charger = (j) => { const im = new Image(); im.src = j ? racine + 'assets/hero_appart_jour.webp' : nuit; return Promise.all([im.decode().then(() => im), lire(j ? 'repos_jour' : 'repos')]); };
    b.addEventListener('pointerenter', () => { if (!piece.dataset.jour) charger(true).catch(() => {}); });
    const B4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
    b.addEventListener('click', () => {
      if (occupe || !o) return; occupe = true; const j = !piece.dataset.jour;
      charger(j).then(([im, dessin]) => {
        const v = document.createElement('canvas'), c = v.getContext('2d'); v.className = 'fond fondu'; v.width = 960; v.height = 540;
        c.drawImage(fond, 0, 0, 960, 540); if (!o.parti) c.drawImage(o.el, o.repos.b[0], o.repos.b[1]);
        o.el.after(v); fond.src = im.src; o.dessin = dessin; o.q = -1; if (j) piece.dataset.jour = '1'; else delete piece.dataset.jour; b.setAttribute('aria-pressed', String(j));
        const d = c.getImageData(0, 0, 960, 540); let k = 0;
        const pas = () => { if (calme || k >= 16) { v.remove(); occupe = false; return; } for (let y = 0; y < 540; y++) for (let x = 0; x < 960; x++) { const n = B4[(y & 3) * 4 + (x & 3)]; if (n === k || n === k + 1) d.data[(y * 960 + x) * 4 + 3] = 0; } k += 2; c.putImageData(d, 0, 0); setTimeout(pas, 55); };
        pas();
      }).catch(() => { occupe = false; });
    });
  });

  // Small surprises in the room: a shooting star or a cloud in the window, and a little fairy who lives in the garden under glass.
  document.querySelectorAll('.magie').forEach((el) => {
    const piece = el.parentElement, c = el.getContext('2d'), o = couches.find((q) => q.el.parentElement === piece), jeux = new Map(); let court = false, dernier = 0;
    const VITRE = [[207, 1], [400, 53], [401, 262], [375, 274], [270, 273], [221, 300], [216, 215]];
    const tour = (t) => {
      if (t - dernier > 40) { dernier = t; c.clearRect(0, 0, 960, 540); jeux.forEach((f, k) => { if (!f(t)) jeux.delete(k); }); }
      if (jeux.size) requestAnimationFrame(tour); else { court = false; c.clearRect(0, 0, 960, 540); }
    };
    const lance = (k, f) => { if (calme) return; jeux.set(k, f); if (!court) { court = true; requestAnimationFrame(tour); } };
    const dansVitre = (f) => { c.save(); c.beginPath(); VITRE.forEach(([x, y]) => c.lineTo(x, y)); c.closePath(); c.clip(); f(); c.restore(); };
    const px = (x, y, w, h, col) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), w, h); };

    piece.querySelector('.fenetre').addEventListener('click', () => {
      if (jeux.has('vitre')) return; let t0; const jour = piece.dataset.jour;
      if (!jour) {
        const x0 = 372 + Math.random() * 24, y0 = 52 + Math.random() * 14, dx = -165, dy = 78 + Math.random() * 22;
        lance('vitre', (t) => { t0 = t0 || t; const u = (t - t0) / 850; if (u > 1.35) return false; dansVitre(() => { for (let k = 0; k < 34; k++) { const v = u - k * .009; if (v < 0 || v > 1 || (k > 12 && k % 2)) continue; const s = k < 3 ? 3 : k < 10 ? 2 : 1; px(x0 + dx * v, y0 + dy * v, s, s, k < 4 ? '#ffffff' : k < 14 ? '#cfe4ff' : '#8fa6ea'); } }); return true; });
      } else lire('nuagec').then((im) => {
        const n = document.createElement('canvas'); n.width = 116; n.height = 49; const q = n.getContext('2d'); q.drawImage(im, 0, 0, 116, 49, 0, 0, 116, 49); q.globalCompositeOperation = 'source-atop'; q.globalAlpha = .55; q.fillStyle = '#ffd9c4'; q.fillRect(0, 0, 116, 49);
        lance('vitre', (t) => { t0 = t0 || t; const u = (t - t0) / 11000; if (u > 1 || !piece.dataset.jour) return false; dansVitre(() => c.drawImage(n, Math.round(90 + 315 * u), Math.round(82 + Math.sin(u * 9) * 3))); return true; });
      }).catch(() => {});
    });

    const ROUTE = [[150, 262], [146, 232], [176, 186], [262, 150], [360, 214], [450, 150], [540, 178], [604, 196], [650, 236], [600, 272], [532, 232], [560, 176], [470, 236], [350, 170], [236, 196], [160, 214], [150, 262]];
    const place = (u) => { const n = ROUTE.length - 1, v = Math.min(.9999, u) * n, i = v | 0, f = v - i, P = (k) => ROUTE[Math.max(0, Math.min(n, k))]; return [0, 1].map((d) => { const [a, b, e, g] = [P(i - 1)[d], P(i)[d], P(i + 1)[d], P(i + 2)[d]]; return .5 * (2 * b + (e - a) * f + (2 * a - 5 * b + 4 * e - g) * f * f + (3 * b - a - 3 * e + g) * f * f * f); }); };
    // Foxako's drawing: a disc and two triangular wings, all white, in big pixels (2 x 2), inside a cyan glow.
    const fee = (x, y, t) => {
      const X = Math.round(x / 2) * 2, Y = Math.round(y / 2) * 2, bat = Math.floor(t / 120) % 2;
      const rond = (n, col) => { for (let k = -n; k < n; k++) { const l = Math.round(Math.sqrt(n * n - (k + .5) * (k + .5))) * 2; px(X - l, Y + k * 2, l * 2, 2, col); } };
      rond(5, 'rgba(14,209,252,.25)'); rond(3, 'rgba(14,209,252,.55)');
      [3, 2, 2, 1, 1].forEach((h, k) => [X + 6 + k * 2, X - 8 - k * 2].forEach((i) => px(i, Y - 4 - (bat && k > 2 ? 2 : 0), 2, h * 2, '#ffffff')));
      rond(2, '#ffffff');
    };
    let partir = false;
    piece.querySelector('.bulle').addEventListener('click', () => {
      if (jeux.has('fee')) { partir = true; return; } partir = false; let t0, fin = 0, x = 150, y = 262; const G = [];
      lance('fee', (t) => {
        t0 = t0 || t; const u = (t - t0) / 10500; if (!fin && (u >= 1 || partir)) { fin = t; for (let k = 0; k < 8; k++) { const a = k / 8 * 6.28; G.push([x, y, Math.cos(a) * (.6 + k % 3 * .5), Math.sin(a) * (.6 + k % 3 * .5), t, k % 2]); } if (o) o.suit = null; }
        if (!fin) { [x, y] = place(u); y += Math.sin(t / 160) * 3; if (o) o.suit = [x, y]; if (Math.random() < .22) G.push([x + Math.random() * 6 - 3, y + 4, Math.random() * .4 - .2, .35, t, Math.random() < .5]); }
        for (let k = G.length - 1; k >= 0; k--) { const g = G[k], v = (t - g[4]) / 900; if (v > 1) { G.splice(k, 1); continue; } g[0] += g[2]; g[1] += g[3]; if (v < .6 || Math.floor(t / 80) % 2) px(g[0], g[1], 2, 2, '#ffffff'); }
        if (!fin) fee(x, y, t);
        return !fin || G.length > 0;
      });
    });
  });

  let avant = 0;
  const vivre = (t) => {
    if (!calme) requestAnimationFrame(vivre); else setTimeout(() => vivre(0), 400);
    const pas = 1 - Math.exp(-Math.min(100, t - avant) / 340); avant = t; // the drift settles about a second after the scroll stops
    
    for (const o of actifs) {
      if (!o.vu || !(o.img || o.seul)) continue;
      // objects and stickers turn continuously, the avatar keeps its 12 poses per second
      if (!o.seul) {
      const v = o.marque ? borne((t - (o.vrille || -1e9)) / 1100) : 0;
      const tour = calme ? 0 : o.marque ? 1 + Math.sin(t / 1500) * .065 + (v < 1 ? doux(v) : 0) : (t / 1000 * 12 * o.vite + o.r * 9) / 48 + (o.elan || 0), part = tour - Math.floor(tour), i = o.mince ? part * TOUR : Math.floor(part * o.nb);
      if (o.mince ? Math.abs(i - o.der) > .12 : i !== o.der) { o.der = i; if (o.mince) { tourner(o, i); } else { const c = o.el.getContext('2d'); c.clearRect(0, 0, o.w, o.h); c.drawImage(o.img, (i % 8) * o.w, (i / 8 | 0) * o.h, o.w, o.h, 0, 0, o.w, o.h); } }
      }
      if (o.flotte && !calme) {
        const large = o.el.classList.contains('derriere') ? Math.sin(t / 19000 + o.r) * 24 : 0, haut = o.el.parentElement.getBoundingClientRect().top + o.el.offsetTop, loin = o.el.classList.contains('derriere') ? 80 : 48, cible = Math.max(-loin, Math.min(loin, (haut + o.el.offsetHeight / 2 - innerHeight / 2) * o.profond * (etroit.matches ? .6 : 1)));
        o.glisse = o.glisse === undefined ? cible : o.glisse + (cible - o.glisse) * pas; // parallax: always up when scrolling down, near objects a lot, far ones barely
        const y = Math.sin(t / 2600 + o.r * 1.7) * (o.balance === undefined ? 6 : o.balance) + o.glisse;
        o.el.style.transform = `translate3d(${large.toFixed(2)}px,${y.toFixed(2)}px,0)`;
      }
    }
    tetes.forEach((o) => regarder(o, t)); couches.forEach((o) => reposer(o, t));
    for (let k = scenes.length - 1; k >= 0; k--) if (!scenes[k].pas(t)) scenes.splice(k, 1);
  };
  requestAnimationFrame(vivre);

  // Silent loops play only while on screen.
  document.querySelectorAll('[data-boucle]').forEach((v) => { if (calme) { v.controls = true; return; } new IntersectionObserver((e) => { e[0].isIntersecting ? v.play().catch(() => {}) : v.pause(); }).observe(v); });


})();
