// Wide interactive SVG routing workbench at the top of the page.
// Reads VPNs, apps, sites, and kill-switch release state from #board (the single
// source of truth), renders cubic Bezier lanes over a subtle dot grid, animates
// 60 FPS packets with subtle trailing dots and kill-switch impact ripples, and
// syncs bidirectionally with the scenario bar and demo window.

const figure = document.getElementById('scene');
const canvas = figure.querySelector('.scene-canvas');
const svg = canvas.querySelector('svg');
const labels = canvas.querySelector('.scene-labels');
const caption = document.getElementById('scene-caption');
const statusEl = document.getElementById('scene-status');
const board = document.getElementById('board');
const still = matchMedia('(prefers-reduced-motion: reduce)');
const NS = 'http://www.w3.org/2000/svg';
const PACKET = { every: 0.88, speed: 122 };

const el = (name, attrs = {}, parent = svg) => {
  const node = document.createElementNS(NS, name);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
  parent.append(node);
  return node;
};
const html = (tag, cls, text) => {
  const node = document.createElement(tag);
  node.className = cls;
  if (text) node.textContent = text;
  labels.append(node);
  return node;
};
const place = (node, x, y) => { node.style.left = `${x}px`; node.style.top = `${y}px`; };

const readBoard = () => [...board.querySelectorAll('.lane')].map(lane => ({
  id: lane.dataset.id,
  name: lane.querySelector('h3').firstChild.textContent.trim(),
  kind: lane.querySelector('h3 small')?.textContent ?? '',
  direct: lane.dataset.id === 'direct',
  on: lane.classList.contains('on'),
  released: lane.dataset.released === 'true',
  apps: [...lane.querySelectorAll('.app')].map(app => ({
    name: app.title || app.querySelector('img')?.alt || 'App',
    src: app.querySelector('img').src,
    running: !app.classList.contains('stopped'),
  })),
  sites: [...lane.querySelectorAll('.site')].map(site => site.textContent.trim()),
}));

const toggle = id => board.querySelector(`.lane[data-id="${CSS.escape(id)}"] .switch`)?.click();

// ---- Bidirectional highlight between #scene and #board
let activeLane = null;
function setActiveLane(id) {
  activeLane = id || null;
  for (const node of svg.querySelectorAll('[data-lane]')) {
    node.classList.toggle('is-dim', !!activeLane && node.getAttribute('data-lane') !== activeLane);
  }
  for (const tag of labels.querySelectorAll('[data-lane]')) {
    tag.classList.toggle('is-dim', !!activeLane && tag.dataset.lane !== activeLane);
  }
  for (const lane of board.querySelectorAll('.lane')) {
    lane.classList.toggle('is-dim', !!activeLane && lane.dataset.id !== activeLane);
  }
}

board.addEventListener('pointerover', e => {
  const lane = e.target.closest('.lane');
  if (lane) setActiveLane(lane.dataset.id);
});
board.addEventListener('pointerleave', () => setActiveLane(null));
board.addEventListener('focusin', e => {
  const lane = e.target.closest('.lane');
  if (lane) setActiveLane(lane.dataset.id);
});
board.addEventListener('focusout', e => {
  if (!board.contains(e.relatedTarget)) setActiveLane(null);
});

// ---- Drawing state
let routes = [];  // { path, length, kind, lane, since, stopX, stopY }
let packets = []; // { route, at, group, head, t1, t2 }
let shown = '';
let prevStates = new Map();
let tipNode = null;
let canvasW = 0;

function showTip(text, x, y) {
  if (!tipNode) return;
  tipNode.textContent = text;
  tipNode.hidden = false;
  const below = y < 34;
  tipNode.classList.toggle('below', below);
  const half = tipNode.offsetWidth / 2;
  const clampedX = Math.max(half + 8, Math.min(canvasW - half - 8, x));
  place(tipNode, clampedX, below ? y + 44 : y);
}
function hideTip() {
  if (tipNode) tipNode.hidden = true;
}

