// Două laboratoare: diagrama p–V (termodinamică) și circuitul simplu (curent continuu).
const R_GAS = 8.31;
const NS = 'http://www.w3.org/2000/svg';
const fmt = (x, d = 0) => (Math.abs(x) < 0.5 * 10 ** -d ? 0 : x).toLocaleString('ro-RO', { maximumFractionDigits: d, minimumFractionDigits: d });
const signed = (x, d = 0) => (x > 0.5 ? '+' : '') + fmt(x, d);
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

export function mount(kind, root) {
  if (!root) return;
  return kind === 'pv' ? pv(root) : kind === 'incline' ? incline(root) : kind === 'lens' ? lens(root) : circuit(root);
}

function seg(name, opts, value) {
  return `<div class="seg" role="radiogroup" aria-label="${name}">${opts.map(([v, l]) =>
    `<button type="button" role="radio" data-v="${v}" aria-checked="${v === value}">${l}</button>`).join('')}</div>`;
}
function wireSeg(el, on) {
  el.querySelectorAll('button').forEach(b => b.addEventListener('click', () => {
    el.querySelectorAll('button').forEach(x => x.setAttribute('aria-checked', x === b)); on(b.dataset.v);
  }));
}

/* ================= p–V ================= */
function pv(root) {
  const st = { proc: 'izobar', gas: 'mono', k: 1.8 };
  const nu = 1, T1 = 300, V1 = 10e-3, p1 = nu * R_GAS * T1 / V1;
  const W = 520, H = 360, M = { l: 54, r: 18, t: 18, b: 42 };
  const VMAX = 28e-3, PMAX = 8.5e5;
  const x = V => M.l + V / VMAX * (W - M.l - M.r);
  const y = p => H - M.b - p / PMAX * (H - M.t - M.b);

  root.innerHTML = `
    <div class="lab-controls">
      ${seg('Transformarea', [['izobar', 'Izobară'], ['izocor', 'Izocoră'], ['izoterm', 'Izotermă'], ['adiabat', 'Adiabatică']], st.proc)}
      ${seg('Gazul', [['mono', 'Monoatomic'], ['bi', 'Biatomic']], st.gas)}
      <label class="slider"><span id="k-label">V₂ / V₁</span><input id="k" type="range" min="0.5" max="2.5" step="0.05" value="${st.k}"><output id="k-out"></output></label>
    </div>
    <div class="lab-grid">
      <svg class="plot" viewBox="0 0 ${W} ${H}" role="img" aria-label="Diagrama presiune–volum a transformării alese">
        <g class="axes"></g><path class="area"/><path class="iso"/><path class="curve"/>
        <g class="pts"></g>
      </svg>
      <div class="readouts">
        <div class="states"><div><span>Starea 1</span><b id="s1"></b></div><div><span>Starea 2</span><b id="s2"></b></div></div>
        <dl class="energy">
          <div><dt>L</dt><dd id="L"></dd></div>
          <div><dt>Q</dt><dd id="Q"></dd></div>
          <div><dt>ΔU</dt><dd id="U"></dd></div>
        </dl>
        <p class="explain" id="ex"></p>
        <p class="hint">1 mol de gaz, pornind de la 300 K și 10 L. Linia punctată e izoterma de 300 K. Aria colorată e lucrul mecanic.</p>
      </div>
    </div>`;

  const svg = root.querySelector('svg');
  const axes = svg.querySelector('.axes');
  let ax = '';
  for (let v = 0; v <= 25e-3; v += 5e-3) ax += `<line x1="${x(v)}" x2="${x(v)}" y1="${M.t}" y2="${H - M.b}"/><text x="${x(v)}" y="${H - M.b + 18}" text-anchor="middle">${v * 1000}</text>`;
  for (let p = 0; p <= 8e5; p += 2e5) ax += `<line x1="${M.l}" x2="${W - M.r}" y1="${y(p)}" y2="${y(p)}"/><text x="${M.l - 8}" y="${y(p) + 4}" text-anchor="end">${p / 1e5}</text>`;
  ax += `<text class="ax" x="${W - M.r}" y="${H - 8}" text-anchor="end">V (L)</text><text class="ax" x="12" y="${M.t + 4}">p (10⁵ Pa)</text>`;
  axes.innerHTML = ax;

  // Izoterma de referință
  let iso = '';
  for (let V = 3.2e-3; V <= VMAX; V += 0.4e-3) iso += `${iso ? 'L' : 'M'}${x(V).toFixed(1)},${y(p1 * V1 / V).toFixed(1)}`;
  svg.querySelector('.iso').setAttribute('d', iso);

  const $ = id => root.querySelector('#' + id);
  function draw() {
    const { proc, gas, k } = st;
    const Cv = gas === 'mono' ? 1.5 * R_GAS : 2.5 * R_GAS, g = (Cv + R_GAS) / Cv;
    let pts = [], V2, p2, T2, L, Q, dU;
    const N = 60;
    if (proc === 'izobar') { V2 = k * V1; p2 = p1; for (let i = 0; i <= N; i++) pts.push([V1 + (V2 - V1) * i / N, p1]); }
    if (proc === 'izocor') { V2 = V1; p2 = k * p1; for (let i = 0; i <= N; i++) pts.push([V1, p1 + (p2 - p1) * i / N]); }
    if (proc === 'izoterm') { V2 = k * V1; p2 = p1 / k; for (let i = 0; i <= N; i++) { const V = V1 + (V2 - V1) * i / N; pts.push([V, p1 * V1 / V]); } }
    if (proc === 'adiabat') { V2 = k * V1; p2 = p1 * k ** -g; for (let i = 0; i <= N; i++) { const V = V1 + (V2 - V1) * i / N; pts.push([V, p1 * (V1 / V) ** g]); } }
    T2 = p2 * V2 / (nu * R_GAS);
    dU = nu * Cv * (T2 - T1);
    L = proc === 'izobar' ? p1 * (V2 - V1) : proc === 'izocor' ? 0 : proc === 'izoterm' ? nu * R_GAS * T1 * Math.log(k) : -dU;
    Q = proc === 'adiabat' ? 0 : dU + L;

    const d = pts.map(([V, p], i) => `${i ? 'L' : 'M'}${x(V).toFixed(1)},${y(p).toFixed(1)}`).join('');
    svg.querySelector('.curve').setAttribute('d', d);
    svg.querySelector('.area').setAttribute('d', proc === 'izocor' ? '' : `${d}L${x(V2)},${y(0)}L${x(V1)},${y(0)}Z`);
    svg.querySelector('.area').classList.toggle('neg', L < 0);
    svg.querySelector('.pts').innerHTML = [[V1, p1, '1'], [V2, p2, '2']].map(([V, p, n]) =>
      `<circle cx="${x(V)}" cy="${y(p)}" r="5"/><text x="${x(V) + 9}" y="${y(p) - 9}">${n}</text>`).join('');

    $('k-label').textContent = proc === 'izocor' ? 'p₂ / p₁' : 'V₂ / V₁';
    $('k-out').textContent = fmt(k, 2);
    $('s1').innerHTML = `${fmt(p1 / 1e5, 2)}·10⁵ Pa · ${fmt(V1 * 1e3, 1)} L · ${fmt(T1)} K`;
    $('s2').innerHTML = `${fmt(p2 / 1e5, 2)}·10⁵ Pa · ${fmt(V2 * 1e3, 1)} L · ${fmt(T2)} K`;
    $('L').textContent = `${signed(L)} J`; $('Q').textContent = `${signed(Q)} J`; $('U').textContent = `${signed(dU)} J`;
    const parts = [];
    if (Math.abs(Q) > 0.5) parts.push(Q > 0 ? 'primește căldură' : 'cedează căldură');
    if (Math.abs(L) > 0.5) parts.push(L > 0 ? 'efectuează lucru mecanic' : 'primește lucru mecanic');
    if (Math.abs(dU) > 0.5) parts.push(dU > 0 ? 'se încălzește' : 'se răcește'); else parts.push('își păstrează temperatura');
    $('ex').textContent = Math.abs(k - 1) < 0.01 ? 'Starea nu se schimbă: mută cursorul.' : `Gazul ${parts.join(', ')}.`;
  }
  root.querySelectorAll('.seg').forEach((s, i) => wireSeg(s, v => { st[i ? 'gas' : 'proc'] = v; draw(); }));
  $('k').addEventListener('input', e => { st.k = +e.target.value; draw(); });
  draw();
}

