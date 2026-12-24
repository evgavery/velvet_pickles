/* Группа: живая линия, струны, прыжки, логотип под музыку, открытие песни */
(function () {
  var $$ = App.$$, NS = 'http://www.w3.org/2000/svg', first = document.documentElement.dataset.open;
  var stage = document.querySelector('.stage'), band = $$('.band .m');
  var rows = $$('.row').map(function (el) { var q = function (s) { return el.querySelector(s); }; return { el: el, slug: el.dataset.slug, head: q('.head'), body: q('.body'), cover: q('.cover'), actor: q('.actor') }; });

  /* ---- the ink line breathes ----
     Two more drawings with slightly moved points, made when the picture first comes to the screen. They take turns only while it is there. */
  function redraw(g, seed) {
    var s = seed * 7919 + 17, j = function (n) { s = (s * 16807 + 11) % 2147483647; return (+n + (s / 2147483647 * 2 - 1) * 1.700).toFixed(1); };
    return g.innerHTML.replace(/ d="([^"]+)"/g, function (_, d) { return ' d="' + d.replace(/-?\d+(\.\d+)?/g, j) + '"'; }).replace(/ (cx|cy)="(-?[\d.]+)"/g, function (_, k, v) { return ' ' + k + '="' + j(v) + '"'; });
  }
  if (!App.calm && window.IntersectionObserver) {
    var eyes = new IntersectionObserver(function (list) {
      list.forEach(function (e) {
        var svg = e.target;
        if (e.isIntersecting && !svg.inked) { svg.inked = true; $$('.bf', svg).forEach(function (g) { g.insertAdjacentHTML('afterend', '<g class="bf bf1">' + redraw(g, 1) + '</g><g class="bf bf2">' + redraw(g, 2) + '</g>'); }); }
        svg.classList.toggle('live', e.isIntersecting);
      });
    }, { rootMargin: '40px' });
    $$('.guy,.band').forEach(function (s) { eyes.observe(s); });
  }

  /* ---- strings: a first and a second harmonic, both die away ---- */
  var strings = $$('.string').map(function (el) { return { el: el, p: $$('path', el), a: 0, b: 0, t: 0, y: 0 }; });   // strings[0] is under the band, strings[i + 1] under rows[i]
  function draw(s) {
    var w = innerWidth, d = '', A = s.a * Math.sin(s.t * 38), B = s.b * Math.sin(s.t * 71);
    for (var x = 0; x <= w + 12; x += 12) { var u = x / w * Math.PI; d += (x ? 'L' : 'M') + x + ' ' + (22 + A * Math.sin(u) + B * Math.sin(2 * u) + 1.300 * Math.sin(x / 70)).toFixed(1); }
    s.p[0].setAttribute('d', d); s.p[1].setAttribute('d', d); s.y = A;
  }
  function pluck(s, v) { if (!s || App.calm) return; s.a = Math.min(17, s.a + v); s.b = Math.min(9, s.b + v * .5); wake(); }
  function hop(el, h) {
    if (App.calm || !el) return;
    el.animate([{ translate: '0 0', scale: '1.12 .84' }, { translate: '0 -' + h + 'px', scale: '.92 1.1', offset: .42, easing: 'cubic-bezier(.5,0,.9,.5)' }, { translate: '0 0', scale: '1.1 .86', offset: .84 }, { translate: '0 0', scale: '1 1' }], { duration: 300 + h * 6, easing: 'cubic-bezier(.1,.7,.4,1)' });
  }

  /* ---- one loop for everything that moves ---- */
  var running = false, last = 0, clock = 0, kick = 0, side = 1, soft = [0, 0, 0], swing = 0, swingT = 0, turn = 0;
  var chambers = [0, 1, 2].map(function (i) { return $$('.c' + i); });
  function frame(now) {
    var dt = Math.min(.033, (now - last) / 1000 || .016), L = App.level(), slug = App.playing, busy = !!slug;
    last = now; clock += dt;
    chambers.forEach(function (c, i) {      // logo: bass, mids, highs
      soft[i] += (L[i] - soft[i]) * Math.min(1, dt * (L[i] > soft[i] ? 40 : 14));
      if (soft[i] < .01 && !slug) soft[i] = 0; else busy = true;
      c.forEach(function (g) { g.style.setProperty('--l', soft[i].toFixed(3)); });
    });
    strings.forEach(function (s, i) {
      var r = rows[i - 1], me = slug && r && r.slug === slug;
      s.t += dt; s.a *= Math.pow(.07, dt); s.b *= Math.pow(.03, dt);
      if (me) { s.a = Math.max(s.a, L[0] * 13); s.b = Math.max(s.b, L[1] * 6); }
      if (s.a + s.b > .25) { busy = true; draw(s); } else if (s.a) { s.a = s.b = 0; draw(s); } else if (!s.me) return;
      if (r) pose(r.actor, s.y * .8, me ? 1 + L[0] * .07 : 1, me ? 1 - L[0] * .09 : 1, me ? Math.sin(clock * 5) * 5 * L[1] : 0);
      s.me = me;
      if (me) r.cover.style.setProperty('--p', App.progress().toFixed(4));
    });
    swingT += dt; swing *= Math.pow(.3, dt); if (slug) swing = Math.max(swing, 1.600); if (swing < .1) swing = 0; else busy = true;
    rows.forEach(function (r) { if (r.el.classList.contains('is-open')) r.cover.style.setProperty('--swing', (swing * Math.sin(swingT * 5)).toFixed(2) + 'deg'); });
    if (L[0] > .7 && kick <= .7) beat(slug);
    kick = L[0];
    if (busy) requestAnimationFrame(frame); else running = false;
  }
  function pose(el, y, sx, sy, r) { el.style.setProperty('--y', y.toFixed(1) + 'px'); el.style.setProperty('--sx', sx.toFixed(3)); el.style.setProperty('--sy', sy.toFixed(3)); el.style.setProperty('--r', r.toFixed(1) + 'deg'); }
  function wake() { if (!running && !App.calm) { running = true; last = performance.now(); requestAnimationFrame(frame); } }

  /* on every kick: the pickle jumps, a note flies off, the band nods */
  function beat(slug) {
    side = -side;
    rows.forEach(function (r) {
      if (r.slug !== slug) return;
      hop(r.actor, 16);
      var n = document.createElementNS(NS, 'svg'), a = r.actor;
      n.setAttribute('viewBox', '0 0 24 34'); n.setAttribute('class', 'note'); n.setAttribute('aria-hidden', 'true');
      n.innerHTML = '<path d="M9 2l14-2v20c0 4-3 7-7 7s-6-2-6-5 3-6 7-6l2 .4V7l-7 1v18c0 4-3 7-6 7s-6-2-6-5 3-6 6-6l3 .4z"/>';
      n.style.left = a.offsetLeft + a.offsetWidth * (side > 0 ? .85 : .05) + 'px'; n.style.top = a.offsetTop + 30 + 'px'; r.el.appendChild(n);
      n.animate([{ transform: 'none', opacity: 1 }, { transform: 'translate(' + side * 34 + 'px,-74px) rotate(' + side * 24 + 'deg)', opacity: 0 }], { duration: 900, easing: 'ease-out' }).onfinish = function () { n.remove(); };
    });
    band.forEach(function (m, i) { m.animate([{ transform: 'none' }, { transform: 'translateY(-9px) rotate(' + side * (i ? 2.500 : -1.500) + 'deg)' }, { transform: 'none' }], { duration: 280, easing: 'ease-out' }); });
  }

  /* ---- open and close ----
     The page takes its final layout and scroll position in one step. What the eye sees is every row sliding from its old place to the
     new one: transforms only, nothing is laid out or scrolled while it moves. The cover and links are uncovered at the same speed. */
  var blocks = [stage].concat(rows.map(function (r) { return r.el; })), runs = [], T = { duration: 540, easing: 'cubic-bezier(.32,.72,0,1)' };
  function top(e) { return e.getBoundingClientRect().top; }
  function settle() { runs.forEach(function (a) { a.cancel(); }); runs = []; rows.forEach(function (r) { r.el.classList.remove('closing'); }); }
  function set(r, open) {
    r.el.classList.toggle('is-open', open); r.head.setAttribute('aria-expanded', open);
    if (!open && App.playing === r.slug) App.stop();
  }
  function slide(r, to, change) {
    var from = blocks.map(top), hold = top(r.el);           // on screen right now, even in the middle of another slide
    var shown = rows.map(function (o) { return o.el.matches('.is-open,.closing') && o.body.offsetTop; });
    settle(); change();
    scrollBy({ top: top(r.el) - (to === null ? hold : to), behavior: 'instant' });
    lastY = scrollY;
    if (App.calm) return;
    rows.forEach(function (o, i) { if (shown[i] && !o.el.classList.contains('is-open')) { o.el.classList.add('closing'); o.body.style.setProperty('--at', shown[i] + 'px'); } });
    var now = blocks.map(top);
    blocks.forEach(function (b, i) {
      var d = from[i] - now[i];
      if (Math.abs(d) > .5 && Math.min(from[i], now[i]) < innerHeight + 60 && Math.max(from[i], now[i]) + b.offsetHeight > -60) runs.push(b.animate([{ transform: 'translateY(' + d + 'px)' }, { transform: 'translateY(0)' }], T));
    });
    rows.forEach(function (o, i) {
      var open = o === r && o.el.classList.contains('is-open'), shut = 'inset(-20px -60px 100% -60px)', wide = 'inset(-20px -60px -20px -60px)';
      if (open || o.el.classList.contains('closing')) runs.push(o.body.animate([{ clipPath: open ? shut : wide }, { clipPath: open ? wide : shut }], T));
    });
    if (runs[0]) runs[0].onfinish = settle; else settle();
  }
  rows.forEach(function (r, i) {
    r.head.addEventListener('click', function () {
      var open = !r.el.classList.contains('is-open');
      slide(r, open ? (innerWidth < 900 ? 0 : 10) : null, function () {
        rows.forEach(function (o) { if (o !== r && o.el.classList.contains('is-open')) set(o, false); });
        set(r, open);
      });
      App.address(open ? r.slug : first, false);
      if (App.calm) return;
      turn += open ? 120 : -120; $$('.spin').forEach(function (g) { g.style.transform = 'rotate(' + turn + 'deg)'; });
      pluck(strings[i + 1], 15); pluck(strings[i], 6); pluck(strings[i + 2], 6);
      hop(r.actor, open ? 46 : 20); swing = open ? 7 : 0; swingT = 0;
    });
  });

  /* ---- the listener's service becomes a one-tap button on every closed song ---- */
  App.on('fav', function (f) {
    rows.forEach(function (r) {
      var a = f && r.el.querySelector((r.el.matches('.is-soon:not(.is-out)') ? '.svc li:not(.wait)' : '.svc') + ' [data-svc="' + f + '"]'), q = r.el.querySelector('.quick');
      if (q) q.remove();
      if (!a) return;
      q = a.cloneNode(false); q.className = 'quick'; q.appendChild(a.querySelector('svg').cloneNode(true));
      q.setAttribute('aria-label', App.rel[r.slug].title + ', ' + a.lastElementChild.textContent);
      r.el.querySelector('.top').appendChild(q);
    });
  });

  /* ---- scrolling strums the strings, the mouse plucks them ---- */
  var lastY = scrollY;
  addEventListener('scroll', function () {
    var y = scrollY, d = Math.min(40, Math.abs(y - lastY)); lastY = y;
    if (App.calm || d < 2) return;
    strings.forEach(function (s) { var t = top(s.el); if (t > 0 && t < innerHeight && s.a < 5) pluck(s, d * .12); });
  }, { passive: true });
  addEventListener('pointermove', function (ev) {
    if (ev.pointerType !== 'mouse') return;
    strings.forEach(function (s, i) {
      var side = top(s.el) + 22 - ev.clientY;
      if (s.side * side < 0) { pluck(s, 9); if (i) hop(rows[i - 1].actor, 14); }
      s.side = side;
    });
  });
  var w0 = innerWidth;
  addEventListener('resize', function () { if (innerWidth !== w0) { w0 = innerWidth; strings.forEach(draw); } });

  App.on('play', wake);
  strings.forEach(draw);
  /* first impression: a riff from the top string to the bottom one */
  strings.forEach(function (s, i) { setTimeout(function () { pluck(s, 9); }, 200 + i * 90); });
})();
