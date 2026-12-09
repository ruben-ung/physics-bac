import { CHAPTERS, CONSTANTS, UNITS } from './data.js';
import { BAC } from './bac.js';
import { mountCiorna } from './ciorna.js';
import { initExplain } from './explain.js';

const app = document.getElementById('app');
const byId = Object.fromEntries(CHAPTERS.map(c => [c.id, c]));
const MIX_SIZE = 20, QUICK_SIZE = 10;
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
let cleanup = [], scrollHooks = [], ticking = false, revealIO = null;

// Un singur ascultător de scroll: bara de citire de sus și efectele paginii curente (scrollHooks).
const readBar = document.querySelector('.scroll-bar i');
function onScroll() {
  if (ticking) return; ticking = true;
  requestAnimationFrame(() => {
    ticking = false;
    const max = document.documentElement.scrollHeight - innerHeight, p = max > 0 ? Math.min(1, scrollY / max) : 0;
    if (readBar) readBar.style.transform = `scaleX(${p.toFixed(4)})`;
    scrollHooks.forEach(h => h());
  });
}
addEventListener('scroll', onScroll, { passive: true });
addEventListener('resize', onScroll);
const clamp01 = x => Math.max(0, Math.min(1, x));

// Progres salvat local; poate lipsi (mod privat), deci totul e în try/catch.
const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
};
const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const tex = s => `\\(${s}\\)`;
const arrow = '<svg aria-hidden="true"><use href="#i-arrow"/></svg>';
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
function shuffle(a) { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

function math(el) {
  const run = () => window.renderMathInElement?.(el, { delimiters: [{ left: '\\(', right: '\\)', display: false }], throwOnError: false });
  window.renderMathInElement ? run() : window.addEventListener('load', run, { once: true });
}

/* ---------- întrebări: toate, cu id stabil (pentru „Greșelile mele”) ---------- */
const sessionRank = s => (s === 'Model' ? 0 : parseInt(s.replace(/\D/g, ''), 10) || 99);
const bacName = m => `Bac ${m.year}, ${m.session.toLowerCase()}${m.profile === 'tehnologic' ? ' (tehnologic)' : ''} · ${byId[m.ch].short}`;
const OWNQ = CHAPTERS.flatMap(c => c.quiz.map((q, i) => ({ ...q, id: `${c.id}:${i}`, ch: c.id })));
// Textul din PDF-uri e simplu (fără HTML), deci se escapează; întrebările proprii conțin HTML/TeX intenționat.
const BACQ = BAC.flatMap((m, mi) => m.quiz.map(q => ({ ...q, q: esc(q.q), o: q.o.map(esc), id: `bac:${mi}:${q.n}`, ch: m.ch, src: bacName(m), bac: mi })));
const QBYID = Object.fromEntries([...OWNQ, ...BACQ].map(q => [q.id, q]));

function testById(id) {
  if (byId[id]) return { id, title: `Test: ${byId[id].short}`, accent: byId[id].accent, back: `#/${id}`, quiz: OWNQ.filter(q => q.ch === id) };
  if (id === 'mix') return { id, title: 'Test amestecat', accent: 'heat', mixed: true, quiz: shuffle([...OWNQ, ...BACQ]).slice(0, MIX_SIZE) };
  if (id === 'rapid') return { id, title: 'Quiz rapid', accent: 'volt', mixed: true, quiz: shuffle(OWNQ).slice(0, QUICK_SIZE) };
  if (id === 'gresite') return { id, title: 'Greșelile mele', accent: 'heat', mixed: true, quiz: Object.keys(store.get('wrong', {})).map(k => QBYID[k]).filter(Boolean) };
  let m = id.match(/^l-(\w+)-(.+)$/);
  if (m && byId[m[1]]) { const c = byId[m[1]], l = c.lessons.find(x => x.id === m[2]); if (l) return { id, title: l.title, accent: c.accent, back: `#/${c.id}/${l.id}`, quiz: OWNQ.filter(q => q.ch === c.id && q.l === l.id) }; }
  m = id.match(/^bac-(\d+)$/);
  if (m && BAC[+m[1]]) { const b = BAC[+m[1]]; return { id, title: bacName(b), accent: byId[b.ch].accent, back: '#/bac', quiz: BACQ.filter(q => q.bac === +m[1]) }; }
}

/* ---------- progres și traseu ---------- */
const readMap = () => store.get('read', {});
const isRead = (c, l) => !!readMap()[`${c.id}/${l.id}`];
const markRead = (c, l) => { const r = readMap(); r[`${c.id}/${l.id}`] = true; store.set('read', r); };
const chDone = c => c.lessons.filter(l => isRead(c, l)).length;
const nextLesson = () => { for (const c of CHAPTERS) for (const l of c.lessons) if (!isRead(c, l)) return { c, l }; return null; };
const steps = c => [
  ...c.lessons.map((l, i) => ({ id: l.id, n: String(i + 1), title: l.title, href: `#/${c.id}/${l.id}`, done: isRead(c, l) })),
  { id: 'laborator', n: 'L', title: 'Laborator', href: `#/${c.id}/laborator` },
  { id: 'probleme', n: 'P', title: 'Probleme rezolvate', href: `#/${c.id}/probleme` },
  { id: 'test', n: 'T', title: 'Testul capitolului', href: `#/teste/${c.id}`, done: store.get('best', {})[c.id] != null },
];

function ring(p, label = '') {
  const C = 2 * Math.PI * 19;
  return `<svg class="ring" viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="19" class="ring-bg"/><circle cx="24" cy="24" r="19" class="ring-fg" transform="rotate(-90 24 24)" stroke-dasharray="${C.toFixed(1)}" stroke-dashoffset="${C.toFixed(1)}" data-to="${(C * (1 - p)).toFixed(1)}"/><text x="24" y="28" text-anchor="middle">${label}</text></svg>`;
}

// După fiecare randare: intrarea paginii, elementele în cascadă, inelele și numerele care cresc.
function enter() {
  app.classList.remove('view-in'); void app.offsetWidth; app.classList.add('view-in');
  app.querySelectorAll('[data-stagger]').forEach(g => [...g.children].forEach((el, i) => el.style.setProperty('--i', Math.min(i, 12))));
  revealIO?.disconnect();
  revealIO = 'IntersectionObserver' in window && !reduce ? new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); revealIO.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' }) : null;
  app.querySelectorAll('[data-stagger]').forEach(g => revealIO ? revealIO.observe(g) : g.classList.add('in'));
  // inelul de citire din lecții e condus de scroll, nu de animația de intrare
  requestAnimationFrame(() => requestAnimationFrame(() => app.querySelectorAll('.ring-fg').forEach(r => { if (!r.closest('.read-ring')) r.setAttribute('stroke-dashoffset', r.dataset.to); })));
  app.querySelectorAll('[data-count]').forEach(el => {
    const to = +el.dataset.count; if (reduce) { el.textContent = to; return; }
    const t0 = performance.now(), dur = 900;
    const step = now => { const k = Math.min(1, (now - t0) / dur); el.textContent = Math.round(to * (1 - (1 - k) ** 3)); if (k < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  });
  math(app);
}

/* ---------- blocuri de lecție ---------- */
// Unitatea SI a mărimii din stânga formulei, luată din tabelul de unități al capitolului.
// Un simbol cu două sensuri în același capitol (ex. i: unghi sau interfranjă) nu primește unitate.
const UNIT_MAP = Object.fromEntries(Object.entries(UNITS).map(([ch, rows]) => {
  const m = {};
  rows.forEach(([, syms, unit]) => syms.split(/,\\ /).forEach(s => { s = s.split('=')[0].trim(); m[s] = s in m && m[s] !== unit ? null : unit; }));
  return [ch, m];
}));
function unitOf(ch, f) {
  const m = UNIT_MAP[ch];
  if (!m || /_\{SI\}/.test(f) || !f.includes('=')) return '';
  const lhs = f.split('=')[0].trim();
  if (!/^(\\Delta\s*)?(\\[a-zA-Z]+|[A-Za-z])(_\{[^}]*\}|_\\?[A-Za-z0-9]+)?$/.test(lhs)) return '';   // o singură mărime, nu produse sau sume
  const base = lhs.replace(/^\\Delta\s*/, ''), bare = base.replace(/_\{?[^}]*\}?$/, '');
  const unit = base in m ? m[base] : m[bare];
  return unit ? `\\left[${lhs}\\right]_{SI} = ${unit.split(/\s*=\s*|,\\ /)[0]}` : '';
}

