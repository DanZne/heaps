// Progressive enhancement for Heaps v6 website: zero external dependencies,
// strict CSP safe, full reduced-motion support, and graceful no-JS fallback.

document.documentElement.classList.add('js');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

// ---- 1. Theme switcher (light / auto / dark) via CSS color-scheme
{
  const root = document.documentElement;
  const switcher = document.getElementById('theme-switch');
  const darkSources = [...document.querySelectorAll('picture source[media*="prefers-color-scheme:dark"]')];
  for (const s of darkSources) s.dataset.origMedia = s.media;

  function syncPictureSources(mode) {
    for (const s of darkSources) {
      const orig = s.dataset.origMedia;
      if (mode === 'auto') {
        s.media = orig;
      } else if (mode === 'dark') {
        s.media = orig.replace(/\s*and\s*\(prefers-color-scheme:dark\)/, '').replace(/\(prefers-color-scheme:dark\)/, 'all') || 'all';
      } else {
        s.media = 'not all';
      }
    }
  }

  function applyTheme(mode, persist) {
    const valid = mode === 'light' || mode === 'dark' ? mode : 'auto';
    if (valid === 'auto') delete root.dataset.theme;
    else root.dataset.theme = valid;
    syncPictureSources(valid);
    for (const b of switcher.querySelectorAll('button[data-theme-choice]')) {
      b.setAttribute('aria-pressed', String(b.dataset.themeChoice === valid));
    }
    if (persist) {
      try { localStorage.setItem('heaps-theme', valid); } catch {}
    }
  }

  let saved = 'auto';
  try { saved = localStorage.getItem('heaps-theme') || 'auto'; } catch {}
  applyTheme(saved, false);
  switcher.hidden = false;
  for (const b of switcher.querySelectorAll('button[data-theme-choice]')) {
    b.addEventListener('click', () => {
      applyTheme(b.dataset.themeChoice, true);
      syncThumb(switcher, false);
    });
  }
}

// ---- 2. Sticky header hairline & scroll-spy active nav indicator
{
  const header = document.querySelector('header');
  const sentinel = document.getElementById('header-sentinel');
  if (header && sentinel) {
    new IntersectionObserver(([entry]) => {
      header.classList.toggle('scrolled', !entry.isIntersecting);
    }).observe(sentinel);
  }

  const navLinks = [...document.querySelectorAll('header nav a[href^="#"]')];
  const sections = navLinks.map(a => ({ a, el: document.getElementById(a.getAttribute('href').slice(1)) })).filter(x => x.el);
  if (sections.length && 'IntersectionObserver' in globalThis) {
    const active = new Set();
    const spy = new IntersectionObserver(entries => {
      for (const e of entries) {
        if (e.isIntersecting) active.add(e.target);
        else active.delete(e.target);
      }
      let current = null;
      for (const s of sections) {
        if (active.has(s.el)) { current = s.a; break; }
      }
      for (const s of sections) {
        if (s.a === current) s.a.setAttribute('aria-current', 'true');
        else s.a.removeAttribute('aria-current');
      }
    }, { rootMargin: '-22% 0px -65% 0px' });
    for (const s of sections) spy.observe(s.el);
  }
}

// ---- 3. Tactile sliding pill thumb for every .segments control
const trackedSegments = new Set();
const thumbRO = new ResizeObserver(entries => {
  for (const entry of entries) syncThumb(entry.target, true);
});

function initThumb(seg) {
  if (!seg || seg.querySelector('.seg-thumb')) return;
  const thumb = document.createElement('span');
  thumb.className = 'seg-thumb';
  thumb.setAttribute('aria-hidden', 'true');
  seg.prepend(thumb);
  seg.classList.add('has-thumb');
  trackedSegments.add(seg);
  thumbRO.observe(seg);
  syncThumb(seg, true);
}

function syncThumb(seg, snap = false) {
  const thumb = seg?.querySelector('.seg-thumb');
  if (!thumb) return;
  const active = seg.querySelector('[aria-selected="true"], [aria-pressed="true"], :has(> input:checked)');
  if (!active || !active.offsetWidth) {
    thumb.style.opacity = '0';
    return;
  }
  const instant = snap || reducedMotion.matches;
  if (instant) thumb.classList.add('no-anim');
  thumb.style.opacity = '1';
  thumb.style.width = `${active.offsetWidth}px`;
  thumb.style.height = `${active.offsetHeight}px`;
  thumb.style.transform = `translate3d(${active.offsetLeft}px, ${active.offsetTop}px, 0)`;
  if (instant) requestAnimationFrame(() => thumb.classList.remove('no-anim'));
}

