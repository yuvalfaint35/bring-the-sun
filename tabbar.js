// Bottom tab bar (Yuval's design): five carved tiles on a dark frame; the active tab is wider and lighter and shows its name.
// Use: <nav class="tabbar" data-active="journey"></nav> anywhere inside #phone, then load this file.
(function () {
  const TABS = [
    { id: 'shop', label: 'SHOP', img: 'assets/tab_shop.png', href: 'shop.html' },
    { id: 'ranks', label: 'RANKS', img: 'assets/tab_ranks.png' },
    { id: 'journey', label: 'JOURNEY', img: 'assets/tab_journey.png', href: 'index.html' },
    { id: 'team', label: 'TEAM', img: 'assets/tab_team.png' },
    { id: 'settings', label: 'SETTINGS', img: 'assets/tab_settings.png' }
  ];
  const css = `
.tabbar{position:absolute;left:0;right:0;bottom:0;height:84px;display:flex;gap:2px;padding:3px 3px 8px;
  background:#3e3222;box-shadow:0 -1px 0 rgba(0,0,0,.6),0 -6px 14px rgba(0,0,0,.55);z-index:5}
.tabbar .tab{appearance:none;border:0;margin:0;padding:0;font:inherit;cursor:pointer;flex:1 1 0;min-width:0;position:relative;
  display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;border-radius:7px 7px 2px 2px;
  background:linear-gradient(180deg,#ae9a77 0,#9b8764 3px,#937e5c 40%,#8a7656 75%,#6d5b3e 100%);
  box-shadow:inset 0 1px 0 rgba(255,240,205,.35),inset 0 -2px 0 rgba(0,0,0,.18);transition:flex-grow .25s ease}
.tabbar .tab img{width:46px;height:46px;object-fit:contain;filter:drop-shadow(0 2px 0 rgba(0,0,0,.35));transition:transform .25s ease,width .25s,height .25s}
.tabbar .tab .tl{display:none;font-family:Norse,serif;font-weight:700;font-size:15px;line-height:1;color:#2a2116;letter-spacing:.5px}
.tabbar .tab.on{flex-grow:1.42;background:linear-gradient(180deg,#e0cca5 0,#c9b48e 3px,#bea983 40%,#b29c75 75%,#8f7a58 100%)}
.tabbar .tab.on img{width:52px;height:52px;transform:translateY(-6px)}
.tabbar .tab.on .tl{display:block;margin-top:-8px}
.tabbar .tab:not(.on):active img{transform:scale(.92)}
.tabbar .tab:focus-visible{outline:2px solid #FAC43C;outline-offset:-3px}`;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  function fill(nav) {
    if (nav.dataset.built) return; nav.dataset.built = '1';
    const active = nav.dataset.active || '';
    nav.setAttribute('aria-label', 'Main');
    nav.innerHTML = TABS.map((t) => '<button type="button" class="tab' + (t.id === active ? ' on' : '') + '" data-tab="' + t.id + '"' +
      (t.id === active ? ' aria-current="page"' : '') + (t.id === active && nav.dataset.playOnActive != null ? ' data-play' : '') +
      ' aria-label="' + t.label + '"><img src="' + t.img + '" alt=""><span class="tl">' + t.label + '</span></button>').join('');
  }
  function scan() { document.querySelectorAll('nav.tabbar').forEach(fill); }
  document.addEventListener('click', (e) => {
    const b = e.target.closest('nav.tabbar .tab'); if (!b || b.classList.contains('on')) return;
    const t = TABS.find((x) => x.id === b.dataset.tab); if (t && t.href) location.href = t.href;
  });
  new MutationObserver(scan).observe(document.documentElement, { childList: true, subtree: true });
  if (document.readyState !== 'loading') scan(); else document.addEventListener('DOMContentLoaded', scan);
})();
