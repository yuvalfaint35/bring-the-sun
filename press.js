// ---- Real pressed feel for every button: it sinks and squashes under the finger, and springs back on release.
// Uses the separate translate / scale properties, so it adds to whatever transform a button already has.
(function () {
  // sel: the button. part: what really moves, when it isn't the button itself. shadow: the part that casts the drop shadow.
  // depth: px it sinks. squash: [width, height] while held. leaves: its click closes the screen it is on.
  const WIDE = [.975, .9], ROUND = [.86, .82];
  const KINDS = [
    { sel: '.tabbar .tab', depth: 4, squash: [.97, .93] },
    { sel: '[data-level]', depth: 5, squash: [.93, .87], shadow: 'img', leaves: true },
    { sel: '#lvPop .play', depth: 5, squash: WIDE },
    { sel: '#lvPop .bst', part: '.ring', depth: 3, squash: ROUND },
    { sel: '#pause', pseudo: '::after', depth: 3, squash: ROUND, leaves: true },
    { sel: '#hammer,.picked-booster', depth: 3, squash: ROUND },
    { sel: '#lvPop .x,#review,#backToLevel', depth: 3, squash: ROUND, leaves: true },
    { sel: '#continue', depth: 5, squash: [.96, .91], leaves: true },
    { sel: '#menu button,#outcome button,#dlg button,#replay,.game-dialog button', depth: 4, squash: WIDE, leaves: true },
    { sel: '[data-buy]', depth: 4, squash: [.96, .89] }
  ];
  const DOWN = 70, HOLD = 90, SPRING = 380, LEAVE = 190;
  const reduced = () => window.gameReduced?.() ?? matchMedia('(prefers-reduced-motion: reduce)').matches;
  // The same shadow, squeezed to nothing: the button now touches the stone under it.
  const flat = (f) => f.replace(/(drop-shadow\([^)]*\) )0px (\d+(?:\.\d+)?)px 0px\)/, '$10px 0px 0px)');
  let held = null;

  function find(target) {
    const b = target.closest?.('button'); if (!b || b.disabled) return null;
    const kind = KINDS.find((k) => b.matches(k.sel)); return kind && { b, kind };
  }
  function press(b, kind) {
    b._press?.stop();
    const el = kind.part ? b.querySelector(kind.part) : b, lit = kind.shadow ? b.querySelector(kind.shadow) : el;
    const quiet = reduced(), pseudoElement = kind.pseudo, t0 = performance.now(), runs = [];
    const css = getComputedStyle(lit, pseudoElement).filter, base = css === 'none' ? '' : css + ' ';
    const rest = base + 'brightness(1)', dark = flat(base) + 'brightness(.86)';
    const [w, h] = kind.squash, d = kind.depth;
    const run = (node, frames, o) => { const a = node.animate(frames, { pseudoElement, ...o }); runs.push(a); return a; };
    b.style.animationPlayState = 'paused';           // a breathing button holds still under the finger
    if (!quiet) run(el, [{ translate: '0 0', scale: '1' }, { translate: '0 ' + d + 'px', scale: w + ' ' + h }], { duration: DOWN, easing: 'cubic-bezier(.2,.8,.4,1)', fill: 'forwards' });
    run(lit, [{ filter: rest }, { filter: dark }], { duration: DOWN, fill: 'forwards' });
    let timer, done = false;
    const stop = () => { clearTimeout(timer); done = true; runs.forEach((a) => a.cancel()); b.style.animationPlayState = ''; if (b._press === me) b._press = null; };
    const release = () => {
      if (done) return; done = true;
      // a very quick tap still goes all the way down first
      timer = setTimeout(() => {
        const old = runs.splice(0);
        const last = run(lit, [{ filter: dark }, { filter: rest }], { duration: 130, easing: 'ease-out' });
        const end = quiet ? last : run(el, [
          { translate: '0 ' + d + 'px', scale: w + ' ' + h, easing: 'cubic-bezier(.2,.7,.4,1)' },
          { translate: '0 ' + -d * .5 + 'px', scale: 1 + (1 - w) * .45 + ' ' + (1 + (1 - h) * .5), offset: .34, easing: 'ease-in-out' },
          { translate: '0 ' + d * .18 + 'px', scale: 1 - (1 - w) * .18 + ' ' + (1 - (1 - h) * .2), offset: .66, easing: 'ease-in-out' },
          { translate: '0 0', scale: '1' }
        ], { duration: SPRING });
        old.forEach((a) => a.cancel());
        end.onfinish = stop;
      }, Math.max(0, HOLD - (performance.now() - t0)));
    };
    const me = b._press = { release, stop };
    return me;
  }

  addEventListener('pointerdown', (e) => {
    if (e.button || !e.isPrimary) return;
    const hit = find(e.target); if (!hit) return;
    held?.p.release();
    const r = hit.b.getBoundingClientRect();
    held = { ...hit, p: press(hit.b, hit.kind), r, id: e.pointerId };
    // the button shrinks under the finger: keep the tap even when it started right at the edge
    try { hit.b.setPointerCapture(e.pointerId); } catch {}
  }, true);
  addEventListener('pointermove', (e) => {
    if (!held || e.pointerId !== held.id) return;
    const { r } = held, m = 14;
    if (e.clientX < r.left - m || e.clientX > r.right + m || e.clientY < r.top - m || e.clientY > r.bottom + m) {
      held.p.release(); held.b._slipped = true; held = null;      // slid off: it comes up and nothing happens
    }
  }, true);
  const up = (e) => {
    if (held && e.pointerId === held.id) { held.p.release(); held = null; }
    const all = document.querySelectorAll('button'); setTimeout(() => all.forEach((b) => { b._slipped = false; }), 0);
  };
  addEventListener('pointerup', up, true);
  addEventListener('pointercancel', up, true);
  addEventListener('blur', () => { held?.p.release(); held = null; });

  addEventListener('click', (e) => {
    if (!e.isTrusted) return;
    const hit = find(e.target); if (!hit) return;
    const { b, kind } = hit;
    if (b._slipped) { e.preventDefault(); e.stopImmediatePropagation(); return; }
    if (!e.detail) press(b, kind).release();          // keyboard
    if (!kind.leaves || reduced()) return;
    // let it be seen coming back up before its screen goes away
    e.preventDefault(); e.stopImmediatePropagation();
    if (b._going) return; b._going = true;
    setTimeout(() => { b._going = false; if (b.isConnected) b.click(); }, LEAVE);
  }, true);

  const st = document.createElement('style');
  st.textContent = 'button{touch-action:manipulation;-webkit-tap-highlight-color:transparent;-webkit-user-select:none;user-select:none}';
  document.head.append(st);
})();
