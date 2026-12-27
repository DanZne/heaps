// The animated picture at the top of the page: this computer with its apps on
// the left, a line for each VPN, and the internet on the right. Apps send small
// packets along the line of their VPN.
//
// The demo (#board in index.html) is the source of truth. The scene reads its
// VPNs, apps, and sites from there and draws them again whenever the demo
// changes. A VPN's label in the scene presses that VPN's switch in the demo, so
// both always agree, and the demo stays the version for screen readers.
//
// It is drawn in SVG at the size of the figure, so text and logos keep their
// size on every screen. The colors come from style.css. Without JavaScript the
// picture inside the figure stays.

const figure = document.getElementById('scene');
const svg = figure.querySelector('svg');
const labels = figure.querySelector('.scene-labels');
const board = document.getElementById('board');
const still = matchMedia('(prefers-reduced-motion: reduce)');
const NS = 'http://www.w3.org/2000/svg';
const PACKET = { every: 0.9, speed: 110 }; // seconds between packets, pixels per second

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

// ---- State from the demo.
const readBoard = () => [...board.querySelectorAll('.lane')].map(lane => ({
  id: lane.dataset.id,
  name: lane.querySelector('h3').firstChild.textContent.trim(),
  kind: lane.querySelector('h3 small')?.textContent ?? '',
  direct: lane.dataset.id === 'direct',
  on: lane.classList.contains('on'),
  apps: [...lane.querySelectorAll('.app')].map(app => ({
    src: app.querySelector('img').src,
    running: !app.classList.contains('stopped'),
  })),
  sites: [...lane.querySelectorAll('.site')].map(site => site.textContent.trim()),
}));

const toggle = id => board.querySelector(`.lane[data-id="${CSS.escape(id)}"] .switch`)?.click();

// ---- Drawing. Rebuilt when the demo or the width of the figure changes.
let routes = [];  // { path, length, kind, lane, since } for every running app
let packets = []; // { route, at, node }
let shown = '';