function syncReadouts(lanes) {
  const vpns = lanes.filter(l => !l.direct);
  const activeCount = vpns.filter(l => l.on).length;
  const blockedApps = [];
  const releasedApps = [];
  for (const l of vpns) {
    if (l.on) continue;
    const running = l.apps.filter(a => a.running).map(a => a.name);
    if (!running.length) continue;
    if (l.released) releasedApps.push(...running);
    else blockedApps.push(...running);
  }

  if (statusEl) {
    statusEl.classList.toggle('is-blocked', blockedApps.length > 0);
    if (blockedApps.length) {
      statusEl.textContent = `Kill switch holding ${blockedApps.join(' & ')} · 0 leaks`;
    } else if (releasedApps.length) {
      statusEl.textContent = `${releasedApps.join(' & ')} direct · ${activeCount} of ${vpns.length} VPNs active`;
    } else {
      statusEl.textContent = `${activeCount} of ${vpns.length} VPNs active · 0 leaks`;
    }
  }

  if (caption) {
    if (blockedApps.length) {
      caption.textContent = `Kill switch active: ${blockedApps.join(' and ')} are held at the barrier until their VPN reconnects or you release the block.`;
    } else if (releasedApps.length) {
      caption.textContent = `${releasedApps.join(' and ')} are connecting directly while their VPN stays off. Click the VPN pill to protect them again.`;
    } else {
      caption.textContent = 'Each line is a VPN with its assigned apps and sites. Click any VPN pill or try a scenario above to watch the kill switch work.';
    }
  }

  // Reverse-sync scenario segmented toggle when state matches a preset.
  const work = vpns.find(l => l.id === 'work');
  const personal = vpns.find(l => l.id === 'personal');
  const office = vpns.find(l => l.id === 'office');
  let preset = '';
  if (work && personal && office && personal.on && !office.on) {
    if (work.on) preset = 'normal';
    else if (!work.released) preset = 'drop';
    else preset = 'release';
  }
  board.dispatchEvent(new CustomEvent('heaps:sync-scenario', { detail: preset }));
}