document.fonts?.ready.then(() => {
  for (const seg of trackedSegments) syncThumb(seg, true);
});

// ---- 4. Tabs helper (ARIA roving tabindex + sliding pill thumb)
function tabs(list, onShow = () => {}, first = 0) {
  const buttons = [...list.querySelectorAll(':scope > button[role="tab"]')];
  let initialized = false;
  const show = button => {
    for (const b of buttons) {
      const panel = document.getElementById(b.getAttribute('aria-controls'));
      b.setAttribute('aria-selected', String(b === button));
      b.tabIndex = b === button ? 0 : -1;
      onShow(panel, b === button);
    }
    syncThumb(list, !initialized);
    initialized = true;
    const activePanel = document.getElementById(button.getAttribute('aria-controls'));
    if (activePanel) {
      for (const nested of activePanel.querySelectorAll('.segments')) syncThumb(nested, true);
    }
  };
  for (const [i, b] of buttons.entries()) {
    const panel = document.getElementById(b.getAttribute('aria-controls'));
    panel.setAttribute('role', 'tabpanel');
    panel.setAttribute('aria-labelledby', b.id);
    b.addEventListener('click', () => show(b));
    b.addEventListener('keydown', e => {
      const to = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: -1 }[e.key];
      if (to === undefined) return;
      e.preventDefault();
      const next = buttons.at(to % buttons.length);
      show(next);
      next.focus();
    });
  }
  list.hidden = false;
  initThumb(list);
  show(buttons[first] ?? buttons[0]);
  return { select: idx => show(buttons[idx] ?? buttons[0]) };
}

// ---- 5. Platform auto-detection (Linux = 0, Windows = 1). Other systems get
// the generic button and the Linux tab: Heaps has no package for them.
function detectPlatform() {
  const ua = navigator.userAgent || '';
  const uad = navigator.userAgentData?.platform || '';
  const isWin = /Windows/i.test(uad || ua);
  if (isWin) return { index: 1, key: 'windows', label: 'Selected for Windows', cta: 'Download for Windows (Preview)' };
  if (/Linux|X11/i.test(uad || ua) && !/Android/i.test(ua)) return { index: 0, key: 'linux', label: 'Selected for Linux', cta: 'Download for Linux' };
  return { index: 0, key: 'linux', label: '', cta: 'Download Heaps' };
}

const detected = detectPlatform();
const heroCtaLabel = document.getElementById('hero-download-label');
if (heroCtaLabel) heroCtaLabel.textContent = detected.cta;

const detectedNote = document.getElementById('detected-os');
if (detected.label && detectedNote) {
  detectedNote.textContent = detected.label;
  detectedNote.hidden = false;
}

tabs(document.getElementById('linux-formats'), (panel, on) => { panel.hidden = !on; }, 0);
tabs(document.getElementById('windows-formats'), (panel, on) => { panel.hidden = !on; }, 0);
const sysIds = ['os-linux', 'os-windows'];
const sysKeyToIndex = { linux: 0, windows: 1 };
const sysTabs = tabs(document.getElementById('systems'), (panel, on) => {
  panel.hidden = !on;
  if (on && detectedNote && detected.label) {
    detectedNote.hidden = sysIds.indexOf(panel.id) !== detected.index;
  }
}, detected.index);

// Hero & footer platform quick links jump to #download and select that OS tab.
for (const link of document.querySelectorAll('[data-pick-os]')) {
  link.addEventListener('click', () => {
    const idx = sysKeyToIndex[link.dataset.pickOs];
    if (idx !== undefined) sysTabs.select(idx);
  });
}

// Tour views gallery (zero-CLS cross-fade + inert inactive panels).
tabs(document.getElementById('tabs'), (panel, on) => {
  panel.classList.toggle('shown', on);
  panel.toggleAttribute('inert', !on);
  panel.setAttribute('aria-hidden', String(!on));
  if (on) document.getElementById('note').textContent = panel.dataset.note;
});

