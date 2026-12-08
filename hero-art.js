// Ilustrația din hero: trei scene din linii luminoase, câte una pe capitol.
// A: pendul (θ = θ₀ sin ωt), B: ciclul Otto (adiabate pV^γ = const, γ = 1,4, și izocore),
// C: circuit simplu cu curent care curge. Se mișcă ușor după cursor; la „mișcare redusă” stă pe loc.
const NS = 'http://www.w3.org/2000/svg';

function ottoPath(x, y) {
  // Ciclul Otto: compresie adiabatică 1→2, încălzire izocoră 2→3, destindere adiabatică 3→4, răcire izocoră 4→1.
  const g = 1.4, r = 3, V1 = 3, V2 = V1 / r, p1 = 0.2, p2 = p1 * r ** g, p3 = 1.3, p4 = p3 / r ** g;
  const ad = (pa, Va, from, to, n = 32) => Array.from({ length: n + 1 }, (_, i) => { const V = from + (to - from) * i / n; return [V, pa * (Va / V) ** g]; });
  const pts = [...ad(p1, V1, V1, V2), [V2, p3], ...ad(p3, V2, V2, V1), [V1, p4]];
  return pts.map(([V, p], i) => `${i ? 'L' : 'M'}${x(V).toFixed(1)},${y(p).toFixed(1)}`).join('') + 'Z';
}
// Stările 1–4 ale aceluiași ciclu (pentru proiecțiile punctate pe axe)
function ottoStates() {
  const g = 1.4, r = 3, V1 = 3, V2 = V1 / r, p1 = 0.2, p2 = p1 * r ** g, p3 = 1.3, p4 = p3 / r ** g;
  return [[V1, p1], [V2, p2], [V2, p3], [V1, p4]];
}