function build() {
  const lanes = readBoard();
  const cs = getComputedStyle(canvas);
  const width = Math.round(canvas.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight));
  const now = JSON.stringify(lanes) + width + (innerHeight <= 820 ? 'S' : innerHeight <= 940 ? 'M' : 'L');
  if (now === shown || width < 120) return;
  shown = now;
  canvasW = width;

  const fadingNodes = [];
  const flippedLanes = new Set();
  for (const l of lanes) {
    const key = `${l.on}:${l.released}`;
    if (prevStates.has(l.id) && prevStates.get(l.id) !== key) flippedLanes.add(l.id);
    prevStates.set(l.id, key);
  }
  if (!still.matches && flippedLanes.size) {
    for (const p of packets) {
      if (flippedLanes.has(p.route.lane)) fadingNodes.push(p.group.cloneNode(true));
    }
  }

  const focused = labels.contains(document.activeElement) ? document.activeElement.dataset.id : null;
  svg.replaceChildren();
  labels.replaceChildren();
  routes = []; packets = [];

  const compact = width < 420;
  const narrow = width < 560;
  const icon = compact ? 24 : narrow ? 30 : 40;
  const gap = compact ? 6 : narrow ? 8 : 12;
  const pad = compact ? 8 : 14;
  const rowH = narrow ? 58 : (innerHeight <= 820 ? 64 : innerHeight <= 940 ? 74 : 84);
  const height = rowH * lanes.length + 34;
  const most = Math.max(...lanes.map(l => l.apps.length), 1);
  const minCardW = compact ? 98 : 114;
  const iconsW = most * icon + (most - 1) * gap;
  const card = { x: 1, y: 1, w: Math.max(minCardW, pad * 2 + iconsW), h: height - 2 };
  const appStartX = card.x + Math.round((card.w - iconsW) / 2);
  const net = { r: narrow ? 22 : 30 };
  net.x = width - net.r - 2; net.y = height / 2 - 8;
  const free = net.x - net.r - card.x - card.w;
  const gateX = card.x + card.w + free * 0.34;
  const siteX = card.x + card.w + free * 0.64;
  const join = net.x - net.r - free * 0.19;

  svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
  svg.setAttribute('height', height);
  labels.style.height = `${height}px`;

  // Subtle architectural blueprint dot-grid backdrop
  const defs = el('defs');
  const pat = el('pattern', { id: 'dot-grid', width: 20, height: 20, patternUnits: 'userSpaceOnUse' }, defs);
  el('circle', { class: 'dot-grid-dot', cx: 2, cy: 2, r: 1 }, pat);
  el('rect', { x: 0, y: 0, width, height, fill: 'url(#dot-grid)' });

  // Computer container
  el('rect', { class: 'computer', x: card.x, y: card.y, width: card.w, height: card.h, rx: 16 });
  const lines = el('g', { class: 'lines' });
  const ripples = el('g', { class: 'ripples' });
  const tiles = el('g', { class: 'tiles' });
  const dots = el('g', { class: 'packets' });

  if (fadingNodes.length) {
    const fadeG = el('g', { class: 'fade-wrap' }, svg);
    for (const n of fadingNodes) fadeG.append(n);
    requestAnimationFrame(() => fadeG.classList.add('fading'));
    setTimeout(() => fadeG.remove(), 220);
  }

  tipNode = html('span', 'scene-tip');
  tipNode.setAttribute('role', 'tooltip');
  tipNode.hidden = true;

  const enteringNodes = [];

  lanes.forEach((lane, i) => {
    const y = 14 + rowH * (i + 0.5);
    const hasRunning = lane.apps.some(a => a.running);
    const blocked = !lane.direct && !lane.on && hasRunning && !lane.released;
    const live = lane.on || lane.direct || lane.released;
    const state = lane.direct ? 'direct' : lane.on ? 'on' : blocked ? 'off blocked' : 'off';

    const k = net.x - net.r - join;
    const tail = `H${join} C${join + k * 0.6} ${y} ${join + k * 0.4} ${net.y} ${net.x - net.r} ${net.y}`;
    const lineClass = lane.direct || lane.released ? 'direct' : lane.on ? 'on' : 'off';
    el('path', { class: `line ${lineClass}`, 'data-lane': lane.id, d: `M${card.x + card.w} ${y} ${tail}` }, lines);

    let half = 0;
    if (lane.direct) {
      const sp = html('span', 'scene-tag direct', lane.name);
      sp.dataset.lane = lane.id;
      place(sp, gateX, y);
    } else {
      const b = html('button', `scene-tag vpn ${state}`);
      b.type = 'button';
      b.dataset.id = lane.id;
      b.dataset.lane = lane.id;
      b.setAttribute('aria-pressed', String(lane.on));
      b.title = `Switch ${lane.name} ${lane.on ? 'off' : 'on'}`;
      const mark = document.createElement('i');
      mark.className = `mark${lane.on ? ' on' : blocked ? ' blocked' : ''}`;
      const name = document.createElement('b');
      name.textContent = lane.name;
      b.append(mark, name);
      if (!narrow) {
        const kind = document.createElement('small');
        kind.textContent = lane.kind;
        b.append(kind);
      }
      b.addEventListener('click', () => toggle(lane.id));
      b.addEventListener('pointerenter', () => setActiveLane(lane.id));
      b.addEventListener('pointerleave', () => setActiveLane(null));
      b.addEventListener('focus', () => setActiveLane(lane.id));
      b.addEventListener('blur', () => setActiveLane(null));
      place(b, gateX, y);
      half = b.offsetWidth / 2;
      if (lane.id === focused) queueMicrotask(() => b.focus());
    }

    if (!narrow) lane.sites.forEach((site, s) => {
      const sp = html('span', `scene-tag site${lane.on || lane.direct ? '' : ' blocked'}`, site);
      sp.dataset.lane = lane.id;
      place(sp, siteX + s * 78, y);
    });

    lane.apps.forEach((app, a) => {
      const x = appStartX + a * (icon + gap);
      const statusText = !app.running ? 'stopped' : lane.direct ? 'direct' : lane.on ? lane.name : lane.released ? 'direct (released)' : 'blocked by kill switch';
      const g = el('g', {
        class: `app-node${app.running ? '' : ' stopped'}`,
        'data-lane': lane.id,
        tabindex: '0',
        role: 'img',
        'aria-label': `${app.name}: ${statusText}`,
      }, tiles);
      el('rect', { class: 'tile', x, y: y - icon / 2, width: icon, height: icon, rx: 9 }, g);
      el('image', { href: app.src, x: x + 4, y: y - icon / 2 + 4, width: icon - 8, height: icon - 8 }, g);

      const tipX = x + icon / 2;
      const tipY = y - icon / 2 - 8;
      g.addEventListener('pointerenter', () => { setActiveLane(lane.id); showTip(`${app.name} · ${statusText}`, tipX, tipY); });
      g.addEventListener('pointerleave', () => { setActiveLane(null); hideTip(); });
      g.addEventListener('focus', () => { setActiveLane(lane.id); showTip(`${app.name} · ${statusText}`, tipX, tipY); });
      g.addEventListener('blur', () => { setActiveLane(null); hideTip(); });

      if (!app.running) return;
      const from = `M${x + icon} ${y}`;
      let d, kind, stopX = 0, stopY = 0;
      if (live) {
        d = `${from} ${tail}`;
        kind = lane.direct || lane.released ? 'direct' : 'vpn';
      } else {
        const stop = Math.max(card.x + card.w + 18, gateX - half - 18);
        d = `${from} H${stop}`;
        kind = 'blocked';
        stopX = stop + 6;
        stopY = y;
        const bar = el('path', {
          class: `line stop${flippedLanes.has(lane.id) && !still.matches ? ' entering' : ''}`,
          'data-lane': lane.id,
          d: `M${stopX} ${y - 12} V${y + 12}`,
        }, lines);
        if (bar.classList.contains('entering')) enteringNodes.push(bar);
      }
      const path = el('path', { d, class: 'route' }, lines);
      routes.push({ path, length: path.getTotalLength(), kind, lane: lane.id, since: -a * 0.3 - i * 0.2, stopX, stopY });
    });
  });

  // Internet globe
  const globe = el('g', { class: 'globe', transform: `translate(${net.x} ${net.y})` });
  el('circle', { r: net.r }, globe);
  el('ellipse', { rx: net.r * 0.42, ry: net.r }, globe);
  el('path', { d: `M${-net.r} 0H${net.r}` }, globe);
  place(html('span', 'scene-tag quiet', 'Internet'), Math.min(width - 28, net.x - (narrow ? 2 : 8)), net.y + net.r + (narrow ? 19 : 16));
  place(html('span', 'scene-tag quiet', 'This computer'), card.x + card.w / 2, height - 15);

  for (const route of routes) {
    const enter = flippedLanes.has(route.lane) && !still.matches;
    for (let at = 0.06; at < 1; at += (PACKET.every * PACKET.speed) / route.length) {
      const grp = addPacket(route, at, dots, enter);
      if (enter) enteringNodes.push(grp);
    }
  }
  if (enteringNodes.length) {
    requestAnimationFrame(() => {
      for (const n of enteringNodes) n.classList.remove('entering');
    });
  }
  syncReadouts(lanes);
  if (activeLane) setActiveLane(activeLane);
  move(0);
}