// Multi-OS "How it works" tabs.
tabs(document.getElementById('how-tabs'), (panel, on) => {
  panel.hidden = !on;
  if (on) {
    for (const r of panel.querySelectorAll('.reveal')) r.classList.add('in');
  }
}, detected.index);

initThumb(document.getElementById('theme-switch'));

// ---- 6. Hydrate version.json download links and checksum commands
fetch('version.json').then(r => r.ok ? r.json() : null).then(json => {
  const v = json?.version;
  if (typeof v !== 'string' || !/^\d+(\.\d+)*$/.test(v)) return;
  document.getElementById('version').textContent = `v${v}`;
  for (const a of document.querySelectorAll('[data-file]')) {
    a.href = `https://github.com/DanZne/heaps/releases/download/v${v}/${a.dataset.file.replaceAll('{v}', v)}`;
  }
  for (const code of document.querySelectorAll('code[data-template]')) {
    code.textContent = code.dataset.template.replaceAll('{v}', v);
  }
}).catch(() => {});

// ---- 7. Interactive Demo & Workbench Scenario Bridge (#board <-> scene.js)
{
  const board = document.getElementById('board');
  const routes = document.getElementById('routes');
  const note = document.getElementById('note');
  const lanes = [...board.querySelectorAll('.lane')];
  const apps = [...board.querySelectorAll('.app')];
  const laneName = lane => lane.querySelector('h3').firstChild.textContent.trim();
  const appName = app => app.title;
  const laneOf = app => app.closest('.lane');
  const isOn = lane => lane.classList.contains('on');
  const isDirect = lane => lane.dataset.id === 'direct';
  let picked;

  const list = names => names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`;

  function syncLane(lane) {
    if (isDirect(lane)) return;
    const on = isOn(lane);
    const running = [...lane.querySelectorAll('.app:not(.stopped)')].map(appName);
    if (on || running.length === 0) delete lane.dataset.released;
    const released = lane.dataset.released === 'true';
    const blocked = !on && running.length > 0 && !released;

    lane.classList.toggle('blocked', blocked);
    lane.classList.toggle('released', released);
    lane.querySelector('.switch')?.setAttribute('aria-checked', String(on));
    lane.querySelector('.state').textContent = on ? 'Connected' : blocked ? 'Blocked' : released ? 'Direct' : 'Disconnected';

    const relBtn = lane.querySelector('.release');
    if (relBtn) {
      relBtn.hidden = !blocked;
      if (blocked) relBtn.setAttribute('aria-label', `Connect directly: ${list(running)} on ${laneName(lane)}`);
    }

    const id = globalThis.CSS?.escape ? CSS.escape(lane.dataset.id) : lane.dataset.id.replace(/["\\]/g, '\\$&');
    const railMark = document.querySelector(`.rail [data-for="${id}"] .mark`);
    if (railMark) {
      railMark.classList.toggle('on', on);
      railMark.classList.toggle('blocked', blocked);
    }
    const vpns = lanes.filter(l => !isDirect(l));
    document.getElementById('count').textContent = `${vpns.filter(isOn).length} of ${vpns.length} connected`;
  }

  function pick(app) {
    picked = app;
    apps.forEach(a => a.setAttribute('aria-pressed', String(a === app)));
    document.getElementById('picked-name').textContent = appName(app);
    document.getElementById('picked-icon').src = app.querySelector('img').src;
    document.getElementById(`route-${laneOf(app).dataset.id}`).checked = true;
    syncThumb(routes, false);
  }

  function animateFLIP(items, beforeRects) {
    if (reducedMotion.matches) return;
    for (const el of items) {
      const first = beforeRects.get(el);
      if (!first) continue;
      const last = el.getBoundingClientRect();
      const dx = first.left - last.left;
      const dy = first.top - last.top;
      if (Math.hypot(dx, dy) < 1) continue;
      el.style.transition = 'none';
      el.style.transform = `translate3d(${dx}px, ${dy}px, 0)`;
      el.offsetWidth;
      el.style.transition = 'transform 190ms cubic-bezier(.22,1,.36,1)';
      el.style.transform = 'translate3d(0,0,0)';
      const clear = () => { el.style.transition = ''; el.style.transform = ''; };
      const fallback = setTimeout(clear, 230);
      el.addEventListener('transitionend', () => { clearTimeout(fallback); clear(); }, { once: true });
    }
  }

  function move(app, lane) {
    const fromLane = laneOf(app);
    if (fromLane === lane) return;
    const before = new Map();
    const animated = [...fromLane.querySelectorAll('.track li'), ...lane.querySelectorAll('.track li')];
    for (const el of animated) before.set(el, el.getBoundingClientRect());

    const track = lane.querySelector('.track');
    track.insertBefore(app.parentElement, track.querySelector('.site'));
    app.classList.toggle('stopped', !isOn(lane) && !isDirect(lane));
    syncLane(fromLane);
    syncLane(lane);
    animateFLIP(animated, before);
    pick(app);

    const name = appName(app), vpn = laneName(lane);
    note.textContent =
      isDirect(lane) ? `${name} now connects directly, like everything else.`
      : !isOn(lane) ? `${name} is on ${vpn}, which is off. Switch it on before you start ${name}.`
      : lane.dataset.id === 'office' ? `${name} reaches your company’s networks through ${vpn}, and everything else directly.`
      : `${name} now goes through ${vpn}. In Heaps, a running app restarts to move, and you are asked first.`;
  }

  function toggle(lane) {
    const on = lane.classList.toggle('on');
    if (on) delete lane.dataset.released;
    syncLane(lane);
    const running = [...lane.querySelectorAll('.app:not(.stopped)')].map(appName);
    const vpn = laneName(lane);
    note.textContent = on ? `${vpn} is connected.`
      : running.length ? `${vpn} is off. ${list(running)} ${running.length === 1 ? 'is' : 'are'} blocked by the kill switch until it reconnects, or choose Connect directly.`
      : `${vpn} is off.`;
  }

  function releaseBlock(lane) {
    const running = [...lane.querySelectorAll('.app:not(.stopped)')].map(appName);
    if (!running.length) return;
    lane.dataset.released = 'true';
    syncLane(lane);
    lane.querySelector('.switch')?.focus();
    const vpn = laneName(lane);
    note.textContent = `${list(running)} now ${running.length === 1 ? 'connects' : 'connect'} directly. ${vpn} stays off; switch it on to protect ${running.length === 1 ? 'it' : 'them'} again.`;
  }

  // Hero workbench scenarios drive #board silently (no scroll/focus jump).
  board.addEventListener('heaps:scenario', e => {
    const mode = e.detail;
    const work = board.querySelector('.lane[data-id="work"]');
    const personal = board.querySelector('.lane[data-id="personal"]');
    const office = board.querySelector('.lane[data-id="office"]');
    if (!work || !personal || !office) return;
    personal.classList.add('on');
    delete personal.dataset.released;
    office.classList.remove('on');
    delete office.dataset.released;
    if (mode === 'normal') {
      work.classList.add('on');
      delete work.dataset.released;
    } else if (mode === 'drop') {
      work.classList.remove('on');
      delete work.dataset.released;
    } else if (mode === 'release') {
      work.classList.remove('on');
      work.dataset.released = 'true';
    }
    for (const l of [work, personal, office]) syncLane(l);
  });

  // Hero scenario segmented buttons
  const scenBar = document.getElementById('scene-bar');
  const scenGroup = document.getElementById('scene-scenario');
  if (scenBar && scenGroup) {
    scenBar.hidden = false;
    initThumb(scenGroup);
    for (const b of scenGroup.querySelectorAll('button[data-scenario]')) {
      b.addEventListener('click', () => {
        board.dispatchEvent(new CustomEvent('heaps:scenario', { detail: b.dataset.scenario }));
      });
    }
    board.addEventListener('heaps:sync-scenario', e => {
      const active = e.detail;
      for (const b of scenGroup.querySelectorAll('button[data-scenario]')) {
        b.setAttribute('aria-pressed', String(b.dataset.scenario === active));
      }
      syncThumb(scenGroup, false);
    });
  }

  for (const lane of lanes) {
    const label = document.createElement('label');
    const radio = document.createElement('input');
    Object.assign(radio, { type: 'radio', name: 'route', value: lane.dataset.id, id: `route-${lane.dataset.id}` });
    label.append(radio, laneName(lane));
    routes.append(label);
    radio.addEventListener('change', () => move(picked, lane));
    lane.querySelector('.switch')?.addEventListener('click', () => toggle(lane));
    lane.querySelector('.release')?.addEventListener('click', () => releaseBlock(lane));
    syncLane(lane);
  }

  // Dragging is for mouse only so touch scrolling stays natural.
  for (const app of apps) {
    app.addEventListener('click', () => pick(app));
    app.addEventListener('pointerdown', down => {
      if (down.pointerType !== 'mouse' || down.button) return;
      const moves = new AbortController();
      let over, rects, frame = 0, dx = 0, dy = 0;
      const measure = () => {
        rects = lanes.map(lane => {
          const { left, right, top, bottom } = lane.getBoundingClientRect();
          return { lane, left, right, top, bottom };
        });
      };
      const mark = lane => {
        if (lane === over) return;
        over?.classList.remove('over');
        lane?.classList.add('over');
        over = lane;
      };
      const on = (type, fn, opts) => addEventListener(type, fn, { ...opts, signal: moves.signal });
      const end = () => {
        moves.abort();
        if (frame) { cancelAnimationFrame(frame); frame = 0; }
        if (app.hasPointerCapture?.(down.pointerId)) app.releasePointerCapture(down.pointerId);
        mark();
        app.classList.remove('drag');
        app.style.transform = '';
      };
      on('scroll', () => { rects = null; }, { passive: true });
      on('pointermove', e => {
        if (e.pointerId !== down.pointerId) return;
        if (e.buttons !== undefined && !(e.buttons & 1)) { end(); return; }
        const x = e.clientX - down.clientX, y = e.clientY - down.clientY;
        if (!app.classList.contains('drag')) {
          if (Math.hypot(x, y) < 6) return;
          pick(app);
          app.classList.add('drag');
          measure();
          try { app.setPointerCapture(down.pointerId); } catch {}
        }
        dx = x; dy = y;
        if (!frame) frame = requestAnimationFrame(() => {
          frame = 0;
          app.style.transform = `translate3d(${dx}px,${dy}px,0)`;
        });
        if (!rects) measure();
        mark(rects.find(r =>
          e.clientX >= r.left && e.clientX < r.right &&
          e.clientY >= r.top && e.clientY < r.bottom
        )?.lane);
      });
      on('pointerup', e => {
        if (e.pointerId !== down.pointerId) return;
        const to = over;
        end();
        if (to) move(app, to);
      });
      on('pointercancel', end);
      on('blur', end);
      on('keydown', e => { if (e.key === 'Escape') { if (app.classList.contains('drag')) e.preventDefault(); end(); } });
      app.addEventListener('lostpointercapture', end, { signal: moves.signal });
    });
  }

  document.getElementById('mover').hidden = false;
  initThumb(routes);
  pick(apps[0]);
}

// ---- 8. Interactive Bento Micro-Demos (Kill Switch visualizer + Windscribe switcher)
{
  const ks = document.getElementById('ks-widget');
  const ksTabs = document.getElementById('ks-tabs');
  const ksStatus = document.getElementById('ks-status');
  const ksCopy = {
    connected: 'Traffic routed through tunnel · nftables on Linux, WFP on Windows',
    blocked: 'VPN dropped · firewall blocks outbound packets & flushes active flows',
    direct: 'Released via Connect directly · traffic connects directly until VPN resumes',
  };
  if (ks && ksTabs && ksStatus) {
    ksTabs.hidden = false;
    initThumb(ksTabs);
    for (const b of ksTabs.querySelectorAll('button[data-ks]')) {
      b.addEventListener('click', () => {
        const mode = b.dataset.ks;
        ks.dataset.state = mode;
        ksStatus.textContent = ksCopy[mode];
        for (const x of ksTabs.querySelectorAll('button[data-ks]')) {
          x.setAttribute('aria-pressed', String(x === b));
        }
        syncThumb(ksTabs, false);
      });
    }
  }

  const ws = document.getElementById('ws-widget');
  const wsList = document.getElementById('ws-list');
  const wsStatus = document.getElementById('ws-status');
  const wsInd = wsList?.querySelector('.ws-indicator');
  if (ws && wsList && wsStatus && wsInd) {
    const rows = [...wsList.querySelectorAll('.ws-row')];
    let switchTimer = 0;
    const syncIndicator = (row, snap = false) => {
      if (!row) return;
      const instant = snap || reducedMotion.matches;
      if (instant) wsInd.classList.add('no-anim');
      wsInd.style.height = `${row.offsetHeight}px`;
      wsInd.style.transform = `translate3d(0, ${row.offsetTop}px, 0)`;
      if (instant) requestAnimationFrame(() => wsInd.classList.remove('no-anim'));
    };
    new ResizeObserver(() => syncIndicator(wsList.querySelector('[aria-pressed="true"]'), true)).observe(wsList);
    syncIndicator(rows[0], true);

    for (const row of rows) {
      row.addEventListener('click', () => {
        if (row.getAttribute('aria-pressed') === 'true' && ws.dataset.state === 'connected') return;
        clearTimeout(switchTimer);
        for (const r of rows) {
          r.setAttribute('aria-pressed', String(r === row));
          const m = r.querySelector('.mark');
          m.classList.remove('on', 'blocked');
          if (r === row) m.classList.add(reducedMotion.matches ? 'on' : 'blocked');
        }
        syncIndicator(row, false);
        const city = row.dataset.city;
        const ms = row.dataset.ms;
        if (reducedMotion.matches) {
          ws.dataset.state = 'connected';
          wsStatus.textContent = `Connected via ${city} · ${ms} ms · 0 packets leaked`;
          return;
        }
        ws.dataset.state = 'holding';
        wsStatus.textContent = `Holding traffic while switching to ${city}…`;
        switchTimer = setTimeout(() => {
          ws.dataset.state = 'connected';
          const m = row.querySelector('.mark');
          m.classList.remove('blocked');
          m.classList.add('on');
          wsStatus.textContent = `Connected via ${city} · ${ms} ms · 0 packets leaked`;
        }, 420);
      });
    }
    addEventListener('pagehide', () => clearTimeout(switchTimer));
  }
}

// ---- 9. Copy button with tactile SVG copy-to-check morph
for (const box of document.querySelectorAll('.command')) {
  const button = document.createElement('button');
  button.type = 'button';
  button.innerHTML =
    '<span class="copy-icons" aria-hidden="true">' +
      '<svg class="line-icon icon-copy"><use href="#i-copy"/></svg>' +
      '<svg class="line-icon icon-check"><use href="#i-check"/></svg>' +
    '</span><span class="copy-label">Copy</span>';
  const label = button.querySelector('.copy-label');
  let timer;
  button.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(box.querySelector('code').textContent);
      label.textContent = 'Copied';
      button.classList.add('is-copied');
    } catch {
      getSelection()?.selectAllChildren(box.querySelector('code'));
      label.textContent = 'Selected';
    }
    clearTimeout(timer);
    timer = setTimeout(() => {
      label.textContent = 'Copy';
      button.classList.remove('is-copied');
    }, 1800);
  });
  box.append(button);
}

// ---- 10. Smooth WAAPI <details> accordion animation (native fallback without JS/reduced motion)
if (!reducedMotion.matches && typeof Element.prototype.animate === 'function') {
  for (const det of document.querySelectorAll('.faq details')) {
    const sum = det.querySelector('summary');
    let anim = null;
    sum?.addEventListener('click', e => {
      e.preventDefault();
      if (anim) anim.cancel();
      const closing = det.open;
      const startH = det.offsetHeight;
      if (!closing) det.open = true;
      const endH = closing ? sum.offsetHeight : det.scrollHeight;
      det.style.overflow = 'hidden';
      anim = det.animate({ height: [`${startH}px`, `${endH}px`] }, {
        duration: 210,
        easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
      });
      anim.onfinish = () => {
        if (closing) det.open = false;
        det.style.overflow = '';
        anim = null;
      };
      anim.oncancel = () => {
        det.style.overflow = '';
        anim = null;
      };
    });
  }
}

// ---- 11. Staggered once-only scroll reveals (strictly below the fold)
if (!reducedMotion.matches && 'IntersectionObserver' in globalThis) {
  const targets = document.querySelectorAll('.bento-card, .how, .matrix-wrap, .download-hub, .faq');
  const ro = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting && entry.boundingClientRect.top >= innerHeight) continue;
      entry.target.classList.add('in');
      ro.unobserve(entry.target);
    }
  }, { threshold: 0.08 });
  let stagger = 0;
  for (const el of targets) {
    if (el.getBoundingClientRect().top > innerHeight * 0.96) {
      el.classList.add('reveal');
      el.style.setProperty('--reveal-i', String(Math.min(stagger++, 4)));
      ro.observe(el);
    }
  }
}