export function mount(root) {
  if (!root) return;
  const W = 600, H = 640;
  // Diagrama p–V: V ∈ [0.5, 3.4], p ∈ [0, 1.45]
  const px = V => 70 + (V - 0.5) / 2.9 * 230, py = p => 590 - p / 1.45 * 190;
  root.innerHTML = `
  <svg viewBox="0 0 ${W} ${H}" class="art" aria-hidden="true">
    <defs>
      <filter id="glow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="4" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
      <radialGradient id="bobg" cx="35%" cy="35%" r="70%"><stop offset="0" stop-color="#cfe0ff"/><stop offset="1" stop-color="#6fa8ff"/></radialGradient>
      <marker id="ax" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 1L10 5L0 9" fill="none" stroke="rgba(236,232,225,0.35)" stroke-width="1.5"/></marker>
      <pattern id="dots" width="24" height="24" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r="1" fill="rgba(236,232,225,0.07)"/></pattern>
    </defs>
    <rect width="${W}" height="${H}" fill="url(#dots)"/>

    <g class="layer l-a" data-depth="18">
      <text class="lbl" x="318" y="44"><tspan class="lt a">A</tspan> mecanică</text>
      <line x1="230" y1="60" x2="370" y2="60" class="ceil"/>
      <path class="arc a" d="M${300 - 230 * Math.sin(0.5)},${60 + 230 * Math.cos(0.5)} A230 230 0 0 0 ${300 + 230 * Math.sin(0.5)},${60 + 230 * Math.cos(0.5)}"/>
      <g class="ghosts"></g>
      <g class="pend"><line x1="300" y1="60" x2="300" y2="290" class="string"/><circle cx="300" cy="290" r="17" fill="url(#bobg)" filter="url(#glow)"/></g>
      <circle cx="300" cy="60" r="4" class="pivot"/>
    </g>

    <g class="layer l-b" data-depth="10">
      <text class="lbl" x="70" y="372"><tspan class="lt b">B</tspan> termodinamică</text>
      ${ottoStates().map(([V, p]) => `<path class="guide" d="M${px(V).toFixed(1)} ${py(p).toFixed(1)} V590 M${px(V).toFixed(1)} ${py(p).toFixed(1)} H70"/>`).join('')}
      <path class="axis" d="M70 590 V398 M70 590 H318" marker-end="url(#ax)"/>
      <path class="axis" d="M70 590 V398" marker-end="url(#ax)"/>
      <text class="ax" x="80" y="406">p</text><text class="ax" x="310" y="610">V</text>
      ${ottoStates().map(([V, p], i) => `<circle class="vtx" cx="${px(V).toFixed(1)}" cy="${py(p).toFixed(1)}" r="3"/><text class="vn" x="${(px(V) + (i === 1 || i === 2 ? -14 : 8)).toFixed(1)}" y="${(py(p) + (i === 0 ? 14 : i === 2 ? -6 : 4)).toFixed(1)}">${i + 1}</text>`).join('')}
      <path class="cyc-fill" d="${ottoPath(px, py)}"/>
      <path class="cyc" d="${ottoPath(px, py)}"/>
      <circle class="runner b" r="6" filter="url(#glow)"/>
    </g>

    <g class="layer l-c" data-depth="6">
      <text class="lbl" x="372" y="372"><tspan class="lt c">C</tspan> curent continuu</text>
      <path class="wire" d="M380 420 H540 V570 H380 Z"/>
      <path class="flow" d="M380 495 V420 H540 V570 H380 V495"/>
      <rect x="366" y="478" width="28" height="34" rx="4" class="bat-bg"/>
      <line x1="370" y1="489" x2="390" y2="489" class="plate"/><line x1="374" y1="500" x2="386" y2="500" class="plate thick"/>
      <rect x="526" y="465" width="28" height="60" rx="4" class="res"/>
      <circle cx="460" cy="420" r="13" class="meter"/><text x="460" y="425" class="mt">A</text>
    </g>
  </svg>`;

  const svg = root.querySelector('svg'), pend = svg.querySelector('.pend'), ghosts = svg.querySelector('.ghosts');
  const cyc = svg.querySelector('.cyc'), runner = svg.querySelector('.runner'), flow = svg.querySelector('.flow'), res = svg.querySelector('.res');
  const layers = [...svg.querySelectorAll('.layer')], L = cyc.getTotalLength();
  for (let i = 0; i < 3; i++) { const g = document.createElementNS(NS, 'circle'); g.setAttribute('r', 17 - i * 2); g.setAttribute('class', 'ghost'); ghosts.appendChild(g); }
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let tx = 0, ty = 0, cx = 0, cy = 0, raf = 0, t0 = performance.now(), visible = true;

  function frame(now) {
    const t = (now - t0) / 1000;
    const th = 0.5 * Math.sin(t * 1.6);                     // pendul: perioadă ≈ 3,9 s
    pend.setAttribute('transform', `rotate(${(th * 180 / Math.PI).toFixed(2)} 300 60)`);
    // urma: pozițiile de acum 40, 80, 120 ms, calculate din aceeași lege (nu depind de rata de cadre).
    // rotate() pozitiv în SVG duce bila spre stânga, de aici semnul minus la x.
    [...ghosts.children].forEach((g, i) => { const a = 0.5 * Math.sin((t - (i + 1) * 0.04) * 1.6); g.setAttribute('cx', (300 - 230 * Math.sin(a)).toFixed(1)); g.setAttribute('cy', (60 + 230 * Math.cos(a)).toFixed(1)); g.style.opacity = 0.16 - i * 0.045; });
    const p = cyc.getPointAtLength((t * 0.11 % 1) * L);       // punctul parcurge ciclul; sensul de parcurgere dă semnul lucrului
    runner.setAttribute('cx', p.x.toFixed(1)); runner.setAttribute('cy', p.y.toFixed(1));
    flow.style.strokeDashoffset = (-t * 38).toFixed(1);
    res.style.setProperty('--g', (0.55 + 0.45 * Math.sin(t * 2.2)).toFixed(3));
    cx += (tx - cx) * 0.05; cy += (ty - cy) * 0.05;
    layers.forEach(l => { const d = +l.dataset.depth; l.setAttribute('transform', `translate(${(cx * d).toFixed(2)} ${(cy * d).toFixed(2)})`); });
    if (!reduce && visible) raf = requestAnimationFrame(frame);
  }
  const onMove = e => { tx = e.clientX / innerWidth - 0.5; ty = e.clientY / innerHeight - 0.5; };
  addEventListener('pointermove', onMove);
  const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible && !reduce) { cancelAnimationFrame(raf); raf = requestAnimationFrame(frame); } });
  io.observe(root);
  frame(performance.now());
  return () => { cancelAnimationFrame(raf); io.disconnect(); removeEventListener('pointermove', onMove); };
}