/* ================= circuit ================= */
function circuit(root) {
  const st = { E: 12, r: 1, R: 5 };
  root.innerHTML = `
    <div class="lab-controls">
      <label class="slider"><span>E</span><input id="E" type="range" min="1" max="24" step="0.5" value="${st.E}"><output id="E-out"></output></label>
      <label class="slider"><span>r</span><input id="r" type="range" min="0.2" max="5" step="0.1" value="${st.r}"><output id="r-out"></output></label>
      <label class="slider"><span>R</span><input id="R" type="range" min="0" max="20" step="0.1" value="${st.R}"><output id="R-out"></output></label>
    </div>
    <div class="lab-grid">
      <svg class="circ" viewBox="0 0 420 300" role="img" aria-label="Circuit simplu: sursă, ampermetru, rezistor și voltmetru">
        <path class="wire" d="M70 230 V70 H350 V230 H70"/>
        <path class="flow" d="M70 150 V70 H350 V230 H70 V150"/>
        <rect class="bat-bg" x="40" y="128" width="60" height="44" rx="6"/>
        <line class="plate" x1="52" x2="88" y1="144" y2="144"/><line class="plate short" x1="60" x2="80" y1="156" y2="156"/>
        <text class="lbl" x="22" y="140" text-anchor="end">E</text><text class="lbl dim" x="22" y="162" text-anchor="end">r</text>
        <text class="pm" x="96" y="140">+</text><text class="pm" x="96" y="166">−</text>
        <circle class="meter" cx="210" cy="70" r="20"/><text class="mtxt" x="210" y="76" text-anchor="middle">A</text>
        <rect class="res" x="330" y="110" width="40" height="80" rx="4"/><text class="lbl" x="384" y="155">R</text>
        <path class="vwire" d="M350 110 H400 V125 M350 190 H400 V175"/>
        <circle class="meter" cx="400" cy="150" r="20"/><text class="mtxt" x="400" y="156" text-anchor="middle">V</text>
        <text class="warn" x="210" y="270" text-anchor="middle" style="display:none">Scurtcircuit: I maxim, U = 0</text>
      </svg>
      <div class="readouts">
        <dl class="energy six">
          <div><dt>I</dt><dd id="I"></dd></div><div><dt>U</dt><dd id="U"></dd></div>
          <div><dt>u = Ir</dt><dd id="u"></dd></div><div><dt>η</dt><dd id="eta"></dd></div>
          <div><dt>P ext</dt><dd id="Pe"></dd></div><div><dt>P total</dt><dd id="Pt"></dd></div>
        </dl>
        <svg class="pr" viewBox="0 0 320 130" role="img" aria-label="Puterea exterioară în funcție de R">
          <path class="pr-axis" d="M30 105 H310 M30 10 V105"/><path class="pr-curve"/><line class="pr-max"/><circle class="pr-dot" r="5"/>
          <text x="310" y="124" text-anchor="end">R (Ω)</text><text x="30" y="124">P ext ↑</text><text class="pr-mtxt"/>
        </svg>
        <p class="hint">Mută R peste r: puterea exterioară trece prin maxim exact la R = r, unde η = 50%.</p>
      </div>
    </div>`;
  const $ = id => root.querySelector('#' + id);
  const flow = root.querySelector('.flow');
  let offset = 0, I = 0, raf = 0, last = performance.now();

  function draw() {
    const { E, r, R } = st;
    I = E / (R + r);
    const U = I * R, Pe = I * I * R, Pt = E * I, Pmax = E * E / (4 * r);
    $('E-out').textContent = `${fmt(E, 1)} V`; $('r-out').textContent = `${fmt(r, 1)} Ω`; $('R-out').textContent = `${fmt(R, 1)} Ω`;
    $('I').textContent = `${fmt(I, 2)} A`; $('U').textContent = `${fmt(U, 2)} V`; $('u').textContent = `${fmt(I * r, 2)} V`;
    $('eta').textContent = `${fmt(R / (R + r) * 100)}%`; $('Pe').textContent = `${fmt(Pe, 1)} W`; $('Pt').textContent = `${fmt(Pt, 1)} W`;
    root.querySelector('.res').style.setProperty('--glow', Math.min(1, Pe / Pmax).toFixed(3));
    root.querySelector('.warn').style.display = R > 0.05 ? 'none' : ''; // `hidden` nu merge pe <text> din SVG

    // Graficul P(R), scalat la Pmax al sursei curente
    const X = v => 30 + v / 20 * 280, Y = p => 105 - p / Pmax * 85;
    let d = ''; for (let v = 0; v <= 20.01; v += 0.25) d += `${d ? 'L' : 'M'}${X(v).toFixed(1)},${Y(E * E * v / (v + r) ** 2).toFixed(1)}`;
    root.querySelector('.pr-curve').setAttribute('d', d);
    const mx = root.querySelector('.pr-max'); mx.setAttribute('x1', X(r)); mx.setAttribute('x2', X(r)); mx.setAttribute('y1', 105); mx.setAttribute('y2', Y(Pmax));
    const mt = root.querySelector('.pr-mtxt'); mt.setAttribute('x', X(r) + 6); mt.setAttribute('y', Y(Pmax) + 4); mt.textContent = `max ${fmt(Pmax, 1)} W`;
    const dot = root.querySelector('.pr-dot'); dot.setAttribute('cx', X(R)); dot.setAttribute('cy', Y(Pe));
  }
  function tick(now) {
    const dt = Math.min((now - last) / 1000, 0.05); last = now;
    offset -= I * 14 * dt; flow.style.strokeDashoffset = offset;
    raf = requestAnimationFrame(tick);
  }
  ['E', 'r', 'R'].forEach(k => $(k).addEventListener('input', e => { st[k] = +e.target.value; draw(); }));
  draw();
  if (!reduce) raf = requestAnimationFrame(tick);
  return () => cancelAnimationFrame(raf);
}

