(() => {
  'use strict';
  const $ = s => document.querySelector(s);
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const STORE = 'turtle-ide.source';
  const BG = '#1b1d23', PEN = '#e6e6e6';

  const src = $('#source'), hl = $('#highlight'), gutter = $('#gutter'), term = $('#terminal');

  // ---------- Terminal ----------
  function log(text, cls = 'out') {
    const d = document.createElement('div');
    d.className = cls;
    d.textContent = text;
    term.appendChild(d);
    term.scrollTop = term.scrollHeight;
    if (cls === 'out' || cls === 'err') setTermCollapsed(false);
  }

  // ---------- Interpreter ----------
  const overlay = $('#overlay');
  overlay.style.cssText += 'font-size:14px;font-family:monospace;color:#e6e6e6;';
  let lineBuf = '';
  const tick = v => new Promise(r => setTimeout(() => r(v), 0));
  const stream = {
    read(prompt) { return tick(window.prompt(prompt || '') || ''); },
    write(...args) {
      lineBuf += args.join('');
      const parts = lineBuf.split('\n');
      lineBuf = parts.pop();
      parts.forEach(p => log(p));
      if (lineBuf) { /* flush partial lines on next newline or run end */ }
      return tick();
    },
    clear() { overlay.textContent = ''; term.textContent = ''; return tick(); },
    readback() { return tick(term.textContent); },
    get textsize() { return parseFloat(overlay.style.fontSize); },
    set textsize(h) { overlay.style.fontSize = Math.max(h, 1) + 'px'; },
    get font() { return overlay.style.fontFamily; },
    set font(n) {
      overlay.style.fontFamily = ['serif', 'sans-serif', 'cursive', 'fantasy', 'monospace'].includes(n) ? n : JSON.stringify(n);
    },
    get color() { return overlay.style.color; },
    set color(c) { overlay.style.color = c; }
  };
  const flush = () => { if (lineBuf) { log(lineBuf); lineBuf = ''; } };

  const sandbox = $('#sandbox'), turtleCv = $('#turtle');
  const turtle = new CanvasTurtle(sandbox.getContext('2d'), turtleCv.getContext('2d'),
    sandbox.width, sandbox.height, turtleCv);
  const logo = new LogoInterpreter(turtle, stream);

  const THEME = `setscreencolor "${BG} setpencolor "${PEN}`;
  const resetCanvas = () => logo.run(`cs ${THEME}`);
  resetCanvas();

  // ---------- Running ----------
  let running = 0;
  const setState = (txt, busy) => {
    $('#statusState').textContent = txt;
    document.querySelector('.statusbar').classList.toggle('running', !!busy);
  };

  // iPad keyboards can swap straight quotes and dashes for curly ones. Logo needs the plain ones.
  const normalize = t => t.replace(/[\u201C\u201D]/g, '"').replace(/[\u2018\u2019]/g, "'").replace(/[\u2013\u2014\u2212]/g, '-');
  async function exec(code, label) {
    code = normalize(code);
    running++;
    setState('● Running', true);
    try {
      await logo.run(code);
      flush();
      if (label) log(label, 'ok');
    } catch (e) {
      flush();
      log(`Oops: ${e && e.message ? e.message : e}`, 'err');
    } finally {
      logo.forceBye = false;
      if (--running === 0) setState('● Ready', false);
      updateTurtleStatus();
    }
  }

  $('#runBtn').onclick = () => {
    if (isTouch() && document.activeElement === src) src.blur();   // close the keyboard so the drawing is visible
    log(`▶ Running ${currentName}…`, 'info');
    exec(src.value, '✓ Finished');
  };
  $('#stopBtn').onclick = () => { if (running) { logo.bye(); log('■ Stopped', 'info'); } };
  $('#clearBtn').onclick = () => { stream.clear(); resetCanvas().then(updateTurtleStatus); };
  $('#termClear').onclick = () => { term.textContent = ''; };
  $('#shotBtn').onclick = () => {
    const a = document.createElement('a');
    a.href = sandbox.toDataURL('image/png');
    a.download = 'turtle-drawing.png';
    a.click();
  };

  // REPL with history
  const repl = $('#repl'), hist = [];
  let hi = 0;
  $('#replForm').addEventListener('submit', e => {
    e.preventDefault();
    const cmd = repl.value.trim();
    if (!cmd) return;
    hist.push(cmd); hi = hist.length; repl.value = '';
    log('❯ ' + cmd, 'echo');
    exec(cmd).then(refreshProcs);
  });
  repl.addEventListener('keydown', e => {
    if (e.key === 'ArrowUp' && hi > 0) { repl.value = hist[--hi]; e.preventDefault(); }
    else if (e.key === 'ArrowDown') { repl.value = hi < hist.length - 1 ? hist[++hi] : (hi = hist.length, ''); e.preventDefault(); }
  });

  function updateTurtleStatus() {
    try {
      const p = turtle.position, h = Math.round((((turtle.heading % 360) + 360) % 360) * 10) / 10;
      $('#statusTurtle').textContent = `Turtle: (${Math.round(p[0])}, ${Math.round(p[1])}) ${h}°`;
    } catch (_) { /* ignore */ }
  }

  // ---------- Editor ----------
  const KEYWORDS = new Set(['to', 'end', 'if', 'ifelse', 'repeat', 'forever', 'for', 'while', 'until', 'do.while', 'do.until', 'stop', 'output', 'op', 'make', 'local', 'localmake', 'name', 'thing', 'run', 'test', 'iftrue', 'iffalse', 'wait', 'bye']);
  const COMMANDS = new Set('forward fd back bk backward left lt right rt home setxy setx sety setpos setheading seth pendown pd penup pu penpaint ppt penerase pe penreverse px hideturtle ht showturtle st clearscreen cs clean clearscreen setpencolor setpc setcolor setpensize setwidth setscreencolor setsc setbackground setbg arc label fill filled print pr show type random repcount pos heading xcor ycor towards sin cos tan arctan sqrt power round int'.split(' '));

  function highlight(text) {
    const re = /(;[^\n]*)|(&|<|>)|("[^\s\[\]\(\)]*)|(:[^\s\[\]\(\)+\-*\/=<>]+)|(-?\b\d+(?:\.\d+)?\b)|([\[\]\(\)\{\}])|([A-Za-z_.?][\w.?]*)/g;
    let out = '', last = 0, m, afterTo = false;
    while ((m = re.exec(text))) {
      out += esc(text.slice(last, m.index));
      last = re.lastIndex;
      const t = m[0];
      if (m[1]) out += `<span class="tk-com">${esc(t)}</span>`;
      else if (m[2]) out += esc(t);
      else if (m[3]) out += `<span class="tk-str">${esc(t)}</span>`;
      else if (m[4]) out += `<span class="tk-var">${esc(t)}</span>`;
      else if (m[5]) out += `<span class="tk-num">${esc(t)}</span>`;
      else if (m[6]) out += `<span class="tk-br">${esc(t)}</span>`;
      else {
        const l = t.toLowerCase();
        if (afterTo) { out += `<span class="tk-def">${esc(t)}</span>`; afterTo = false; }
        else if (KEYWORDS.has(l)) { out += `<span class="tk-kw">${esc(t)}</span>`; afterTo = l === 'to'; }
        else if (COMMANDS.has(l)) out += `<span class="tk-cmd">${esc(t)}</span>`;
        else out += esc(t);
      }
    }
    return out + esc(text.slice(last));
  }

  function renderEditor() {
    hl.innerHTML = highlight(src.value) + '\n';
    const n = src.value.split('\n').length;
    const cur = lineCol().line;
    let g = '';
    for (let i = 1; i <= n; i++) g += (i === cur ? `<span class="cur">${i}</span>` : i) + '\n';
    gutter.innerHTML = g;
    syncScroll();
  }
  function syncScroll() {
    hl.scrollTop = src.scrollTop; hl.scrollLeft = src.scrollLeft;
    gutter.scrollTop = src.scrollTop;
  }
  function lineCol() {
    const before = src.value.slice(0, src.selectionStart).split('\n');
    return { line: before.length, col: before[before.length - 1].length + 1 };
  }
  function updatePos() {
    const { line, col } = lineCol();
    $('#statusPos').textContent = `Ln ${line}, Col ${col}`;
  }
  let procTimer;
  src.addEventListener('input', () => {
    if (/[\u201C\u201D\u2018\u2019\u2013\u2014]/.test(src.value)) {
      // Same length, so the caret position stays valid.
      const a = src.selectionStart, b = src.selectionEnd;
      src.value = normalize(src.value);
      src.setSelectionRange(a, b);
    }
    renderEditor(); updatePos();
    localStorage.setItem(STORE, src.value);
    clearTimeout(procTimer); procTimer = setTimeout(refreshProcs, 250);
  });
  src.addEventListener('scroll', syncScroll);
  ['keyup', 'click', 'focus'].forEach(ev => src.addEventListener(ev, () => { updatePos(); renderEditor(); }));
  src.addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); $('#runBtn').click(); return; }
    const s = src.selectionStart, en = src.selectionEnd;
    if (e.key === 'Tab') {
      e.preventDefault();
      document.execCommand('insertText', false, '  ');
    } else if (e.key === 'Enter' && !e.shiftKey) {
      const line = src.value.slice(0, s).split('\n').pop();
      const indent = line.match(/^\s*/)[0] + (/\[\s*$/.test(line) || /^\s*to\b/i.test(line) ? '  ' : '');
      e.preventDefault();
      document.execCommand('insertText', false, '\n' + indent);
    } else if (e.key === '[' && s === en) {
      e.preventDefault();
      document.execCommand('insertText', false, '[]');
      src.selectionStart = src.selectionEnd = s + 1;
    }
  });

  // ---------- Sidebar ----------
  let currentName = 'untitled.logo';
  function setName(n) {
    currentName = n;
    $('#tabName').textContent = n;
    $('#titleFile').textContent = n;
    document.querySelectorAll('#examples li').forEach(li => li.classList.toggle('sel', li.dataset.name === n));
  }
  EXAMPLES.forEach(ex => {
    const li = document.createElement('li');
    li.textContent = '📄 ' + ex.name;
    li.dataset.name = ex.name;
    li.onclick = () => {
      src.value = ex.code; setName(ex.name);
      localStorage.setItem(STORE, ex.code);
      renderEditor(); refreshProcs();
      if (drawerMode()) closeDrawer(); else src.focus();
    };
    $('#examples').appendChild(li);
  });

  function refreshProcs() {
    const ul = $('#procs');
    ul.textContent = '';
    const found = [...src.value.matchAll(/^\s*to\s+([^\s\[\]]+)/gim)];
    if (!found.length) {
      const li = document.createElement('li');
      li.className = 'empty'; li.textContent = 'You have not made any commands yet';
      ul.appendChild(li); return;
    }
    found.forEach(m => {
      const li = document.createElement('li');
      li.textContent = 'ƒ ' + m[1];
      li.onclick = () => {
        src.focus(); src.selectionStart = src.selectionEnd = m.index;
        const lineNo = src.value.slice(0, m.index).split('\n').length - 1;
        src.scrollTop = Math.max(0, lineNo * lineHeight() - 40);
        closeDrawer();
        renderEditor(); updatePos();
      };
      ul.appendChild(li);
    });
  }

  document.querySelectorAll('.act').forEach(b => b.onclick = () => {
    const alreadyActive = b.classList.contains('active');
    const open = app.classList.contains('side-open');
    if (alreadyActive && open) { setSide(false); return; }   // tap the active icon again to hide the sidebar
    document.querySelectorAll('.act').forEach(x => x.classList.remove('active'));
    document.querySelectorAll('.side-panel').forEach(x => x.classList.remove('active'));
    b.classList.add('active');
    $('#panel-' + b.dataset.panel).classList.add('active');
    setSide(true);
  });

  // ---------- Quick reference ----------
  const refList = $('#refList'), refSearch = $('#refSearch');
  const mark = (text, q) => {
    if (!q) return esc(text);
    const i = text.toLowerCase().indexOf(q);
    return i < 0 ? esc(text)
      : esc(text.slice(0, i)) + '<mark>' + esc(text.slice(i, i + q.length)) + '</mark>' + esc(text.slice(i + q.length));
  };
  function renderRef() {
    const q = refSearch.value.trim().toLowerCase();
    let total = 0, html = '';
    // Basic categories first, then the advanced ones (collapsed unless searching).
    const order = REFERENCE.map((cat, ci) => ci).sort((x, y) => !!REFERENCE[x].advanced - !!REFERENCE[y].advanced || x - y);
    order.forEach(ci => {
      const cat = REFERENCE[ci];
      const hits = cat.items.map((it, ii) => [it, ii]).filter(([it]) =>
        !q || it.slice(0, 4).join(' ').toLowerCase().includes(q) || cat.title.toLowerCase().includes(q));
      if (!hits.length) return;
      total += hits.length;
      html += `<details${cat.advanced && !q ? '' : ' open'}><summary>${esc(cat.title)}${cat.advanced ? ' <span class="adv">ADVANCED</span>' : ''} <span class="n">${hits.length}</span></summary>`;
      hits.forEach(([it, ii]) => {
        const [name, alias, inputs, desc, ex] = it;
        html += `<div class="ref-item" data-c="${ci}" data-i="${ii}" role="button" tabindex="0" title="Insert example">
          <div class="head"><span class="nm">${mark(name, q)}</span>${alias ? `<span class="al">${mark(alias, q)}</span>` : ''}${inputs ? `<span class="in">${esc(inputs)}</span>` : ''}</div>
          <div class="ds">${mark(desc, q)}</div><code class="ex">${esc(ex)}</code></div>`;
      });
      html += '</details>';
    });
    refList.innerHTML = total ? html : `<div class="ref-empty">No commands match "${esc(q)}".</div>`;
    $('#refCount').textContent = q ? `${total} result${total === 1 ? '' : 's'}` : `${REFERENCE.reduce((n, c) => n + c.items.length, 0)} entries`;
  }
  function useRef(el) {
    const it = REFERENCE[el.dataset.c].items[el.dataset.i];
    const ex = it[4];
    if (ex.includes('\n')) {
      // Multi-line examples (procedure definitions) go into the editor.
      closeDrawer();
      src.focus();
      document.execCommand('insertText', false, (src.value && !src.value.endsWith('\n') ? '\n' : '') + ex + '\n');
    } else {
      closeDrawer();
      setTermCollapsed(false);
      repl.value = ex;
      if (!isTouch()) repl.focus();
    }
  }
  refList.addEventListener('click', e => { const el = e.target.closest('.ref-item'); if (el) useRef(el); });
  refList.addEventListener('keydown', e => {
    const el = e.target.closest('.ref-item');
    if (el && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); useRef(el); }
  });
  refSearch.addEventListener('input', renderRef);
  refSearch.addEventListener('keydown', e => { if (e.key === 'Escape') { refSearch.value = ''; renderRef(); } });
  renderRef();
  // Ctrl/Cmd+K jumps to reference search
  document.addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      const ra = document.querySelector('.act[data-panel="reference"]');
      if (!(ra.classList.contains('active') && app.classList.contains('side-open'))) ra.click();
      refSearch.focus(); refSearch.select();
    }
  });

  // ---------- Splitters ----------
  function drag(el, onMove) {
    el.addEventListener('pointerdown', e => {
      el.setPointerCapture(e.pointerId); el.classList.add('splitting');
      const move = ev => onMove(ev);
      const up = () => { el.classList.remove('splitting'); el.removeEventListener('pointermove', move); el.removeEventListener('pointerup', up); };
      el.addEventListener('pointermove', move); el.addEventListener('pointerup', up);
    });
  }
  const wb = document.querySelector('.workbench');
  drag($('#splitV'), e => {
    const r = wb.getBoundingClientRect();
    const w = Math.min(Math.max(r.right - e.clientX, 240), r.width - 280);
    wb.style.setProperty('--preview-w', w + 'px');
  });
  drag($('#splitH'), e => {
    const r = wb.getBoundingClientRect();
    const h = Math.min(Math.max(r.bottom - e.clientY, 80), r.height - 150);
    wb.style.setProperty('--panel-h', h + 'px');
  });

  // ---------- Layout helpers (drawer, terminal, keyboard) ----------
  const app = document.querySelector('.app');
  const mqDrawer = matchMedia('(max-width: 1100px)');
  const mqStacked = matchMedia('(max-width: 900px), (max-width: 1100px) and (orientation: portrait)');
  const mqTouch = matchMedia('(pointer: coarse)');
  const drawerMode = () => mqDrawer.matches;
  const isTouch = () => mqTouch.matches;
  const lineHeight = () => parseFloat(getComputedStyle(src).lineHeight) || 20;
  function setSide(open) {
    app.classList.toggle('side-open', open);
    document.querySelectorAll('.act').forEach(b => b.setAttribute('aria-pressed', String(open && b.classList.contains('active'))));
  }
  function closeDrawer() { if (drawerMode()) setSide(false); }
  $('#scrim').addEventListener('click', () => setSide(false));
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && drawerMode()) setSide(false); });
  mqDrawer.addEventListener('change', () => setSide(!drawerMode()));
  setSide(!drawerMode());

  const wbEl = document.querySelector('.workbench');
  function setTermCollapsed(c) {
    wbEl.classList.toggle('term-collapsed', c);
    $('#termToggle').setAttribute('aria-expanded', String(!c));
    if (!c) term.scrollTop = term.scrollHeight;
  }
  $('#termToggle').addEventListener('click', () => setTermCollapsed(!wbEl.classList.contains('term-collapsed')));
  $('#termToggle').addEventListener('keydown', e => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); $('#termToggle').click(); }
  });
  setTermCollapsed(mqStacked.matches);

  // Keep the app exactly as tall as the visible area, so the on-screen keyboard never covers the editor.
  const vv = window.visualViewport;
  function fitViewport() {
    const h = vv ? vv.height : window.innerHeight;
    app.style.height = h + 'px';
    app.style.top = (vv ? vv.offsetTop : 0) + 'px';
    const typing = isTouch() && document.activeElement === src && h < 520 + (mqStacked.matches ? 120 : 0);
    app.classList.toggle('kb', typing);
    if (window.scrollY) window.scrollTo(0, 0);
  }
  if (vv) { vv.addEventListener('resize', fitViewport); vv.addEventListener('scroll', fitViewport); }
  window.addEventListener('resize', fitViewport);
  window.addEventListener('orientationchange', () => setTimeout(fitViewport, 200));
  src.addEventListener('focus', () => setTimeout(fitViewport, 300));
  src.addEventListener('blur', () => setTimeout(fitViewport, 100));
  fitViewport();

  // ---------- Typing helper bar (symbols and common commands) ----------
  const KEYS = [
    { l: '⇥', t: '  ', tip: 'Indent' }, { l: '↶', undo: true, tip: 'Undo' },
    { l: '[ ]', t: '[]', back: 1 }, { l: '"', t: '"' }, { l: ':', t: ':' }, { l: '( )', t: '()', back: 1 },
    { l: '+', t: ' + ' }, { l: '−', t: ' - ' }, { l: '×', t: ' * ' }, { l: '÷', t: ' / ' },
    { l: '=', t: ' = ' }, { l: '<', t: ' < ' }, { l: '>', t: ' > ' }, { l: ';', t: '; ', tip: 'Comment' },
    { sep: true },
    { l: 'fd', t: 'fd ', cmd: 1 }, { l: 'bk', t: 'bk ', cmd: 1 }, { l: 'rt', t: 'rt ', cmd: 1 }, { l: 'lt', t: 'lt ', cmd: 1 },
    { l: 'repeat', t: 'repeat 4 []', back: 1, cmd: 1 }, { l: 'pu', t: 'pu ', cmd: 1 }, { l: 'pd', t: 'pd ', cmd: 1 },
    { l: 'setpc', t: 'setpc "', cmd: 1 }, { l: 'to', t: 'to name\n  \nend', back: 4, cmd: 1, tip: 'Make a new command' },
  ];
  function insertAt(text, back) {
    src.focus();
    document.execCommand('insertText', false, text);
    if (back) src.selectionStart = src.selectionEnd = src.selectionStart - back;
    renderEditor(); updatePos();
  }
  const keybar = $('#keybar');
  KEYS.forEach(k => {
    if (k.sep) { const d = document.createElement('div'); d.className = 'key-sep'; keybar.appendChild(d); return; }
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'key' + (k.cmd ? ' cmd' : ''); b.textContent = k.l;
    if (k.tip) { b.title = k.tip; b.setAttribute('aria-label', k.tip); }
    b.addEventListener('pointerdown', e => e.preventDefault());   // keep the editor focused
    b.addEventListener('click', () => {
      if (k.undo) { src.focus(); document.execCommand('undo'); renderEditor(); } else insertAt(k.t, k.back || 0);
    });
    keybar.appendChild(b);
  });

  // ---------- Boot ----------
  src.value = localStorage.getItem(STORE) || EXAMPLES[0].code;
  const match = EXAMPLES.find(x => x.code === src.value);
  setName(match ? match.name : 'untitled.logo');
  renderEditor(); refreshProcs(); updatePos(); updateTurtleStatus();
  log('Turtle Drawing ready. Click ▶ Run to start.', 'info');
  setInterval(updateTurtleStatus, 500);
})();
