/* Prospectus website. Small on purpose: copy buttons, the screen tabs, the made-up
   universities, the welcome screen, and the MarketMind demo, which plays back one recorded game (data/replay.js,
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

  /* the Products menu closes when you press Escape, click somewhere else or pick something */
  const products = document.querySelector('[data-products]');
  if (products) {
    const shut = () => { products.open = false; };
    document.addEventListener('click', (e) => { if (products.open && (!products.contains(e.target) || e.target.closest('a'))) shut(); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && products.open) { shut(); products.querySelector('summary').focus(); } });
    products.addEventListener('focusout', (e) => { if (e.relatedTarget && !products.contains(e.relatedTarget)) shut(); });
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
  const say = document.querySelector('[data-say]');
  if ('IntersectionObserver' in window && !reduced) {
    const io = new IntersectionObserver((es) => es.forEach((e) => {
      if (e.isIntersecting) { e.target.setAttribute('data-in', ''); io.unobserve(e.target); }
    }), { rootMargin: '0px 0px -8% 0px' });
    toReveal.forEach((x) => io.observe(x));
    if (say) new IntersectionObserver((es, o) => { if (es.some((e) => e.isIntersecting)) { say.setAttribute('data-in', ''); o.disconnect(); } }, { threshold: 0.3 }).observe(say);
  } else {
    toReveal.forEach((x) => x.setAttribute('data-in', ''));
  }

  /* the step pictures play only while they are on screen */
  const minis = document.querySelectorAll('.mini');
  if ('IntersectionObserver' in window && !reduced) {
    const mo = new IntersectionObserver((es) => es.forEach((e) => e.target.toggleAttribute('data-live', e.isIntersecting)), { threshold: 0.35 });
    minis.forEach((m) => mo.observe(m));
  }


  /* ---- made-up universities ----
     Each copy of MarketMind carries its own university's name, logo and colours. The demo
     screens on this site show three invented universities, so no real university's logo
     appears here. "Try your logo" shows the visitor's own file, which stays in their browser. */
  const IVORY = '#f3ede4';
  const UNIS = {
    southmere: {
      short: 'Southmere', top: 'Southmere', sub: 'University', game: 'Southmere Trading', a: '#2f6fe0', ab: '#7eaeff',
      crest: (a) => `<svg class="crest" viewBox="0 0 40 48" aria-hidden="true"><path d="M3 3h34v21c0 11.5-8 18.5-17 21.5C11 42.5 3 35.5 3 24z" fill="${a}" stroke="${IVORY}" stroke-width="1.6"/><path d="M20 8.5l2.35 4.76 5.25.76-3.8 3.7.9 5.23L20 20.48l-4.7 2.47.9-5.23-3.8-3.7 5.25-.76z" fill="${IVORY}"/><path d="M8.5 29.5c2.9-2.1 5.8-2.1 8.7 0s5.8 2.1 8.7 0 4.4-1.6 5.6-.6M11.5 35.5c2.2-1.6 4.3-1.6 6.5 0s4.3 1.6 6.5 0 3.4-1.2 4.2-.6" fill="none" stroke="${IVORY}" stroke-width="1.8" stroke-linecap="round"/></svg>`,
    },
    ashby: {
      short: 'Ashby Hill', top: 'Ashby Hill', sub: 'University', game: 'Ashby Hill Trading', a: '#1f9d6b', ab: '#4fd39a',
      crest: (a) => `<svg class="crest" viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="22.2" fill="${a}"/><circle cx="24" cy="24" r="19" fill="none" stroke="${IVORY}" stroke-width="1.3"/><circle cx="24" cy="19" r="5.4" fill="${IVORY}"/><path d="M8 34C11 28 15 25 19 25.5c2.5.3 4 2 5.5 4 2.3-4.5 5.3-6.9 8.5-6.5 3.2.4 5.6 4.2 7 11z" fill="${a}" stroke="${IVORY}" stroke-width="1.6" stroke-linejoin="round"/><path d="M11 37.5h26" stroke="${IVORY}" stroke-width="1.3" stroke-linecap="round"/></svg>`,
    },
    ferncroft: {
      short: 'Ferncroft', top: 'Ferncroft', sub: 'University', game: 'Ferncroft Trading', a: '#b8233f', ab: '#ff7d92',
      crest: (a) => `<svg class="crest" viewBox="0 0 40 48" aria-hidden="true"><path d="M3 19C3 9.5 10.6 3 20 3s17 6.5 17 16v26H3z" fill="${a}" stroke="${IVORY}" stroke-width="1.6"/><path d="M20 7.5c-5.6 4.6-6.3 11.2-.2 17 6-5.8 5.4-12.4.2-17z" fill="${IVORY}"/><path d="M20 10.5v13" stroke="${a}" stroke-width="1.1"/><path d="M6.5 30.5c4.6-1.7 9.2-1.3 12.7 1.2v9.8c-3.5-2.3-8.1-2.7-12.7-1zM33.5 30.5c-4.6-1.7-9.2-1.3-12.7 1.2v9.8c3.5-2.3 8.1-2.7 12.7-1z" fill="${IVORY}"/></svg>`,
    },
  };
  let brand = { id: 'southmere', ...UNIS.southmere };
  let welcome = null;

  // the university's logo as it sits in a screen's top bar (or, larger, on the welcome screen)
  function lockup(cls) {
    if (brand.url) {
      const style = `--lw:${brand.lw}em;--lh:${brand.lh}em;--chip:${brand.chip}`;
      return `<span class="${cls} uni-logo uni-own"><span class="own-chip" style="${style}"><img src="${brand.url}" alt=""></span></span>`;
    }
    return `<span class="${cls} uni-logo uni-${brand.id}">${brand.crest(brand.a)}<span class="uni-word"><b>${brand.top}</b><small>${brand.sub}</small></span></span>`;
  }

  function applyBrand() {
    document.querySelectorAll('.tv').forEach((tv) => {
      tv.style.setProperty('--a', brand.a);
      tv.style.setProperty('--ab', brand.ab);
      tv.querySelectorAll('.tv-logo').forEach((l) => { l.outerHTML = lockup('tv-logo'); });
    });
    document.querySelectorAll('[data-wel-logo]').forEach((x) => { x.innerHTML = lockup('wel-mark'); });
    document.querySelectorAll('[data-wel-game]').forEach((x) => { x.textContent = brand.game; x.hidden = !brand.game; });
    document.querySelectorAll('button[data-uni]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.uni === brand.id)));
    document.querySelectorAll('.uni-try').forEach((l) => l.toggleAttribute('data-on', brand.id === 'own'));
    if (welcome) welcome.recolour();
  }

  // two screen colours from a visitor's logo: its most common strong colour, at a depth white text can sit on
  function coloursFrom(img) {
    try {
      const c = document.createElement('canvas');
      c.width = c.height = 48;
      const x = c.getContext('2d', { willReadFrequently: true });
      x.drawImage(img, 0, 0, 48, 48);
      const d = x.getImageData(0, 0, 48, 48).data;
      const bins = Array.from({ length: 24 }, () => ({ w: 0, h: 0, s: 0 }));
      for (let i = 0; i < d.length; i += 4) {
        const r = d[i] / 255, g = d[i + 1] / 255, b = d[i + 2] / 255;
        const mx = Math.max(r, g, b), mn = Math.min(r, g, b), ch = mx - mn;
        if (d[i + 3] < 160 || ch < 0.2 || mx < 0.16) continue;
        let h = mx === r ? ((g - b) / ch) % 6 : mx === g ? (b - r) / ch + 2 : (r - g) / ch + 4;
        h = (h * 60 + 360) % 360;
        const bin = bins[Math.floor(h / 15) % 24];
        bin.w += ch; bin.h += h * ch; bin.s += ch * ch;
      }
      const best = bins.reduce((p, q) => (q.w > p.w ? q : p));
      if (best.w > 0.5) {
        const h = best.h / best.w, sat = Math.min(0.8, 0.35 + best.s / best.w);
        const warm = h > 35 && h < 80;   // yellows and golds go deeper, so white words stay readable
        return [hsl(h, sat, warm ? 0.34 : 0.45), hsl(h, Math.min(0.92, sat + 0.1), 0.72)];
      }
    } catch { /* an image the browser won't read back: keep the default colours */ }
    return ['#3a7bfd', '#6ea2ff'];
  }
  function hsl(h, s, l) {
    const f = (n) => {
      const k = (n + h / 30) % 12;
      const v = l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1));
      return Math.round(v * 255).toString(16).padStart(2, '0');
    };
    return '#' + f(0) + f(8) + f(4);
  }

  /* A visitor's logo, made to sit well whatever file they give us: the empty margin around it is
     trimmed, it is sized by its shape (a square crest and a long wordmark get about the same area,
     inside a height and width limit), and its chip takes the logo's own background, or a dark one
     for a white logo on a clear background. Everything happens in the visitor's browser. */
  const LOGO_AREA = 2.56, LOGO_HMIN = 0.7, LOGO_HMAX = 1.75, LOGO_WMAX = 8.5;   // in em
  function loadImage(src) {
    return new Promise((ok, no) => { const im = new Image(); im.onload = () => ok(im); im.onerror = no; im.src = src; });
  }
  async function fitLogo(f) {
    let src = URL.createObjectURL(f);
    try {
      if (f.type === 'image/svg+xml') {
        // an SVG with only a viewBox has no size of its own; give it one so it can be measured and drawn
        const text = await f.text();
        const svg = new DOMParser().parseFromString(text, 'image/svg+xml').documentElement;
        if (svg && svg.nodeName.toLowerCase() === 'svg') {
          const vb = (svg.getAttribute('viewBox') || '').trim().split(/[\s,]+/).map(Number);
          const w = parseFloat(svg.getAttribute('width')), h = parseFloat(svg.getAttribute('height'));
          const r = vb.length === 4 && vb[2] > 0 && vb[3] > 0 ? vb[2] / vb[3] : (w > 0 && h > 0 ? w / h : 1);
          svg.setAttribute('width', String(Math.round(800 * Math.min(r, 1))));
          svg.setAttribute('height', String(Math.round(800 / Math.max(r, 1))));
          URL.revokeObjectURL(src);
          src = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(svg)], { type: 'image/svg+xml' }));
        }
      }
      const img = await loadImage(src);
      const W = img.naturalWidth || 800, H = img.naturalHeight || 400;
      let out = { img, url: src, r: W / H, chip: 'var(--ivory)' };
      try {
        const k = Math.min(1, 1200 / Math.max(W, H));
        const cw = Math.max(1, Math.round(W * k)), ch = Math.max(1, Math.round(H * k));
        const c = document.createElement('canvas');
        c.width = cw; c.height = ch;
        const x = c.getContext('2d', { willReadFrequently: true });
        x.drawImage(img, 0, 0, cw, ch);
        const d = x.getImageData(0, 0, cw, ch).data;
        const at = (i) => [d[i], d[i + 1], d[i + 2], d[i + 3]];
        const corners = [0, (cw - 1) * 4, (ch - 1) * cw * 4, ((ch - 1) * cw + cw - 1) * 4].map(at);
        const near = (p, q, t) => Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]) + Math.abs(p[2] - q[2]) < t;
        // a solid background: all four corners opaque and the same colour
        const bg = corners.every((p) => p[3] > 245 && near(p, corners[0], 36)) ? corners[0] : null;
        let x0 = cw, y0 = ch, x1 = -1, y1 = -1, lum = 0, n = 0;
        for (let y = 0; y < ch; y++) {
          for (let xx = 0; xx < cw; xx++) {
            const i = (y * cw + xx) * 4;
            if (d[i + 3] < 24) continue;
            if (bg && near([d[i], d[i + 1], d[i + 2]], bg, 60)) continue;
            if (xx < x0) x0 = xx; if (xx > x1) x1 = xx; if (y < y0) y0 = y; if (y > y1) y1 = y;
            lum += 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]; n++;
          }
        }
        if (x1 >= x0 && y1 >= y0) {
          const pad = Math.round(0.03 * Math.max(x1 - x0, y1 - y0));
          x0 = Math.max(0, x0 - pad); y0 = Math.max(0, y0 - pad);
          x1 = Math.min(cw - 1, x1 + pad); y1 = Math.min(ch - 1, y1 + pad);
          const tw = x1 - x0 + 1, th = y1 - y0 + 1;
          const t = document.createElement('canvas');
          t.width = tw; t.height = th;
          t.getContext('2d').drawImage(c, x0, y0, tw, th, 0, 0, tw, th);
          const blob = await new Promise((ok) => t.toBlob(ok, 'image/png'));
          if (blob) {
            URL.revokeObjectURL(src);
            const url = URL.createObjectURL(blob);
            out = { img: await loadImage(url), url, r: tw / th, chip: 'var(--ivory)' };
          }
        }
        if (bg) out.chip = `rgb(${bg[0]},${bg[1]},${bg[2]})`;
        else if (n && lum / n > 200) out.chip = '#1d1a17';   // a white logo on a clear background
      } catch { /* a file the browser won't read back: show it whole, sized by its shape */ }
      // the same area whatever the shape, inside the height and width limits
      let lh = Math.sqrt(LOGO_AREA / out.r), lw = lh * out.r;
      if (lh > LOGO_HMAX) { lh = LOGO_HMAX; lw = lh * out.r; }
      if (lw > LOGO_WMAX) { lw = LOGO_WMAX; lh = lw / out.r; }
      if (lh < LOGO_HMIN && LOGO_HMIN * out.r <= LOGO_WMAX) { lh = LOGO_HMIN; lw = lh * out.r; }
      out.lw = +lw.toFixed(3); out.lh = +lh.toFixed(3);
      return out;
    } catch (e) {
      URL.revokeObjectURL(src);
      throw e;
    }
  }

  /* the university switcher under the screens */
  const unisBox = document.querySelector('[data-unis]');
  if (unisBox) {
    unisBox.innerHTML = '<p class="unis-label"><strong>Students never see the MarketMind name.</strong> Each copy carries its university’s own name, logo and colours on every screen. Try a made-up university, or your own logo:</p>'
      + Object.entries(UNIS).map(([id, u]) => `<button class="uni" type="button" data-uni="${id}" aria-pressed="false">${u.crest(u.a)}${u.short}</button>`).join('')
      + '<label class="uni uni-try"><input class="vh" type="file" accept="image/png,image/jpeg,image/svg+xml,image/webp,image/gif">Try your logo</label>';
    unisBox.hidden = false;
    unisBox.querySelectorAll('button[data-uni]').forEach((b) => b.addEventListener('click', () => {
      const old = brand.url;
      brand = { id: b.dataset.uni, ...UNIS[b.dataset.uni] };
      applyBrand();
      if (old) URL.revokeObjectURL(old);
    }));
    const file = unisBox.querySelector('input[type="file"]');
    file.addEventListener('change', async () => {
      const f = file.files && file.files[0];
      file.value = '';
      if (!f || !f.type.startsWith('image/')) return;
      const logo = await fitLogo(f).catch(() => null);
      if (!logo) return;
      const old = brand.url;
      const [a, ab] = coloursFrom(logo.img);
      brand = { id: 'own', game: '', a, ab, url: logo.url, lw: logo.lw, lh: logo.lh, chip: logo.chip };
      applyBrand();
      if (old) URL.revokeObjectURL(old);
    });
  }

  /* The welcome screen: a field of dots that rises and falls, rippling under the pointer.
     Written for this site; it looks like the game's own welcome screen but shares no code. */
  function makeWelcome(box, start) {
    const cv = box.querySelector('canvas');
    const ctx = cv && cv.getContext('2d');
    if (!ctx) return null;
    const panel = box.closest('[role="tabpanel"]');
    const BG = [10, 8, 7], BUCKETS = 12;
    const t0 = performance.now();
    const now = () => (performance.now() - t0) / 1000;
    const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
    const mix = (p, q, k) => p.map((v, i) => Math.round(v + (q[i] - v) * k));
    let W = 0, H = 0, dpr = 1, gap = 20, unit = 1, low = BG, high = BG;
    let ripples = [], raf = 0, inView = false, lastPoke = 0, sx = -1e4, sy = -1e4, leaving = false;

    function size() {
      const r = box.getBoundingClientRect();
      if (!r.width) return false;
      W = r.width; H = r.height;
      dpr = Math.min(2, devicePixelRatio || 1);
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      gap = Math.max(12, Math.min(22, W / 56));
      unit = Math.max(0.45, W / 1200);
      return true;
    }
    function poke(x, y, big) {
      const r = big ? [3, 1300, 240, 0.02, 0.9] : [1.1, 430, 95, 0.048, 1.5];
      ripples.push({ x, y, t: now(), str: r[0], spd: r[1] * unit, wid: r[2] * unit, frq: r[3] / unit, dec: r[4] });
      if (ripples.length > 12) ripples.shift();
    }
    function height(x, y, tt) {
      const u = x / (190 * unit), v = y / (190 * unit);
      let h = 0.9 * Math.sin(u + 0.8 * Math.sin(v * 1.2 + tt * 0.24) + tt * 0.34)
            + 0.7 * Math.sin(v * 1.15 - 0.8 * Math.cos(u * 0.9 - tt * 0.2) - tt * 0.27)
            + 0.45 * Math.sin((u - v) * 0.75 + tt * 0.13);
      h *= 0.8;
      for (const r of ripples) {
        const age = tt - r.t, d = Math.hypot(x - r.x, y - r.y), s = (d - age * r.spd) / r.wid;
        const e = Math.exp(-age * r.dec - s * s);
        if (e > 0.004) h += r.str * e * Math.sin((d - age * r.spd) * r.frq);
      }
      return h;
    }
    function draw() {
      if (!W && !size()) return;
      const tt = reduced ? 4 : now();
      ripples = ripples.filter((r) => (tt - r.t) * r.dec < 6);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = '#0a0807';
      ctx.fillRect(0, 0, W, H);
      const bk = Array.from({ length: BUCKETS }, () => []);
      let row = 0;
      for (let y = gap / 2; y < H; y += gap, row++) {
        for (let x = gap / 2 + (row & 1 ? gap / 2 : 0); x < W; x += gap) {
          let k = height(x, y, tt) * 0.5 + 0.5;
          k = k < 0 ? 0 : k > 1 ? 1 : k;
          bk[Math.min(BUCKETS - 1, (k * BUCKETS) | 0)].push(x, y, gap * (0.03 + 0.17 * k));
        }
      }
      bk.forEach((arr, b) => {
        if (!arr.length) return;
        ctx.fillStyle = `rgb(${mix(low, high, b / (BUCKETS - 1))})`;
        ctx.beginPath();
        for (let i = 0; i < arr.length; i += 3) {
          ctx.moveTo(arr[i] + arr[i + 2], arr[i + 1]);
          ctx.arc(arr[i], arr[i + 1], arr[i + 2], 0, 6.2832);
        }
        ctx.fill();
      });
    }
    const running = () => !reduced && inView && !panel.hidden && !document.hidden;
    function frame() {
      raf = 0;
      if (!running()) return;
      const tt = now();
      // with no pointer about (a phone, or a still mouse) it still ripples now and then
      if (!leaving && tt - lastPoke > 2.4 && Math.random() < 0.02) { poke(Math.random() * W, Math.random() * H, false); lastPoke = tt; }
      draw();
      raf = requestAnimationFrame(frame);
    }
    function update() {
      if (panel.hidden) return;
      size();
      if (running()) { if (!raf) raf = requestAnimationFrame(frame); }
      else draw();
    }
    function recolour() {
      low = mix(BG, rgb(brand.a), 0.4);
      high = mix([182, 170, 158], rgb(brand.ab), 0.28);
      if (!raf && !panel.hidden) draw();
    }

    box.addEventListener('pointermove', (e) => {
      if (leaving || reduced) return;
      const r = box.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
      if ((x - sx) ** 2 + (y - sy) ** 2 < 576) return;
      sx = x; sy = y; lastPoke = now();
      poke(x, y, false);
    });
    const go = (x, y, focus) => {
      if (leaving) return;
      leaving = true;
      poke(x, y, true);
      box.classList.add('leaving');
      setTimeout(() => {
        start(focus);
        box.classList.remove('leaving');
        leaving = false;
        ripples = [];
      }, reduced ? 0 : 850);
    };
    box.addEventListener('click', (e) => { const r = box.getBoundingClientRect(); go(e.clientX - r.left, e.clientY - r.top, false); });
    box.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      e.preventDefault();
      go(W / 2, H / 2, true);
    });
    new IntersectionObserver((es) => { inView = es[es.length - 1].isIntersecting; update(); }, { threshold: 0.1 }).observe(box);
    new ResizeObserver(() => { W = 0; update(); }).observe(box);
    document.addEventListener('visibilitychange', update);
    recolour();
    return { update, recolour };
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
    if (player) player.refresh();
    if (welcome) welcome.update();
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

  const welBox = document.getElementById('welcome');
  if (welBox) {
    welcome = makeWelcome(welBox, (focus) => select(document.getElementById('tab-student'), focus));
    if (welcome) select(document.getElementById('tab-welcome'));
  }
  applyBrand();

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
    let playing = !reduced, inView = false, timer = 0, last = 0;
    let views = [];   // the second screen and the student's screen, built once the recording loads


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
      const prices = D.assets.map((_, i) => a[3][i] + (b[3][i] - a[3][i]) * k);
      const now = { t, fi, prices, left, act: a[1] };
      views.forEach((v) => { if (v.visible()) v.render(now); });
    }

    function seek(to) {
      t = to; fi = 0; boardKey = ''; shownFi = -1;
      views.forEach((v) => v.reset());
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
      const run = D && playing && inView && !document.hidden;
      if (run && !timer) { last = performance.now(); timer = setTimeout(step, 250); }
      else if (!run && timer) { clearTimeout(timer); timer = 0; }
      if (playBtn) playBtn.textContent = playing ? 'Pause' : 'Play';
    }

    if (playBtn) playBtn.addEventListener('click', () => { playing = !playing; update(); });
    document.addEventListener('visibilitychange', update);
    new IntersectionObserver((es) => { inView = es[es.length - 1].isIntersecting; update(); }, { threshold: 0.2 }).observe(el.closest('section') || el);

    // A script tag, not fetch, so the recording also plays when the page is opened as a file.
    const begin = () => {
      const s = document.createElement('script');
      s.src = 'data/replay.js';
      s.onload = () => {
        if (!window.MM_REPLAY) return;
        D = window.MM_REPLAY;
        views = [makeWall(), makeStudent()].filter(Boolean);
        applyBrand();
        if (playBtn) playBtn.hidden = false;
        seek(START); update();
      };
      document.head.appendChild(s);
    };
    const idle = (cb) => ('requestIdleCallback' in window ? requestIdleCallback(cb, { timeout: 1500 }) : setTimeout(cb, 300));
    if (document.readyState === 'complete') idle(begin);
    else addEventListener('load', () => idle(begin), { once: true });

    return { refresh() { if (D) render(); } };

    /* ---- the other two screens, built from the same recording ---- */

    // the chosen university's logo, as in the room view's top bar
    function logo() { return lockup('tv-logo'); }
    function esc(x) { return String(x).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }
    // swap a panel's still picture for a live screen (the picture stays for anyone without the recording)
    function mount(panelId, cls, label, html) {
      const panel = document.getElementById(panelId);
      if (!panel) return null;
      const frame = panel.querySelector('.tv-frame');
      const box = document.createElement('div');
      box.className = 'tv ' + cls;
      box.setAttribute('role', 'img');
      box.setAttribute('aria-label', label);
      box.innerHTML = html;
      const a = el.style.getPropertyValue('--a');
      if (a) { box.style.setProperty('--a', a); box.style.setProperty('--ab', el.style.getPropertyValue('--ab')); }
      frame.replaceChildren(box);
      return { panel, box };
    }
    // headlines that have appeared by time t, newest first
    function headlinesBy(at, n) { return D.news.filter((x) => x[0] <= at).slice(-n).reverse(); }
    function tagHtml(n) { return TAG[n[3]] ? `<span class="tag" data-kind="${n[3]}">${TAG[n[3]]}</span>` : ''; }

    function makeWall() {
      const m = mount('panel-wall', 'wall',
        'MarketMind’s charts and news during the same recorded game: a live price chart for each of the five markets, and every headline as it breaks.',
        `<div class="tv-bar">${logo()}<span class="tv-clock" data-clock></span><span class="tv-act" data-act></span><span class="tv-code">join code <b>H4QZ7</b></span></div>
         <div class="wall-body">
           <div class="wall-mkts"><p class="tv-label">The market</p><div class="wall-grid">${D.assets.map((x, i) => `
             <div class="wc" data-i="${i}"><p class="wc-top"><span class="sym">${esc(x.sym)}</span><span class="px"></span></p>
               <p class="wc-sub"><span class="nm">${esc(x.name)}</span><span class="chg"></span></p>
               <div class="wc-plot"><svg viewBox="0 0 200 60" preserveAspectRatio="none" aria-hidden="true"><path class="wc-area"/><path class="wc-line"/></svg><span class="wc-dot"></span></div></div>`).join('')}
           </div></div>
           <div class="wall-news"><p class="tv-label">News</p><ol class="wall-list" data-list></ol></div>
         </div>
         <div class="wall-tape" aria-hidden="true"><p class="wall-tape-in" data-tape></p></div>`);
      if (!m) return null;
      const q = (s) => m.box.querySelector(s);
      const cards = [...m.box.querySelectorAll('.wc')];
      const list = q('[data-list]'), tape = q('[data-tape]');
      const WINDOW = 150;   // seconds of history in each chart
      let newsKey = '';
      return {
        visible: () => !m.panel.hidden,
        reset() { newsKey = ''; },
        render(now) {
          q('[data-clock]').textContent = clock(now.left);
          q('[data-act]').textContent = 'Act ' + now.act;
          const from = Math.max(0, now.t - WINDOW);
          const F = D.frames;
          cards.forEach((card, i) => {
            const p = now.prices[i], ch = (p / D.assets[i].open - 1) * 100;
            card.querySelector('.px').textContent = money(p, DEC[i]);
            card.querySelector('.chg').textContent = pct(ch);
            card.classList.toggle('down', ch < 0);
            const pts = [];
            for (let j = 0; j <= now.fi; j++) if (F[j][0] >= from) pts.push([F[j][0], F[j][3][i]]);
            pts.push([now.t, p]);
            const lo = Math.min(...pts.map((x) => x[1])), hi = Math.max(...pts.map((x) => x[1]));
            const pad = (hi - lo) * 0.12 || p * 0.01;
            const span = Math.max(1, now.t - from);
            const X = (s) => ((s - from) / span) * 200, Y = (v) => 60 - ((v - lo + pad) / (hi - lo + 2 * pad)) * 60;
            const line = pts.map((x, j) => (j ? 'L' : 'M') + X(x[0]).toFixed(1) + ',' + Y(x[1]).toFixed(1)).join('');
            card.querySelector('.wc-line').setAttribute('d', line);
            card.querySelector('.wc-area').setAttribute('d', line + `L${X(pts[pts.length - 1][0]).toFixed(1)},60L${X(pts[0][0]).toFixed(1)},60Z`);
            const dot = card.querySelector('.wc-dot');
            dot.style.left = (X(now.t) / 2) + '%';
            dot.style.top = (Y(p) / 0.6) + '%';
          });
          const items = headlinesBy(now.t, 8);
          const key = items.map((x) => x[0]).join();
          if (key !== newsKey) {
            const fresh = newsKey !== '' && items.length && !newsKey.split(',').includes(String(items[0][0]));
            newsKey = key;
            list.innerHTML = items.map((n) => `<li class="${n[2] === 1 ? 'big' : ''}">${tagHtml(n)}<span>${esc(n[1])}</span></li>`).join('');
            if (fresh && !reduced) list.firstElementChild.animate([{ opacity: 0, transform: 'translateY(-30%)' }, { opacity: 1, transform: 'none' }], { duration: 520, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' });
            const run = items.map((n) => esc(n[1])).join(' &nbsp;•&nbsp; ');
            tape.innerHTML = `<span>${run} &nbsp;•&nbsp; </span><span>${run} &nbsp;•&nbsp; </span>`;
          }
        },
      };
    }

    function makeStudent() {
      // One student's portfolio, by the game's own starting rules: $75,000 in cash and $25,000
      // of shares split evenly across the first three markets, bought at each market's opening price.
      const START_CASH = 75000, EACH = 25000 / 3, HELD = [0, 1, 2];
      const units = D.assets.map((x, i) => (HELD.includes(i) ? EACH / x.open : 0));
      const m = mount('panel-student', 'stu',
        'A student’s view of the same recorded game: the five markets down the left, a live price chart, the student’s holdings and the latest news.',
        `<div class="stu-bar">${logo()}<span class="stu-live">Live</span><span class="tv-act" data-act></span><span class="tv-clock stu-clock" data-clock></span>
           <dl class="stu-stats"><div><dt>Cash</dt><dd data-cash>${money(START_CASH, 0)}</dd></div><div><dt>Value</dt><dd data-value></dd></div><div><dt>P&amp;L</dt><dd data-pl></dd></div></dl></div>
         <div class="stu-body">
           <ol class="stu-list">${D.assets.map((x, i) => `<li data-i="${i}"><span class="sym">${esc(x.sym)}</span><span class="px"></span><span class="nm">${esc(x.name)}</span><span class="chg"></span></li>`).join('')}</ol>
           <div class="stu-main">
             <div class="stu-head"><p><span class="stu-sym" data-sym></span><span class="stu-nm" data-nm></span></p><p class="stu-px"><span data-px></span><span class="chg" data-chg></span></p></div>
             <div class="stu-chart"><svg viewBox="0 0 300 120" preserveAspectRatio="none" aria-hidden="true" data-candles></svg><span class="stu-entry" data-entry hidden></span><div class="stu-axis" data-axis></div><p class="stu-toast" data-toast></p></div>
             <p class="stu-hold"><span data-hold></span><span>This order <b data-order>$25,000</b></span></p>
             <div class="stu-order"><span class="chip" data-chip="10k">$10k</span><span class="chip on" data-chip="25k">$25k</span><span class="chip" data-chip="half">Half</span><span class="chip" data-chip="max">Max</span><span class="stu-amt" data-amt>$ 25,000</span></div>
             <div class="stu-trade"><span class="buy" data-btn="buy">Buy</span><span class="sell" data-btn="sell">Sell</span></div>
           </div>
           <div class="stu-side">
             <p class="tv-label">Holdings</p>
             <div data-pos></div>
             <p class="tv-label">News</p><ol class="stu-news" data-news></ol>
           </div>
         </div>
         <div class="stu-cursor" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M4 2l15 11-6.5 1.2L16 21l-3 1.4-3.4-6.6L4 20z"/></svg></div>
         <i class="stu-ripple" aria-hidden="true"></i>`);
      if (!m) return null;
      const q = (s) => m.box.querySelector(s);
      const rows = [...m.box.querySelectorAll('.stu-list li')];
      const svg = q('[data-candles]'), axis = q('[data-axis]'), entry = q('[data-entry]');
      const posBox = q('[data-pos]'), toast = q('[data-toast]'), cursor = q('.stu-cursor'), ripple = q('.stu-ripple');
      const chips = [...m.box.querySelectorAll('[data-chip]')], btns = [...m.box.querySelectorAll('[data-btn]')];
      const ORDER = [2, 0, 4, 1, 3];   // the student moves to another market every SHOW seconds, starting with oil
      const SHOW = 14, CANDLE = 4, CANDLES = 24;
      let newsKey = '', selShown = -1, posKey = '';
      if (reduced) cursor.hidden = ripple.hidden = true;

      /* The student's clicks. Every SHOW seconds a cursor picks the next market, picks an amount and
         presses Buy or Sell, and the trade lands at the recorded price. Everything is worked out from
         the replay's clock, so looping, pausing and skipping stay consistent. */
      const PICK = 0.8, CHIP = 4.8, TRADE = 7.8, REST = 11.4, MOVE = 0.8, TOAST = 2.8;
      const eio = (x) => {   // cubic-bezier(0.77, 0, 0.175, 1): the cursor's deliberate moves
        let lo = 0, hi = 1;
        for (let j = 0; j < 22; j++) {
          const m2 = (lo + hi) / 2, u2 = 1 - m2;
          const bx = 3 * u2 * u2 * m2 * 0.77 + 3 * u2 * m2 * m2 * 0.175 + m2 * m2 * m2;
          if (bx < x) lo = m2; else hi = m2;
        }
        const m2 = (lo + hi) / 2, u2 = 1 - m2;
        return 3 * u2 * m2 * m2 + m2 * m2 * m2;
      };
      function priceAt(i, at) {
        const F = D.frames;
        let lo = 0, hi = F.length - 1;
        if (at <= F[0][0]) return F[0][3][i];
        if (at >= F[hi][0]) return F[hi][3][i];
        while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (F[mid][0] <= at) lo = mid; else hi = mid; }
        const k2 = (at - F[lo][0]) / (F[hi][0] - F[lo][0] || 1);
        return F[lo][3][i] + (F[hi][3][i] - F[lo][3][i]) * k2;
      }
      // what the student does in cycle k, given their cash and holdings at that moment
      function decide(k, cash, u) {
        const i = ORDER[((k % ORDER.length) + ORDER.length) % ORDER.length];
        if (k % 3 === 2 && u[i] > 0) return { i, side: 'sell', chip: 'half' };
        const want = k % 2 ? 10000 : 25000;
        if (cash >= want) return { i, side: 'buy', chip: want === 10000 ? '10k' : '25k', amt: want };
        if (cash >= 2000) return { i, side: 'buy', chip: 'max', amt: Math.floor(cash) };
        if (u[i] > 0) return { i, side: 'sell', chip: 'half' };
        return { i, side: '', chip: '25k' };
      }
      // the portfolio after every trade made by time t
      function ledger(t) {
        let cash = START_CASH, last = null;
        const u = units.slice(), cost = units.map((n) => (n ? EACH : 0));
        for (let k = 0; k * SHOW + TRADE <= t; k++) {
          const d = decide(k, cash, u), at = k * SHOW + TRADE, p = priceAt(d.i, at);
          if (d.side === 'buy') { const n = d.amt / p; u[d.i] += n; cost[d.i] += d.amt; cash -= d.amt; last = { ...d, at, n, amt: d.amt }; }
          else if (d.side === 'sell') { const n = u[d.i] / 2; u[d.i] -= n; cost[d.i] /= 2; cash += n * p; last = { ...d, at, n, amt: n * p }; }
        }
        return { cash, u, cost, last };
      }
      const qty = (n) => (n < 100 ? n.toFixed(1) : Math.round(n).toLocaleString('en-NZ'));
      // the centre of an element, as a percentage of the screen
      function spot(node, fx = 0.5, fy = 0.5) {
        const b = m.box.getBoundingClientRect(), r = node.getBoundingClientRect();
        if (!r.width || !r.height) return null;   // hidden in this layout (the phone layout drops the market list)
        return [((r.left + r.width * fx - b.left) / b.width) * 100, ((r.top + r.height * fy - b.top) / b.height) * 100];
      }
      const signed = (v) => (v < 0 ? '−' : '+') + money(Math.abs(v), 0);
      return {
        visible: () => !m.panel.hidden,
        reset() { newsKey = ''; selShown = -1; posKey = ''; },
        render(now) {
          q('[data-clock]').textContent = clock(now.left);
          q('[data-act]').textContent = 'Act ' + now.act;
          const k = Math.floor(now.t / SHOW), u0 = now.t - k * SHOW;
          const st = ledger(now.t);
          const before = ledger(k * SHOW - 0.001);
          const plan = decide(k, before.cash, before.u);
          const sel = u0 >= PICK ? plan.i : ORDER[(((k - 1) % ORDER.length) + ORDER.length) % ORDER.length];
          let value = st.cash;
          rows.forEach((row, i) => {
            const p = now.prices[i], ch = (p / D.assets[i].open - 1) * 100;
            row.querySelector('.px').textContent = money(p, DEC[i]);
            row.querySelector('.chg').textContent = pct(ch);
            row.classList.toggle('down', ch < 0);
            row.classList.toggle('sel', i === sel);
            value += st.u[i] * p;
          });
          q('[data-cash]').textContent = money(st.cash, 0);
          q('[data-value]').textContent = money(value, 0);
          const pl = (value / 100000 - 1) * 100;
          const plEl = q('[data-pl]');
          plEl.textContent = pct(pl);
          plEl.classList.toggle('down', pl < 0);
          const held = D.assets.map((_, i) => i).filter((i) => st.u[i] > 1e-6);
          if (held.join() !== posKey) {
            posKey = held.join();
            posBox.innerHTML = held.map((i) => `<div class="stu-pos" data-i="${i}"><p><span class="sym">${esc(D.assets[i].sym)}</span><span class="long">Long</span></p><p><span class="val"></span><span class="gain"></span></p></div>`).join('');
          }
          posBox.querySelectorAll('.stu-pos').forEach((el2) => {
            const i = Number(el2.dataset.i), v = st.u[i] * now.prices[i];
            el2.querySelector('.val').textContent = money(v, 0);
            el2.querySelector('.gain').textContent = signed(v - st.cost[i]);
            el2.classList.toggle('down', v < st.cost[i]);
            el2.classList.toggle('sel', i === sel);
          });

          // the chosen market: header, candles, axis and the student's entry price
          const A = D.assets[sel], p = now.prices[sel], ch = (p / A.open - 1) * 100;
          q('[data-sym]').textContent = A.sym;
          q('[data-nm]').textContent = A.name;
          q('[data-px]').textContent = money(p, DEC[sel]);
          const chEl = q('[data-chg]');
          chEl.textContent = pct(ch);
          chEl.classList.toggle('down', ch < 0);
          q('[data-hold]').innerHTML = st.u[sel] > 1e-6
            ? `You hold <b>${qty(st.u[sel])} ${esc(A.sym)}</b> worth <b>${money(st.u[sel] * p, 0)}</b>`
            : `You hold no ${esc(A.sym)}`;
          if (sel !== selShown && selShown !== -1 && !reduced) svg.animate([{ opacity: 0.2 }, { opacity: 1 }], { duration: 400, easing: 'ease-out' });
          selShown = sel;

          const F = D.frames, from = Math.max(0, now.t - CANDLE * CANDLES);
          const buckets = new Map();
          const add = (s, v) => {
            const kk = Math.floor(s / CANDLE);
            const c = buckets.get(kk);
            if (!c) buckets.set(kk, { o: v, h: v, l: v, c: v });
            else { c.h = Math.max(c.h, v); c.l = Math.min(c.l, v); c.c = v; }
          };
          for (let j = 0; j <= now.fi; j++) if (F[j][0] >= from) add(F[j][0], F[j][3][sel]);
          add(now.t, p);
          const cs = [...buckets.entries()].sort((x, y) => x[0] - y[0]).map((x) => x[1]);
          let lo = Math.min(...cs.map((c) => c.l)), hi = Math.max(...cs.map((c) => c.h));
          const pad = (hi - lo) * 0.15 || p * 0.01;
          lo -= pad; hi += pad;
          const Y = (v) => 120 - ((v - lo) / (hi - lo)) * 120;
          const w = 300 / CANDLES;
          svg.innerHTML = cs.map((c, j) => {
            const x = j * w + w / 2, up = c.c >= c.o;
            const top = Y(Math.max(c.o, c.c)), h = Math.max(0.8, Math.abs(Y(c.o) - Y(c.c)));
            return `<line class="wick ${up ? 'up' : 'down'}" x1="${x.toFixed(1)}" x2="${x.toFixed(1)}" y1="${Y(c.h).toFixed(1)}" y2="${Y(c.l).toFixed(1)}"/>`
              + `<rect class="${up ? 'up' : 'down'}" x="${(x - w * 0.32).toFixed(1)}" y="${top.toFixed(1)}" width="${(w * 0.64).toFixed(1)}" height="${h.toFixed(1)}"/>`;
          }).join('') + `<line class="now" x1="0" x2="300" y1="${Y(p).toFixed(1)}" y2="${Y(p).toFixed(1)}"/>`;
          axis.innerHTML = [0.15, 0.38, 0.62, 0.85].map((f) => {
            const v = hi - (hi - lo) * f;
            return `<span style="top:${(f * 100).toFixed(1)}%">${money(v, Math.min(DEC[sel], 2))}</span>`;
          }).join('');
          const avg = st.u[sel] > 1e-6 ? st.cost[sel] / st.u[sel] : 0;
          const inRange = avg && avg > lo && avg < hi;
          entry.hidden = !inRange;
          if (inRange) {
            entry.textContent = 'You in at ' + money(avg, 2);
            entry.style.top = (Y(avg) / 1.2) + '%';
          }

          // the amount chip and the order size: last cycle's until this cycle's chip is pressed
          const prevPlan = decide(k - 1, ledger(k * SHOW - SHOW - 0.001).cash, ledger(k * SHOW - SHOW - 0.001).u);
          const chipNow = u0 >= CHIP ? plan.chip : (k > 0 ? prevPlan.chip : '25k');
          const planNow = u0 >= CHIP ? plan : prevPlan;
          chips.forEach((c) => c.classList.toggle('on', c.dataset.chip === chipNow));
          const orderAmt = planNow.side === 'sell' ? (ledger(now.t).u[planNow.i] / 2) * now.prices[planNow.i] : (planNow.amt || 25000);
          q('[data-order]').textContent = money(orderAmt, 0);
          q('[data-amt]').textContent = '$ ' + Math.round(orderAmt).toLocaleString('en-NZ');

          // the trade notice, as the game shows it under the chart
          const L = st.last, since = L ? now.t - L.at : 99;
          if (since >= 0 && since < TOAST) {
            const word = L.side === 'buy' ? 'Bought' : 'Sold';
            const txt = `✓ ${word} ${qty(L.n)} ${D.assets[L.i].sym} · ${money(L.amt, 0)}`;
            if (toast.textContent !== txt) toast.textContent = txt;
            toast.dataset.side = L.side;
            const fin = Math.min(1, since / 0.2), fout = Math.min(1, (TOAST - since) / 0.3);
            toast.style.opacity = String(Math.min(fin, fout));
            toast.style.transform = reduced ? 'translateX(-50%)' : `translate(-50%, ${((1 - fin) * 6).toFixed(1)}px)`;
          } else toast.style.opacity = '0';

          // the cursor: market, amount, then Buy or Sell, then back to the chart
          btns.forEach((b2) => b2.classList.toggle('press', b2.dataset.btn === plan.side && u0 >= TRADE && u0 < TRADE + 0.16));
          if (!reduced) {
            const row = rows[plan.i], chipEl = chips.find((c) => c.dataset.chip === plan.chip) || chips[1];
            const btn = btns.find((b2) => b2.dataset.btn === plan.side);
            const chart = q('.stu-chart');
            const rest = spot(chart, 0.56, 0.42) || [60, 50];
            const stops = [[0, rest], [PICK, spot(row, 0.42, 0.5) || rest], [CHIP, spot(chipEl) || rest], [TRADE, (btn && spot(btn, 0.46, 0.55)) || rest], [REST, rest]];
            let at2 = stops[0][1];
            for (let j = 1; j < stops.length; j++) {
              const [tj, pj] = stops[j], pp = stops[j - 1][1];
              if (u0 >= tj) at2 = pj;
              else if (u0 > tj - MOVE) { const e = eio((u0 - (tj - MOVE)) / MOVE); at2 = [pp[0] + (pj[0] - pp[0]) * e, pp[1] + (pj[1] - pp[1]) * e]; break; }
              else break;
            }
            const clicks = [PICK, CHIP].concat(btn ? [TRADE] : []);
            const c0 = clicks.filter((c) => u0 >= c).pop();
            const dt = c0 == null ? 9 : u0 - c0;
            cursor.style.left = at2[0].toFixed(2) + '%';
            cursor.style.top = at2[1].toFixed(2) + '%';
            cursor.style.transform = dt < 0.14 ? 'scale(0.86)' : 'none';
            if (dt < 0.45) {
              const pr = dt / 0.45, e = 1 - Math.pow(1 - pr, 3);
              ripple.style.left = at2[0].toFixed(2) + '%';
              ripple.style.top = at2[1].toFixed(2) + '%';
              ripple.style.opacity = String(0.55 * (1 - e));
              ripple.style.transform = `translate(-50%, -50%) scale(${(0.9 + 0.7 * e).toFixed(3)})`;
            } else ripple.style.opacity = '0';
          }

          const items = headlinesBy(now.t, 3);
          const key = items.map((x) => x[0]).join();
          if (key !== newsKey) {
            newsKey = key;
            q('[data-news]').innerHTML = items.map((n) => `<li class="${n[2] === 1 ? 'big' : ''}">${esc(n[1])}</li>`).join('');
          }
        },
      };
    }
  }
})();