function build() {
  const lanes = readBoard();
  const width = Math.round(figure.clientWidth);
  const now = JSON.stringify(lanes) + width;
  if (now === shown || !width) return;
  shown = now;

  // A label that had the focus keeps it after the rebuild.
  const focused = labels.contains(document.activeElement) ? document.activeElement.dataset.id : null;
  svg.replaceChildren();
  labels.replaceChildren();
  routes = []; packets = [];

  const narrow = width < 520;
  const icon = narrow ? 26 : 38, gap = narrow ? 8 : 12;
  const rowH = narrow ? 58 : 90;
  const height = rowH * lanes.length + 40;
  const most = Math.max(...lanes.map(l => l.apps.length), 1);
  const card = { x: 1, y: 1, w: 24 + most * icon + (most - 1) * gap, h: height - 2 };
  const net = { r: narrow ? 22 : 30 };
  net.x = width - net.r - 2; net.y = height / 2 - 8;
  const free = net.x - net.r - card.x - card.w;
  const gateX = card.x + card.w + free * 0.32;
  const siteX = card.x + card.w + free * 0.62;
  const join = net.x - net.r - free * 0.2;

  svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
  svg.setAttribute('height', height);
  labels.style.height = `${height}px`;

  // This computer.
  el('rect', { class: 'computer', x: card.x, y: card.y, width: card.w, height: card.h, rx: 16 });
  const lines = el('g', { class: 'lines' });
  const tiles = el('g', { class: 'tiles' });
  const dots = el('g', { class: 'packets' });

  lanes.forEach((lane, i) => {
    const y = 14 + rowH * (i + 0.5);
    const live = lane.on || lane.direct;
    const state = lane.direct ? 'direct' : lane.on ? 'on' : 'off';
    // From the computer into the internet: straight, then a curve into the globe.
    const k = net.x - net.r - join;
    const tail = `H${join} C${join + k * 0.6} ${y} ${join + k * 0.4} ${net.y} ${net.x - net.r} ${net.y}`;
    el('path', { class: `line ${state}`, 'data-lane': lane.id, d: `M${card.x + card.w} ${y} ${tail}` }, lines);

    // The VPN's label is a button that switches it. The lane without a VPN
    // has a plain label.
    let half = 0; // half the width of the VPN's label
    if (lane.direct) {
      place(html('span', 'scene-tag direct', lane.name), gateX, y);
    } else {
      const b = html('button', `scene-tag vpn ${state}`);
      b.type = 'button';
      b.dataset.id = lane.id;
      b.setAttribute('aria-pressed', lane.on);
      b.title = `Switch ${lane.name} ${lane.on ? 'off' : 'on'}`;
      const mark = document.createElement('i');
      mark.className = `mark${lane.on ? ' on' : ''}`;
      const name = document.createElement('b');
      name.textContent = lane.name;
      b.append(mark, name);
      if (!narrow) {
        const kind = document.createElement('small');
        kind.textContent = lane.kind;
        b.append(kind);
      }
      b.addEventListener('click', () => toggle(lane.id));
      b.addEventListener('pointerenter', () => { figure.dataset.lane = lane.id; });
      b.addEventListener('pointerleave', () => { delete figure.dataset.lane; });
      place(b, gateX, y);
      half = b.offsetWidth / 2;
      if (lane.id === focused) queueMicrotask(() => b.focus());
    }

    // Sites use this VPN in every app; while it is off they are blocked.
    if (!narrow) lane.sites.forEach((site, s) => {
      place(html('span', `scene-tag site${live ? '' : ' blocked'}`, site), siteX + s * 76, y);
    });

    // Apps: a logo on the computer, and a route for its packets.
    lane.apps.forEach((app, a) => {
      const x = card.x + 12 + a * (icon + gap);
      const off = app.running ? '' : ' stopped';
      el('rect', { class: `tile${off}`, x, y: y - icon / 2, width: icon, height: icon, rx: 9 }, tiles);
      el('image', { href: app.src, class: off, x: x + 4, y: y - icon / 2 + 4, width: icon - 8, height: icon - 8 }, tiles);
      if (!app.running) return;
      const from = `M${x + icon} ${y}`;
      let d, kind;
      if (live) {
        d = `${from} ${tail}`;
        kind = lane.direct ? 'direct' : 'vpn';
      } else {
        // The VPN is off while the app runs: the kill switch blocks its
        // traffic, so its packets stop short of the VPN, at a bar.
        const stop = gateX - half - 18;
        d = `${from} H${stop}`;
        kind = 'blocked';
        el('path', { class: 'line stop', d: `M${stop + 6} ${y - 11} V${y + 11}` }, lines);
      }
      const path = el('path', { d, class: 'route' }, lines);
      routes.push({ path, length: path.getTotalLength(), kind, lane: lane.id, since: -a * 0.3 - i * 0.2 });
    });
  });

  // The internet.
  const globe = el('g', { class: 'globe', transform: `translate(${net.x} ${net.y})` });
  el('circle', { r: net.r }, globe);
  el('ellipse', { rx: net.r * 0.42, ry: net.r }, globe);
  el('path', { d: `M${-net.r} 0H${net.r}` }, globe);
  place(html('span', 'scene-tag quiet', 'Internet'), net.x - 10, net.y + net.r + 16);
  place(html('span', 'scene-tag quiet', 'This computer'), card.x + card.w / 2, height - 16);

  // Packets, spread along their routes so the picture starts busy.
  for (const route of routes) {
    for (let at = 0.06; at < 1; at += (PACKET.every * PACKET.speed) / route.length) addPacket(route, at, dots);
  }
  move(0);
}

function addPacket(route, at, parent = svg.querySelector('.packets')) {
  const node = el('circle', { r: 4, class: `packet ${route.kind}`, 'data-lane': route.lane }, parent);
  packets.push({ route, at, node });
}

function move(dt) {
  for (const route of routes) {
    route.since += dt;
    if (dt && route.since >= PACKET.every) { route.since -= PACKET.every; addPacket(route, 0); }
  }
  packets = packets.filter(p => {
    p.at += (dt * PACKET.speed) / p.route.length;
    if (p.at >= 1) { p.node.remove(); return false; }
    const { x, y } = p.route.path.getPointAtLength(p.at * p.route.length);
    p.node.setAttribute('cx', x.toFixed(1));
    p.node.setAttribute('cy', y.toFixed(1));
    return true;
  });
}

// ---- Animation runs only while the figure is on screen and motion is allowed.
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
new MutationObserver(build).observe(board, { subtree: true, childList: true, attributes: true, attributeFilter: ['class'] });
document.addEventListener('visibilitychange', update);
still.addEventListener('change', update);
