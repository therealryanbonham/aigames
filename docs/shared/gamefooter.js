// Shared footer for every game: a link back to the list of games, the game name and version,
// and a "What's new" link. All text is added with textContent.
// To use it: put <div data-game-footer="game-id"></div> where the footer should go, then load
// ../changelog/data.js and this file (in that order) near the end of the page.
// Optional: data-variant="bar" makes a small one-line version for a status bar.
(() => {
  const here = document.currentScript && document.currentScript.src;
  if (!here) return;
  const url = p => new URL(p, here).href;
  const css = document.createElement('link');
  css.rel = 'stylesheet';
  css.href = url('gamefooter.css');
  document.head.appendChild(css);
  const el = (tag, cls, text) => { const e = document.createElement(tag); e.className = cls; if (text) e.textContent = text; return e; };
  for (const host of document.querySelectorAll('[data-game-footer]')) {
    const id = host.getAttribute('data-game-footer');
    const info = (window.GAME_LOG || {})[id];
    const latest = info && info.versions && info.versions[0];
    host.textContent = '';
    host.classList.add('gf');
    if (host.getAttribute('data-variant') === 'bar') host.classList.add('gf-bar');
    const home = el('a', 'gf-home', '← All games');
    home.href = url('../index.html');
    host.appendChild(home);
    if (latest) {
      host.appendChild(el('span', 'gf-version', `${info.title} · Version ${latest.version}`));
      const log = el('a', 'gf-log', "What's new");
      log.href = url('../changelog/index.html?game=' + encodeURIComponent(id));
      host.appendChild(log);
    }
  }
})();
