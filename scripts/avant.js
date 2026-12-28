'use strict';
// Once the release date has passed, the countdown page hands over to the homepage. Preview: /novalis/?preview
(function () {
  const fin = new Date(document.currentScript.dataset.sortie).getTime();
  if (Date.now() >= fin && !location.search.includes('preview')) { location.replace('../'); return; }
  addEventListener('DOMContentLoaded', () => {
    const dire = () => {
      const r = Math.max(0, fin - Date.now()), z = (n) => String(n).padStart(2, '0');
      [['cd-d', Math.floor(r / 864e5)], ['cd-h', Math.floor(r / 36e5) % 24], ['cd-m', Math.floor(r / 6e4) % 60], ['cd-s', Math.floor(r / 1e3) % 60]].forEach(([id, n]) => { document.getElementById(id).textContent = z(n); });
      if (r) setTimeout(dire, 1000); else document.getElementById('dateline').textContent = 'Out now';
    };
    dire();
  });
})();
