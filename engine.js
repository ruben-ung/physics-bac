// Motor cu piston, 3D: piston–bielă–arbore cotit, supape, bujie/injector, gazul colorat după stare,
// sincronizat cu diagrama p–V a ciclului (Otto sau Diesel). Three.js se încarcă doar când figura ajunge în ecran.
const THREE_URL = 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';
const r = 0.5, l = 1.6, G = 1.4, RATE = 100;                     // manivelă (cursa = 1), bielă; 100°/s → un ciclu la 7,2 s
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ease = x => { x = clamp(x); return x * x * (3 - 2 * x); };
const mix = (a, b, k) => a + (b - a) * k;
const rad = d => d * Math.PI / 180;
const pinY = th => r * Math.cos(th) + Math.sqrt(l * l - (r * Math.sin(th)) ** 2);
const fmtp = x => Math.round(x * 100) + ' %';

const EVAC = ['Evacuare', 'Supapa de evacuare se deschide: gazul cedează căldura Q₂, apoi pistonul împinge afară gazele arse.', '4 → 1 → 0'];
const KINDS = {
  otto: {
    eps: 8, plug: 'bujia',
    strokes: [
      ['Admisie', 'Pistonul coboară, supapa de admisie e deschisă: cilindrul se umple cu amestec de aer și benzină.', '0 → 1'],
      ['Compresie', 'Supapele sunt închise. Amestecul e comprimat adiabatic: presiunea și temperatura cresc.', '1 → 2'],
      ['Ardere și detentă', 'Bujia aprinde amestecul. Arderea e atât de rapidă încât are loc la volum constant (Q₁ primit), apoi gazul împinge pistonul: timpul motor.', '2 → 3 → 4'],
      EVAC],
    tex: r => String.raw`\eta = 1 - \frac{1}{\varepsilon^{\gamma-1}}`,
    params: 'ε = 8, γ = 1,4',
  },
  diesel: {
    eps: 18, rho: 2, plug: 'injectorul',
    strokes: [
      ['Admisie', 'Pistonul coboară și aspiră doar aer, prin supapa de admisie.', '0 → 1'],
      ['Compresie', 'Aerul e comprimat adiabatic de 18 ori și ajunge mai fierbinte decât temperatura de aprindere a motorinei.', '1 → 2'],
      ['Ardere și detentă', 'Injectorul pulverizează motorina, care se aprinde singură. Arderea are loc la presiune constantă (Q₁ primit), apoi gazul se destinde adiabatic.', '2 → 3 → 4'],
      EVAC],
    tex: () => String.raw`\eta = 1 - \frac{\rho^{\gamma} - 1}{\gamma\,\varepsilon^{\gamma-1}(\rho - 1)}`,
    params: 'ε = 18, ρ = V₃/V₂ = 2, γ = 1,4',
  },
  carnot: {
    carnot: true, eps: 3 * 2 ** 1.5,                              // gaz monoatomic: izoterme V₂/V₁ = 3, adiabate (T₁/T₂)^(1/(γ−1)) = 2^1,5
    strokes: [
      ['Destindere izotermă', 'Cilindrul e în contact cu sursa caldă (T₁). Gazul primește căldura Q₁ și se destinde la temperatură constantă.', '1 → 2'],
      ['Destindere adiabatică', 'Cilindrul e izolat termic. Gazul se destinde mai departe fără schimb de căldură și se răcește până la T₂.', '2 → 3'],
      ['Comprimare izotermă', 'Contact cu sursa rece (T₂). Pistonul comprimă gazul la temperatură constantă, iar gazul cedează căldura Q₂.', '3 → 4'],
      ['Comprimare adiabatică', 'Din nou izolat termic. Comprimarea încălzește gazul înapoi la T₁ și ciclul se reia.', '4 → 1'],
    ],
    contact: ['sursa caldă · T₁', 'izolat termic', 'sursa rece · T₂', 'izolat termic'],
    tex: () => String.raw`\eta_C = 1 - \frac{T_2}{T_1}`,
    params: 'T₁ = 600 K și T₂ = 300 K (aici, gaz monoatomic). Niciun motor între aceleași temperaturi nu are randament mai mare',
  },
};
const NAMES = { otto: 'Otto', diesel: 'Diesel', carnot: 'Carnot' };

