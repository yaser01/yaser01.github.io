(() => {
  'use strict';

  const root = document.documentElement;
  const $ = (selector) => document.querySelector(selector);
  const $$ = (selector) => [...document.querySelectorAll(selector)];
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

  const store = {
    get(key) { try { return localStorage.getItem(key); } catch { return null; } },
    set(key, value) { try { localStorage.setItem(key, value); } catch { /* storage is blocked */ } },
  };

  // ── Language ─────────────────────────────────────────────────────────────
  const text = () => window.i18nData[root.lang];
  const stats = { downloads: 71171, stars: 671 }; // fallback until GitHub answers

  function renderStats() {
    const rules = new Intl.PluralRules(root.lang);
    for (const [name, value] of Object.entries(stats)) {
      $$(`[data-stat="${name}"]`).forEach((el) => { el.textContent = value.toLocaleString('en-US'); });
      const forms = text().plurals[name];
      const words = forms[rules.select(value)] ?? forms.other;
      $$(`[data-plural="${name}"]`).forEach((el) => { el.textContent = words; });
    }
  }

  function renderThemeControls() {
    const dark = root.dataset.theme === 'dark';
    $('#theme-toggle').setAttribute('aria-label', dark ? text().theme_to_light : text().theme_to_dark);
    $('meta[name="theme-color"]').content = dark ? '#08090f' : '#ffffff';
  }

  function applyLanguage(lang) {
    root.lang = lang;
    root.dir = lang === 'ar' ? 'rtl' : 'ltr';
    const t = text();
    document.title = t.meta_title;
    $('meta[name="description"]').content = t.meta_description;
    $$('[data-i18n]').forEach((el) => { el.textContent = t[el.dataset.i18n]; });
    $$('[data-i18n-aria-label]').forEach((el) => el.setAttribute('aria-label', t[el.dataset.i18nAriaLabel]));
    $$('[data-i18n-alt]').forEach((el) => { el.alt = t[el.dataset.i18nAlt]; });
    $('#cv-link').href = `assets/Yasser-Milato-${lang}.pdf`;

    const toggle = $('#lang-toggle');
    toggle.lang = lang === 'ar' ? 'en' : 'ar';
    toggle.textContent = lang === 'ar' ? 'English' : 'العربية';

    renderStats();
    renderThemeControls();
    dial.renderEvent();
  }

  $('#lang-toggle').addEventListener('click', () => {
    const next = root.lang === 'ar' ? 'en' : 'ar';
    store.set('lang', next);
    applyLanguage(next);
  });

  // ── Theme ────────────────────────────────────────────────────────────────
  $('#theme-toggle').addEventListener('click', (event) => {
    const apply = () => {
      root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
      store.set('theme', root.dataset.theme);
      renderThemeControls();
    };
    if (!document.startViewTransition || reducedMotion.matches) { apply(); return; }
    const box = event.currentTarget.getBoundingClientRect();
    root.style.setProperty('--x', `${box.left + box.width / 2}px`);
    root.style.setProperty('--y', `${box.top + box.height / 2}px`);
    root.style.setProperty('--r', `${Math.hypot(innerWidth, innerHeight) * 1.2}px`);
    document.startViewTransition(apply);
  });

  // ── Phone menu ───────────────────────────────────────────────────────────
  const nav = $('#nav');
  const menuToggle = $('#menu-toggle');

  function setMenu(open) {
    nav.classList.toggle('open', open);
    menuToggle.setAttribute('aria-expanded', String(open));
  }
  menuToggle.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
  nav.addEventListener('click', (event) => { if (event.target.closest('a')) setMenu(false); });
  document.addEventListener('click', (event) => { if (!event.target.closest('.header')) setMenu(false); });
  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || !nav.classList.contains('open')) return;
    setMenu(false);
    menuToggle.focus();
  });

  // ── Dial ─────────────────────────────────────────────────────────────────
  // One turn of a ring runs from the start of 2018 to the end of this year.
  // Dates are decimal years: 2025.25 is April 2025.
  const dial = (() => {
    const START = 2018;
    const today = new Date();
    const thisYear = Math.max(today.getFullYear(), 2026);
    const span = thisYear + 1 - START;
    // Stop a little short of both ends of the turn, or the rounded line ends meet at the top.
    const now = Math.min(thisYear + (today.getMonth() + today.getDate() / 31) / 12, thisYear + 0.9);
    const firstDate = START + 0.14;

    const svg = $('#dial svg');
    const slider = $('#year');
    const line = svg.querySelector('.hand line');
    const circles = svg.querySelectorAll('.hand circle');
    let date = now; // where the hand points
    let frame = 0;
    let timers = [];

    // Point on a hexagon of radius r. Each side is a sixth of the span.
    function pointAt(r, when) {
      const sides = Math.min(Math.max((when - START) / span, 0), 0.9999) * 6;
      const side = Math.floor(sides);
      const part = sides - side;
      const corner = (k) => [300 + r * Math.sin((k * Math.PI) / 3), 300 - r * Math.cos((k * Math.PI) / 3)];
      const [x1, y1] = corner(side);
      const [x2, y2] = corner(side + 1);
      return [x1 + (x2 - x1) * part, y1 + (y2 - y1) * part];
    }

    function arcPath(r, from, to) {
      const points = [pointAt(r, from)];
      for (let side = 1; side < 6; side += 1) {
        const when = START + (side * span) / 6;
        if (when > from && when < to) points.push(pointAt(r, when));
      }
      points.push(pointAt(r, to));
      return `M${points.map((p) => p.map((n) => n.toFixed(1)).join(' ')).join('L')}`;
    }

    // The markup is drawn for 2026. Redraw it, so the rings stay right in later years.
    const arcs = $$('.arc').map((el) => {
      const from = Number(el.dataset.from);
      const to = el.dataset.to === 'now' ? now : Number(el.dataset.to);
      el.setAttribute('d', arcPath(Number(el.dataset.r), from, to));
      return { el, from, to };
    }).filter(({ el }) => svg.contains(el));

    slider.max = thisYear;
    slider.style.setProperty('--steps', thisYear - START);
    if (thisYear > 2026) {
      $$('.mark-mid').forEach((el) => {
        const year = Math.round(START + (span * Number(el.dataset.third)) / 3);
        const [x, y] = pointAt(300, year);
        const label = el.style;
        el.textContent = year;
        label.inset = 'auto';
        label.top = `${y / 6}%`;
        if (x > 300) label.insetInlineStart = `${x / 6}%`;
        else label.insetInlineEnd = `${100 - x / 6}%`;
      });
    }

    const yearOf = (when) => Math.min(Math.floor(when), thisYear);

    function renderEvent() {
      const year = yearOf(date);
      const { events } = text();
      const latest = Math.max(...Object.keys(events).map(Number).filter((y) => y <= year));
      $('#event-year').textContent = year;
      $('#event-text').textContent = events[latest];
      slider.value = year;
      slider.setAttribute('aria-valuetext', `${year}: ${events[latest]}`);
    }

    function paint(when) {
      const yearChanged = yearOf(when) !== yearOf(date);
      date = when;
      for (const { el, from, to } of arcs) {
        const shown = Math.min(Math.max((when - from) / (to - from), 0), 1);
        el.style.strokeDashoffset = 1 - shown;
        el.style.opacity = shown ? 1 : 0;
      }
      const [x1, y1] = pointAt(128, when);
      const [x2, y2] = pointAt(278, when);
      line.setAttribute('x1', x1); line.setAttribute('y1', y1);
      line.setAttribute('x2', x2); line.setAttribute('y2', y2);
      circles.forEach((c) => { c.setAttribute('cx', x2); c.setAttribute('cy', y2); });
      if (yearChanged) renderEvent();
    }

    const easeOut = (p) => 1 - (1 - p) ** 3;
    const easeInOut = (p) => (p < 0.5 ? 2 * p * p : 1 - (2 - 2 * p) ** 2 / 2);

    function moveTo(target, duration, ease) {
      cancelAnimationFrame(frame);
      if (reducedMotion.matches) { paint(target); return; }
      const from = date;
      const began = performance.now();
      const step = (time) => {
        const p = Math.min(Math.max((time - began) / duration, 0), 1);
        paint(from + (target - from) * ease(p));
        if (p < 1) frame = requestAnimationFrame(step);
      };
      frame = requestAnimationFrame(step);
    }

    function stop() {
      timers.forEach(clearTimeout);
      timers = [];
      cancelAnimationFrame(frame);
    }

    // Rest near the end of a year, so everything that began in it is lit.
    const settle = (year) => moveTo(Math.min(year + 0.86, now), 380, easeOut);

    slider.addEventListener('input', () => { stop(); settle(Number(slider.value)); });

    // The date under the pointer: its angle, mapped along the hexagon's sides.
    function dateAt(event) {
      const box = svg.getBoundingClientRect();
      const mirror = root.dir === 'rtl' ? -1 : 1;
      const x = mirror * (event.clientX - box.left - box.width / 2);
      const y = event.clientY - box.top - box.height / 2;
      const angle = (Math.atan2(x, -y) + 2 * Math.PI) % (2 * Math.PI);
      const side = Math.min(Math.floor(angle / (Math.PI / 3)), 5);
      const rest = angle - (side * Math.PI) / 3;
      const part = Math.sin(rest) / (Math.sin(rest) + Math.sin(Math.PI / 3 - rest));
      return Math.min(START + ((side + part) * span) / 6, now);
    }

    // Browsers ignore touch-action on shapes inside an SVG, so keep the page still by hand.
    svg.addEventListener('touchstart', (event) => {
      if (event.target.closest('.hand')) event.preventDefault();
    }, { passive: false });
    svg.addEventListener('pointerdown', (event) => {
      // On touch only the hand starts a drag, so the page still scrolls over the rings.
      if (event.pointerType !== 'mouse' && !event.target.closest('.hand')) return;
      if (event.button !== 0) return;
      event.preventDefault();
      stop();
      svg.setPointerCapture(event.pointerId);
      svg.classList.add('dragging');
      moveTo(dateAt(event), 180, easeOut);
    });
    svg.addEventListener('pointermove', (event) => {
      if (!svg.classList.contains('dragging')) return;
      const when = dateAt(event);
      if (Math.abs(when - date) > span / 2) return; // do not jump between now and 2018 at the top
      cancelAnimationFrame(frame);
      paint(when);
    });
    const release = () => {
      if (!svg.classList.contains('dragging')) return;
      svg.classList.remove('dragging');
      settle(yearOf(date));
    };
    svg.addEventListener('pointerup', release);
    svg.addEventListener('pointercancel', release);

    // Opening sweep. It waits until the dial is on screen, as phones show it below the fold.
    function start() {
      if (reducedMotion.matches || !('IntersectionObserver' in window)) { paint(now); return; }
      paint(firstDate);
      const seen = new IntersectionObserver((entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        seen.disconnect();
        if (date !== firstDate) return; // already moved by hand
        timers = [
          setTimeout(() => moveTo(now, 2600, easeInOut), 650),
          setTimeout(() => { stop(); paint(now); }, 4200), // if frames were paused
        ];
      }, { threshold: 0.45 });
      seen.observe(svg);
    }

    return { start, renderEvent };
  })();

  // ── The track being read ─────────────────────────────────────────────────
  const side = $('#side');
  const tracks = $$('.track');
  let scrollFrame = 0;

  function markCurrentTrack() {
    scrollFrame = 0;
    const line = innerHeight * 0.4;
    const passed = tracks.filter((track) => track.getBoundingClientRect().top <= line);
    const current = (passed.pop() ?? tracks[0]).id;
    if (side.dataset.current !== current) side.dataset.current = current;
  }
  addEventListener('scroll', () => { scrollFrame ||= requestAnimationFrame(markCurrentTrack); }, { passive: true });

  // ── Diagrams and closing rings draw once, on arrival ─────────────────────
  if ('IntersectionObserver' in window && !reducedMotion.matches) {
    const arrival = new IntersectionObserver((entries) => entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.remove('waiting');
      arrival.unobserve(entry.target);
    }), { threshold: 0.35 });
    $$('.diagram, .contact').forEach((el) => {
      if (el.getBoundingClientRect().top < innerHeight) return;
      el.classList.add('waiting');
      arrival.observe(el);
    });
  }

  // ── How the MKV app works: plays once on arrival, and each step can be opened ──
  if ('IntersectionObserver' in window) {
    const mux = $('.mux');
    const screen = $('.mux-screen');
    const stage = $('.mux-stage');
    const player = $('.mux-player');
    const steps = $$('.mux-step');
    const captions = $$('.mux-captions p');
    const playButton = $('.mux-play');
    $('.mux-controls').hidden = false;
    let step = 4; // the markup shows the muxed files
    let playing = false;
    let paused = false;
    let visible = false;

    const renderPlayer = () => {
      mux.classList.toggle('playing', playing);
      mux.classList.toggle('held', paused || !visible || (step === steps.length && !playing));
      const action = playing ? (paused ? 'play' : 'pause') : (step === steps.length ? 'replay' : 'play');
      playButton.dataset.icon = action;
      playButton.dataset.i18nAriaLabel = `mux_${action}`;
      playButton.setAttribute('aria-label', text()[`mux_${action}`]);
    };

    const setStage = (n) => steps.forEach((_, i) => stage.classList.toggle(`s${i + 1}`, i < n));

    function showStep(n, jump) {
      if (jump) { // start from the end of the step before, without replaying it
        screen.classList.add('cut');
        setStage(n - 1);
        screen.getBoundingClientRect();
        screen.classList.remove('cut');
      }
      step = n;
      setStage(n);
      steps.forEach((button, i) => {
        button.classList.toggle('done', i + 1 < n);
        if (i + 1 === n) button.setAttribute('aria-current', 'step');
        else button.removeAttribute('aria-current');
        captions[i].classList.toggle('on', i + 1 === n);
      });
      renderPlayer();
    }

    steps.forEach((button, i) => button.addEventListener('click', () => {
      paused = false;
      playing = i + 1 === steps.length && !reducedMotion.matches; // the film plays, the other steps wait
      showStep(i + 1, true);
    }));

    // Switch a part of the finished file off and on. A film that has ended starts again.
    $$('.film-top button').forEach((button) => button.addEventListener('click', () => {
      const on = button.getAttribute('aria-pressed') !== 'true';
      button.setAttribute('aria-pressed', on);
      player.classList.toggle(`off-${button.dataset.part}`, !on);
      if (!playing && !reducedMotion.matches) { playing = true; paused = false; showStep(steps.length, true); }
    }));

    playButton.addEventListener('click', () => {
      if (playing) { paused = !paused; renderPlayer(); return; }
      playing = true;
      paused = false;
      showStep(step === steps.length ? 1 : step, true);
    });

    // The bar under the current step is the clock
    mux.addEventListener('animationend', (event) => {
      if (event.animationName !== 'mux-time') return;
      if (step < steps.length) { showStep(step + 1); return; }
      playing = false;
      renderPlayer();
    });

    if (!reducedMotion.matches) {
      playButton.hidden = false;
      renderPlayer();
      let started = false;
      new IntersectionObserver(([entry]) => {
        visible = entry.intersectionRatio >= 0.5;
        if (visible && !started) { started = playing = true; showStep(1, true); }
        renderPlayer();
      }, { threshold: [0, 0.5] }).observe(mux);
    }
  }

  // ── Live GitHub numbers, cached for an hour ──────────────────────────────
  const REPO = 'https://api.github.com/repos/yaser01/mkv-muxing-batch-gui';
  const CACHE_KEY = 'mkv_stats_v2';
  const CACHE_TTL = 60 * 60 * 1000;

  const isStats = (s) => Number.isFinite(s?.downloads) && Number.isFinite(s?.stars);

  function readCache() {
    try { return JSON.parse(store.get(CACHE_KEY)); } catch { return null; }
  }

  async function getJson(url) {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`${url}: ${response.status}`);
    return response.json();
  }

  async function refreshStats() {
    const cached = readCache();
    if (isStats(cached)) {
      Object.assign(stats, { downloads: cached.downloads, stars: cached.stars });
      renderStats();
      if (Date.now() - cached.time < CACHE_TTL) return;
    }
    try {
      const [repo, releases] = await Promise.all([getJson(REPO), getJson(`${REPO}/releases?per_page=100`)]);
      const downloads = releases
        .flatMap((release) => release.assets)
        .reduce((sum, asset) => sum + asset.download_count, 0);
      const fresh = { downloads, stars: repo.stargazers_count };
      if (!isStats(fresh)) return;
      Object.assign(stats, fresh);
      renderStats();
      store.set(CACHE_KEY, JSON.stringify({ ...fresh, time: Date.now() }));
    } catch (error) {
      console.warn('GitHub numbers not refreshed, keeping the last known ones.', error);
    }
  }

  // ── Start ────────────────────────────────────────────────────────────────
  applyLanguage(root.lang === 'ar' ? 'ar' : 'en');
  dial.start();
  markCurrentTrack();
  refreshStats();
  $('#footer-year').textContent = new Date().getFullYear();
})();
