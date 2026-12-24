/* Язык, плеер отрывков, «поделиться», любимый сервис слушателя, адреса релизов */
var App = (function () {
  var html = document.documentElement;
  var ru = (new URLSearchParams(location.search).get('lang') || navigator.language || 'en').slice(0, 2) === 'ru';
  var calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var root = html.dataset.root, base = html.dataset.base;
  var bySlug = {};
  RELEASES.forEach(function (r) { bySlug[r.slug] = r; });
  function t(en, rus) { return ru ? rus : en; }
  function $$(s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); }

  /* language */
  if (ru) {
    html.lang = 'ru';
    $$('[data-ru]').forEach(function (e) { e.textContent = e.dataset.ru; });
    $$('[data-ru-label]').forEach(function (e) { e.setAttribute('aria-label', e.dataset.ruLabel); });
  }

  /* listener's own service goes first, then the order usual for the language */
  var order = ru ? ['yandex', 'vk', 'zvuk', 'apple', 'spotify', 'ytmusic'] : ['spotify', 'apple', 'ytmusic', 'amazon', 'deezer'];
  function fav() { try { return localStorage.getItem('pickles-service'); } catch (e) { return null; } }
  function sortServices() {
    var f = fav(), o = (f ? [f] : []).concat(order);
    $$('.svc').forEach(function (ul) {
      var li = $$('li', ul), at = function (x) { var i = o.indexOf(x.dataset.s); return i < 0 ? 99 : i; };
      li.map(function (x, i) { return [at(x), i, x]; })
        .sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; })
        .forEach(function (x) { ul.appendChild(x[2]); x[2].classList.toggle('is-fav', x[2].dataset.s === f); });
    });
    emit('fav', f);
  }
  document.addEventListener('click', function (e) {
    var a = e.target.closest('[data-svc]');
    if (!a) return;
    try { localStorage.setItem('pickles-service', a.dataset.svc); } catch (x) {}
    setTimeout(sortServices, 400);
  });
  addEventListener('pageshow', function (e) { if (e.persisted) wakeUp(); });

  /* events */
  var subs = {};
  function on(n, f) { (subs[n] = subs[n] || []).push(f); }
  function emit(n, v) { (subs[n] || []).forEach(function (f) { f(v); }); }

  /* preview player: one sound at a time */
  var au = new Audio(); au.preload = 'none';
  var cur = null, playing = false, loading = false;
  function mark() {
    $$('[data-slug]').forEach(function (el) {
      var me = playing && el.dataset.slug === cur;
      el.classList.toggle('is-playing', me); el.classList.toggle('is-loading', me && loading);
    });
    $$('[data-play]').forEach(function (b) {
      var me = playing && b.dataset.play === cur, r = bySlug[b.dataset.play];
      if (!r) return;
      b.setAttribute('aria-label', (me ? t('Pause ', 'Пауза, ') : t('Play a preview of ', 'Послушать отрывок ')) + r.title);
    });
    emit('play', playing ? cur : null);
  }
  function stop() { au.pause(); playing = loading = false; mark(); }
  function wait(on) { if (playing && loading !== on) { loading = on; mark(); } }   // the file is on its way: the ring on the button turns
  function fail() {                    // cur is cleared, so the next tap asks for the file again
    if (!playing) return;
    stop(); cur = null;
    toast(t('The preview did not load. Try again.', 'Отрывок не загрузился. Попробуй ещё раз.'));
  }
  function toggle(slug) {
    if (!bySlug[slug]) return;
    if (playing && cur === slug) return stop();
    if (cur !== slug) { cur = slug; au.src = root + 'assets/' + bySlug[slug].audio; }
    playing = true; loading = au.readyState < 3; mark();
    var p = au.play();
    if (p) p.catch(function (e) { if (e.name !== 'AbortError' && cur === slug) fail(); });
  }
  au.addEventListener('error', fail);
  au.addEventListener('waiting', function () { wait(true); });
  au.addEventListener('playing', function () { wait(false); });
  au.addEventListener('timeupdate', function () { if (au.currentTime > 0 && au.readyState > 2 && !au.paused) wait(false); });
  /* paused by the system: headphones out, a call, a media key */
  au.addEventListener('pause', function () { if (playing && au.paused) { playing = loading = false; mark(); } });
  au.addEventListener('ended', function () { au.currentTime = 0; stop(); });
  document.addEventListener('visibilitychange', function () { if (document.hidden && playing) stop(); });
  document.addEventListener('click', function (e) { var b = e.target.closest('[data-play]'); if (b) toggle(b.dataset.play); });

  /* loudness right now: [bass, mids, highs] from 0 to 1, taken from levels.js so it works in any browser */
  function level() {
    var L = cur && window.LEVELS && LEVELS[cur];
    if (!playing || !L || au.readyState < 2) return [0, 0, 0];
    var x = au.currentTime * 20, i = Math.floor(x), f = x - i;
    return L.map(function (s) {
      var a = parseInt(s[i] || '0', 36), b = parseInt(s[i + 1] || '0', 36);
      return (a + (b - a) * f) / 35;
    });
  }
  function progress() { return au.duration ? au.currentTime / au.duration : 0; }

  /* toast */
  var box;
  function toast(text) {
    if (!box) { box = document.createElement('div'); box.className = 'toast'; box.setAttribute('role', 'status'); document.body.appendChild(box); }
    box.textContent = text; box.classList.add('on');
    clearTimeout(box.t); box.t = setTimeout(function () { box.classList.remove('on'); }, 2200);
  }

  /* share one release */
  function urlOf(slug) { return new URL(base + (slug ? slug + '/' : ''), location.href).href; }
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-share]');
    if (!b) return;
    var r = bySlug[b.dataset.share];
    if (!r) return;
    var url = urlOf(r.slug);
    var done = function () { toast(t('Link copied', 'Ссылка скопирована')); };
    var manual = function () { prompt(t('Copy the link', 'Скопируй ссылку'), url); };
    var copy = function () { if (navigator.clipboard) navigator.clipboard.writeText(url).then(done, manual); else manual(); };
    if (navigator.share && matchMedia('(pointer: coarse)').matches)
      navigator.share({ title: r.head, url: url }).catch(function (x) { if (x.name !== 'AbortError') copy(); });   // AbortError: the listener closed the sheet
    else copy();
  });

  /* address bar follows the open release, so it can be copied from there too */
  var absBase = urlOf('');
  function address(slug, push) {
    var u = absBase + (slug ? slug + '/' : '') + location.search;
    if (u === location.href) return;
    try { history[push ? 'pushState' : 'replaceState']({ slug: slug || '' }, '', u); } catch (e) {}
    document.title = slug ? bySlug[slug].head : 'Velvet Pickles';
  }

  /* upcoming release: days left, and it opens by itself on the day */
  function countdown() {
    $$('[data-date]').forEach(function (el) {
      var p = el.dataset.date.split('-'), left = Math.ceil((new Date(+p[0], p[1] - 1, +p[2]) - Date.now()) / 864e5);
      el.classList.toggle('is-out', left <= 0);
      $$('[data-days]', el).forEach(function (d) {
        if (left <= 0) { d.textContent = t('Out now', 'Уже вышел'); return; }
        var m = left % 10, h = left % 100;
        d.textContent = ru
          ? (m === 1 && h !== 11 ? 'Остался ' : 'Осталось ') + left + (m === 1 && h !== 11 ? ' день' : m > 1 && m < 5 && (h < 12 || h > 14) ? ' дня' : ' дней')
          : left + (left === 1 ? ' day left' : ' days left');
      });
    });
  }
  countdown();
  /* a tab left open over release night */
  function wakeUp() { countdown(); sortServices(); }
  document.addEventListener('visibilitychange', function () { if (!document.hidden) wakeUp(); });

  addEventListener('DOMContentLoaded', function () { sortServices(); mark(); });
  return { ru: ru, calm: calm, t: t, $$: $$, on: on, toggle: toggle, stop: stop, level: level, progress: progress, toast: toast, address: address, fav: fav, rel: bySlug,
    get playing() { return playing ? cur : null; } };
})();
