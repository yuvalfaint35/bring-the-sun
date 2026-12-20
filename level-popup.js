// ---- Level start popup (Yuval's wireframe): level name, target, moves + lives, choose boosters, a juicy PLAY.
// Opens over the map when a level is tapped. Uses levels.js, progress (campaign.js), roughen() (button-outline.js).
(function () {
  const RUNES = ['green', 'rose', 'orange', 'red', 'sand'];
  const BOOSTERS = [
    { id: 'hammer', name: 'HAMMER', img: 'assets/booster_hammer.png' },
    { id: 'spear', name: 'SPEAR', img: 'assets/booster_spear.png' },
    { id: 'chain', name: 'CHAIN', img: 'assets/booster_chain.png' }
  ];
  const picked = new Set(['hammer']);

  const css = document.createElement('style');
  css.textContent = `
#lvPop{position:absolute;inset:0;z-index:50;display:flex;align-items:center;justify-content:center;background:rgba(5,7,7,.72);
  font-family:Norse,serif;font-weight:700;animation:lvFade .25s ease-out}
#lvPop.out{animation:lvFade .2s ease-in reverse forwards}
#lvPop .panel{position:relative;width:318px;padding:10px 12px 14px;box-sizing:border-box;color:#2E4744;
  border-style:solid;border-width:16px;border-image:url(assets/parchment_blank.png) 46 fill / 16px stretch;
  filter:drop-shadow(0 10px 18px rgba(0,0,0,.55));animation:lvIn .5s cubic-bezier(.3,1.45,.5,1)}
#lvPop button{appearance:none;border:0;background:none;padding:0;margin:0;font:inherit;color:inherit;cursor:pointer;position:relative;isolation:isolate}
#lvPop button:focus-visible{outline:2px solid #FAC43C;outline-offset:3px}
#lvPop .rb{position:absolute;left:-4px;top:-4px;z-index:-1;overflow:visible;pointer-events:none}
#lvPop h2{margin:0 0 8px;text-align:center;font-size:38px;line-height:1;letter-spacing:1px}
#lvPop .x{position:absolute;right:-4px;top:-4px;width:40px;height:40px;display:flex;align-items:center;justify-content:center;color:#fff}
#lvPop .x .rb{filter:drop-shadow(0 3px 0 rgba(0,0,0,.4))}
#lvPop .x:active{transform:translateY(2px) scale(.95)}
#lvPop .x svg{width:16px;height:16px}
#lvPop .lbl{font-size:17px;margin:4px 2px 5px;letter-spacing:.5px}
#lvPop .target{position:relative;height:84px;display:flex;align-items:center;justify-content:center;gap:34px;border-radius:12px;
  background:rgba(46,71,68,.1);box-shadow:inset 0 2px 4px rgba(46,71,68,.18)}
#lvPop .goal{display:flex;align-items:center;gap:8px;font-size:30px;line-height:1}
#lvPop .goal img{width:52px;height:52px;object-fit:contain;filter:drop-shadow(0 3px 0 rgba(0,0,0,.25));animation:lvBounce .55s cubic-bezier(.3,1.5,.5,1) both}
#lvPop .goal small{font-size:20px;margin-right:-4px;opacity:.75}
#lvPop .stats{display:flex;gap:10px;margin:12px 0 4px}
#lvPop .stat{position:relative;isolation:isolate;flex:1;height:70px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px}
#lvPop .stat span{font-size:15px;letter-spacing:.5px;opacity:.8}
#lvPop .stat b{font-size:32px;line-height:1;display:flex;align-items:center;gap:6px}
#lvPop .stat b img{width:30px;height:28px;filter:drop-shadow(0 2px 0 rgba(0,0,0,.25))}
#lvPop .boosts{display:flex;justify-content:center;gap:34px;margin:22px 0 16px}
#lvPop .bst{display:flex;flex-direction:column;align-items:center;gap:5px;font-size:14px}
#lvPop .ring{width:58px;height:58px;border-radius:50%;display:flex;align-items:center;justify-content:center;transition:transform .15s}
#lvPop .ring img{width:58px;height:58px;object-fit:contain;filter:drop-shadow(0 3px 0 rgba(0,0,0,.3));transition:filter .2s}
#lvPop .bst.zero .ring img{filter:grayscale(1) brightness(1.05) drop-shadow(0 3px 0 rgba(0,0,0,.3))}
#lvPop .bst.on .ring{transform:translateY(-3px) scale(1.08)}
#lvPop .bst.on .ring img{filter:drop-shadow(0 5px 3px rgba(0,0,0,.3)) drop-shadow(0 0 7px rgba(250,196,60,.85))}
#lvPop .bst:active .ring{transform:scale(.93)}
#lvPop .bst:not(.on):not(.zero) .ring img{filter:brightness(.88) drop-shadow(0 3px 0 rgba(0,0,0,.3))}
#lvPop .badge{position:absolute;top:-6px;right:-8px;min-width:26px;height:26px;padding:5px 5px 0;box-sizing:border-box;text-align:center;font-size:16px;line-height:1;color:#fff;isolation:isolate}
#lvPop .badge.plus{font-size:22px;padding-top:3px}
#lvPop .play{display:block;width:100%;height:62px;color:#fff;font-size:34px;letter-spacing:2px;padding-top:4px;overflow:visible;
  animation:lvBreath 1.6s ease-in-out .6s infinite;transition:transform .1s}
#lvPop .play .shine{position:absolute;inset:0;overflow:hidden;border-radius:14px;pointer-events:none}
#lvPop .play .shine i{position:absolute;top:-10px;left:0;width:46px;height:90px;background:linear-gradient(90deg,rgba(255,255,255,0),rgba(255,255,255,.35),rgba(255,255,255,0));
  animation:lvShine 2.6s ease-in-out 1s infinite}
#lvPop .play:active{animation:none;transform:translateY(3px) scale(.95)}
#lvPop .play .rb{filter:drop-shadow(0 4px 0 rgba(0,0,0,.45)) drop-shadow(0 0 10px rgba(250,196,60,.45))}
#lvPop .spk{position:absolute;width:14px;height:14px;pointer-events:none;background:#FFE9A8;filter:drop-shadow(0 0 4px #FAC43C);
  clip-path:polygon(50% 0,62% 38%,100% 50%,62% 62%,50% 100%,38% 62%,0 50%,38% 38%)}
@keyframes lvFade{from{opacity:0}to{opacity:1}}
@keyframes lvIn{0%{transform:translateY(60px) scale(.7);opacity:0}100%{transform:none;opacity:1}}
@keyframes lvBounce{0%{transform:scale(0)}100%{transform:scale(1)}}
@keyframes lvBreath{0%,100%{transform:scale(1)}50%{transform:scale(1.045)}}
@keyframes lvShine{0%{transform:translateX(-60px) skewX(-18deg)}45%,100%{transform:translateX(320px) skewX(-18deg)}}
@keyframes lvPress{0%{transform:scale(1)}35%{transform:scale(.9,.86)}70%{transform:scale(1.1,1.06)}100%{transform:scale(1)}}
@media (prefers-reduced-motion:reduce){#lvPop *,#lvPop{animation:none!important}}`;
  document.head.append(css);

  function el(html) { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstChild; }

  window.openLevelPopup = function (level, onPlay) {
    const phone = document.getElementById('phone');
    if (!phone || phone.querySelector('#lvPop')) return;
    const cfg = levels[level - 1];
    const owned = BoosterStore.get();
    for (const id of [...picked]) if (!owned[id]) picked.delete(id);
    const rune = RUNES[cfg.rune];
    const pop = el(`
<div id="lvPop" role="dialog" aria-modal="true" aria-labelledby="lvTitle">
  <div class="panel">
    <button class="x" aria-label="Close"><svg viewBox="0 0 16 16"><path d="M2 2.4L14 13.6M14 2.2L2.2 13.8" stroke="#fff" stroke-width="2.6" stroke-linecap="round" fill="none"/></svg></button>
    <h2 id="lvTitle">LEVEL ${level}</h2>
    <div class="lbl">TARGET</div>
    <div class="target">
      <div class="goal" aria-label="${cfg.bears.length} bears"><img src="assets/board/bear.png" alt=""><small>×</small>${cfg.bears.length}</div>
      <div class="goal" aria-label="${cfg.target} ${rune} runes"><img src="assets/board/${rune}.png" alt="" style="animation-delay:.12s"><small>×</small>${cfg.target}</div>
    </div>
    <div class="stats">
      <div class="stat"><span>MOVES</span><b>${cfg.moves}</b></div>
      <div class="stat"><span>LIVES</span><b><img src="assets/hud_heart.png" alt="">${progress.lives}</b></div>
    </div>
    <div class="boosts"></div>
    <button class="play">PLAY<span class="shine"><i></i></span></button>
  </div>
</div>`);
    const box = pop.querySelector('.boosts');
    BOOSTERS.forEach((b) => {
      const n = owned[b.id] || 0;
      // choosing a booster spends one: the count goes down; un-choosing gives it back
      const left = () => n - (picked.has(b.id) ? 1 : 0);
      const btn = el(`<button class="bst${n ? '' : ' zero'}${n && picked.has(b.id) ? ' on' : ''}" aria-pressed="${n > 0 && picked.has(b.id)}"
        aria-label="${b.name}${n ? '' : ', none left — get more in the shop'}">
        <span class="ring" style="position:relative"><img src="${b.img}" alt=""><span class="badge${n ? '' : ' plus'}">${n ? left() : '+'}</span></span>${b.name}</button>`);
      btn.onclick = () => {
        if (!n) { location.href = 'shop.html?back=' + level; return; }
        picked.has(b.id) ? picked.delete(b.id) : picked.add(b.id);
        btn.classList.toggle('on', picked.has(b.id)); btn.setAttribute('aria-pressed', picked.has(b.id));
        const badge = btn.querySelector('.badge');
        badge.lastChild.textContent = left();
        badge.animate([{ scale: 1 }, { scale: 1.45 }, { scale: 1 }], { duration: 300, easing: 'cubic-bezier(.3,1.5,.5,1)' });
        btn.querySelector('.ring').animate([{ scale: 1 }, { scale: 1.15 }, { scale: 1 }], 260);
      };
      box.append(btn);
    });
    phone.append(pop);

    // Yuval's shaky line on everything that is a frame or a button
    pop.querySelectorAll('.stat').forEach((s) => roughen(s, { fill: 'rgba(255,255,255,.12)', stroke: '#2E4744', sw: 2.4, r: 12 }));
    pop.querySelectorAll('.badge').forEach((b) => roughen(b, { r: 13, amp: 1, sw: 2.2 }));
    roughen(pop.querySelector('.play'), { r: 14, sw: 3, amp: 1.6 });
    roughen(pop.querySelector('.x'), { r: 20, sw: 2.6, amp: 1.2 });

    const close = () => { pop.classList.add('out'); setTimeout(() => pop.remove(), 200); };
    pop.querySelector('.x').onclick = close;
    pop.addEventListener('click', (e) => { if (e.target === pop) close(); });
    pop.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
    const play = pop.querySelector('.play');
    play.onclick = () => {
      if (play.disabled) return; play.disabled = true;
      play.style.animation = 'lvPress .32s ease-out';
      // a burst of sun sparks from the button
      const r = play.getBoundingClientRect(), p = pop.getBoundingClientRect(), s = p.width / pop.offsetWidth;
      const cx = (r.left + r.width / 2 - p.left) / s, cy = (r.top + r.height / 2 - p.top) / s;
      for (let i = 0; i < 14; i++) {
        const k = document.createElement('i'); k.className = 'spk'; k.style.left = cx - 7 + 'px'; k.style.top = cy - 7 + 'px'; pop.append(k);
        const a = (i / 14) * Math.PI * 2, d = 70 + Math.random() * 70;
        k.animate([{ transform: 'translate(0,0) scale(1.3)', opacity: 1 }, { transform: `translate(${Math.cos(a) * d * 1.6}px,${Math.sin(a) * d}px) scale(.2) rotate(180deg)`, opacity: 0 }],
          { duration: 650, easing: 'cubic-bezier(.15,.7,.3,1)', fill: 'forwards' });
      }
      const chosen = [...picked].filter((id) => owned[id]);
      chosen.forEach((id) => owned[id]--); BoosterStore.set(owned);   // chosen boosters go into the round
      setTimeout(() => { pop.remove(); onPlay(chosen); }, 420);
    };
  };
})();
