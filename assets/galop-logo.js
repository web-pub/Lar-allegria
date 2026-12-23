// Projet : Lar-allegria — V01-098
// RÈGLE FIXE D'HÉLÈNE (micro-animation) : le cheval du logo galope dans l'en-tête.
// C'est le cheval du logo lui-même, découpé en morceaux (corps avec la cavalière,
// queue, jambes en deux segments) et articulé aux épaules, genoux, hanches et jarrets.
// Au repos, les morceaux recomposent exactement le logo : l'arrêt retombe pile dessus.
// 3 foulées à l'arrivée sur la page, puis au survol du logo. Rien si l'appareil
// demande moins d'animations. Aucune donnée enregistrée.
(function () {
  if (!window.matchMedia || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var logos = document.querySelectorAll('.brand-logo');
  if (!logos.length || !window.HTMLCanvasElement) return;
  var DOS = 'assets/galop/';
  var NOMS = ['corps', 'queue', 'hl_h', 'hl_b', 'hr_h', 'hr_b', 'ff', 'fn_h', 'fn_b'];
  var LW = 103, LH = 96, MARGE = 0.3, FOULEE = 520;
  var I = {};
  function charger(src) {
    return new Promise(function (ok, ko) { var i = new Image(); i.onload = function () { ok(i); }; i.onerror = ko; i.src = src; });
  }
  // On attend que tout soit chargé avant de toucher au logo : aucun changement visible.
  Promise.all([charger(DOS + 'base.webp'), charger(DOS + 'cheval.webp')].concat(NOMS.map(function (k) {
    return charger(DOS + k + '.webp').then(function (i) { I[k] = i; });
  }))).then(function () {
    logos.forEach(installer);
  }).catch(function () {});

  function installer(logo) {
    var img = logo.querySelector('img');
    if (!img) return;
    var place = document.createElement('span');
    place.className = 'galop-place';
    place.setAttribute('aria-hidden', 'true');
    place.innerHTML = '<img src="' + DOS + 'cheval.webp" alt="">';
    var cv = document.createElement('canvas');
    cv.className = 'galop-cv';
    place.appendChild(cv);
    requestAnimationFrame(function () {
      logo.classList.add('galop-pret');
      logo.appendChild(place);
      img.classList.add('galop-cache');
    });
    var fixe = place.querySelector('img');
    var ctx = cv.getContext('2d');
    var amp = 0, phase = 0, finAt = 0, tourne = false, avant = 0;
    var rad = function (d) { return d * Math.PI / 180; };
    function rot(x, y, a) { ctx.translate(x, y); ctx.rotate(rad(a)); ctx.translate(-x, -y); }
    function morceau(k) { ctx.drawImage(I[k], 0, 0, LW, LH); }
    function jambe(h, b, px, py, jx, jy, d1, d2) {
      ctx.save(); rot(px, py, d1); morceau(h);
      if (b) { rot(jx, jy, d2); morceau(b); }
      ctx.restore();
    }
    function dessiner() {
      var r = cv.getBoundingClientRect(), dpr = Math.min(3, window.devicePixelRatio || 1);
      var W = Math.max(1, Math.round(r.width * dpr)), H = Math.max(1, Math.round(r.height * dpr));
      if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
      var w = 2 * Math.PI * phase, a = amp, s = cv.width / (LW * (1 + 2 * MARGE));
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cv.width, cv.height);
      ctx.setTransform(s, 0, 0, s, LW * MARGE * s, LH * MARGE * s);
      var air = Math.max(0, Math.sin(w - 1));
      // ombre au sol : se resserre quand le cheval est en l'air
      ctx.save();
      ctx.globalAlpha = 0.18 * a * (1 - 0.4 * air);
      var g = ctx.createRadialGradient(52, 95, 1, 52, 95, 30);
      g.addColorStop(0, '#000'); g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(52, 95, 30 * (1 - 0.15 * air), 3.2, 0, 0, 2 * Math.PI); ctx.fill();
      ctx.restore();
      // corps : avancée, rebond et tangage
      ctx.save();
      ctx.translate(1.4 * Math.sin(w + 1.6) * a, -3.6 * air * a);
      rot(42, 66, -6.5 * Math.sin(w + 0.5) * a);
      // galop à 3 temps : postérieur éloigné, diagonale, antérieur proche, puis projection
      var o = { hl: 0, hr: 0.9, ff: 1.1, fn: 2.0 };
      var sn = function (k, d) { return Math.sin(w + o[k] + (d || 0)); };
      jambe('hl_h', 'hl_b', 34, 67, 33, 81, 24 * sn('hl') * a, -26 * Math.max(0, sn('hl', 1.2)) * a);
      jambe('ff', null, 79, 65, 0, 0, 22 * sn('ff') * a, 0);
      ctx.save(); rot(26, 54, 15 * Math.sin(w - 0.8) * a); morceau('queue'); ctx.restore();
      morceau('corps');
      jambe('hr_h', 'hr_b', 44, 67, 45, 81, 24 * sn('hr') * a, -26 * Math.max(0, sn('hr', 1.2)) * a);
      jambe('fn_h', 'fn_b', 70, 61, 86, 63, -22 * sn('fn') * a, 26 * sn('fn', 1) * a);
      // reflet qui glisse sur la robe (volume)
      ctx.globalCompositeOperation = 'source-atop';
      var x = 30 + 40 * (0.5 + 0.5 * Math.sin(w * 0.5));
      var g2 = ctx.createRadialGradient(x, 40, 2, x, 40, 38);
      g2.addColorStop(0, 'rgba(255,255,255,' + (0.13 * a) + ')'); g2.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g2; ctx.fillRect(-20, -20, LW + 40, LH + 40);
      ctx.globalCompositeOperation = 'source-over';
      ctx.restore();
      cv.style.transform = 'perspective(240px) rotateY(' + (6 * Math.sin(w * 0.5) * a).toFixed(2) + 'deg) rotateX(' + (3 * a).toFixed(2) + 'deg)';
    }
    function boucle(now) {
      var dt = Math.min(50, now - avant); avant = now;
      var cible = now < finAt ? 1 : 0;
      amp += (cible - amp) * Math.min(1, dt / (cible ? 180 : 420));
      phase += dt / FOULEE * (0.35 + 0.65 * amp);
      if (!cible && amp < 0.004) {
        amp = 0; dessiner(); fixe.style.opacity = 1; cv.style.opacity = 0; cv.style.transform = ''; tourne = false; return;
      }
      dessiner();
      requestAnimationFrame(boucle);
    }
    function lancer(ms) {
      finAt = Math.max(finAt, performance.now() + ms);
      if (tourne) return;
      tourne = true; avant = performance.now();
      dessiner(); cv.style.opacity = 1; fixe.style.opacity = 0;
      requestAnimationFrame(boucle);
    }
    var lien = logo.closest('a') || logo;
    lien.addEventListener('mouseenter', function () { lancer(3 * FOULEE); });
    setTimeout(function () { lancer(3 * FOULEE); }, 700);
  }
})();