/* ================= plan înclinat ================= */
function incline(root) {
  const st = { a: 30, mu: 0.25, m: 2 };
  const g = 10, W = 520, H = 340, O = { x: 60, y: 290 }, LEN = 400;
  root.innerHTML = `
    <div class="lab-controls">
      <label class="slider"><span>α</span><input id="al" type="range" min="5" max="60" step="1" value="${st.a}"><output id="al-out"></output></label>
      <label class="slider"><span>μ</span><input id="mu" type="range" min="0" max="1" step="0.01" value="${st.mu}"><output id="mu-out"></output></label>
      <label class="slider"><span>m</span><input id="m" type="range" min="0.5" max="10" step="0.5" value="${st.m}"><output id="m-out"></output></label>
    </div>
    <div class="lab-grid">
      <svg class="plot incl" viewBox="0 0 ${W} ${H}" role="img" aria-label="Corp pe plan înclinat cu forțele care acționează asupra lui">
        <defs><marker id="ah" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="context-stroke"/></marker></defs>
        <path class="ground"/><path class="ramp"/><path class="arc"/><text class="alab"></text>
        <g class="body"><rect class="blk" x="-26" y="-36" width="52" height="36" rx="5"/>
          <line class="vec vg"/><line class="vec vn"/><line class="vec vf"/><line class="vec vgt"/>
          <text class="vl lg">G</text><text class="vl ln">N</text><text class="vl lf">F<tspan dy="4" font-size="10">f</tspan></text><text class="vl lgt">G<tspan dy="4" font-size="10">t</tspan></text>
        </g>
      </svg>
      <div class="readouts">
        <dl class="energy six">
          <div><dt>G<sub>t</sub> = mg sin α</dt><dd id="gt"></dd></div><div><dt>N = mg cos α</dt><dd id="nn"></dd></div>
          <div><dt>F<sub>f</sub></dt><dd id="ff"></dd></div><div><dt>a</dt><dd id="acc"></dd></div>
          <div><dt>tg α</dt><dd id="tg"></dd></div><div><dt>v după 2 m</dt><dd id="v2"></dd></div>
        </dl>
        <p class="explain" id="ex"></p>
        <p class="hint">Corpul pornește singur doar dacă tg α > μ. Accelerația nu depinde de masă: mută m și verifică.</p>
      </div>
    </div>`;
  const $ = id => root.querySelector('#' + id);
  const q = s => root.querySelector(s);
  let s = 0, raf = 0, last = performance.now(), acc = 0;
  const set = (el, o) => Object.entries(o).forEach(([k, v]) => el.setAttribute(k, typeof v === 'number' ? v.toFixed(1) : v));

  function geom() {
    const r = st.a * Math.PI / 180, c = Math.cos(r), sn = Math.sin(r);
    const top = { x: O.x + LEN * c, y: O.y - LEN * sn };
    // Planul e scalat ca să încapă și la unghiuri mari
    const k = Math.min(1, (O.y - 24) / (LEN * sn));
    return { r, c, sn, k, top: { x: O.x + (top.x - O.x) * k, y: O.y - (O.y - top.y) * k } };
  }
  function place() {
    const { c, sn, k, top, r } = geom();
    const d = (0.82 - s) * LEN * k;               // distanța de la baza planului
    const x = O.x + d * c, y = O.y - d * sn;
    q('.body').setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${(-st.a).toFixed(1)})`);
    set(q('.ramp'), { d: `M${O.x} ${O.y} L${top.x.toFixed(1)} ${top.y.toFixed(1)} L${top.x.toFixed(1)} ${O.y} Z` });
  }
  function draw() {
    const { r, c, sn, k, top } = geom();
    const G = st.m * g, Gt = G * sn, N = G * c, slides = Math.tan(r) > st.mu;
    acc = slides ? g * (sn - st.mu * c) : 0;
    const Ff = slides ? st.mu * N : Gt;           // în repaus, frecarea statică echilibrează G_t
    $('al-out').textContent = `${st.a}°`; $('mu-out').textContent = fmt(st.mu, 2); $('m-out').textContent = `${fmt(st.m, 1)} kg`;
    $('gt').textContent = `${fmt(Gt, 1)} N`; $('nn').textContent = `${fmt(N, 1)} N`; $('ff').textContent = `${fmt(Ff, 1)} N`;
    $('acc').textContent = `${fmt(acc, 2)} m/s²`; $('tg').textContent = fmt(Math.tan(r), 2); $('v2').textContent = slides ? `${fmt(Math.sqrt(2 * acc * 2), 2)} m/s` : '0 m/s';
    $('ex').textContent = slides ? `Corpul alunecă accelerat în jos: tg α = ${fmt(Math.tan(r), 2)} > μ.` : `Corpul rămâne pe loc: frecarea statică echilibrează G_t (tg α ≤ μ).`;

    set(q('.ground'), { d: `M20 ${O.y} H${W - 20}` });
    set(q('.arc'), { d: `M${O.x + 46} ${O.y} A46 46 0 0 0 ${O.x + 46 * c} ${O.y - 46 * sn}` });
    set(q('.alab'), { x: O.x + 54, y: O.y - 10 }); q('.alab').textContent = 'α';
    // Vectorii, în sistemul corpului (axa x în lungul planului, în sus; y perpendicular)
    const sc = 46 / Math.max(G, 1) * 1.4, cy = -18;
    const gx = -G * sn * sc, gy = G * c * sc;     // greutatea, rotită în sistemul corpului
    set(q('.vg'), { x1: 0, y1: cy, x2: gx, y2: cy + gy });
    set(q('.vn'), { x1: 0, y1: -36, x2: 0, y2: -36 - N * sc });
    set(q('.vgt'), { x1: 0, y1: cy, x2: -Gt * sc, y2: cy });
    set(q('.vf'), { x1: 26, y1: -4, x2: 26 + Ff * sc, y2: -4 });
    set(q('.lg'), { x: gx - 6, y: cy + gy + 16 }); set(q('.ln'), { x: 6, y: -40 - N * sc });
    set(q('.lgt'), { x: -Gt * sc - 22, y: cy - 6 }); set(q('.lf'), { x: 30 + Ff * sc, y: -10 });
    q('.vf').style.opacity = Ff > 0.01 ? 1 : 0; q('.lf').style.opacity = Ff > 0.01 ? 1 : 0;
    if (!slides) s = 0;
    place();
  }
  function tick(now) {
    const dt = Math.min((now - last) / 1000, 0.05); last = now;
    if (acc > 0) { s += acc * dt * 0.06; if (s > 0.68) s = 0; place(); } // reia alunecarea în buclă
    raf = requestAnimationFrame(tick);
  }
  [['al', 'a'], ['mu', 'mu'], ['m', 'm']].forEach(([id, k]) => $(id).addEventListener('input', e => { st[k] = +e.target.value; s = 0; draw(); }));
  draw();
  if (!reduce) raf = requestAnimationFrame(tick);
  return () => cancelAnimationFrame(raf);
}

/* ================= lentila convergentă ================= */
function lens(root) {
  const st = { d: 20, f: 8 };                       // distanța obiectului |x₁| și f, în cm
  const W = 560, H = 320, CX = 280, CY = 170, S = 10, h = 3;
  const X = x => CX + x * S, Y = y => CY - y * S;
  root.innerHTML = `
    <div class="lab-controls">
      <label class="slider"><span>|x₁|</span><input id="d" type="range" min="2" max="27" step="0.5" value="${st.d}"><output id="d-out"></output></label>
      <label class="slider"><span>f</span><input id="f" type="range" min="4" max="13" step="0.5" value="${st.f}"><output id="f-out"></output></label>
    </div>
    <div class="lab-grid">
      <svg class="plot lensv" viewBox="0 0 ${W} ${H}" role="img" aria-label="Formarea imaginii printr-o lentilă convergentă">
        <defs><marker id="la" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="context-stroke"/></marker></defs>
        <line class="oax" x1="0" y1="${CY}" x2="${W}" y2="${CY}"/>
        <path class="lensbody" d="M${CX} ${CY - 120} Q${CX + 16} ${CY} ${CX} ${CY + 120} Q${CX - 16} ${CY} ${CX} ${CY - 120}Z"/>
        <g class="foci"></g><g class="rays"></g>
        <line class="obj" marker-end="url(#la)"/><line class="img" marker-end="url(#la)"/>
        <text class="tag-o">obiect</text><text class="tag-i">imagine</text>
      </svg>
      <div class="readouts">
        <dl class="energy six">
          <div><dt>x₁</dt><dd id="x1"></dd></div><div><dt>x₂</dt><dd id="x2"></dd></div>
          <div><dt>β = x₂/x₁</dt><dd id="be"></dd></div><div><dt>C = 1/f</dt><dd id="cc"></dd></div>
        </dl>
        <p class="explain" id="ex"></p>
        <p class="hint">Apropie obiectul de focar și urmărește imaginea: trece prin infinit și devine virtuală (lupa). Liniile punctate sunt prelungiri ale razelor.</p>
      </div>
    </div>`;
  const $ = id => root.querySelector('#' + id), q = s => root.querySelector(s);
  const line = (x1, y1, x2, y2, cls) => `<line class="${cls}" x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}"/>`;
  // Prelungește dreapta prin (x1,y1)→(x2,y2) până la marginea din dreapta
  const toEdge = (x1, y1, x2, y2) => { const k = (y2 - y1) / (x2 - x1); return [W, y1 + k * (W - x1)]; };

  function draw() {
    const f = st.f, x1 = -st.d, inf = Math.abs(st.d - f) < 0.01;
    const x2 = inf ? Infinity : 1 / (1 / f + 1 / x1), beta = inf ? Infinity : x2 / x1, y2 = beta * h;
    $('d-out').textContent = `${fmt(st.d, 1)} cm`; $('f-out').textContent = `${fmt(f, 1)} cm`;
    $('x1').textContent = `${fmt(x1, 1)} cm`; $('cc').textContent = `${fmt(100 / f, 1)} δ`;
    $('x2').textContent = inf ? '∞' : `${fmt(x2, 1)} cm`; $('be').textContent = inf ? '∞' : fmt(beta, 2);
    $('ex').textContent = inf ? 'Obiectul e în focar: razele ies paralele și imaginea se formează la infinit.'
      : x2 > 0 ? `Imagine reală, răsturnată, ${Math.abs(beta) > 1.01 ? 'mărită' : Math.abs(beta) < 0.99 ? 'micșorată' : 'egală cu obiectul'}.`
      : 'Imagine virtuală, dreaptă, mărită: așa funcționează lupa.';

    q('.foci').innerHTML = [[-f, 'F'], [f, "F′"], [-2 * f, '2F'], [2 * f, "2F′"]].map(([x, t]) =>
      `<circle cx="${X(x)}" cy="${CY}" r="${t.length > 2 ? 2.5 : 4}" class="fp"/><text x="${X(x)}" y="${CY + 22}" class="ft">${t}</text>`).join('');

    const tx = X(x1), ty = Y(h), lx = CX, ly = ty;
    let r = '';
    // Raza 1: paralelă cu axa, apoi prin F′
    r += line(tx, ty, lx, ly, 'ray r1');
    const [ex1, ey1] = toEdge(lx, ly, X(f), CY); r += line(lx, ly, ex1, ey1, 'ray r1');
    // Raza 2: prin centrul optic, nedeviată
    const [ex2, ey2] = toEdge(tx, ty, CX, CY); r += line(tx, ty, ex2, ey2, 'ray r2');
    // Raza 3: prin focarul obiect, apoi paralelă cu axa (doar dacă obiectul e dincolo de focar)
    if (st.d > f + 0.01) { const k = (CY - ty) / (X(-f) - tx), yl = ty + k * (CX - tx); r += line(tx, ty, CX, yl, 'ray r3') + line(CX, yl, W, yl, 'ray r3'); }
    if (!inf && x2 < 0) { r += line(lx, ly, X(x2), Y(y2), 'ray r1 ext') + line(CX, CY, X(x2), Y(y2), 'ray r2 ext'); }
    q('.rays').innerHTML = r;

    const o = q('.obj'); o.setAttribute('x1', tx); o.setAttribute('y1', CY); o.setAttribute('x2', tx); o.setAttribute('y2', ty);
    const im = q('.img'), show = !inf && Math.abs(X(x2) - CX) < W && Math.abs(y2) < 15;
    im.style.display = show ? '' : 'none'; q('.tag-i').style.display = show ? '' : 'none';
    if (show) {
      im.setAttribute('x1', X(x2)); im.setAttribute('y1', CY); im.setAttribute('x2', X(x2)); im.setAttribute('y2', Y(y2));
      im.classList.toggle('virt', x2 < 0);
      const ti = q('.tag-i'); ti.setAttribute('x', X(x2)); ti.setAttribute('y', y2 > 0 ? Y(y2) - 10 : Y(y2) + 18);
    }
    const to = q('.tag-o'); to.setAttribute('x', tx); to.setAttribute('y', ty - 10);
  }
  [['d', 'd'], ['f', 'f']].forEach(([id, k]) => $(id).addEventListener('input', e => { st[k] = +e.target.value; draw(); }));
  draw();
}
