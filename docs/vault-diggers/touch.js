// On-screen controls for touch screens (iPad, phones, touch laptops).
// Left: a direction pad (slide your thumb; diagonals press two directions). Right: dig buttons.
// Top right: pause, camera and mute. Multi-touch: you can hold a direction while digging.

const DEAD_ZONE = 0.28; // fraction of the pad radius where nothing is pressed

export const isTouchDevice = () =>
  matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 0 || 'ontouchstart' in window;

/**
 * handlers: { dir(dx, dy), dig(dir), pause(), camera(), mute() → boolean (muted) }
 * Returns { show(), hide(), setPaused(bool) }.
 */
export function initTouch(root, handlers) {
  const el = document.createElement('div');
  el.id = 'touch';
  // Built with DOM calls (no innerHTML). h(tag, class, text, attrs, children)
  const h = (tag, cls, text, attrs = {}, kids = []) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text) n.textContent = text;
    for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
    n.append(...kids);
    return n;
  };
  const dig = (side, label, small) => { const b = h('button', `dig ${side}`, '⛏', { type: 'button', 'aria-label': label }); b.append(h('small', '', small)); return b; };
  const sys = (cls, label, icon) => h('button', `sys ${cls}`, icon, { type: 'button', 'aria-label': label });
  el.append(
    h('div', 'pad', '', { 'aria-label': 'Move' }, [
      h('div', 'ring'), h('span', 'arrow up', '▲'), h('span', 'arrow down', '▼'), h('span', 'arrow left', '◀'), h('span', 'arrow right', '▶'), h('div', 'knob'),
    ]),
    h('div', 'actions', '', {}, [dig('left', 'Dig left', '◀ dig'), dig('right', 'Dig right', 'dig ▶')]),
    h('div', 'system', '', {}, [sys('pause', 'Pause', '❚❚'), sys('camera', 'Camera', '🎥'), sys('mute', 'Sound', '🔊')]),
  );
  root.appendChild(el);

  // ---- direction pad: one pointer drives it; direction comes from the angle to the centre
  const pad = el.querySelector('.pad'), knob = el.querySelector('.knob');
  let padPointer = null, cur = { dx: 0, dy: 0 };
  const setDir = (dx, dy) => {
    if (dx === cur.dx && dy === cur.dy) return;
    cur = { dx, dy };
    for (const [cls, on] of [['up', dy < 0], ['down', dy > 0], ['left', dx < 0], ['right', dx > 0]]) {
      el.querySelector(`.arrow.${cls}`).classList.toggle('on', on);
    }
    handlers.dir(dx, dy);
  };
  const track = (e) => {
    const r = pad.getBoundingClientRect();
    const rad = r.width / 2;
    let x = (e.clientX - (r.left + rad)) / rad, y = (e.clientY - (r.top + rad)) / rad;
    const len = Math.hypot(x, y);
    if (len > 1) { x /= len; y /= len; }
    knob.style.transform = `translate(${x * rad * 0.55}px, ${y * rad * 0.55}px)`;
    if (len < DEAD_ZONE) return setDir(0, 0);
    // 8 sectors of 45 degrees: pure directions get the wide sectors, diagonals press both
    const a = Math.atan2(y, x);
    const sector = Math.round(a / (Math.PI / 4)); // -4..4
    const dirs = { 0: [1, 0], 1: [1, 1], 2: [0, 1], 3: [-1, 1], 4: [-1, 0], '-4': [-1, 0], '-3': [-1, -1], '-2': [0, -1], '-1': [1, -1] };
    const [dx, dy] = dirs[sector];
    setDir(dx, dy);
  };
  const release = (e) => {
    if (e.pointerId !== padPointer) return;
    padPointer = null;
    knob.style.transform = '';
    setDir(0, 0);
  };
  pad.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    if (padPointer !== null) return; // a second finger on the pad is ignored
    padPointer = e.pointerId;
    pad.setPointerCapture(e.pointerId);
    track(e);
  });
  pad.addEventListener('pointermove', (e) => { if (e.pointerId === padPointer) track(e); });
  pad.addEventListener('pointerup', release);
  pad.addEventListener('pointercancel', release);
  pad.addEventListener('lostpointercapture', release);

  // ---- buttons: act on press (not release) so digging feels instant
  const press = (sel, fn) => {
    const b = el.querySelector(sel);
    b.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      b.classList.add('on');
      fn();
    });
    const up = () => b.classList.remove('on');
    b.addEventListener('pointerup', up);
    b.addEventListener('pointercancel', up);
    b.addEventListener('pointerleave', up);
  };
  press('.dig.left', () => handlers.dig(-1));
  press('.dig.right', () => handlers.dig(1));
  press('.pause', () => handlers.pause());
  press('.camera', () => handlers.camera());
  press('.mute', () => { el.querySelector('.mute').textContent = handlers.mute() ? '🔇' : '🔊'; });

  // no long-press menus, text selection or double-tap zoom on the controls
  el.addEventListener('contextmenu', (e) => e.preventDefault());

  return {
    show() { el.hidden = false; },
    hide() { el.hidden = true; setDir(0, 0); },
    setPaused(paused) { el.querySelector('.pause').textContent = paused ? '▶' : '❚❚'; },
  };
}
