// Ciornă pentru calcule: o foaie cu pătrățele pe care elevul scrie cu mouse-ul, degetul sau creionul.
// Liniile se țin ca liste de puncte, ca să le putem redesena la redimensionare și să putem da „Înapoi”.
export function mountCiorna(root) {
  root.innerHTML = `
    <div class="cn-bar">
      <span class="cn-title">Ciornă</span>
      <div class="cn-tools" role="group" aria-label="Unelte ciornă">
        <button type="button" data-tool="pen" aria-pressed="true">Pix</button>
        <button type="button" data-tool="eraser" aria-pressed="false">Radieră</button>
        <button type="button" data-undo>Înapoi</button>
        <button type="button" data-clear>Șterge tot</button>
      </div>
    </div>
    <div class="cn-sheet"><canvas aria-label="Ciornă pentru calcule. Scrie cu mouse-ul, cu degetul sau cu creionul."></canvas><p class="cn-hint">Scrie aici calculele.</p></div>`;
  const canvas = root.querySelector('canvas'), sheet = root.querySelector('.cn-sheet'), hint = root.querySelector('.cn-hint');
  const ctx = canvas.getContext('2d');
  let strokes = [], cur = null, tool = 'pen';
  const ink = getComputedStyle(document.documentElement).getPropertyValue('--ink').trim() || '#e9e6df';

  function paint(s) {
    const p = s.pts; if (!p.length) return;
    ctx.globalCompositeOperation = s.tool === 'eraser' ? 'destination-out' : 'source-over';
    ctx.strokeStyle = ink; ctx.fillStyle = ink; ctx.lineCap = ctx.lineJoin = 'round';
    if (p.length === 1) { ctx.beginPath(); ctx.arc(p[0].x, p[0].y, s.w / 2, 0, 7); ctx.fill(); return; }
    ctx.lineWidth = s.w; ctx.beginPath(); ctx.moveTo(p[0].x, p[0].y);
    for (let i = 1; i < p.length - 1; i++) { const mx = (p[i].x + p[i + 1].x) / 2, my = (p[i].y + p[i + 1].y) / 2; ctx.quadraticCurveTo(p[i].x, p[i].y, mx, my); }
    ctx.lineTo(p.at(-1).x, p.at(-1).y); ctx.stroke();
  }
  function redraw() { ctx.clearRect(0, 0, canvas.width, canvas.height); strokes.forEach(paint); hint.hidden = strokes.length > 0; }
  function fit() {
    const r = sheet.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(r.width * dpr); canvas.height = Math.round(r.height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); redraw();
  }
  const pos = e => { const r = canvas.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  canvas.addEventListener('pointerdown', e => {
    if (e.button > 0) return;
    try { canvas.setPointerCapture(e.pointerId); } catch {}
    const w = tool === 'eraser' ? 22 : e.pointerType === 'pen' ? 1.4 + 2 * (e.pressure || 0.5) : 2.2;
    cur = { tool, w, pts: [pos(e)] }; strokes.push(cur); hint.hidden = true; paint(cur);
  });
  canvas.addEventListener('pointermove', e => {
    if (!cur) return;
    const evs = e.getCoalescedEvents?.();
    for (const ev of evs?.length ? evs : [e]) cur.pts.push(pos(ev));
    redraw();
  });
  const end = () => { cur = null; };
  canvas.addEventListener('pointerup', end); canvas.addEventListener('pointercancel', end);

  root.querySelectorAll('[data-tool]').forEach(b => b.addEventListener('click', () => {
    tool = b.dataset.tool; root.querySelectorAll('[data-tool]').forEach(x => x.setAttribute('aria-pressed', x === b));
    sheet.classList.toggle('erasing', tool === 'eraser');
  }));
  root.querySelector('[data-undo]').addEventListener('click', () => { strokes.pop(); redraw(); });
  const clear = () => { strokes = []; redraw(); };
  root.querySelector('[data-clear]').addEventListener('click', clear);

  const ro = new ResizeObserver(fit); ro.observe(sheet);
  return { clear, destroy: () => ro.disconnect() };
}