// Ciclul Carnot pe un singur tur de manivelă: destindere 0–180° (izotermă, apoi adiabată), comprimare 180–360°
function carnot(k) {
  const G = 5 / 3, Vc = 1 / (k.eps - 1), Vmax = Vc + 2 * r, T1 = 2, T2 = 1, VB = 3 * Vc, VD = Vmax / 3;
  const vol = c => Vc + (l + r - pinY(rad(c)));
  let a1 = 0; while (vol(a1) < VB) a1 += 0.5;                    // sfârșitul izotermei calde
  let a3 = 180; while (vol(a3) > VD) a3 += 0.5;                  // sfârșitul izotermei reci
  const pB = T1 / VB, pD = T2 / VD, bounds = [0, a1, 180, a3, 360];
  const pres = c => { c %= 360; const V = vol(c); return c < 180 ? (V <= VB ? T1 / V : pB * (VB / V) ** G) : (V >= VD ? T2 / V : pD * (VD / V) ** G); };
  const stage = c => { c %= 360; const i = c < a1 ? 0 : c < 180 ? 1 : c < a3 ? 2 : 3; return [i, (c - bounds[i]) / (bounds[i + 1] - bounds[i])]; };
  const temp = c => { const [i, p] = stage(c); return [1, 1 - p, 0, p][i]; };   // 1 = T₁, 0 = T₂
  const m1 = Math.sqrt(Vc * VB), m2 = Math.sqrt(VD * Vmax);
  return { Vc, Vmax, P: 360, vol, pres, stage, temp, eta: 1 - T2 / T1, p3: T1 / Vc,
    pts: [[Vc, T1 / Vc], [VB, pB], [Vmax, T2 / Vmax], [VD, pD]], names: ['1', '2', '3', '4'], guides: [0, 1, 2, 3],
    off: [[-13, 5], [6, -6], [2, -8], [-4, 15]],
    q1: [m1, T1 / m1, 8, -2], q2: [m2, T2 / m2, -6, 14], la: [VB * 1.15, pB * 1.05, 4, 0] };
}

// Termodinamica ciclului ideal (unități: arie piston = 1, p₀ = 1)
function cycle(k) {
  if (k.carnot) return carnot(k);
  const Vc = 1 / (k.eps - 1), Vmax = Vc + 2 * r, p2 = k.eps ** G, p3 = k.rho ? p2 : 2.5 * p2, V3 = k.rho ? k.rho * Vc : Vc;
  const vol = c => Vc + (l + r - pinY(rad(c)));
  let cb = 360;                                                // unghiul la care se termină arderea
  if (k.rho) while (vol(cb) < V3) cb += 0.5;
  const pres = c => {
    const V = vol(c), comp = (Vmax / V) ** G, exp = p3 * (V3 / Math.max(V, V3)) ** G;
    if (c < 180) return 1;
    if (c < 360) return comp;
    if (c < 540) return k.rho ? (V <= V3 ? p2 : exp) : mix(comp, exp, ease((c - 360) / 14));
    return mix(exp, 1, ease((c - 540) / 16));
  };
  const p4 = p3 * (V3 / Vmax) ** G;
  const eta = k.rho ? 1 - (k.rho ** G - 1) / (G * k.eps ** (G - 1) * (k.rho - 1)) : 1 - k.eps ** (1 - G);
  return { Vc, Vmax, p2, p3, p4, V3, vol, pres, cb, eta, P: 720, stage: c => [Math.floor(c / 180), (c % 180) / 180],
    pts: [[Vc, 1], [Vmax, 1], [Vc, p2], [V3, p3], [Vmax, p4]], names: ['0', '1', '2', '3', '4'], guides: [2, 3, 4],
    off: [[-13, -5], [5, 13], [-13, 5], [k.rho ? 5 : -13, -6], [6, -7]],
    q1: k.rho ? [Vc, p2, -4, -12] : [Vc, (p2 + p3) / 2, 8, 4], q2: [Vmax, p4, -20, -18], la: [Vc + 0.22, p2 * 0.45] };
}