function spawnImpact(x, y, laneId) {
  if (still.matches || !visible) return;
  const ripples = svg.querySelector('.ripples');
  if (!ripples || ripples.childElementCount >= 6) return;
  const ring = el('circle', { class: 'impact', cx: x, cy: y, r: 4, 'data-lane': laneId }, ripples);
  if (activeLane && laneId !== activeLane) ring.classList.add('is-dim');
  ring.addEventListener('animationend', () => ring.remove(), { once: true });
}

function addPacket(route, at, parent = svg.querySelector('.packets'), entering = false) {
  const group = el('g', {
    class: `packet-item${entering ? ' entering' : ''}`,
    'data-lane': route.lane,
  }, parent);
  if (activeLane && route.lane !== activeLane) group.classList.add('is-dim');
  const hasTail = !still.matches && route.kind !== 'blocked' && route.length > 180;
  const t2 = hasTail ? el('circle', { r: 2.2, opacity: '0.16', class: `packet ${route.kind}` }, group) : null;
  const t1 = hasTail ? el('circle', { r: 3.1, opacity: '0.38', class: `packet ${route.kind}` }, group) : null;
  const head = el('circle', { r: 4, class: `packet ${route.kind}` }, group);
  packets.push({ route, at, group, head, t1, t2 });
  return group;
}

function placeDot(dot, route, frac) {
  if (!dot) return;
  const pt = route.path.getPointAtLength(Math.max(0, frac) * route.length);
  dot.setAttribute('cx', pt.x.toFixed(1));
  dot.setAttribute('cy', pt.y.toFixed(1));
}

function move(dt) {
  for (const route of routes) {
    route.since += dt;
    if (dt && route.since >= PACKET.every) { route.since -= PACKET.every; addPacket(route, 0); }
  }
  packets = packets.filter(p => {
    p.at += (dt * PACKET.speed) / p.route.length;
    if (p.at >= 1) {
      if (p.route.kind === 'blocked' && dt > 0) spawnImpact(p.route.stopX, p.route.stopY, p.route.lane);
      p.group.remove();
      return false;
    }
    placeDot(p.head, p.route, p.at);
    if (p.t1) placeDot(p.t1, p.route, p.at - 0.016);
    if (p.t2) placeDot(p.t2, p.route, p.at - 0.032);
    return true;
  });
}

// ---- Animation runs only while visible, tab active, and motion allowed.
let running = false, visible = false, last = 0;
function frame(now) {
  if (!running) return;
  move(Math.min(0.05, (now - last) / 1000));
  last = now;
  requestAnimationFrame(frame);
}
function update() {
  const should = visible && !document.hidden && !still.matches;
  if (should === running) return;
  running = should;
  if (running) { last = performance.now(); requestAnimationFrame(frame); }
}

figure.classList.add('live');
svg.removeAttribute('hidden');
build();
new ResizeObserver(build).observe(figure);
new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; update(); }).observe(figure);
new MutationObserver(build).observe(board, { subtree: true, childList: true, attributes: true, attributeFilter: ['class', 'data-released'] });
document.addEventListener('visibilitychange', update);
still.addEventListener('change', update);
