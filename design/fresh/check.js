// Layout check for the screens boards: paste into the page (or run through the Browser pane) after it has loaded.
// Reports, per phone: text boxes that overlap other text or a picture, text cut by its own box,
// and anything that reaches past the phone's body (under the status bar or the tab bar, or off the side).
(() => {
  const out = [];
  const caps = [...document.querySelectorAll('.cap')].map(c => c.textContent);
  document.querySelectorAll('.phone').forEach((ph, i) => {
    const name = (ph.classList.contains('night') ? 'night ' : 'day ') + (caps[i] || i);
    const body = ph.querySelector('.body').getBoundingClientRect();
    // Text boxes: the tight box of each element's own text, measured with a Range.
    const texts = [];
    const walker = document.createTreeWalker(ph.querySelector('.body'), NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const n = walker.currentNode;
      if (!n.textContent.trim()) continue;
      const el = n.parentElement;
      const cs = getComputedStyle(el);
      if (cs.visibility === 'hidden' || cs.display === 'none') continue;
      const r = document.createRange(); r.selectNodeContents(n);
      // Clip to the nearest ancestor that hides overflow, so lines hidden by a clamp or an ellipsis don't count.
      let clip = null;
      for (let a = el; a && !a.classList.contains('body'); a = a.parentElement) { const s = getComputedStyle(a); if (s.overflow !== 'visible' || s.overflowY !== 'visible') { clip = a.getBoundingClientRect(); break; } }
      for (const b0 of r.getClientRects()) {
        const b = clip ? { left: Math.max(b0.left, clip.left), right: Math.min(b0.right, clip.right), top: Math.max(b0.top, clip.top), bottom: Math.min(b0.bottom, clip.bottom) } : b0;
        if (b.right - b.left > 1 && b.bottom - b.top > 1) texts.push({ el, b, t: n.textContent.trim().slice(0, 28) });
      }
    }
    const pics = [...ph.querySelectorAll('.body img')].map(el => ({ el, b: el.getBoundingClientRect() }));
    const hit = (a, b, pad = 1) => a.left < b.right - pad && b.left < a.right - pad && a.top < b.bottom - pad && b.top < a.bottom - pad;
    for (let a = 0; a < texts.length; a++) for (let b = a + 1; b < texts.length; b++) {
      const A = texts[a], B = texts[b];
      if (A.el === B.el || A.el.contains(B.el) || B.el.contains(A.el)) continue;
      if (hit(A.b, B.b, 2)) out.push(`${name}: text "${A.t}" overlaps "${B.t}"`);
    }
    for (const T of texts) for (const P of pics) {
      // Valluvar's picture is mostly empty; only flag text over its middle (where he is drawn).
      const pb = P.b, core = { left: pb.left + pb.width * .2, right: pb.right - pb.width * .2, top: pb.top + pb.height * .05, bottom: pb.bottom - pb.height * .1 };
      if (hit(T.b, core)) out.push(`${name}: text "${T.t}" sits over Valluvar`);
    }
    // Text cut by its box: overflow that isn't an intended ellipsis or line clamp.
    ph.querySelectorAll('.body *').forEach(el => {
      const cs = getComputedStyle(el);
      if (!el.childNodes.length || el.tagName === 'svg' || el.closest('svg')) return;
      const intended = cs.textOverflow === 'ellipsis' || cs.webkitLineClamp !== 'none';
      if (!intended && (cs.overflow === 'hidden' || cs.overflowX === 'hidden') && el.scrollWidth > el.clientWidth + 1 && !el.classList.contains('body'))
        out.push(`${name}: "${el.textContent.trim().slice(0, 28)}" is cut on the right (${el.scrollWidth} > ${el.clientWidth})`);
    });
    // Past the body: text, cards and buttons below the tab bar's top, above the status bar, or off the sides.
    for (const T of texts) {
      if (T.b.bottom > body.bottom + 0.5) out.push(`${name}: text "${T.t}" runs under the tab bar / off the bottom (${Math.round(T.b.bottom - body.bottom)}px)`);
      if (T.b.top < body.top - 0.5) out.push(`${name}: text "${T.t}" runs under the status bar`);
      if (T.b.right > body.right + 0.5 || T.b.left < body.left - 0.5) out.push(`${name}: text "${T.t}" runs off the side`);
    }
    ph.querySelectorAll('.pill, .silk, .card, .leaf, .chip').forEach(el => {
      const b = el.getBoundingClientRect();
      if (b.bottom > body.bottom + 0.5) out.push(`${name}: ${el.className} "${el.textContent.trim().slice(0, 20)}" runs under the tab bar (${Math.round(b.bottom - body.bottom)}px)`);
      if (b.right > body.right + 0.5) out.push(`${name}: ${el.className} "${el.textContent.trim().slice(0, 20)}" runs off the side`);
    });
    // Breathing room: the last element should end at least 10px above the tab bar.
    const last = Math.max(...[...ph.querySelector('.body').querySelectorAll('*')].filter(e => !e.closest('svg') && e.tagName !== 'IMG' && !e.classList.contains('scene') && !e.classList.contains('glow') && !e.closest('.dock')).map(e => e.getBoundingClientRect().bottom));
    if (last > body.bottom - 10 && last <= body.bottom + 0.5) out.push(`${name}: content ends ${Math.round(body.bottom - last)}px above the tab bar (tight)`);
  });
  // Tab labels: each fits its tab.
  document.querySelectorAll('.phone').forEach((ph, i) => ph.querySelectorAll('.tab').forEach(t => {
    if (t.scrollWidth > t.clientWidth + 1) out.push(`${(ph.classList.contains('night') ? 'night ' : 'day ') + (caps[i] || i)}: tab "${t.textContent}" is cut (${t.scrollWidth} > ${t.clientWidth})`);
  }));
  // Any element whose content is wider than itself (nowrap text pushing out of a tile, a pill or a chip).
  document.querySelectorAll('.phone .body *').forEach(el => {
    if (el.closest('svg') || !el.children.length && !el.textContent.trim()) return;
    const cs = getComputedStyle(el);
    if (cs.whiteSpace === 'nowrap' && cs.textOverflow !== 'ellipsis' && el.scrollWidth > el.clientWidth + 1 && cs.display !== 'inline')
      out.push(`nowrap text "${el.textContent.trim().slice(0, 28)}" is wider than its box (${el.scrollWidth} > ${el.clientWidth})`);
  });
  return out.length ? out : ['no problems found'];
})();
