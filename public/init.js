// Runs before first paint (blocking, external so the CSP needs no inline hash): theme, calm mode, era skin, time slot, Bassfluff hours.
(function () {
  var d = document.documentElement;
  d.dataset.js = ''; // CSS shows the remote skin only when JS runs; otherwise the plain dock list
  var t = null, calm = null, era = null;
  try { t = localStorage.getItem('shq:theme'); calm = localStorage.getItem('shq:calm'); era = localStorage.getItem('shq:era'); } catch (e) {}
  d.dataset.theme = t === 'original' || t === 'light' || t === 'dark' ? t
    : matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'original';
  if (calm === 'on') d.dataset.calm = '';
  if (['covers', 'first-singles', 'projects', 'ltf', 'halo'].indexOf(era) > -1) d.dataset.era = era; // same list as eraIds (a test checks)
  var h = new Date().getHours();
  d.dataset.slot = h >= 6 && h < 12 ? 'morning' : h >= 12 && h < 18 ? 'afternoon' : h >= 18 && h < 21 ? 'sunset' : 'night';
  if (h < 4) d.dataset.bassfluff = ''; // 00:00–04:00: the DJ alias takes over (CSS keeps it off in calm mode)
})();
