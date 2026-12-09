/* Prospectus website. Small on purpose: copy buttons, the screen tabs, and the
   big screen, which plays back one recorded MarketMind game (data/replay.js,
   made by tools/make_replay.py from MarketMind's own recorder). */
(() => {
  'use strict';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* the opening screen (first visit in a session). A click, key, scroll or touch skips it:
     every entrance waiting on it is moved forward by the same amount, so the order stays. */
  const intro = document.querySelector('[data-intro]');
  const root = document.documentElement;
  if (intro && root.classList.contains('intro-on')) {
    const LIFT = 1500;
    const lift = () => intro.getAnimations().find((a) => a.animationName === 'intro-lift');
    const skip = () => {
      const a = lift();
      const ahead = a ? LIFT - a.currentTime : 0;
      if (ahead <= 0) return;
      document.getAnimations().forEach((x) => {
        const el = x.effect && x.effect.target;
        if (!(x instanceof CSSAnimation) || !el || x.timeline !== document.timeline || x.effect.getTiming().iterations === Infinity) return;
        if (intro.contains(el) || el.closest('.hero, .screens')) x.currentTime += ahead;
      });
    };
    ['pointerdown', 'keydown', 'wheel', 'touchstart'].forEach((ev) => addEventListener(ev, skip, { once: true, passive: true }));
    intro.addEventListener('animationend', (e) => { if (e.animationName === 'intro-lift') intro.remove(); });
  } else if (intro) {
    intro.remove();
  }

  /* header rule once the page scrolls */
  const top = document.querySelector('.top');
  if (top) {
    const onScroll = () => top.toggleAttribute('data-scrolled', scrollY > 8);
    addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  /* copy the email address */
  document.querySelectorAll('[data-copy]').forEach((b) => {
    b.addEventListener('click', async () => {
      let done = false;
      try { await navigator.clipboard.writeText(b.dataset.copy); done = true; }
      catch {
        /* older or locked-down browsers: copy from a hidden field instead */
        const t = document.createElement('textarea');
        t.value = b.dataset.copy; t.setAttribute('readonly', ''); t.style.cssText = 'position:fixed;opacity:0;pointer-events:none';
        document.body.appendChild(t); t.select();
        try { done = document.execCommand('copy'); } catch { done = false; }
        t.remove();
      }
      if (!done) {
        /* last resort: select the address so the visitor can copy it themselves */
        const a = b.parentElement.querySelector('a[href^="mailto:"]');
        if (a) { const r = document.createRange(); r.selectNodeContents(a); const s = getSelection(); s.removeAllRanges(); s.addRange(r); }
        return;
      }
      b.textContent = 'Copied';
      b.setAttribute('data-done', '');
      clearTimeout(b._t);
      b._t = setTimeout(() => { b.textContent = 'Copy'; b.removeAttribute('data-done'); }, 2000);
    });
  });

  /* text rises in once as each section arrives; pictures are never hidden */
  const toReveal = document.querySelectorAll('[data-reveal], .mm-screen');
  if ('IntersectionObserver' in window && !reduced) {
    const io = new IntersectionObserver((es) => es.forEach((e) => {
      if (e.isIntersecting) { e.target.setAttribute('data-in', ''); io.unobserve(e.target); }
    }), { rootMargin: '0px 0px -8% 0px' });
    toReveal.forEach((x) => io.observe(x));
  } else {
    toReveal.forEach((x) => x.setAttribute('data-in', ''));
  }

  /* the step pictures play only while they are on screen */
  const minis = document.querySelectorAll('.mini');
  if ('IntersectionObserver' in window && !reduced) {
    const mo = new IntersectionObserver((es) => es.forEach((e) => e.target.toggleAttribute('data-live', e.isIntersecting)), { threshold: 0.35 });
    minis.forEach((m) => mo.observe(m));
  }

  /* the big screen */
  const tv = document.getElementById('tv');
  const player = tv ? makePlayer(tv) : null;

  /* screen tabs (WAI-ARIA tabs pattern) */
  const tabs = [...document.querySelectorAll('[role="tab"]')];
  const select = (tab, focus) => {
    tabs.forEach((t) => {
      const on = t === tab;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
      document.getElementById(t.getAttribute('aria-controls')).hidden = !on;
    });
    if (focus) tab.focus();
    const isTv = tab.id === 'tab-tv';
    document.querySelectorAll('[data-tv-only]').forEach((x) => { x.hidden = !isTv; });
    if (player) player.setShown(isTv);
  };
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => select(t));
    t.addEventListener('keydown', (e) => {
      const n = tabs.length;
      const to = { ArrowRight: (i + 1) % n, ArrowLeft: (i - 1 + n) % n, Home: 0, End: n - 1 }[e.key];
      if (to === undefined) return;
      e.preventDefault();
      select(tabs[to], true);
    });
  });

  function makePlayer(el) {
    const $ = (s) => el.querySelector(s);
    const playBtn = document.querySelector('[data-play]');
    const clockEl = $('[data-clock]'), actEl = $('[data-act]');
    const rows = [...el.querySelectorAll('.tv-markets li')];
    const ranks = $('[data-ranks]'), more = $('[data-more]');
    const news = $('[data-news]'), tag = $('[data-tag]'), head = $('[data-headline]');
    const bell = $('[data-bell]');
    const DEC = [3, 4, 2, 2, 2];
    // seconds into the recording: Act 2, just after a dairy headline (?t=280 jumps ahead, for checking)
    const START = Number(new URLSearchParams(location.search).get('t')) || 51;
    const BELL_FOR = 10;       // seconds the podium stays up before the game starts again
    const TAG = { rumour: 'Rumour', release_announce: 'Scheduled' };

    let D = null, t = START, fi = 0, ni = 0, boardKey = '', shownFi = -1;
    const pxEls = rows.map((r) => r.querySelector('.px'));
    let playing = !reduced, inView = false, shown = true, timer = 0, last = 0;

    /* colour swatches work with or without the recording */
    const swatches = [...document.querySelectorAll('.swatch')];
    swatches.forEach((s) => s.addEventListener('click', () => {
      el.style.setProperty('--a', s.dataset.accent);
      el.style.setProperty('--ab', s.dataset.bright);
      swatches.forEach((x) => x.setAttribute('aria-pressed', String(x === s)));
    }));

    const money = (v, d) => '$' + v.toLocaleString('en-NZ', { minimumFractionDigits: d, maximumFractionDigits: d });
    const pct = (v) => (v < 0 ? '−' : '+') + Math.abs(v).toFixed(2) + '%';
    const clock = (s) => { s = Math.max(0, Math.floor(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };

    function showNews(n, fresh) {
      const label = TAG[n[3]];
      tag.hidden = !label;
      tag.textContent = label || '';
      tag.dataset.kind = n[3];
      head.textContent = n[1];
      news.dataset.tier = n[2];
      if (fresh && !reduced) {
        news.removeAttribute('data-fresh');
        void news.offsetWidth;
        news.setAttribute('data-fresh', '');
      }
    }

    function setBoard(board) {
      const top8 = board.slice(0, 8);
      const key = top8.map((r) => r.join(':')).join();
      if (key === boardKey) return;
      boardKey = key;
      const before = new Map();
      [...ranks.children].forEach((li) => before.set(li.dataset.name, li.getBoundingClientRect().top));
      const order = top8.map(([i, p], r) => {
        const name = D.names[i];
        let li = [...ranks.children].find((x) => x.dataset.name === name);
        if (!li) {
          li = document.createElement('li');
          li.dataset.name = name;
          li.innerHTML = '<span class="rk"></span><span class="who"></span><span class="ret"></span>';
          li.querySelector('.who').textContent = name;
        }
        li.querySelector('.rk').textContent = r + 1;
        const ret = li.querySelector('.ret');
        ret.textContent = pct(p);
        ret.className = 'ret ' + (p < 0 ? 'down' : 'up');
        return li;
      });
      [...ranks.children].forEach((li) => { if (!order.includes(li)) li.remove(); });
      order.forEach((li) => ranks.appendChild(li));
      more.textContent = board.length > 8 ? `and ${board.length - 8} more trading` : '';
      if (reduced) return;
      order.forEach((li) => {
        const was = before.get(li.dataset.name);
        if (was === undefined) { li.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, easing: 'ease-out' }); return; }
        const dy = was - li.getBoundingClientRect().top;
        if (dy) li.animate([{ transform: `translateY(${dy}px)` }, { transform: 'none' }], { duration: 450, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' });
        if (dy > 0) li.animate([{ backgroundColor: 'rgba(69, 201, 138, 0.22)' }, { backgroundColor: 'rgba(69, 201, 138, 0)' }], { duration: 1100, easing: 'ease-out' });
      });
    }

    function render() {
      const F = D.frames;
      if (t >= D.end) {
        if (bell.hidden) { bell.hidden = false; clockEl.textContent = '0:00'; }
        if (t >= D.end + BELL_FOR) seek(0);
        return;
      }
      while (fi < F.length - 1 && F[fi + 1][0] <= t) fi++;
      const a = F[fi], b = F[fi + 1] || a;
      if (fi !== shownFi) {
        // flash a price green or red when the next second's move is a real one (over 0.2%)
        if (shownFi >= 0 && !reduced) D.assets.forEach((_, i) => {
          const move = b[3][i] / a[3][i] - 1;
          if (Math.abs(move) > 0.002) pxEls[i].animate([{ color: move > 0 ? '#45c98a' : '#e5534b' }, { color: '#f2ece2' }], { duration: 900, easing: 'ease-out' });
        });
        shownFi = fi;
      }
      const k = b[0] > a[0] ? Math.min(1, Math.max(0, (t - a[0]) / (b[0] - a[0]))) : 0;
      D.assets.forEach((asset, i) => {
        const p = a[3][i] + (b[3][i] - a[3][i]) * k;
        const ch = (p / asset.open - 1) * 100;
        const row = rows[i];
        row.querySelector('.px').textContent = money(p, DEC[i]);
        row.querySelector('.chg').textContent = pct(ch);
        row.classList.toggle('down', ch < 0);
        row.classList.toggle('up', ch >= 0);
      });
      const left = a[2] - (t - a[0]);
      clockEl.textContent = clock(left);
      clockEl.toggleAttribute('data-low', left < 15);
      actEl.textContent = 'Act ' + a[1];
      setBoard(a[4]);
      while (ni < D.news.length && D.news[ni][0] <= t) showNews(D.news[ni++], true);
    }

    function seek(to) {
      t = to; fi = 0; boardKey = ''; shownFi = -1;
      bell.hidden = true;
      ni = D.news.findIndex((n) => n[0] > t);
      if (ni < 0) ni = D.news.length;
      if (ni > 0) showNews(D.news[ni - 1], false);
      render();
    }

    function step() {
      const now = performance.now();
      t += Math.min(0.5, (now - last) / 1000);
      last = now;
      render();
      timer = setTimeout(step, 250);
    }

    function update() {
      const run = D && playing && inView && shown && !document.hidden;
      if (run && !timer) { last = performance.now(); timer = setTimeout(step, 250); }
      else if (!run && timer) { clearTimeout(timer); timer = 0; }
      if (playBtn) playBtn.textContent = playing ? 'Pause' : 'Play';
    }

    if (playBtn) playBtn.addEventListener('click', () => { playing = !playing; update(); });
    document.addEventListener('visibilitychange', update);
    new IntersectionObserver((es) => { inView = es[es.length - 1].isIntersecting; update(); }, { threshold: 0.2 }).observe(el);

    // A script tag, not fetch, so the recording also plays when the page is opened as a file.
    const begin = () => {
      const s = document.createElement('script');
      s.src = 'data/replay.js';
      s.onload = () => { if (!window.MM_REPLAY) return; D = window.MM_REPLAY; if (playBtn) playBtn.hidden = false; seek(START); update(); };
      document.head.appendChild(s);
    };
    const idle = (cb) => ('requestIdleCallback' in window ? requestIdleCallback(cb, { timeout: 1500 }) : setTimeout(cb, 300));
    if (document.readyState === 'complete') idle(begin);
    else addEventListener('load', () => idle(begin), { once: true });

    return { setShown(v) { shown = v; update(); } };
  }
})();
