// ---- Yuval's hand-drawn line: a shaky rounded outline for buttons and count badges
function roughPath(w, h, r, seed, amp) {
  let x = seed * 9301 + 49297; const rnd = () => ((x = (x * 9301 + 49297) % 233280) / 233280);
  const ph = [rnd() * 6.28, rnd() * 6.28, rnd() * 6.28], fr = [0.09 + rnd() * 0.05, 0.23 + rnd() * 0.08, 0.6 + rnd() * 0.2];
  r = Math.min(r, w / 2, h / 2);
  const sw = w - 2 * r, sh = h - 2 * r, arc = Math.PI * r / 2, L = 2 * sw + 2 * sh + 4 * arc;
  const at = (t) => { // point + outward normal along the rounded rect, starting top-left after the corner
    const segs = [[sw, 'T'], [arc, 'TR'], [sh, 'R'], [arc, 'BR'], [sw, 'B'], [arc, 'BL'], [sh, 'L'], [arc, 'TL']];
    for (const [len, k] of segs) {
      if (t <= len || k === 'TL') {
        const a = len ? t / len : 0;
        if (k === 'T') return [r + a * sw, 0, 0, -1];
        if (k === 'R') return [w, r + a * sh, 1, 0];
        if (k === 'B') return [w - r - a * sw, h, 0, 1];
        if (k === 'L') return [0, h - r - a * sh, -1, 0];
        const c = { TR: [w - r, r, -Math.PI / 2], BR: [w - r, h - r, 0], BL: [r, h - r, Math.PI / 2], TL: [r, r, Math.PI] }[k];
        const ang = c[2] + a * Math.PI / 2, nx = Math.cos(ang), ny = Math.sin(ang);
        return [c[0] + nx * r, c[1] + ny * r, nx, ny];
      }
      t -= len;
    }
  };
  const n = Math.max(24, Math.round(L / 3.5)); let d = '';
  for (let i = 0; i <= n; i++) {
    const t = (i % n) / n * L, [px, py, nx, ny] = at(t);
    const o = amp * (0.55 * Math.sin(t * fr[0] + ph[0]) + 0.3 * Math.sin(t * fr[1] + ph[1]) + 0.15 * Math.sin(t * fr[2] + ph[2]));
    d += (i ? 'L' : 'M') + (px + nx * o + 4).toFixed(1) + ' ' + (py + ny * o + 4).toFixed(1);
  }
  return d + 'Z';
}
let roughSeed = 1;
function roughen(el, opt) {
  const o = Object.assign({ fill: '#121a19', stroke: '#fff', sw: 2.6, r: 12, amp: 1.4 }, opt || {});
  el.querySelector(':scope > .rb')?.remove();
  const w = el.offsetWidth, h = el.offsetHeight; if (!w || !h) return;
  const seed = el.dataset.seed || (el.dataset.seed = roughSeed++);
  const NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('class', 'rb'); svg.setAttribute('width', w + 8); svg.setAttribute('height', h + 8); svg.setAttribute('aria-hidden', 'true');
  const p = document.createElementNS(NS, 'path'); p.setAttribute('d', roughPath(w, h, o.r, +seed, o.amp));
  p.setAttribute('fill', o.fill); p.setAttribute('stroke', o.stroke); p.setAttribute('stroke-width', o.sw); p.setAttribute('stroke-linejoin', 'round');
  // a second, thinner pass slightly off the first: the line of a hand that went round twice
  const p2 = document.createElementNS(NS, 'path'); p2.setAttribute('d', roughPath(w, h, o.r, +seed + 7, o.amp * 1.3));
  p2.setAttribute('fill', 'none'); p2.setAttribute('stroke', o.stroke); p2.setAttribute('stroke-width', o.sw * 0.45); p2.setAttribute('stroke-opacity', '0.8');
  svg.append(p, p2); el.prepend(svg);
}
