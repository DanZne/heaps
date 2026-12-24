// Without this script the page shows everything below one another, and the
// download buttons lead to the newest release.

// Tabs: a list of buttons, each with the panel that its aria-controls names.
function tabs(list, onShow = () => {}) {
  const buttons = [...list.children];
  const show = button => {
    for (const b of buttons) {
      const panel = document.getElementById(b.getAttribute('aria-controls'));
      b.setAttribute('aria-selected', b === button);
      b.tabIndex = b === button ? 0 : -1;
      onShow(panel, b === button);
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
  show(buttons[0]);
  list.hidden = false;
}

// The stage keeps the height of its tallest view, so nothing jumps.
document.documentElement.classList.add('js');
tabs(document.getElementById('tabs'), (panel, on) => {
  panel.classList.toggle('shown', on);
  if (on) document.getElementById('note').textContent = panel.dataset.note;
});
tabs(document.getElementById('systems'), (panel, on) => { panel.hidden = !on; });

// version.json is written when the page is published (website.yml). With it
// the buttons download the file itself.
fetch('version.json').then(r => r.ok ? r.json() : null).then(json => {
  const v = json?.version;
  if (!/^\d+(\.\d+)+$/.test(v)) return;
  document.getElementById('version').textContent = `v${v}`;
  for (const a of document.querySelectorAll('[data-file]')) {
    a.href = `https://github.com/DanZne/heaps/releases/download/v${v}/${a.dataset.file.replace('{v}', v)}`;
  }
}).catch(() => {});

// The demo: choose or drag an app to another VPN, switch VPNs on and off. It
// imitates Heaps and connects to nothing.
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

  function pick(app) {
    picked = app;
    apps.forEach(a => a.setAttribute('aria-pressed', a === app));
    document.getElementById('picked-name').textContent = appName(app);
    document.getElementById('picked-icon').src = app.querySelector('img').src;
    document.getElementById(`route-${laneOf(app).dataset.id}`).checked = true;
  }

  function move(app, lane) {
    if (laneOf(app) === lane) return;
    // The apps of a VPN come before its sites.
    const track = lane.querySelector('.track');
    track.insertBefore(app.parentElement, track.querySelector('.site'));
    // An app starts only while its VPN is connected.
    app.classList.toggle('stopped', !isOn(lane) && !isDirect(lane));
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
    lane.querySelector('.switch').setAttribute('aria-checked', on);
    lane.querySelector('.state').textContent = on ? 'Connected' : 'Disconnected';
    document.querySelector(`.rail [data-for=${lane.dataset.id}] .mark`).classList.toggle('on', on);
    const vpns = lanes.filter(l => !isDirect(l));
    document.getElementById('count').textContent = `${vpns.filter(isOn).length} of ${vpns.length} connected`;
    const running = [...lane.querySelectorAll('.app:not(.stopped)')].map(appName);
    const vpn = laneName(lane);
    note.textContent = on ? `${vpn} is connected.`
      : running.length ? `${vpn} is off. While ${list(running)} keep${running.length === 1 ? 's' : ''} running, the traffic goes direct.`
      : `${vpn} is off.`;
  }

  for (const lane of lanes) {
    const label = document.createElement('label');
    const radio = document.createElement('input');
    Object.assign(radio, { type: 'radio', name: 'route', value: lane.dataset.id, id: `route-${lane.dataset.id}` });
    label.append(radio, laneName(lane));
    routes.append(label);
    radio.addEventListener('change', () => move(picked, lane));
    lane.querySelector('.switch')?.addEventListener('click', () => toggle(lane));
  }

  // Dragging is for the mouse only: on a touch screen it would block scrolling.
  for (const app of apps) {
    app.addEventListener('click', () => pick(app));
    app.addEventListener('pointerdown', down => {
      if (down.pointerType !== 'mouse' || down.button) return;
      const moves = new AbortController();
      let over;
      const mark = lane => { over = lane; lanes.forEach(l => l.classList.toggle('over', l === lane)); };
      const on = (type, fn) => addEventListener(type, fn, { signal: moves.signal });
      const end = () => {
        moves.abort();
        mark();
        app.classList.remove('drag');
        app.style.transform = '';
      };
      on('pointermove', e => {
        const x = e.clientX - down.clientX, y = e.clientY - down.clientY;
        if (!app.classList.contains('drag')) {
          if (Math.hypot(x, y) < 6) return;
          pick(app);
          app.classList.add('drag');
        }
        app.style.transform = `translate(${x}px,${y}px)`;
        mark(lanes.find(l => { const r = l.getBoundingClientRect(); return e.clientY >= r.top && e.clientY < r.bottom; }));
      });
      on('pointerup', () => { const to = over; end(); if (to) move(app, to); });
      on('pointercancel', end);
    });
  }

  pick(apps[0]);
  document.getElementById('mover').hidden = false;
}

// A Copy button beside each command.
for (const box of document.querySelectorAll('.command')) {
  const button = document.createElement('button');
  button.textContent = 'Copy';
  button.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(box.querySelector('code').textContent);
      button.textContent = 'Copied';
    } catch {
      getSelection().selectAllChildren(box.querySelector('code'));
      button.textContent = 'Selected';
    }
    setTimeout(() => { button.textContent = 'Copy'; }, 2000);
  });
  box.append(button);
}