function block(b, ch) {
  switch (b.t) {
    case 'p': return `<p>${b.html}</p>`;
    case 'note': return `<aside class="note"><span>Atenție</span><p>${b.html}</p></aside>`;
    case 'list': return `<ul class="list">${b.items.map(i => `<li>${i}</li>`).join('')}</ul>`;
    case 'f': return `<div class="formulas" data-stagger>${b.items.map(([n, f]) => { const u = unitOf(ch, f); return `<div class="formula"><span class="fname">${n}</span><span class="fmath">${tex(f)}</span>${u ? `<span class="funit">${tex(u)}</span>` : ''}</div>`; }).join('')}</div>`;
    case 'engine': return `<figure class="engine" data-engine aria-label="Motor cu piston animat, cu diagrama p–V a ciclului"></figure>`;
    case 'table': return `${b.title ? `<p class="t-title">${b.title}</p>` : ''}<div class="tablewrap${b.key ? ' key' : ''}"><table><thead><tr>${b.head.map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody>${
      b.rows.map(r => `<tr>${r.map((c, i) => `<td>${i === 0 || b.plain ? c : tex((b.key ? '\\displaystyle ' : '') + c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  }
  return '';
}

/* ================= ACASĂ ================= */
function home() {
  const best = store.get('best', {}), wrong = Object.keys(store.get('wrong', {})).length, nx = nextLesson();
  const totalL = CHAPTERS.reduce((n, c) => n + c.lessons.length, 0), doneL = CHAPTERS.reduce((n, c) => n + chDone(c), 0);
  const variants = new Set(BAC.map(m => m.pdf)).size;
  const stations = [...CHAPTERS.map(c => ({ tag: c.tag, name: c.short, accent: c.accent, href: `#/${c.id}`, n: `${chDone(c)}/${c.lessons.length}`, done: chDone(c) === c.lessons.length })),
    { icon: 'i-file', name: 'Modele bac', accent: 'volt', href: '#/bac', n: `${variants} var.` }, { icon: 'i-check', name: 'Testul final', accent: 'heat', href: '#/teste/mix', n: best.mix != null ? `${best.mix}/${MIX_SIZE}` : `${MIX_SIZE} într.` }];
  let now = stations.findIndex(x => x.done === false); if (now < 0) now = best.mix != null ? 5 : 4;   // prima oprire neterminată
  app.innerHTML = `
  <section class="nb-top wrap">
    <p class="nb-date">Bacalaureat · Fizică</p>
    <div class="nb-copy">
      <h1>Fizica de bac,<br>pe înțeles.</h1>
      <p class="nb-lede"><b data-count="${totalL}">0</b> lecții scurte, <b data-count="${OWNQ.length + BACQ.length}">0</b> de întrebări și <b data-count="${variants}">0</b> de variante oficiale de bac, pe un singur traseu: de la mecanică la subiectele reale.</p>
      <div class="nb-act">
        ${nx ? `<a class="pen" href="#/${nx.c.id}/${nx.l.id}"><span>${doneL ? 'Continuă' : 'Începe'}: ${nx.l.title}</span>${arrow}</a>` : `<a class="pen" href="#/teste/mix"><span>Fă testul final</span>${arrow}</a>`}
        <a class="nb-link" href="#/bac">Modele de bac, cu barem</a>
      </div>
    </div>
    <figure class="nb-fig">
      <div class="nb-engine" id="nb-engine" aria-hidden="true"></div>
      <figcaption><span>Fig. 1</span><span>Motorul Otto în patru timpi. Pistonul urmează diagrama p–V din lecția <a href="#/termo/motoare">Motoare termice</a>. Trage de el ca să-l rotești.</span></figcaption>
    </figure>
  </section>

  <nav class="nb-route wrap" aria-label="Traseul până la examen">
    <ol class="nb-line" style="--now:${now}">
      ${stations.map((s, k) => `<li class="st ch-${s.accent}${k < now ? ' done' : ''}${k === now ? ' now' : ''}"><a href="${s.href}"${k === now ? ' aria-current="step"' : ''}><i class="st-dot"></i><b>${s.icon ? `<svg><use href="#${s.icon}"/></svg>` : s.tag}</b><span class="st-name">${s.name}</span><span class="st-n">${s.n}</span></a></li>`).join('')}
    </ol>
  </nav>

  <section class="nb-ex wrap" id="traseu" aria-labelledby="ex-h">
    <h2 id="ex-h">Capitol cu capitol</h2>
    <ol class="ex-list">
      ${CHAPTERS.map(c => {
        const d = chDone(c), n = c.lessons.length, next = c.lessons.find(l => !isRead(c, l));
        return `<li class="ex ch-${c.accent}${d === n ? ' done' : ''}"><a href="#/${c.id}">
          ${d === n ? `<svg class="ex-tick" aria-label="capitol terminat"><use href="#i-check"/></svg>` : ''}<span class="ex-tag">${c.tag}</span>
          <span class="ex-main"><h3>${c.title}</h3><span class="ex-blurb">${c.blurb}</span></span>
          <span class="ex-boxes" role="img" aria-label="${d} din ${n} lecții citite">${c.lessons.map(l => `<i class="${isRead(c, l) ? 'on' : ''}"></i>`).join('')}</span>
          <span class="ex-cta">${d === n ? (best[c.id] != null ? `Test: ${best[c.id]}/${OWNQ.filter(q => q.ch === c.id).length}` : 'Fă testul') : d ? `Continuă: ${next.title}` : 'Începe'} ${arrow}</span>
        </a></li>`;
      }).join('')}
      <li class="ex ch-volt"><a href="#/bac"><span class="ex-tag"><svg><use href="#i-file"/></svg></span><span class="ex-main"><h3>Modele de bac</h3><span class="ex-blurb">${variants} de variante oficiale, 2020–2026, cu subiect și barem. Lucrezi pe hârtie sau ca quiz.</span></span><span class="ex-boxes"></span><span class="ex-cta">Deschide ${arrow}</span></a></li>
      <li class="ex ch-heat"><a href="#/teste/mix"><span class="ex-tag"><svg><use href="#i-check"/></svg></span><span class="ex-main"><h3>Testul final</h3><span class="ex-blurb">${MIX_SIZE} de întrebări din toată materia și din subiectele reale, amestecate ca la examen.</span></span><span class="ex-boxes"></span><span class="ex-cta">${best.mix != null ? `Cel mai bun: ${best.mix}/${MIX_SIZE}` : 'Începe'} ${arrow}</span></a></li>
    </ol>
  </section>

  <section class="nb-quick wrap" aria-labelledby="q-h">
    <h2 id="q-h">Când ai doar câteva minute</h2>
    <ul class="q-list">
      <li><a href="#/teste/rapid"><b>Quiz rapid</b><span>${QUICK_SIZE} întrebări, cam două minute.</span>${arrow}</a></li>
      <li><a href="${wrong ? '#/teste/gresite' : '#/teste'}"><b>Greșelile mele</b><span>${wrong ? `${plural(wrong, 'întrebare', 'întrebări')} de reluat.` : 'Aici apar întrebările greșite, ca să le reiei.'}</span>${arrow}</a></li>
      <li><a href="#/formule"><b>Fișe de formule</b><span>Câte una pe capitol, cu căutare.</span>${arrow}</a></li>
    </ul>
  </section>

  <section class="constants wrap" aria-labelledby="const-h">
    <h2 id="const-h">Constante de pe foaia de examen</h2>
    <div class="const-grid">${CONSTANTS.map(([s, v, n]) => `<div><span class="sym">${s.replace(/_(.+)/, '<sub>$1</sub>')}</span><b>${v}</b><small>${n}</small></div>`).join('')}</div>
  </section>`;
  import('./engine.js').then(m => cleanup.push(m.mount(document.getElementById('nb-engine'), { bare: true })));
}

/* ================= CAPITOL: privire de ansamblu ================= */
function chapterHead(c, extra = '') {
  const d = chDone(c), n = c.lessons.length;
  return `<section class="ch-head ch-${c.accent}"><div class="wrap">
    <a class="crumb" href="#/">← Traseul</a>
    <h1><span class="h-tag">${c.tag}</span>${c.title}</h1>
    <p class="lede">${c.blurb}</p>
    <div class="ch-progress"><span class="bar"><i style="--v:${d / n}"></i></span><span>${d} din ${n} lecții</span></div>
    ${extra}
  </div></section>`;
}

function overview(c) {
  const best = store.get('best', {}), next = c.lessons.find(l => !isRead(c, l));
  app.innerHTML = `
  ${chapterHead(c, `<div class="actions">${next ? `<a class="btn primary" href="#/${c.id}/${next.id}">${chDone(c) ? 'Continuă' : 'Începe'}: ${next.title} ${arrow}</a>` : `<a class="btn primary" href="#/teste/${c.id}">Fă testul capitolului ${arrow}</a>`}<a class="btn ghost" href="#/formule/${c.id}">Fișa de formule</a></div>`)}
  <div class="wrap ch-${c.accent} with-aside">
    <ol class="steps" data-stagger>
      ${steps(c).map(s => {
        const lq = OWNQ.filter(q => q.ch === c.id && q.l === s.id).length, sc = best[`l-${c.id}-${s.id}`];
        const meta = lq ? `${plural(lq, 'întrebare', 'întrebări')} de verificare${sc != null ? ` · scor ${sc}/${lq}` : ''}`
          : s.id === 'laborator' ? 'Simulare interactivă' : s.id === 'probleme' ? `${plural(c.problems.length, 'problemă', 'probleme')} cu rezolvare` : `${OWNQ.filter(q => q.ch === c.id).length} de întrebări${best[c.id] != null ? ` · cel mai bun ${best[c.id]}` : ''}`;
        return `<li><a class="step${s.done ? ' done' : ''}${s.id === next?.id ? ' current' : ''}" href="${s.href}">
          <span class="s-num">${s.done ? '<svg class="ico-done" aria-label="făcut"><use href="#i-check"/></svg>' : s.n}</span>
          <span class="s-body"><b>${s.title}</b><small>${meta}</small></span>
          <span class="s-tag">${s.done ? 'Gata' : s.id === next?.id ? 'Urmează' : ''}</span>${arrow}
        </a></li>`;
      }).join('')}
    </ol>
    <aside class="side">
      <div class="side-card">
        ${ring(chDone(c) / c.lessons.length, `${chDone(c)}/${c.lessons.length}`)}
        <dl class="side-stats">
          <div><dt>Lecții</dt><dd>${c.lessons.length}</dd></div>
          <div><dt>Întrebări</dt><dd>${OWNQ.filter(q => q.ch === c.id).length}</dd></div>
          <div><dt>Din bac</dt><dd>${BACQ.filter(q => q.ch === c.id).length}</dd></div>
          <div><dt>Timp estimat</dt><dd>~${c.lessons.length * 8 + 25} min</dd></div>
        </dl>
        <a class="btn ghost sm" href="#/formule/${c.id}">Fișa de formule</a>
        <a class="btn ghost sm" href="#/bac">Subiecte de bac</a>
      </div>
    </aside>
  </div>`;
}

/* ================= LECȚIE (una pe pagină) ================= */
function stepper(c, current) {
  return `<nav class="stepper ch-${c.accent}" aria-label="Pașii capitolului"><div class="wrap"><a class="st-ch" href="#/${c.id}"><span class="tag">${c.tag}</span><span>${c.short}</span></a>
    <ol>${steps(c).map(s => `<li><a href="${s.href}" class="${s.done ? 'done' : ''}${s.id === current ? ' on' : ''}" title="${s.title}"${s.id === current ? ' aria-current="step"' : ''}>${s.done && s.id !== current ? '<svg class="ico-done" aria-label="făcut"><use href="#i-check"/></svg>' : s.n}</a></li>`).join('')}</ol></div></nav>`;
}

function pager(c, current) {
  const all = steps(c), i = all.findIndex(s => s.id === current), prev = all[i - 1], next = all[i + 1];
  return `<nav class="pager" aria-label="Navigare între pași">
    ${prev ? `<a class="btn ghost" href="${prev.href}">← ${prev.title}</a>` : `<a class="btn ghost" href="#/${c.id}">← Capitolul</a>`}
    ${next ? `<a class="btn primary" href="${next.href}" data-next>Continuă: ${next.title} ${arrow}</a>` : ''}
  </nav>`;
}

function lessonView(c, l) {
  const i = c.lessons.indexOf(l), qs = OWNQ.filter(q => q.ch === c.id && q.l === l.id);
  const fnames = l.blocks.filter(b => b.t === 'f').flatMap(b => b.items.map(([n]) => n));
  app.innerHTML = `${stepper(c, l.id)}
  <div class="wrap ch-${c.accent} lesson-wrap">
    <article class="lesson-page">
      <h1>${l.title}</h1>
      ${l.blocks.map(b => block(b, c.id)).join('')}
      ${qs.length ? `<section class="check" aria-labelledby="chk-h"><div class="check-head"><h2 id="chk-h">Verifică-te: ${plural(qs.length, 'întrebare', 'întrebări')}</h2></div><div class="mini" aria-live="polite"></div></section>` : ''}
      ${pager(c, l.id)}
    </article>
    <aside class="side reading" aria-label="Progresul în lecție">
      <div class="side-card">
        <div class="read-ring">${ring(0, '0%')}<span>citit</span></div>
        ${fnames.length ? `<p class="side-h">În lecția asta</p><ol class="toc-f">${fnames.map((n, i) => `<li data-fi="${i}">${n}</li>`).join('')}${qs.length ? '<li data-fi="q">Verifică-te</li>' : ''}</ol>` : ''}
        ${(() => { const s = steps(c), k = s.findIndex(x => x.id === l.id), nx = s[k + 1]; return nx ? `<a class="btn primary sm" href="${nx.href}" data-next>Următorul pas ${arrow}</a>` : ''; })()}
      </div>
    </aside>
  </div>`;
  app.querySelectorAll('.lesson-page .formula').forEach((f, i) => f.dataset.fi = i);
  const art = app.querySelector('.lesson-page'), rr = app.querySelector('.read-ring .ring-fg'), rt = app.querySelector('.read-ring text');
  const items = [...app.querySelectorAll('.toc-f li')], targets = items.map(li => li.dataset.fi === 'q' ? app.querySelector('.check') : app.querySelector(`.lesson-page .formula[data-fi="${li.dataset.fi}"]`));
  const C = 2 * Math.PI * 19;
  scrollHooks.push(() => {
    const r = art.getBoundingClientRect(), k = clamp01((innerHeight * 0.85 - r.top) / r.height);
    rr.style.transition = 'none'; rr.setAttribute('stroke-dashoffset', (C * (1 - k)).toFixed(1)); rt.textContent = `${Math.round(k * 100)}%`;
    targets.forEach((el, i) => { if (!el) return; const b = el.getBoundingClientRect(); items[i].classList.toggle('seen', b.top < innerHeight * 0.75); items[i].classList.toggle('now', b.top < innerHeight * 0.75 && b.bottom > innerHeight * 0.2); });
  });
  app.querySelectorAll('[data-next]').forEach(n => n.addEventListener('click', () => markRead(c, l)));
  const eng = app.querySelector('[data-engine]');
  if (eng) import('./engine.js').then(m => cleanup.push(m.mount(eng)));
  if (qs.length) runQuiz(app.querySelector('.mini'), { id: `l-${c.id}-${l.id}`, quiz: qs, ordered: true }, { inline: true, onDone: () => markRead(c, l) });
}

function labView(c) {
  app.innerHTML = `${stepper(c, 'laborator')}
  <div class="wrap ch-${c.accent}"><article class="lesson-page wide">
    <h1>${{ pv: 'Diagrama p–V, live', circuit: 'Circuitul simplu, live', incline: 'Planul înclinat, live', lens: 'Lentila convergentă, live' }[c.lab]}</h1>
    <p class="lede">Mută cursoarele și urmărește cum se schimbă mărimile. Încearcă întâi să ghicești rezultatul, apoi verifică.</p>
    <div id="lab-root" class="lab-root"></div>
    ${pager(c, 'laborator')}
  </article></div>`;
  import('./labs.js').then(m => cleanup.push(m.mount(c.lab, document.getElementById('lab-root'))));
}

function problemsView(c) {
  app.innerHTML = `${stepper(c, 'probleme')}
  <div class="wrap ch-${c.accent}"><article class="lesson-page">
    <h1>Probleme rezolvate</h1>
    <p class="lede">Încearcă singur fiecare problemă pe o foaie, apoi deschide rezolvarea.</p>
    <div data-stagger>${c.problems.map(p => `<details class="problem"><summary><span>${p.title}</span></summary><p class="stmt">${p.statement}</p><div class="sol"><span>Rezolvare</span><p>${p.solution}</p></div></details>`).join('')}</div>
    ${pager(c, 'probleme')}
  </article></div>`;
}

/* ================= QUIZ (pagină întreagă sau în lecție) ================= */
// După răspuns: trimite la lecția din care vine întrebarea (sau la capitol, pentru subiectele de bac)
function lessonLink(q) {
  const c = byId[q.ch], l = q.l && c.lessons.find(x => x.id === q.l);
  return `<p class="why-link"><a href="#/${c.id}${l ? `/${l.id}` : ''}">${l ? `Recitește lecția: ${l.title}` : `Recapitulează capitolul: ${c.title}`}</a></p>`;
}

function runQuiz(box, t, { inline = false, onDone } = {}) {
  const qs = t.ordered ? t.quiz : shuffle(t.quiz);
  let idx = 0, score = 0;
  // ciorna stă lângă întrebare pe ecran lat; în lecții și pe telefon e strânsă și se deschide la cerere
  const wide = !inline && matchMedia('(min-width: 1100px)').matches;
  box.innerHTML = `<div class="quiz-grid${inline ? ' inline' : ''}"><div class="quiz-main"></div><details class="ciorna-wrap"${wide ? ' open' : ''}><summary>Ciornă pentru calcule</summary><div class="ciorna"></div></details></div>`;
  const main = box.querySelector('.quiz-main'), cn = mountCiorna(box.querySelector('.ciorna'));
  const draw = () => {
    if (idx === qs.length) {
      const best = store.get('best', {}); best[t.id] = Math.max(best[t.id] ?? 0, score); store.set('best', best);
      onDone?.();
      const pct = score / qs.length;
      box.querySelector('.ciorna-wrap').hidden = true;
      main.innerHTML = `<div class="result${inline ? ' small' : ''}">
        ${ring(pct, `${score}/${qs.length}`)}
        <p>${pct >= 0.9 ? 'Excelent, ai prins tot.' : pct >= 0.6 ? 'Bine. Uită-te încă o dată la explicațiile greșite.' : 'Recitește lecția și reia întrebările.'}</p>
        <div class="actions"><button class="btn ${inline ? 'ghost' : 'primary'}" data-again>${t.mixed ? 'Alt set de întrebări' : 'Reia'}</button>${inline ? '' : `<a class="btn ghost" href="${t.back || '#/teste'}">Înapoi</a>`}</div></div>`;
      requestAnimationFrame(() => requestAnimationFrame(() => main.querySelectorAll('.ring-fg').forEach(r => r.setAttribute('stroke-dashoffset', r.dataset.to))));
      if (pct >= 0.9) burst(main.querySelector('.ring'));
      main.querySelector('[data-again]').onclick = () => runQuiz(box, t.mixed ? testById(t.id) : t, { inline, onDone });
      return;
    }
    const q = qs[idx], c = byId[q.ch];
    cn.clear();
    main.innerHTML = `<div class="qcard">
      <div class="q-top"><span>${idx + 1} / ${qs.length}</span>${t.mixed ? `<span class="q-src ch-${c.accent}"><span class="tag">${c.tag}</span>${q.src || c.short}</span>` : ''}<span>Scor ${score}</span></div>
      <div class="q-bar"><i style="--v:${idx / qs.length}"></i></div>
      <h2 class="q">${q.q}</h2>
      <div class="opts in" data-stagger>${q.o.map((o, i) => `<button class="opt" data-i="${i}"><span>${'abcd'[i]}</span><span class="ot">${o}</span></button>`).join('')}</div>
      <div class="why" hidden></div></div>`;
    main.querySelectorAll('[data-stagger]').forEach(g => [...g.children].forEach((el, i) => el.style.setProperty('--i', i)));
    math(main);
    main.querySelectorAll('.opt').forEach(b => b.addEventListener('click', () => {
      const ok = +b.dataset.i === q.a; if (ok) score++;
      const wrong = store.get('wrong', {}); if (ok) delete wrong[q.id]; else wrong[q.id] = 1; store.set('wrong', wrong);
      main.querySelectorAll('.opt').forEach(x => { x.disabled = true; if (+x.dataset.i === q.a) x.classList.add('right'); });
      if (!ok) b.classList.add('wrong');
      const why = main.querySelector('.why'); why.hidden = false;
      why.innerHTML = `<p><b>${ok ? 'Corect.' : 'Greșit.'}</b> ${q.why ?? `Răspunsul corect este <b>${'abcd'[q.a]}</b>, conform baremului oficial.`}</p>${inline ? '' : lessonLink(q)}<button class="btn primary" data-next>${idx + 1 === qs.length ? 'Vezi rezultatul' : 'Următoarea'} ${arrow}</button>`;
      math(why); const n = why.querySelector('[data-next]'); n.focus({ preventScroll: true }); n.onclick = () => { idx++; draw(); };
    }));
  };
  draw();
}

// Mică explozie de puncte colorate la un scor foarte bun.
function burst(anchor) {
  if (reduce || !anchor) return;
  const r = anchor.getBoundingClientRect(), colors = ['var(--heat)', 'var(--volt)', 'var(--mech)', 'var(--ink)'];
  for (let i = 0; i < 26; i++) {
    const s = document.createElement('i'); s.className = 'spark';
    const a = Math.random() * Math.PI * 2, d = 60 + Math.random() * 90;
    s.style.cssText = `left:${r.left + r.width / 2}px;top:${r.top + r.height / 2}px;--dx:${Math.cos(a) * d}px;--dy:${Math.sin(a) * d}px;background:${colors[i % 4]}`;
    document.body.appendChild(s); setTimeout(() => s.remove(), 1000);
  }
}

function quizPage(t) {
  app.innerHTML = `<section class="ch-head ch-${t.accent} slim"><div class="wrap"><a class="crumb" href="${t.back || '#/teste'}">← Înapoi</a><h1>${t.title}</h1></div></section>
    <div class="wrap"><div class="quiz ch-${t.accent}" aria-live="polite"></div></div>`;
  if (!t.quiz.length) { app.querySelector('.quiz').innerHTML = '<p class="empty">Nicio întrebare aici încă. Când greșești una, apare în lista asta.</p>'; return; }
  runQuiz(app.querySelector('.quiz'), t);
}

/* ================= TESTE ================= */
function tests() {
  const best = store.get('best', {}), wrong = Object.keys(store.get('wrong', {})).length;
  const card = (href, cls, tag, meta, title, text, score) => `<a class="card ${cls}" href="${href}">
    <div class="card-top"><span class="tag">${tag}</span><span class="meta">${meta}</span></div><h3>${title}</h3>${text ? `<p>${text}</p>` : ''}
    <div class="card-foot"><span>${score}</span>${arrow}</div></a>`;
  app.innerHTML = `
  <section class="ch-head"><div class="wrap">
    <h1>Verifică-te înainte de examen</h1>
    <p class="lede">Alege cât timp ai: două minute pentru un quiz rapid, câteva minute pentru o lecție sau un test întreg ca la examen.</p>
  </div></section>
  <div class="wrap tests">
    <h2 class="t-h">Recomandate</h2>
    <div class="cards" data-stagger>
      ${card('#/teste/rapid', 'ch-volt', '⚡', `${QUICK_SIZE} întrebări`, 'Quiz rapid', 'Întrebări la întâmplare din toate lecțiile.', best.rapid != null ? `Cel mai bun: <b>${best.rapid}/${QUICK_SIZE}</b>` : 'Nerezolvat')}
      ${card('#/teste/mix', 'ch-heat', '★', `${MIX_SIZE} întrebări`, 'Testul final', 'Toată materia, plus itemi din subiectele reale de bac.', best.mix != null ? `Cel mai bun: <b>${best.mix}/${MIX_SIZE}</b>` : 'Nerezolvat')}
      ${card('#/teste/gresite', 'ch-mech', '↺', plural(wrong, 'întrebare', 'întrebări'), 'Greșelile mele', 'Fiecare întrebare greșită ajunge aici până o rezolvi corect.', wrong ? 'De reluat' : 'Nimic de reluat')}
    </div>
    <h2 class="t-h">Pe capitole</h2>
    <div class="cards" data-stagger>${CHAPTERS.map(c => card(`#/teste/${c.id}`, `ch-${c.accent}`, c.tag, `${OWNQ.filter(q => q.ch === c.id).length} întrebări`, c.short, '', best[c.id] != null ? `Cel mai bun: <b>${best[c.id]}</b>` : 'Nerezolvat')).join('')}</div>
    <h2 class="t-h">Pe lecții</h2>
    <div class="by-lesson">${CHAPTERS.map(c => `<div class="bl ch-${c.accent}"><h3><span class="tag">${c.tag}</span>${c.short}</h3><div class="chips" data-stagger>${c.lessons.map(l => {
      const sc = best[`l-${c.id}-${l.id}`], n = OWNQ.filter(q => q.ch === c.id && q.l === l.id).length;
      return `<a class="chip${sc === n ? ' full' : ''}" href="#/teste/l-${c.id}-${l.id}">${l.title}<small>${sc != null ? `${sc}/${n}` : n}</small></a>`;
    }).join('')}</div></div>`).join('')}</div>
    <h2 class="t-h">Din subiectele de bac</h2>
    <div class="cards">${card('#/bac', 'ch-volt', 'E', `${BACQ.length} itemi`, 'Modele de bac pe ani', 'Subiectul I din fiecare variantă oficială, ca quiz.', 'Alege varianta')}</div>
  </div>`;
}

/* ================= MODELE BAC ================= */
function bac() {
  const best = store.get('best', {});
  const years = [...new Set(BAC.map(m => m.year))].sort((a, b) => b - a);
  const problem = p => `<details class="problem"><summary><span>${p.title}</span></summary>
    <p class="stmt">${esc(p.statement)}</p>
    ${p.tasks.length ? `<ol class="tasks">${p.tasks.map(t => `<li>${esc(t.replace(/^[a-d]\.\s*/, ''))}</li>`).join('')}</ol>` : ''}
    ${p.fig || p.broken ? `<p class="stmt pdf-note">${p.fig ? 'Problema are o figură' : 'Unele formule nu s-au putut copia'}: deschide subiectul în PDF.</p>` : ''}
    ${Object.keys(p.results).length ? `<div class="sol"><span>Rezultate din barem</span>${Object.entries(p.results).map(([k, v]) => `<p><b>${k}.</b> ${esc(v.join('; '))}</p>`).join('')}</div>` : ''}
  </details>`;
  const area = m => {
    const i = BAC.indexOf(m), c = byId[m.ch], left = 5 - m.quiz.length;
    return `<div class="area ch-${c.accent}" data-ch="${m.ch}">
      <h4><span class="tag">${c.tag}</span>${c.short}</h4>
      ${m.quiz.length ? `<a class="btn ghost sm" href="#/teste/bac-${i}">Subiectul I ca quiz · ${plural(m.quiz.length, 'item', 'itemi')}${best['bac-' + i] != null ? ` · scor ${best['bac-' + i]}` : ''}</a>` : ''}
      ${left > 0 ? `<p class="small">${left === 1 ? 'Un item are' : `${left} itemi au`} figură sau formule care nu se pot copia: ${left === 1 ? 'e' : 'sunt'} doar în PDF.</p>` : ''}
      ${m.problems.map(problem).join('')}
    </div>`;
  };
  const variants = [...new Set(BAC.map(m => m.pdf))].map(pdf => BAC.filter(m => m.pdf === pdf));
  const card = ms => {
    const m = ms[0];
    return `<article class="card variant">
      <div class="v-head">
        <div><h3>${m.session}${m.profile === 'tehnologic' ? ' <small>· filiera tehnologică</small>' : ''}</h3>
          <p class="small">Subiectul complet, cu toate cele patru arii, și baremul oficial.</p></div>
        <div class="v-pdfs">
          <a class="btn primary sm" href="${m.pdf}" target="_blank" rel="noopener">Subiect complet (PDF)</a>
          <a class="btn ghost sm" href="${m.barem}" target="_blank" rel="noopener">Barem (PDF)</a>
        </div>
      </div>
      <div class="areas">${CHAPTERS.map(c => ms.find(x => x.ch === c.id)).filter(Boolean).map(area).join('')}</div>
    </article>`;
  };
  app.innerHTML = `
  <section class="ch-head"><div class="wrap">
    <h1>Subiectele din anii trecuți</h1>
    <p class="lede">${variants.length} variante oficiale, din ${years.at(-1)} până în ${years[0]}, fiecare cu subiectul complet și baremul. Lucrează pe hârtie și verifică-te cu baremul, sau rezolvă subiectul I ca quiz.</p>
    <aside class="note paper"><span>Pe hârtie</span><p>La examen alegi <b>două arii</b> din patru și ai <b>3 ore</b>. Deschide subiectul, pune un cronometru, rezolvă, apoi corectează-te cu baremul. Fiecare arie are 45 de puncte, iar 10 puncte se dau din oficiu.</p></aside>
    <div class="bac-tools">
      ${seg('Arie', [['all', 'Toate'], ...CHAPTERS.map(c => [c.id, `${c.tag} · ${c.short.split(' ')[0]}`])], 'all')}
      <nav class="years" aria-label="Ani">${years.map(y => `<a href="#/bac/${y}">${y}</a>`).join('')}</nav>
    </div>
  </div></section>
  <div class="wrap sheet">${years.map(y => `
    <section class="year" id="y${y}"><h2>${y}</h2>
      <div class="variants" data-stagger>${variants.filter(ms => ms[0].year === y).sort((a, b) => a[0].profile.localeCompare(b[0].profile) || sessionRank(a[0].session) - sessionRank(b[0].session)).map(card).join('')}</div>
    </section>`).join('')}</div>`;
  const s = app.querySelector('.seg');
  s.querySelectorAll('button').forEach(b => b.addEventListener('click', () => {
    s.querySelectorAll('button').forEach(x => x.setAttribute('aria-checked', x === b));
    app.querySelectorAll('.area').forEach(a => { a.hidden = b.dataset.v !== 'all' && a.dataset.ch !== b.dataset.v; });
    app.querySelector('.sheet').classList.toggle('one-area', b.dataset.v !== 'all');
  }));
}
const seg = (name, opts, value) => `<div class="seg" role="radiogroup" aria-label="${name}">${opts.map(([v, l]) =>
  `<button type="button" role="radio" data-v="${v}" aria-checked="${v === value}">${l}</button>`).join('')}</div>`;

/* ================= FIȘE DE FORMULE (una pe capitol) ================= */
function formulas(c) {
  const groups = c.lessons.map(l => ({ l, items: l.blocks.filter(b => b.t === 'f').flatMap(b => b.items) })).filter(g => g.items.length);
  // Tabelele-cheie (ex. Q, L, ΔU pe transformări) stau primele pe fișă
  const keyTables = c.lessons.flatMap(l => l.blocks.filter(b => b.t === 'table' && b.key).map(b => ({ l, b })));
  app.innerHTML = `
  <section class="ch-head ch-${c.accent} slim"><div class="wrap">
    <h1>Formulele: ${c.short.toLowerCase()}</h1>
    <nav class="tabs" aria-label="Capitol">${CHAPTERS.map(x => `<a class="ch-${x.accent}" href="#/formule/${x.id}"${x === c ? ' aria-current="page"' : ''}><span class="tag">${x.tag}</span>${x.short}</a>`).join('')}</nav>
    <label class="search"><span class="sr">Caută o formulă</span><input id="q" type="search" placeholder="Caută în ${c.short.toLowerCase()}…" autocomplete="off"></label>
  </div></section>
  <div class="wrap sheet ch-${c.accent}">${UNITS[c.id] ? `<section class="fgroup key-table units" data-s="${esc(UNITS[c.id].map(r => r[0]).join(' ').toLowerCase())}">${block({ t: 'table', title: 'Mărimile fizice și unitățile lor în SI', head: ['Mărime', 'Simbol', 'Unitate SI'], rows: UNITS[c.id] })}</section>` : ''}${keyTables.map(({ l, b }) => `<section class="fgroup key-table" data-s="${esc((b.title + ' ' + b.rows.map(r => r[0]).join(' ')).toLowerCase())}">${block(b)}<p class="small"><a href="#/${c.id}/${l.id}">Din lecția „${l.title}” →</a></p></section>`).join('')}${groups.map(g => `
    <section class="fgroup"><h2><a href="#/${c.id}/${g.l.id}">${g.l.title} <small>→ lecția</small></a></h2>
      <div class="formulas" data-stagger>${g.items.map(([n, f]) => `<div class="formula" data-s="${esc(n.toLowerCase())}"><span class="fname">${n}</span><span class="fmath">${tex(f)}</span>${unitOf(c.id, f) ? `<span class="funit">${tex(unitOf(c.id, f))}</span>` : ''}</div>`).join('')}</div>
    </section>`).join('')}<p class="empty" hidden>Nicio formulă găsită în acest capitol.</p></div>`;
  const norm = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '');
  app.querySelector('#q').addEventListener('input', e => {
    const q = norm(e.target.value.trim().toLowerCase()); let any = false;
    app.querySelectorAll('.key-table').forEach(k => { const m = !q || norm(k.dataset.s).includes(q); k.hidden = !m; any ||= m; });
    app.querySelectorAll('.fgroup:not(.key-table)').forEach(g => {
      let n = 0; g.querySelectorAll('.formula').forEach(f => { const m = norm(f.dataset.s + ' ' + g.textContent.toLowerCase()).includes(q); f.hidden = !m; n += m; });
      g.hidden = !n; any ||= n > 0;
    });
    app.querySelector('.empty').hidden = any;
  });
}

/* ================= ROUTER ================= */
function route() {
  cleanup.forEach(f => f?.()); cleanup = []; scrollHooks = [];
  const [a = '', b] = location.hash.replace(/^#\/?/, '').split('/');
  document.querySelectorAll('[data-nav]').forEach(n => n.toggleAttribute('aria-current', n.dataset.nav === a || (n.dataset.nav === 'lectii' && (!a || !!byId[a]))));
  const c = byId[a];
  let target = null;
  if (a === 'formule') formulas(byId[b] || CHAPTERS[0]);
  else if (a === 'bac') { bac(); if (b) target = 'y' + b; }
  else if (a === 'teste') { const t = b && testById(b); t ? quizPage(t) : tests(); }
  else if (c && !b) overview(c);
  else if (c && b === 'laborator') labView(c);
  else if (c && b === 'probleme') problemsView(c);
  else if (c && c.lessons.find(l => l.id === b)) lessonView(c, c.lessons.find(l => l.id === b));
  else home();
  enter();
  if (target) requestAnimationFrame(() => document.getElementById(target)?.scrollIntoView());
  else scrollTo(0, 0);
  requestAnimationFrame(onScroll);
}
addEventListener('hashchange', route);
route();
initExplain();

if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js');