// opts.bare: doar obiectul 3D, atârnat de două fire (pentru pagina de start), fără panouri și controale
export function mount(root, opts = {}) {
  if (!root) return;
  const bare = !!opts.bare;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let kind = 'otto', K = KINDS[kind], C = cycle(K), c = reduce ? 372 : 0, playing = !reduce, scrubbing = false;

  root.innerHTML = bare ? '<div class="eng-stage"><canvas aria-hidden="true"></canvas></div>' : `
    <div class="eng-stage">
      <canvas aria-hidden="true"></canvas>
      <p class="eng-load">se încarcă motorul…</p>
      <span class="eng-tag" data-tag="in">supapa de admisie</span>
      <span class="eng-tag" data-tag="out">supapa de evacuare</span>
      <span class="eng-tag" data-tag="plug"></span>
      <div class="eng-ctrl">
        <button type="button" class="eng-play" aria-label="Pauză">${playing ? 'Pauză' : 'Pornește'}</button>
        <label class="eng-theta"><span>θ</span><input type="range" min="0" max="719" step="1" value="${c}" aria-label="Unghiul arborelui cotit"><output>0°</output></label>
      </div>
    </div>
    <div class="eng-side">
      <div class="seg" role="radiogroup" aria-label="Motorul"><button type="button" role="radio" data-v="otto" aria-checked="true">Otto (benzină)</button><button type="button" role="radio" data-v="diesel" aria-checked="false">Diesel</button><button type="button" role="radio" data-v="carnot" aria-checked="false">Carnot (ideal)</button></div>
      <ol class="eng-strokes"></ol>
      <div class="eng-now" aria-live="polite"><p class="eng-seg"></p><p class="eng-ex"></p></div>
      <svg class="eng-pv" viewBox="0 0 300 210" role="img" aria-label="Diagrama p–V a ciclului; punctul arată starea gazului din cilindru">
        <path class="pv-ax" d="M36 12 V186 H290" /><path class="pv-ar" d="M31 20 L36 12 L41 20 M282 181 L290 186 L282 191"/>
        <text class="pv-l" x="14" y="22">p</text><text class="pv-l" x="276" y="206">V</text>
        <g class="pv-guides"></g><path class="pv-area"/><path class="pv-cyc"/><path class="pv-trail"/><g class="pv-pts"></g>
        <circle class="pv-halo" r="9"/><circle class="pv-dot" r="4.5"/>
      </svg>
      <div class="eng-eta"><span class="eng-f"></span><span class="eng-v"></span><p class="eng-par"></p></div>
    </div>`;

  const $ = s => root.querySelector(s);
  const stage = $('.eng-stage'), canvas = $('canvas'), play = $('.eng-play'), slider = $('.eng-theta input'), out = $('.eng-theta output');
  const list = $('.eng-strokes'), segT = $('.eng-seg'), exT = $('.eng-ex'), svg = $('.eng-pv');
  const tags = { in: $('[data-tag="in"]'), out: $('[data-tag="out"]'), plug: $('[data-tag="plug"]') };

  // ---------- diagrama p–V (SVG) ----------
  let X, Y, cycPts;
  function drawStatic() {
    if (bare) return;
    const vmin = C.Vc * 0.4, vmax = C.Vmax * 1.08, pm = C.p3 * 1.08;
    X = V => 36 + (V - vmin) / (vmax - vmin) * 244; Y = p => 183 - p / pm * 166;
    cycPts = Array.from({ length: C.P / 2 + 1 }, (_, i) => [X(C.vol(i * 2)), Y(C.pres(i * 2))]);
    const d = pts => pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join('');
    svg.querySelector('.pv-cyc').setAttribute('d', d(cycPts) + 'Z');
    svg.querySelector('.pv-area').setAttribute('d', d(C.P === 360 ? cycPts : cycPts.slice(90, 271)) + 'Z');
    svg.querySelector('.pv-guides').innerHTML = C.guides.map(i => C.pts[i]).map(([V, p]) => `<path d="M${X(V).toFixed(1)} ${Y(p).toFixed(1)} H36 M${X(V).toFixed(1)} ${Y(p).toFixed(1)} V186"/>`).join('');
    const at = ([V, p, dx = 0, dy = 0]) => `x="${(X(V) + dx).toFixed(1)}" y="${(Y(p) + dy).toFixed(1)}"`;
    svg.querySelector('.pv-pts').innerHTML = C.pts.map(([V, p], i) => `<circle cx="${X(V).toFixed(1)}" cy="${Y(p).toFixed(1)}" r="2.4"/><text ${at([V, p, ...C.off[i]])}>${C.names[i]}</text>`).join('')
      + `<text class="q1" ${at(C.q1)}>Q₁</text><text class="q2" ${at(C.q2)}>Q₂</text><text class="la" ${at(C.la)}>L = aria</text>`;
    list.innerHTML = K.strokes.map(([n], i) => `<li><span>${i + 1}</span>${n}<i></i></li>`).join('');
    const f = $('.eng-f');
    if (window.katex) window.katex.render(K.tex(), f, { throwOnError: false }); else f.textContent = K.tex();
    $('.eng-v').textContent = '≈ ' + fmtp(C.eta);
    $('.eng-par').textContent = `randamentul ciclului ${NAMES[kind]}${K.carnot ? '' : ' ideal'}, cu ${K.params}`;
    lastStroke = -1;
  }
  let lastStroke = -1;
  function drawUI() {
    if (bare) return;
    const [si, sp] = C.stage(c);
    if (si !== lastStroke) {
      lastStroke = si; tags.plug.textContent = K.carnot ? K.contact[si] : K.plug;
      [...list.children].forEach((li, i) => li.classList.toggle('on', i === si));
      segT.textContent = K.strokes[si][2]; exT.textContent = K.strokes[si][1];
    }
    list.children[si].style.setProperty('--p', sp.toFixed(3));
    const n = Math.floor((c % C.P) / 2), x = X(C.vol(c)), y = Y(C.pres(c));
    svg.querySelector('.pv-trail').setAttribute('d', [...cycPts.slice(0, n + 1), [x, y]].map(([a, b], i) => `${i ? 'L' : 'M'}${a.toFixed(1)} ${b.toFixed(1)}`).join(''));
    for (const s of ['.pv-dot', '.pv-halo']) { const e = svg.querySelector(s); e.setAttribute('cx', x.toFixed(1)); e.setAttribute('cy', y.toFixed(1)); }
    if (!scrubbing) slider.value = Math.floor(c);
    out.textContent = Math.floor(c) + '°';
  }

  // ---------- controale ----------
  if (!bare) root.querySelectorAll('.seg button').forEach(b => b.addEventListener('click', () => {
    root.querySelectorAll('.seg button').forEach(x => x.setAttribute('aria-checked', x === b));
    kind = b.dataset.v; K = KINDS[kind]; C = cycle(K); drawStatic(); layout?.(); c = 0; frame();
  }));
  const setPlay = v => { playing = v; play.textContent = v ? 'Pauză' : 'Pornește'; play.setAttribute('aria-label', v ? 'Pauză' : 'Pornește animația'); if (v) start(); };
  play?.addEventListener('click', () => setPlay(!playing));
  slider?.addEventListener('input', () => { scrubbing = true; if (playing) setPlay(false); c = +slider.value; frame(); });
  slider?.addEventListener('change', () => { scrubbing = false; });

  drawStatic(); drawUI();

  // ---------- scena 3D ----------
  let THREE, renderer, scene, camera, layout, setScene, raf = 0, visible = false, dead = false, last = performance.now(), t = 0;
  let userAz = 0.55, drag = null;
  function frame() { drawUI(); if (renderer) { setScene(); renderer.render(scene, camera); placeTags(); } }
  function loop(now) {
    raf = 0; if (dead || !visible) return;
    const dt = clamp((now - last) / 1000, 0, 0.05);   // timestamp-ul rAF poate fi puțin înaintea lui performance.now() last = now; t += dt;
    if (playing) c = (c + dt * RATE * (K.carnot && C.stage(c)[0] === 0 ? 0.45 : 1)) % 720;   // la Carnot, izoterma caldă e scurtă: o încetinim ca să se vadă
    frame();
    if (playing || drag) raf = requestAnimationFrame(loop);
  }
  function start() { if (!raf && visible && renderer) { last = performance.now(); raf = requestAnimationFrame(loop); } }

  let placeTags = () => {};
  async function init() {
    try { THREE = await import(THREE_URL); } catch { const ld = $('.eng-load'); if (ld) ld.textContent = 'Scena 3D are nevoie de internet la prima deschidere.'; return; }
    if (dead) return;
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    { // studio: fundal închis + panouri luminoase → reflexii cromate cu contrast
      const env = new THREE.Scene(); env.background = new THREE.Color(0x0c0c0d);
      const panel = (w, h, col, k, pos) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(...pos); m.lookAt(0, 0, 0); env.add(m); };
      panel(6, 3, 0xffffff, 3.2, [0, 6, 1]); panel(1.2, 8, 0xffffff, 4, [-5, 1, 2]); panel(1.2, 8, 0xdfe8ff, 2.5, [5, 1, -1]);
      panel(3, 0.8, 0xff8a3a, 1.1, [2, -4, 3]); panel(8, 4, 0x2a2c30, 1, [0, 0, -6]); panel(7, 3, 0xffffff, 1.0, [1, 0, 7]);
      scene.environment = pmrem.fromScene(env, 0.02).texture; env.traverse(o => o.geometry?.dispose());
    }
    const radialTex = (stops, size = 256) => {
      const cv = document.createElement('canvas'); cv.width = cv.height = size;
      const g = cv.getContext('2d'), gr = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
      stops.forEach(([o, col]) => gr.addColorStop(o, col)); g.fillStyle = gr; g.fillRect(0, 0, size, size);
      const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; return tx;
    };
    const metal = new THREE.MeshStandardMaterial({ color: 0xe2e5ea, metalness: 1, roughness: 0.22, envMapIntensity: 2.4 });
    const steel = new THREE.MeshStandardMaterial({ color: 0xc4c9d0, metalness: 1, roughness: 0.3, envMapIntensity: 2.2 });
    const dark = new THREE.MeshStandardMaterial({ color: 0x80858d, metalness: 1, roughness: 0.38, envMapIntensity: 1.8 });
    const ceramic = new THREE.MeshStandardMaterial({ color: 0xe9e4da, metalness: 0, roughness: 0.45 });
    scene.add(new THREE.HemisphereLight(0xdfe6ff, 0x1a1a1a, 0.35));
    const key = new THREE.DirectionalLight(0xffffff, 2.4); key.position.set(3, 5, 4); scene.add(key);
    const fire = new THREE.PointLight(0xff7a2a, 0, 6, 1.6); scene.add(fire);
    const cylZ = (rr, len, seg = 48) => new THREE.CylinderGeometry(rr, rr, len, seg).rotateX(Math.PI / 2);
    const extrude = (shape, depth) => { const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelSize: 0.018, bevelThickness: 0.018, bevelSegments: 3, curveSegments: 40 }); g.translate(0, 0, -depth / 2); return g; };

    // arbore cotit (axa z)
    const crank = new THREE.Group(); scene.add(crank);
    for (const s of [-1, 1]) { const j = new THREE.Mesh(cylZ(0.2, 0.5), steel); j.position.z = s * 0.56; crank.add(j); }
    const web = new THREE.Shape();
    web.moveTo(-0.62 * Math.cos(0.42), -0.62 * Math.sin(0.42));
    web.absarc(0, 0, 0.62, Math.PI + 0.42, 2 * Math.PI - 0.42, false);
    web.lineTo(0.27, r); web.absarc(0, r, 0.27, 0, Math.PI, false); web.closePath();
    for (const s of [-1, 1]) { const w = new THREE.Mesh(extrude(web, 0.11), metal); w.position.z = s * 0.25; crank.add(w); }
    const cpin = new THREE.Mesh(cylZ(0.165, 0.42), steel); cpin.position.y = r; crank.add(cpin);
    // bielă, de-a lungul +y
    const rod = new THREE.Group(); scene.add(rod);
    const ring = (ro, ri) => { const s = new THREE.Shape(); s.absarc(0, 0, ro, 0, Math.PI * 2); const h = new THREE.Path(); h.absarc(0, 0, ri, 0, Math.PI * 2, true); s.holes.push(h); return s; };
    rod.add(new THREE.Mesh(extrude(ring(0.27, 0.17), 0.15), metal));
    const small = new THREE.Mesh(extrude(ring(0.15, 0.085), 0.15), metal); small.position.y = l; rod.add(small);
    const shank = new THREE.Shape(); shank.moveTo(-0.09, 0.2); shank.lineTo(0.09, 0.2); shank.lineTo(0.06, l - 0.12); shank.lineTo(-0.06, l - 0.12); shank.closePath();
    rod.add(new THREE.Mesh(extrude(shank, 0.1), metal));
    for (const s of [-1, 1]) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.2, 16), dark); b.position.set(s * 0.21, -0.12, 0.09); rod.add(b); }
    // piston, cu canale de segmenți
    const prof = [[0, 0.32], [0.55, 0.32], [0.55, -0.3], [0.615, -0.3], [0.615, 0.2]];
    for (const y of [0.22, 0.29, 0.36]) prof.push([0.615, y], [0.59, y], [0.59, y + 0.025], [0.615, y + 0.025]);
    prof.push([0.615, 0.43], [0.6, 0.45], [0, 0.45]);
    const piston = new THREE.Group(); scene.add(piston);
    piston.add(new THREE.Mesh(new THREE.LatheGeometry(prof.map(([x, y]) => new THREE.Vector2(x, y)), 72), metal));
    const crownMat = new THREE.MeshStandardMaterial({ color: 0x8d8f94, metalness: 0.9, roughness: 0.4, emissive: 0xffffff, emissiveMap: radialTex([[0, '#ffd7a0'], [0.5, '#ff7a2a'], [1, '#7a2a10']]), emissiveIntensity: 0.4 });
    const crown = new THREE.Mesh(new THREE.CircleGeometry(0.6, 64).rotateX(-Math.PI / 2), crownMat); crown.position.y = 0.451; piston.add(crown);
    piston.add(new THREE.Mesh(cylZ(0.09, 1.245, 24), dark));
    // cilindru transparent, chiulasă, supape, bujie / injector
    const linerBot = 1.0;
    const glass = new THREE.MeshStandardMaterial({ color: 0xcdd8e8, metalness: 0, roughness: 0.04, transparent: true, opacity: 0.09, side: THREE.DoubleSide, depthWrite: false, envMapIntensity: 1.6 });
    const liner = new THREE.Mesh(new THREE.CylinderGeometry(0.645, 0.645, 1, 72, 1, true), glass); scene.add(liner);
    const lip = new THREE.Mesh(new THREE.TorusGeometry(0.645, 0.008, 8, 96).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x8b93a0, transparent: true, opacity: 0.5 })); lip.position.y = linerBot; scene.add(lip);
    const head = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 0.22, 72), metal); scene.add(head);
    const valves = [-1, 1].map(s => {
      const v = new THREE.Group(); v.position.x = s * 0.3;
      v.add(new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.11, 0.04, 40), steel));
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.5, 16), steel); stem.position.y = 0.25; v.add(stem);
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.03, 24), dark); cap.position.y = 0.45; v.add(cap);
      scene.add(v); return v;
    });
    const plug = new THREE.Group(); scene.add(plug);
    { const cc = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 0.26, 24), ceramic); cc.position.y = 0.2; plug.add(cc);
      const h = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.08, 6), dark); h.position.y = 0.04; plug.add(h); }
    const injector = new THREE.Group(); scene.add(injector);
    { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 0.34, 24), dark); b.position.y = 0.2; injector.add(b);
      const h = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.07, 6), steel); h.position.y = 0.06; injector.add(h); }
    const col = h => new THREE.Color(h);
    // Carnot: un rezervor deasupra chiulasei, care se aprinde cald sau rece cât timp e în contact cu gazul
    const resMat = new THREE.MeshStandardMaterial({ color: 0x3a3d42, metalness: 0.6, roughness: 0.5, emissive: 0xffffff, emissiveIntensity: 0 });
    const reservoir = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.8, 0.2, 72), resMat); scene.add(reservoir);
    const cHotRes = col('#ff7a2a'), cColdRes = col('#4f8fff'), cGasCold = col('#5d8fe0'), cGasHot = col('#ff9a4a');
    const sprayMat = new THREE.MeshBasicMaterial({ color: 0xffc070, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
    const spray = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.5, 40, 1, true).translate(0, -0.25, 0), sprayMat); scene.add(spray);
    const spark = new THREE.Sprite(new THREE.SpriteMaterial({ map: radialTex([[0, 'rgba(255,255,255,1)'], [0.15, 'rgba(255,214,150,0.9)'], [0.45, 'rgba(255,120,40,0.25)'], [1, 'rgba(255,90,20,0)']]), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
    scene.add(spark);
    const gasMat = new THREE.MeshBasicMaterial({ color: 0x6fa8ff, transparent: true, opacity: 0.2, blending: THREE.AdditiveBlending, depthWrite: false });
    const gas = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 1, 64), gasMat); scene.add(gas);
    const cBlue = col('#5d8fe0'), cBlue2 = col('#9cc0ff'), cAir = col('#8f9cad'), cAirHot = col('#e0a070'), cFlame = col('#ffcf8a'), cHot = col('#ff7a2a'), cSmoke = col('#6d655e');

    // firele de care atârnă motorul pe pagina de start
    const cords = [-0.45, 0.45].map(x => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 14, 6), new THREE.MeshBasicMaterial({ color: 0x8c7d6c })); m.position.x = x; m.visible = bare; scene.add(m); return m; });
    let headY = 0;
    layout = () => {
      headY = r + l + 0.45 + C.Vc;                              // volumul mort = arie × Vc
      liner.scale.y = headY - linerBot; liner.position.y = (headY + linerBot) / 2;
      head.position.y = headY + 0.11; plug.position.y = injector.position.y = headY + 0.22;
      plug.visible = !K.rho && !K.carnot; injector.visible = !!K.rho; reservoir.visible = !!K.carnot;
      valves.forEach(v => v.visible = !K.carnot); cords.forEach(m => m.position.y = headY + 0.22 + 7); reservoir.position.y = headY + 0.33;
      spark.position.set(0, headY - 0.04, 0); spray.position.set(0, headY - 0.01, 0);
    };
    layout();

    camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
    const target = new THREE.Vector3(0, bare ? 0.75 : 1.08, 0);          // pe pagina de start, motorul stă mai sus, deasupra titlului
    setScene = () => {
      const th = rad(c), yp = pinY(th);
      crank.rotation.z = -th;
      rod.position.set(r * Math.sin(th), r * Math.cos(th), 0); rod.rotation.z = Math.asin(r * Math.sin(th) / l);
      piston.position.y = yp;
      const crownY = yp + 0.45;
      gas.position.y = (crownY + headY) / 2; gas.scale.y = Math.max(0.001, headY - crownY - 0.004);
      const lift = (a, b) => (c > a && c < b) ? 0.075 * Math.sin(Math.PI * (c - a) / (b - a)) : 0;
      valves[0].position.y = headY - 0.02 - lift(0, 180);
      valves[1].position.y = headY - 0.02 - lift(540, 720);
      if (K.carnot) {
        const [si, sp] = C.stage(c), T = C.temp(c), touch = si === 0 ? 1 : si === 2 ? -1 : 0;
        const on = Math.abs(touch) * Math.min(1, Math.sin(Math.PI * sp) * 4);
        resMat.emissive.copy(touch < 0 ? cColdRes : cHotRes); resMat.emissiveIntensity = 1.4 * on;
        fire.position.set(0, crownY + 0.2, 0.3); fire.intensity = 5 * T;
        crownMat.emissiveIntensity = 0.15 + 0.9 * T;
        gasMat.color.copy(cGasCold).lerp(cGasHot, T); gasMat.opacity = 0.22 + 0.12 * T;
        spark.material.opacity = 0; sprayMat.opacity = 0;
        cam(); return;
      }
      const cb = C.cb;
      const heat = c >= 356 && c < 540 ? ease((c - 356) / 8) * (c < cb ? 1 : 1 - 0.65 * (c - cb) / (540 - cb)) : 0;
      const flash = !K.rho && c >= 352 && c < 400 ? Math.exp(-(((c - 360) / 9) ** 2)) : 0;
      const inj = K.rho && c >= 354 && c < cb + 4 ? Math.sin(Math.PI * clamp((c - 354) / (cb + 4 - 354))) : 0;
      spark.scale.setScalar(0.05 + 1.3 * flash); spark.material.opacity = flash;
      sprayMat.opacity = 0.55 * inj; spray.scale.set(1, Math.min(1, (headY - crownY) / 0.5), 1);
      fire.position.set(0, crownY + 0.2, 0.3); fire.intensity = 9 * heat + 14 * flash;
      crownMat.emissiveIntensity = 0.35 + 1.1 * heat;
      let cl, op;
      if (c < 180) { cl = K.rho ? cAir : cBlue; op = (K.rho ? 0.1 : 0.16) + 0.04 * (c / 180); }
      else if (c < 360) { const k = (c - 180) / 180; cl = K.rho ? cAir.clone().lerp(cAirHot, k * k) : cBlue.clone().lerp(cBlue2, k); op = mix(K.rho ? 0.12 : 0.2, 0.42, k * k); }
      else if (c < 540) {
        if (c < cb + 6) { cl = cFlame; op = 0.75; }
        else { const k = clamp((c - cb - 6) / (540 - cb - 6)); cl = cFlame.clone().lerp(cHot, ease(k * 2)).lerp(cSmoke, ease((k - 0.5) * 2)); op = mix(0.75, 0.22, ease(k)); }
      } else { cl = cSmoke; op = mix(0.22, 0.05, (c - 540) / 180); }
      gasMat.color.copy(cl); gasMat.opacity = op;
      cam();
    };
    function cam() {
      const az = userAz + (reduce ? 0 : 0.3 * Math.sin(t * 0.3)), el = 0.2, D = bare ? (camera.aspect < 0.8 ? 16 : 13) : 10.6;   // pe telefon, mai departe: lasă loc indexului de sus
      camera.position.set(D * Math.sin(az) * Math.cos(el), target.y + D * Math.sin(el), D * Math.cos(az) * Math.cos(el));
      camera.lookAt(target);
    }
    // etichete HTML lângă piese, vizibile doar când piesa „lucrează”
    const v3 = new THREE.Vector3();
    placeTags = () => {
      if (bare) return;
      const w = stage.clientWidth, h = stage.clientHeight;
      const win = (a, b) => ease((c - a) / 14) * (1 - ease((c - b + 14) / 14));
      const put = (el, x, y, z, a, side) => {
        v3.set(x, y, z).project(camera);
        const px = (v3.x + 1) / 2 * w, py = (1 - v3.y) / 2 * h;
        el.style.transform = `translate(${px.toFixed(1)}px, ${py.toFixed(1)}px) translate(${side < 0 ? 'calc(-100% - 14px)' : '14px'}, -50%)`;
        el.style.opacity = a.toFixed(3); el.classList.toggle('left', side < 0);
      };
      if (K.carnot) { tags.in.style.opacity = tags.out.style.opacity = 0; put(tags.plug, 0, headY + 0.46, 0, 1, 1); return; }
      put(tags.in, -0.3, headY - 0.06, 0, win(0, 180), -1);
      put(tags.out, 0.3, headY - 0.06, 0, win(540, 720), 1);
      put(tags.plug, 0, headY + 0.4, 0, win(345, K.rho ? C.cb + 30 : 420), 1);
    };

    const fit = () => { const w = stage.clientWidth, h = stage.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); frame(); };
    ro = new ResizeObserver(fit); ro.observe(stage);
    if (!bare) canvas.addEventListener('pointerdown', onDown);
    $('.eng-load')?.remove();
    stage.classList.add('ready');
    fit(); start();
  }
  // rotire cu mouse-ul / degetul (doar orizontal, ca să nu blocheze scroll-ul pe telefon)
  let ro;
  const onMove = e => { if (!drag) return; userAz -= (e.clientX - drag.x) * 0.008; drag.x = e.clientX; if (!playing) frame(); };
  const onUp = () => { drag = null; stage.classList.remove('grab'); };
  function onDown(e) { drag = { x: e.clientX }; stage.classList.add('grab'); start(); }
  addEventListener('pointermove', onMove); addEventListener('pointerup', onUp);

  const io = new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (visible && !THREE) { THREE = 'loading'; init(); }
    if (visible) start();
  }, { rootMargin: '200px' });
  io.observe(root);

  return () => {
    dead = true; cancelAnimationFrame(raf); io.disconnect(); ro?.disconnect();
    removeEventListener('pointermove', onMove); removeEventListener('pointerup', onUp);
    if (renderer) { scene.traverse(o => { o.geometry?.dispose(); o.material?.map?.dispose(); o.material?.emissiveMap?.dispose(); o.material?.dispose?.(); }); scene.environment?.dispose(); renderer.dispose(); }
  };
}
