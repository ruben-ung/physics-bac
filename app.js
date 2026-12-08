import { CHAPTERS, CONSTANTS } from './data.js';
import { BAC } from './bac.js';

const app = document.getElementById('app');
const byId = Object.fromEntries(CHAPTERS.map(c => [c.id, c]));
const MIX_SIZE = 20;
const sessionRank = s => (s === 'Model' ? 0 : parseInt(s.replace(/\D/g, ''), 10) || 99);
const bacName = m => `Bac ${m.year}, ${m.session.toLowerCase()}${m.profile === 'tehnologic' ? ' (tehnologic)' : ''} · ${byId[m.ch].short}`;
// Testele: câte unul pe capitol, unul amestecat (din tot, inclusiv modelele de bac) și câte unul pe fiecare model de bac.
function testById(id) {
  if (byId[id]) return { ...byId[id], quiz: byId[id].quiz.map(q => ({ ...q, ch: id })) };
  if (id === 'mix') {
    const all = [...CHAPTERS.flatMap(c => c.quiz.map(q => ({ ...q, ch: c.id }))), ...BAC.flatMap(m => m.quiz.map(q => bacItem(m, q)))];
    return { id, short: 'Toate capitolele', accent: 'heat', mixed: true, quiz: shuffle(all).slice(0, MIX_SIZE) };
  }
  const m = BAC[+id.replace(/^bac-/, '')];
  if (id.startsWith('bac-') && m) return { id, short: bacName(m), accent: byId[m.ch].accent, back: '#/bac', quiz: m.quiz.map(q => ({ ...bacItem(m, q), src: undefined })) };
}
// Textul din PDF-uri e simplu (fără HTML), deci se escapează; lecțiile proprii conțin HTML intenționat.
const bacItem = (m, q) => ({ ...q, q: esc(q.q), o: q.o.map(esc), ch: m.ch, src: bacName(m) });
function shuffle(a) { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
let cleanup = [];

// Progres salvat local; poate lipsi (mod privat), deci totul e în try/catch.
const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
};
const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const tex = s => `\\(${s}\\)`;

function math(el) {
  const run = () => window.renderMathInElement?.(el, {
    delimiters: [{ left: '\\(', right: '\\)', display: false }],
    throwOnError: false,
  });
  window.renderMathInElement ? run() : window.addEventListener('load', run, { once: true });
}

