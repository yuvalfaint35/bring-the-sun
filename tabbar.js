// Bottom tab bar (Yuval's design): five carved tiles on a dark frame. JOURNEY is always the biggest tile;
// the active tab gets a lighter color, a tilted icon and its name; the other tabs show no name.
// Use: <nav class="tabbar" data-active="journey"></nav> anywhere inside #phone, then load this file.
(function () {
  try {
    const t=JSON.parse(sessionStorage.getItem('tabSlide')||'null');
    if(t && t.path===location.pathname && Date.now()-t.at<3000 && !CSS.supports('view-transition-name: screen') && !window.gameReduced?.()){
      document.documentElement.classList.add('fallback-'+t.dir);
    }
    sessionStorage.removeItem('tabSlide');
  }catch{}
  const TABS = [
    { id: 'shop', label: 'SHOP', img: 'assets/tab_shop.png?v=8', href: 'shop.html?tab=slide4' },
    { id: 'ranks', label: 'RANKS', img: 'assets/tab_ranks.png?v=7' },
    { id: 'journey', label: 'JOURNEY', img: 'assets/tab_journey.png?v=6', href: 'index.html?tab=slide4' },
    { id: 'team', label: 'TEAM', img: 'assets/tab_team.png?v=10' },
    { id: 'settings', label: 'SETTINGS', img: 'assets/tab_settings.png?v=7' }
  ];
  const css = `
.tabbar{position:absolute;left:0;right:0;bottom:0;height:70px;display:flex;gap:2px;padding:0;
  background:#3e3222;box-shadow:0 -6px 14px rgba(0,0,0,.45);z-index:5}
.tabbar .tab{appearance:none;border:0;margin:0;padding:0;font:inherit;cursor:pointer;flex:1 1 0;min-width:0;position:relative;
  display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;border-radius:7px 7px 0 0;
  background:linear-gradient(180deg,#ae9a77 0,#9b8764 3px,#937e5c 40%,#8a7656 75%,#6d5b3e 100%);
  box-shadow:inset 0 1px 0 rgba(255,240,205,.35),inset 0 -2px 0 rgba(0,0,0,.18);transition:background .35s ease}
.tabbar .tab img{width:48px;height:48px;object-fit:contain;filter:drop-shadow(0 3px 3px rgba(0,0,0,.45));transition:transform .3s ease,translate .3s ease}
/* JOURNEY keeps its big size on every screen */
.tabbar .tab[data-tab=journey]{flex-grow:1.42}
.tabbar .tab[data-tab=journey] img{width:74px;height:74px;flex:none}
/* the map art is drawn on a slant: straighten it while its tab is not selected */
.tabbar .tab[data-tab=journey]:not(.on) img{transform:rotate(6deg)}
/* the two helmets are a wide drawing: give them more width so they match the other icons */
.tabbar .tab[data-tab=team] img{width:58px}
.tabbar .tab .tl{position:absolute;left:0;right:0;bottom:2px;text-align:center;opacity:0;transition:opacity .2s ease;font-family:Norse,serif;font-weight:700;font-size:15px;line-height:1;color:#2a2116;letter-spacing:.5px}
.tabbar .tab.on{background:linear-gradient(180deg,#e0cca5 0,#c9b48e 3px,#bea983 40%,#b29c75 75%,#8f7a58 100%)}
/* the selected tab lifts its icon to make room for its name */
.tabbar .tab.on img{transform:rotate(-8deg);translate:0 -10px}
.tabbar .tab[data-tab=journey].on img{translate:0 -21px}
.tabbar .tab.on .tl{opacity:1}
@media (prefers-reduced-motion:reduce){.tabbar *{animation:none!important;transition:none!important}}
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
    const t = TABS.find((x) => x.id === b.dataset.tab); if (!t || !t.href) return;
    const nav = b.closest('nav.tabbar');
    if(nav.dataset.navigating) return;
    nav.dataset.navigating='1';
    const from=nav.dataset.active;
    const slide=from==='journey' && t.id==='shop' ? 'left' :
      from==='shop' && t.id==='journey' ? 'right' : '';
    const reduced=(window.gameReduced?.() ?? matchMedia('(prefers-reduced-motion: reduce)').matches);
    if(slide && !reduced){
      document.documentElement.dataset.slide=slide;
      try{
        sessionStorage.setItem('tabSlide',JSON.stringify({
          path:new URL(t.href,location.href).pathname,dir:slide,at:Date.now()
        }));
      }catch{}
    }
    nav.querySelector('.tab.on')?.classList.remove('on');
    b.classList.add('on');
    if(!reduced) b.classList.add('tab-pulse');
    setTimeout(() => { location.href = t.href; }, reduced ? 0 : 140);
  });
  addEventListener('pageshow',e=>{if(e.persisted){delete document.documentElement.dataset.slide;document.querySelectorAll('nav.tabbar').forEach(n=>{delete n.dataset.navigating;n.querySelectorAll('.tab-pulse').forEach(b=>b.classList.remove('tab-pulse'));});}});
  new MutationObserver(scan).observe(document.documentElement, { childList: true, subtree: true });
  if (document.readyState !== 'loading') scan(); else document.addEventListener('DOMContentLoaded', scan);
})();
