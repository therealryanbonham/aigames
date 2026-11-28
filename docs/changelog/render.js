// Shows the version history on the "What's new" page. All text is added with textContent.
(() => {
  const log = window.GAME_LOG || {};
  const want = new URLSearchParams(location.search).get('game');
  const ids = Object.prototype.hasOwnProperty.call(log, want) ? [want] : Object.keys(log);
  const root = document.getElementById('log');
  const el = (tag, text, cls) => { const e = document.createElement(tag); if (text) e.textContent = text; if (cls) e.className = cls; return e; };
  for (const id of ids) {
    const g = log[id], sec = el('section', null, 'game');
    sec.appendChild(el('h2', `${g.icon} ${g.title}`));
    g.versions.forEach((v, i) => {
      const box = el('div', null, 'ver');
      box.appendChild(el('h3', `Version ${v.version}${i === 0 ? ' (newest)' : ''}`));
      box.appendChild(el('p', `Published ${window.fmtLogDate(v.date)}`, 'date'));
      const ul = el('ul');
      v.changes.forEach(c => ul.appendChild(el('li', c)));
      box.appendChild(ul);
      sec.appendChild(box);
    });
    root.appendChild(sec);
  }
  if (ids.length === 1) {
    const all = el('p', null, 'more'), a = el('a', 'See every game');
    a.href = './'; all.appendChild(a); root.appendChild(all);
  }
})();