/* ---------- blocuri de lecție ---------- */
function block(b) {
  switch (b.t) {
    case 'p': return `<p>${b.html}</p>`;
    case 'note': return `<aside class="note"><span>Atenție</span><p>${b.html}</p></aside>`;
    case 'list': return `<ul class="list">${b.items.map(i => `<li>${i}</li>`).join('')}</ul>`;
    case 'f': return `<div class="formulas">${b.items.map(([n, f]) =>
      `<div class="formula"><span class="fname">${n}</span><span class="fmath">${tex(f)}</span></div>`).join('')}</div>`;
    case 'table': return `<div class="tablewrap"><table><thead><tr>${b.head.map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody>${
      b.rows.map(r => `<tr>${r.map((c, i) => `<td>${i === 0 || b.plain ? c : tex(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  }
  return '';
}

/* ---------- pagini ---------- */
function home() {
  const best = store.get('best', {});
  app.innerHTML = `
  <section class="hero" data-enter>
    <div class="wrap hero-grid">
      <div class="hero-copy">
        <p class="eyebrow">Bacalaureat · Fizică</p>
        <h1>Fizica de bac, <em>pe înțeles.</em></h1>
        <p class="lede">${CHAPTERS.reduce((n, c) => n + c.lessons.length, 0)} lecții, trei laboratoare interactive, ${CHAPTERS.reduce((n, c) => n + c.quiz.length, 0)} de întrebări cu explicații și ${BAC.length / 3 | 0} variante de bac din anii trecuți. Merge și fără internet.</p>
        <div class="actions">
          <a class="btn primary" href="#/mecanica">Începe cu mecanica <svg aria-hidden="true"><use href="#i-arrow"/></svg></a>
          <a class="btn ghost" href="#/formule">Vezi toate formulele</a>
        </div>
      </div>
      <div class="hero-stage" aria-hidden="true">
        <canvas id="scene"></canvas>
        <div class="readout"><span>T</span><b id="ro-t">300</b><small>K</small><span>p</span><b id="ro-p">1,00</b><small>·10⁵ Pa</small></div>
      </div>
    </div>
  </section>
  <section class="chapters wrap" aria-labelledby="cap-h">
    <h2 id="cap-h">Capitolele</h2>
    <div class="cards">
      ${CHAPTERS.map(c => `
      <a class="card ch-${c.accent}" href="#/${c.id}">
        <div class="card-top"><span class="tag">${c.tag}</span><span class="meta">${c.lessons.length} lecții · ${c.problems.length} probleme</span></div>
        <h3>${c.title}</h3>
        <p>${c.blurb}</p>
        <ol class="mini">${c.lessons.map(l => `<li>${l.title}</li>`).join('')}</ol>
        <div class="card-foot"><span>${best[c.id] != null ? `Cel mai bun test: <b>${best[c.id]}/${c.quiz.length}</b>` : 'Test încă nerezolvat'}</span><svg aria-hidden="true"><use href="#i-arrow"/></svg></div>
      </a>`).join('')}
    </div>
  </section>
  <section class="constants wrap" aria-labelledby="const-h">
    <h2 id="const-h">Constante de pe foaia de examen</h2>
    <div class="const-grid">${CONSTANTS.map(([s, v, n]) => `<div><span class="sym">${s}</span><b>${v}</b><small>${n}</small></div>`).join('')}</div>
  </section>`;
  import('./hero3d.js').then(m => cleanup.push(m.mount(document.getElementById('scene')))).catch(() => {});
}

function chapter(c) {
  const read = store.get('read', {});
  app.innerHTML = `
  <section class="ch-head ch-${c.accent}" data-enter>
    <div class="wrap">
      <a class="crumb" href="#/">← Acasă</a>
      <p class="eyebrow">Capitolul ${c.tag}</p>
      <h1>${c.title}</h1>
      <p class="lede">${c.blurb}</p>
    </div>
  </section>
  <div class="wrap ch-body ch-${c.accent}">
    <nav class="toc" aria-label="Lecții">
      <ol>${c.lessons.map((l, i) => `<li><a href="#/${c.id}/${l.id}" data-l="${l.id}"><span>${String(i + 1).padStart(2, '0')}</span>${l.title}${read[c.id + '/' + l.id] ? '<i aria-label="citită">✓</i>' : ''}</a></li>`).join('')}
        <li><a href="#/${c.id}/laborator" data-l="laborator"><span>◎</span>Laborator</a></li>
        <li><a href="#/${c.id}/probleme" data-l="probleme"><span>✎</span>Probleme rezolvate</a></li>
        <li><a href="#/teste/${c.id}"><span>→</span>Test</a></li>
      </ol>
    </nav>
    <article class="lessons">
      ${c.lessons.map((l, i) => `
      <section class="lesson" id="${l.id}">
        <p class="num">Lecția ${i + 1}</p>
        <h2>${l.title}</h2>
        ${l.blocks.map(block).join('')}
        <button class="mark" data-read="${c.id}/${l.id}" aria-pressed="${!!read[c.id + '/' + l.id]}">${read[c.id + '/' + l.id] ? 'Citită ✓' : 'Marchează ca citită'}</button>
      </section>
      ${l.id === c.labAfter ? `<section class="lesson lab" id="laborator"><p class="num">Laborator</p><h2>${c.lab === 'pv' ? 'Diagrama p–V, live' : 'Circuitul simplu, live'}</h2><div id="lab-root" class="lab-root"></div></section>` : ''}`).join('')}
      <section class="lesson" id="probleme">
        <p class="num">Exersează</p>
        <h2>Probleme rezolvate</h2>
        ${c.problems.map(p => `<details class="problem"><summary><span>${p.title}</span></summary><p class="stmt">${p.statement}</p><div class="sol"><span>Rezolvare</span><p>${p.solution}</p></div></details>`).join('')}
        <a class="btn primary" href="#/teste/${c.id}">Fă testul capitolului <svg aria-hidden="true"><use href="#i-arrow"/></svg></a>
      </section>
    </article>
  </div>`;
  math(app);
  import('./labs.js').then(m => cleanup.push(m.mount(c.lab, document.getElementById('lab-root'))));

  app.querySelectorAll('[data-read]').forEach(b => b.addEventListener('click', () => {
    const r = store.get('read', {}); const k = b.dataset.read;
    r[k] = !r[k]; store.set('read', r);
    b.setAttribute('aria-pressed', r[k]); b.textContent = r[k] ? 'Citită ✓' : 'Marchează ca citită';
    const link = app.querySelector(`.toc a[data-l="${k.split('/')[1]}"]`);
    link.querySelector('i')?.remove(); if (r[k]) link.insertAdjacentHTML('beforeend', '<i aria-label="citită">✓</i>');
  }));

  // Lecția curentă evidențiată în cuprins.
  const links = Object.fromEntries([...app.querySelectorAll('.toc a[data-l]')].map(a => [a.dataset.l, a]));
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { Object.values(links).forEach(a => a.classList.remove('on')); links[e.target.id]?.classList.add('on'); }
  }), { rootMargin: '-30% 0px -60% 0px' });
  app.querySelectorAll('.lesson').forEach(s => io.observe(s));
  cleanup.push(() => io.disconnect());
}

function tests() {
  const best = store.get('best', {});
  app.innerHTML = `
  <section class="ch-head" data-enter><div class="wrap">
    <p class="eyebrow">Teste</p><h1>Verifică-te înainte de examen</h1>
    <p class="lede">Itemi tip subiectul I, cu explicație după fiecare răspuns. Ordinea se amestecă la fiecare încercare.</p>
  </div></section>
  <div class="wrap cards tests">
    <a class="card mix" href="#/teste/mix">
      <div class="card-top"><span class="tag">∑</span><span class="meta">${MIX_SIZE} întrebări la întâmplare</span></div>
      <h3>Test amestecat: toate capitolele</h3>
      <p>Întrebări din mecanică, termodinamică și curent continuu, plus din modelele de bac, amestecate ca la examen.</p>
      <div class="score-bar"><i style="--v:${best.mix != null ? best.mix / MIX_SIZE : 0}"></i></div>
      <div class="card-foot"><span>${best.mix != null ? `Cel mai bun: <b>${best.mix}/${MIX_SIZE}</b>` : 'Nerezolvat'}</span><svg aria-hidden="true"><use href="#i-arrow"/></svg></div>
    </a>${CHAPTERS.map(c => `
    <a class="card ch-${c.accent}" href="#/teste/${c.id}">
      <div class="card-top"><span class="tag">${c.tag}</span><span class="meta">${c.quiz.length} întrebări</span></div>
      <h3>${c.short}</h3>
      <div class="score-bar"><i style="--v:${best[c.id] != null ? best[c.id] / c.quiz.length : 0}"></i></div>
      <div class="card-foot"><span>${best[c.id] != null ? `Cel mai bun: <b>${best[c.id]}/${c.quiz.length}</b>` : 'Nerezolvat'}</span><svg aria-hidden="true"><use href="#i-arrow"/></svg></div>
    </a>`).join('')}</div>`;
}

function quiz(c) {
  const qs = shuffle(c.quiz);
  let idx = 0, score = 0;
  const draw = () => {
    if (idx === qs.length) {
      const best = store.get('best', {});
      best[c.id] = Math.max(best[c.id] ?? 0, score); store.set('best', best);
      const pct = Math.round(score / qs.length * 100);
      app.querySelector('.quiz').innerHTML = `
        <div class="result"><p class="eyebrow">Rezultat</p><p class="big">${score}<span>/${qs.length}</span></p>
        <p>${pct >= 90 ? 'Excelent. Ești pregătit pentru subiectul I.' : pct >= 60 ? 'Bine. Recitește explicațiile la care ai greșit.' : 'Mai treci o dată prin lecții, apoi reia testul.'}</p>
        <div class="actions"><button class="btn primary" id="again">${c.mixed ? 'Alt set de întrebări' : 'Reia testul'}</button><a class="btn ghost" href="${byId[c.id] ? '#/' + c.id : c.back || '#/teste'}">${byId[c.id] ? 'Înapoi la lecții' : 'Înapoi'}</a></div></div>`;
      app.querySelector('#again').onclick = () => quiz(testById(c.id));
      return;
    }
    const q = qs[idx];
    app.querySelector('.quiz').innerHTML = `
      <div class="q-top"><span>Întrebarea ${idx + 1} din ${qs.length}</span><span>Scor ${score}</span></div>
      <div class="q-bar"><i style="--v:${idx / qs.length}"></i></div>
      ${c.mixed ? `<p class="q-src ch-${byId[q.ch].accent}"><span class="tag">${byId[q.ch].tag}</span>${q.src || byId[q.ch].short}</p>` : ''}
      <h2 class="q">${q.q}</h2>
      <div class="opts">${q.o.map((o, i) => `<button class="opt" data-i="${i}"><span>${'abcd'[i]}</span>${o}</button>`).join('')}</div>
      <div class="why" hidden></div>`;
    const box = app.querySelector('.quiz'); math(box);
    box.querySelectorAll('.opt').forEach(b => b.addEventListener('click', () => {
      const pick = +b.dataset.i, ok = pick === q.a; if (ok) score++;
      box.querySelectorAll('.opt').forEach(x => { x.disabled = true; if (+x.dataset.i === q.a) x.classList.add('right'); });
      if (!ok) b.classList.add('wrong');
      const why = box.querySelector('.why'); why.hidden = false;
      why.innerHTML = `<p><b>${ok ? 'Corect.' : 'Greșit.'}</b> ${q.why ?? `Răspunsul corect este <b>${'abcd'[q.a]}</b>, conform baremului oficial${q.src ? ` (${q.src})` : ''}.`}</p><button class="btn primary" id="next">${idx + 1 === qs.length ? 'Vezi rezultatul' : 'Următoarea'} <svg aria-hidden="true"><use href="#i-arrow"/></svg></button>`;
      math(why); const n = why.querySelector('#next'); n.focus(); n.onclick = () => { idx++; draw(); };
    }));
  };
  app.innerHTML = `<section class="ch-head ch-${c.accent} slim" data-enter><div class="wrap"><a class="crumb" href="${c.back || '#/teste'}">← ${c.back ? 'Modele bac' : 'Teste'}</a><h1>Test: ${c.short}</h1></div></section>
    <div class="wrap"><div class="quiz ch-${c.accent}" aria-live="polite"></div></div>`;
  draw();
}

function bac() {
  const best = store.get('best', {});
  const years = [...new Set(BAC.map(m => m.year))].sort((a, b) => b - a);
  const problem = p => `<details class="problem"><summary><span>${p.title}</span></summary>
    <p class="stmt">${esc(p.statement)}</p>
    ${p.tasks.length ? `<ol class="tasks">${p.tasks.map(t => `<li>${esc(t.replace(/^[a-d]\.\s*/, ''))}</li>`).join('')}</ol>` : ''}
    ${p.fig || p.broken ? `<p class="stmt pdf-note">${p.fig ? 'Problema are o figură' : 'Unele formule nu s-au putut copia'}: deschide subiectul în PDF.</p>` : ''}
    ${Object.keys(p.results).length ? `<div class="sol"><span>Rezultate din barem</span>${Object.entries(p.results).map(([k, v]) => `<p><b>${k}.</b> ${esc(v.join('; '))}</p>`).join('')}</div>` : ''}
  </details>`;
  // O arie (A, B sau C) dintr-o variantă: quiz-ul la subiectul I și problemele II–III
  const area = m => {
    const i = BAC.indexOf(m), c = byId[m.ch], left = 5 - m.quiz.length;
    return `<div class="area ch-${c.accent}" data-ch="${m.ch}">
      <h4><span class="tag">${c.tag}</span>${c.short}</h4>
      ${m.quiz.length ? `<a class="btn ghost sm" href="#/teste/bac-${i}">Subiectul I ca quiz · ${m.quiz.length} ${m.quiz.length === 1 ? 'item' : 'itemi'}${best['bac-' + i] != null ? ` · scor ${best['bac-' + i]}` : ''}</a>` : ''}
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
      <div class="areas">${['mecanica', 'termo', 'curent'].map(ch => ms.find(x => x.ch === ch)).filter(Boolean).map(area).join('')}</div>
    </article>`;
  };
  app.innerHTML = `
  <section class="ch-head" data-enter><div class="wrap">
    <p class="eyebrow">Modele de bac</p><h1>Subiectele din anii trecuți</h1>
    <p class="lede">${variants.length} variante oficiale, din ${years.at(-1)} până în ${years[0]}, fiecare cu subiectul complet și baremul. Lucrează pe hârtie și verifică-te cu baremul, sau rezolvă subiectul I ca quiz.</p>
    <aside class="note paper"><span>Pe hârtie</span><p>La examen alegi <b>două arii</b> din patru și ai <b>3 ore</b>. Deschide subiectul, pune un cronometru, rezolvă, apoi corectează-te cu baremul. Fiecare arie are 45 de puncte, iar 10 puncte se dau din oficiu.</p></aside>
    <div class="bac-tools">
      ${seg('Arie', [['all', 'Toate'], ['mecanica', 'A · Mecanică'], ['termo', 'B · Termo'], ['curent', 'C · Curent']], 'all')}
      <nav class="years" aria-label="Ani">${years.map(y => `<a href="#/bac/${y}">${y}</a>`).join('')}</nav>
    </div>
  </div></section>
  <div class="wrap sheet">${years.map(y => `
    <section class="year" id="${y}"><h2>${y}</h2>
      <div class="variants">${variants.filter(ms => ms[0].year === y).sort((a, b) => a[0].profile.localeCompare(b[0].profile) || sessionRank(a[0].session) - sessionRank(b[0].session)).map(card).join('')}</div>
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

function formulas() {
  const groups = CHAPTERS.flatMap(c => c.lessons.map(l => ({ c, l, items: l.blocks.filter(b => b.t === 'f').flatMap(b => b.items) })).filter(g => g.items.length));
  app.innerHTML = `
  <section class="ch-head slim" data-enter><div class="wrap">
    <p class="eyebrow">Foaia de formule</p><h1>Toate formulele, într-un loc</h1>
    <label class="search"><span class="sr">Caută o formulă</span><input id="q" type="search" placeholder="Caută: randament, izobară, Ohm…" autocomplete="off"></label>
  </div></section>
  <div class="wrap sheet">${groups.map(g => `
    <section class="fgroup ch-${g.c.accent}"><h2><span class="tag">${g.c.tag}</span>${g.l.title}</h2>
      <div class="formulas">${g.items.map(([n, f]) => `<div class="formula" data-s="${esc((n + ' ' + g.l.title).toLowerCase())}"><span class="fname">${n}</span><span class="fmath">${tex(f)}</span></div>`).join('')}</div>
    </section>`).join('')}<p class="empty" hidden>Nicio formulă găsită.</p></div>`;
  math(app);
  const norm = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '');
  app.querySelector('#q').addEventListener('input', e => {
    const q = norm(e.target.value.trim().toLowerCase()); let any = false;
    app.querySelectorAll('.fgroup').forEach(g => {
      let n = 0; g.querySelectorAll('.formula').forEach(f => { const m = norm(f.dataset.s).includes(q); f.hidden = !m; n += m; });
      g.hidden = !n; any ||= n > 0;
    });
    app.querySelector('.empty').hidden = any;
  });
}

/* ---------- router ---------- */
function route() {
  cleanup.forEach(f => f?.()); cleanup = [];
  const [a, b] = location.hash.replace(/^#\/?/, '').split('/');
  if (!byId[a]) app.dataset.view = '';
  document.querySelectorAll('[data-nav]').forEach(n => n.toggleAttribute('aria-current', n.dataset.nav === a || (n.dataset.nav === 'lectii' && (!a || !!byId[a]))));
  if (a === 'formule') formulas();
  else if (a === 'bac') { bac(); if (b) { requestAnimationFrame(() => document.getElementById(b)?.scrollIntoView()); return; } }
  else if (a === 'teste') { const t = b && testById(b); t ? quiz(t) : tests(); }
  else if (byId[a]) {
    if (app.dataset.view !== a) chapter(byId[a]);
    app.dataset.view = a;
    if (b) { requestAnimationFrame(() => document.getElementById(b)?.scrollIntoView()); return; }
  } else home();
  scrollTo(0, 0);
}
// Navigarea în același capitol nu redesenează pagina, doar derulează.
addEventListener('hashchange', () => {
  const [a] = location.hash.replace(/^#\/?/, '').split('/');
  if (byId[a] && app.dataset.view === a) { const b = location.hash.split('/')[2]; document.getElementById(b)?.scrollIntoView({ behavior: 'smooth' }); return; }
  route();
});
route();

if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js');
