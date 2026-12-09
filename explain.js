// „Explică-mi”: elevul alege o zonă din pagină, iar AI-ul o explică.
// Pe ecran lat se trage un dreptunghi; pe telefon apare un cadru fix, pagina se derulează pe sub el, iar cadrul se ajustează din colțuri.
// Din zonă se trimit textul și formulele exact cum sunt (LaTeX din KaTeX), plus o imagine doar dacă zona prinde un desen (canvas).
import { CHAPTERS } from './data.js';

const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const touchFirst = () => matchMedia('(pointer: coarse)').matches || innerWidth < 720;

export function initExplain() {
  const btn = document.createElement('button');
  btn.type = 'button'; btn.className = 'ex-fab';
  btn.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="2.2" fill="currentColor"/></svg><span>Explică-mi</span>';
  btn.setAttribute('aria-label', 'Explică-mi o porțiune din pagină cu AI');
  btn.addEventListener('click', () => (touchFirst() ? frameMode() : dragMode()));
  document.body.append(btn);
  addEventListener('keydown', e => { if (e.key === 'Escape') closeAll(); });
  addEventListener('hashchange', closeAll);
}

/* ---------- selecția ---------- */
function dragMode() {
  closeAll();
  const ov = el('div', 'ex-overlay', '<p class="ex-tip">Trage un dreptunghi peste ce nu înțelegi. <kbd>Esc</kbd> ca să renunți.</p><div class="ex-rect" hidden></div>');
  document.body.append(ov);
  const rect = ov.querySelector('.ex-rect');
  let x0, y0;
  ov.addEventListener('pointerdown', e => { x0 = e.clientX; y0 = e.clientY; ov.setPointerCapture(e.pointerId); rect.hidden = false; place(rect, x0, y0, x0, y0); });
  ov.addEventListener('pointermove', e => { if (x0 != null) place(rect, x0, y0, e.clientX, e.clientY); });
  ov.addEventListener('pointerup', e => {
    if (x0 == null) return;
    const r = box(x0, y0, e.clientX, e.clientY); x0 = null;
    if (r.width < 12 || r.height < 12) { rect.hidden = true; return; }
    ov.remove(); ask(r);
  });
}

function frameMode() {
  closeAll();
  const w = Math.min(innerWidth - 32, 360), h = Math.min(innerHeight * 0.32, 240);
  const ov = el('div', 'ex-frame-layer', `
    <div class="ex-frame" style="left:${(innerWidth - w) / 2}px;top:${innerHeight * 0.22}px;width:${w}px;height:${h}px">
      <i data-c="nw"></i><i data-c="ne"></i><i data-c="sw"></i><i data-c="se"></i>
    </div>
    <div class="ex-frame-bar"><p>Derulează pagina pe sub cadru și trage de colțuri.</p><div><button type="button" class="btn ghost" data-cancel>Renunță</button><button type="button" class="btn primary" data-go>Explică</button></div></div>`);
  document.body.append(ov);
  const fr = ov.querySelector('.ex-frame');
  fr.querySelectorAll('i').forEach(h => h.addEventListener('pointerdown', e => {
    e.preventDefault(); h.setPointerCapture(e.pointerId);
    const c = h.dataset.c, s = fr.getBoundingClientRect(), sx = e.clientX, sy = e.clientY;
    const move = ev => {
      const dx = ev.clientX - sx, dy = ev.clientY - sy;
      let { left, top, right, bottom } = s;
      if (c.includes('w')) left = Math.min(left + dx, right - 60); else right = Math.max(right + dx, left + 60);
      if (c.includes('n')) top = Math.min(top + dy, bottom - 50); else bottom = Math.max(bottom + dy, top + 50);
      Object.assign(fr.style, { left: `${Math.max(4, left)}px`, top: `${Math.max(4, top)}px`, width: `${Math.min(innerWidth - 4, right) - Math.max(4, left)}px`, height: `${bottom - Math.max(4, top)}px` });
    };
    h.addEventListener('pointermove', move);
    h.addEventListener('pointerup', () => h.removeEventListener('pointermove', move), { once: true });
  }));
  ov.querySelector('[data-cancel]').onclick = closeAll;
  ov.querySelector('[data-go]').onclick = () => { const r = fr.getBoundingClientRect(); ov.remove(); ask(r); };
}

/* ---------- ce se trimite ---------- */
const hit = (a, b) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
function collect(r) {
  const app = document.getElementById('app'), parts = [], seenTex = new Set();
  const walker = document.createTreeWalker(app, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT, {
    acceptNode: n => n.nodeType === 1
      ? (n.classList.contains('katex') ? NodeFilter.FILTER_ACCEPT : n.matches('script,style,svg,canvas,.ex-fab,[hidden]') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_SKIP)
      : (n.parentElement.closest('.katex') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT),
  });
  const range = document.createRange();
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    if (n.nodeType === 1) {   // formulă KaTeX: trimitem sursa LaTeX
      if (!hit(n.getBoundingClientRect(), r) || seenTex.has(n)) continue;
      seenTex.add(n);
      const tex = n.querySelector('annotation[encoding="application/x-tex"]')?.textContent;
      if (tex) parts.push(` \\(${tex.trim()}\\) `);
      continue;
    }
    if (!n.textContent.trim()) continue;
    range.selectNodeContents(n);
    if ([...range.getClientRects()].some(c => hit(c, r))) parts.push(n.textContent);
  }
  const text = parts.join(' ').replace(/[ \t]+/g, ' ').replace(/\s*\n\s*/g, '\n').trim();
  return { text, image: snapshot(r), lesson: lessonText() };
}

// Imagine doar din desenele (canvas) prinse în zonă: motorul 3D, laboratoarele, ciorna
function snapshot(r) {
  const cv = [...document.querySelectorAll('#app canvas')].filter(c => c.width && hit(c.getBoundingClientRect(), r));
  if (!cv.length) return '';
  const scale = Math.min(1, 1024 / Math.max(r.width, r.height));
  const out = document.createElement('canvas'); out.width = Math.round(r.width * scale); out.height = Math.round(r.height * scale);
  const g = out.getContext('2d'); g.fillStyle = '#11151b'; g.fillRect(0, 0, out.width, out.height);
  for (const c of cv) {
    const b = c.getBoundingClientRect(), kx = c.width / b.width, ky = c.height / b.height;
    const ix = Math.max(b.left, r.left), iy = Math.max(b.top, r.top), iw = Math.min(b.right, r.right) - ix, ih = Math.min(b.bottom, r.bottom) - iy;
    try { g.drawImage(c, (ix - b.left) * kx, (iy - b.top) * ky, iw * kx, ih * ky, (ix - r.left) * scale, (iy - r.top) * scale, iw * scale, ih * scale); } catch { return ''; }
  }
  return out.toDataURL('image/jpeg', 0.85);
}

// Lecția deschisă acum, ca AI-ul să folosească aceleași notații
function lessonText() {
  const [ch, id] = location.hash.replace(/^#\/?/, '').split('/'), c = CHAPTERS.find(x => x.id === ch), l = c?.lessons.find(x => x.id === id);
  if (!l) return c ? `Capitolul ${c.tag}: ${c.title}. ${c.blurb}` : '';
  const strip = s => String(s).replace(/<[^>]+>/g, '');
  return `${c.title} – ${l.title}\n` + l.blocks.map(b => b.t === 'f' ? b.items.map(([n, f]) => `${n}: \\(${f}\\)`).join('\n') : b.t === 'list' ? b.items.map(strip).join('\n') : b.html ? strip(b.html) : '').filter(Boolean).join('\n');
}

/* ---------- panoul cu răspunsul ---------- */
function ask(r) {
  const sel = collect(r);
  const panel = el('aside', 'ex-panel', `
    <div class="ex-head"><b>Explicație</b><button type="button" class="ex-close" aria-label="Închide">×</button></div>
    <div class="ex-body" aria-live="polite">
      <details class="ex-sel"><summary>Ce ai selectat</summary><div>${sel.text ? esc(sel.text) : '<i>(doar figura)</i>'}${sel.image ? `<img src="${sel.image}" alt="Figura selectată">` : ''}</div></details>
      <div class="ex-chat"></div>
    </div>
    <form class="ex-ask"><input name="q" maxlength="600" placeholder="Întreabă mai departe…" autocomplete="off" aria-label="Întrebare suplimentară"><button class="btn primary" type="submit">Trimite</button></form>
    <p class="ex-note">AI-ul poate greși. Verifică în lecție și în barem.</p>`);
  document.body.append(panel);
  requestAnimationFrame(() => panel.classList.add('open'));
  panel.querySelector('.ex-close').onclick = closeAll;
  const chat = panel.querySelector('.ex-chat'), form = panel.querySelector('.ex-ask'), history = [];
  if (!sel.text && !sel.image) { chat.innerHTML = '<p class="ex-err">Zona aleasă nu conține text sau figuri. Încearcă din nou, peste conținutul lecției.</p>'; form.hidden = true; return; }

  const send = async question => {
    const wait = el('p', 'ex-wait', 'Se gândește…'); chat.append(wait); form.elements.q.disabled = true;
    try {
      const res = await fetch('/api/explain', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...sel, question, history }) });
      const data = await res.json().catch(() => ({}));
      wait.remove();
      if (!res.ok) { chat.append(el('p', 'ex-err', esc(data.error || 'Ceva n-a mers. Încearcă din nou.'))); return; }
      if (question) history.push({ role: 'user', text: question });
      history.push({ role: 'model', text: data.answer });
      const a = el('div', 'ex-answer', md(data.answer)); chat.append(a);
      window.renderMathInElement?.(a, { delimiters: [{ left: '\\(', right: '\\)', display: false }, { left: '\\[', right: '\\]', display: true }], throwOnError: false });
    } catch {
      wait.remove(); chat.append(el('p', 'ex-err', 'Nu am putut contacta serverul. Verifică internetul.'));
    } finally { form.elements.q.disabled = false; }
  };
  form.onsubmit = e => {
    e.preventDefault(); const q = form.elements.q.value.trim(); if (!q) return;
    chat.append(el('p', 'ex-q', esc(q))); form.reset(); send(q);
  };
  send('');
}

// Markdown minimal: paragrafe, liste „- ”, **îngroșat**. HTML-ul e scăpat întâi; LaTeX-ul rămâne pentru KaTeX.
function md(s) {
  return esc(s).split(/\n{2,}/).map(block => {
    const lines = block.split('\n');
    const inline = t => t.replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
    if (lines.every(l => /^\s*[-*] /.test(l))) return `<ul>${lines.map(l => `<li>${inline(l.replace(/^\s*[-*] /, ''))}</li>`).join('')}</ul>`;
    return `<p>${inline(lines.join('<br>'))}</p>`;
  }).join('');
}

/* ---------- utilitare ---------- */
function el(tag, cls, html) { const e = document.createElement(tag); e.className = cls; e.innerHTML = html; return e; }
function box(x0, y0, x1, y1) { return new DOMRect(Math.min(x0, x1), Math.min(y0, y1), Math.abs(x1 - x0), Math.abs(y1 - y0)); }
function place(n, x0, y0, x1, y1) { const r = box(x0, y0, x1, y1); Object.assign(n.style, { left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px` }); }
function closeAll() { document.querySelectorAll('.ex-overlay, .ex-frame-layer, .ex-panel').forEach(n => n.remove()); }
