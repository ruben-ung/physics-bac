// Extrage subiectele B (termodinamică) și C (curent continuu) din textul PDF-urilor oficiale de bac.
// Usage: node parse-bac.mjs <txtDir> <out.json>
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert';

const [dir, out] = process.argv.slice(2);

// Fontul Symbol pune literele grecești și operatorii în zona privată U+F0xx.
const SYM = {
  0x61: 'α', 0x62: 'β', 0x63: 'χ', 0x64: 'δ', 0x65: 'ε', 0x66: 'φ', 0x67: 'γ', 0x68: 'η', 0x69: 'ι', 0x6A: 'φ', 0x6B: 'κ', 0x6C: 'λ',
  0x6D: 'μ', 0x6E: 'ν', 0x6F: 'ο', 0x70: 'π', 0x71: 'θ', 0x72: 'ρ', 0x73: 'σ', 0x74: 'τ', 0x75: 'υ', 0x77: 'ω', 0x78: 'ξ', 0x79: 'ψ', 0x7A: 'ζ',
  0x44: 'Δ', 0x46: 'Φ', 0x47: 'Γ', 0x4C: 'Λ', 0x50: 'Π', 0x51: 'Θ', 0x53: 'Σ', 0x57: 'Ω', 0x59: 'Ψ',
  0x2D: '−', 0x2B: '+', 0x3D: '=', 0x3C: '<', 0x3E: '>', 0x28: '(', 0x29: ')', 0x5B: '[', 0x5D: ']', 0x2F: '/', 0x2C: ',', 0x2E: '.', 0x20: ' ',
  0xB0: '°', 0xB1: '±', 0xB4: '×', 0xB3: '≥', 0xA3: '≤', 0xB9: '≠', 0xBB: '≈', 0xD7: '·', 0xD6: '√', 0xAE: '→', 0xAC: '←', 0xDE: '⇒', 0xA5: '∞',
  0xB6: '∂', 0xE5: 'Σ', 0xA2: '′', 0xB2: '″', 0xBE: '—', 0xBC: '…', 0x40: '≅',
};
const UNIT = '(?:mol|kg|K|s|m|J|N|Pa|A|V|W|Ω|C|h|L|g|λ)';
const decode = s => s.replace(/[-]/g, c => SYM[c.charCodeAt(0) - 0xF000] ?? '');
const tidy = s => decode(s)
  .replace(/[·⋅]\s*10\s?([−-]?\d{1,2})(?=[\s,;.)]|[A-Za-zμΩ°%/]|$)/g, (m, e) => m[0] + '10' + sup(e))   // 6,02·1023 → 6,02·10²³
  .replace(/\b10([−-]\d{1,2})(?=\s?[A-Za-zμΩ°%/]|[\s,;.)]|$)/g, (_, e) => '10' + sup(e))           // 10−3 kg → 10⁻³ kg
  .replace(/(=\s?)10(\d{1,2})(?=\s?(?:Pa|J|W|V|A|Ω|N|C|K|m|kg)\b)/g, (_, p, e) => p + '10' + sup(e))   // = 106Pa → = 10⁶Pa
  .replace(new RegExp(`((?<![A-Za-zăîâșț])(?:${UNIT}|Kg))\\s?([−-]\\d)(?![\\d,])`, 'g'), (_, u, e) => u + sup(e))      // mol−1, 2m−1 → mol⁻¹, 2m⁻¹
  .replace(/(\/|\d\s?)([cdm]?m)([23])(?![\d=])/g, (_, p, u, e) => p + u + sup(e))               // kg/m3, 0,05 m3 → m³
  .replace(/[ \t]+/g, ' ').replace(/\s+([.,;:])(?=\s|$)/g, '$1').trim();
const SUP = { '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹', '−': '⁻', '-': '⁻' };
const sup = e => [...e].map(c => SUP[c]).join('');

const SEC = { mecanica: /^A. MECANIC/, termo: /^B\. ELEMENTE DE TERMODINAMIC/, curent: /^C\. PRODUCEREA [ȘŞ]I UTILIZAREA/, optica: /^D\. OPTIC/ };
const END = /^(Probă scrisă la Fizică|[A-D]. (MECANIC|ELEMENTE|PRODUCEREA|OPTIC))/;
// Verificate de mână: fracții/radicali/exponenți pierduți pe care regulile generale nu îi prind.
const MANUAL = [/η = Qced \|/, /Pmax = E ⋅ Isc \|/, /^E = 4Pmax/, /^CV = R γ − 1/, /η = Trece \| η = Tcald|η = Tcald \| η = Trece/, /W = I 2 ·/, /P = F · λ/, /Ec = hν 0/, /^β − 1 \| β/];
const FIG =/figur|grafic|alăturat|reprezentat[ăe]? în/i;

function section(lines, ch) {
  const i = lines.findIndex(l => SEC[ch].test(l.trim()) && !l.includes(',')); // rândul introductiv enumeră ariile cu virgule
  if (i < 0) return null;
  const j = lines.findIndex((l, k) => k > i && END.test(l.trim()));
  return lines.slice(i + 1, j < 0 ? undefined : j);
}

// Un rând format doar din fragmente scurte (numitori de fracții, exponenți) înseamnă formulă stricată la extragere.
const fragment = l => { const t = decode(l).trim(); return t && t.length <= 24 && /\s{3,}/.test(decode(l)) === false && /^[\d\s+−\-·./()a-zA-Zμν]{1,24}$/.test(t) && !/[a-zăîâșț]{4,}/i.test(t); };
// Rând indentat, scurt după comprimarea spațiilor, fără cuvinte: numărători/numitori ai unor fracții rupte.
const fractionLine = l => { const t = decode(l).replace(/\s+/g, ' ').trim(); return (/^\s{4,}\S/.test(l) || /\S\s{6,}\S/.test(decode(l))) && t.length > 0 && t.length < 40 && !/[a-zăîâșț]{5,}/i.test(t) && !/^[a-d]\.\s/.test(t) && !/^\(?\d+p\)?$/.test(t); };

function items(sec) {
  const a = sec.findIndex(l => /^\s*I\. Pentru itemii/.test(l));
  const b = sec.findIndex(l => /^\s*II\. Rezolvați/.test(l));
  const body = sec.slice(a + 1, b);
  const starts = body.map((l, k) => (/^\s*[1-5]\.\s/.test(l) ? k : -1)).filter(k => k >= 0);
  return starts.map((s, n) => {
    const raw = body.slice(s, starts[n + 1] ?? body.length);
    const broken = raw.some(fractionLine);
    const text = tidy(raw.join(' ')).replace(/^[1-5]\.\s*/, '');
    const m = text.match(/^(.*?)\s*\ba\.\s+(.*?)\s+\bb\.\s+(.*?)\s+\bc\.\s+(.*?)\s+\bd\.\s+(.*?)\s*\(3p\)/s);
    if (!m) return { ok: false, why: 'opțiuni', text };
    // În variantele care sunt doar unități de măsură (fără „=” sau cifre), „s2”/„V2” sunt pătrate: s², V².
    const unitsOnly = x => !/[=,\d]\s|\d,/.test(x) && /^[A-Za-zΩ·⋅⁻¹²³ \d\/−-]+$/.test(x);
    const fig = FIG.test(m[1]), o = m.slice(2, 6).map(x => x.trim()).map(x => unitsOnly(x) ? x.replace(/(?<![A-Za-z])(V|s|m|A|J|N|Ω|K)([23])(?!\d)/g, (_, u, e) => u + sup(e)) : x);
    // Opțiuni identice sau un indice fără simbol ("2 < 1" din ρ2 < ρ1) înseamnă că s-a pierdut ceva la extragere.
    const lost = new Set(o).size < 4 || MANUAL.some(r => r.test(o.join(' | '))) || o.some(x => /(^|\s)\d\s?[<>=]\s?\d(\s|$)/.test(x));
    const bad = broken || lost;
    return { ok: !fig && !bad, why: fig ? 'figură' : bad ? 'formulă' : '', q: m[1].trim(), o, num: +raw[0].match(/^\s*([1-5])\./)[1] };
  });
}

function problem(sec, roman) {
  const a = sec.findIndex(l => new RegExp(`^\\s*${roman}\\. Rezolvați`).test(l));
  const b = roman === 'II' ? sec.findIndex(l => /^\s*III\. Rezolvați/.test(l)) : sec.length;
  const raw = sec.slice(a + 1, b).filter(l => l.trim());
  const broken = raw.some(fractionLine);
  const text = raw.map(l => tidy(l)).join(' ');
  const parts = text.split(/\s(?=[a-d]\.\s)/);
  return { statement: parts[0], tasks: parts.slice(1), fig: FIG.test(text), broken };
}

function barem(lines, ch) {
  const sec = section(lines, ch) ?? [];
  // Subiectul I: primele 5 răspunsuri de forma "I.1. b" / "2. a"
  const ans = [];
  for (const l of sec) { const m = l.match(/^\s*(?:I\.)?([1-5])\.\s+([a-d])\b/); if (m && ans.length < 5 && +m[1] === ans.length + 1) ans.push('abcd'.indexOf(m[2])); }
  // Rezultatele finale pe subpuncte, pentru II și III
  const res = { II: {}, III: {} };
  let cur = null, letter = null;
  for (const l of sec) {
    if (/Subiectul al II-lea/.test(l)) cur = 'II';
    else if (/Subiectul al III-lea/.test(l)) cur = 'III';
    if (!cur) continue;
    const lm = l.match(/^\s*(?:I{2,3}\.)?([a-d])\.\s/); if (lm) letter = lm[1];
    const r = l.match(/rezultat final:?\s*(.+)$/);
    if (r && letter) (res[cur][letter] ??= []).push(tidy(r[1].replace(/\s{3,}\d+p\s*$/, '')).replace(/\s+\d+p$/, ''));
  }
  return { ans, res };
}

const files = fs.readdirSync(dir).filter(f => /_var_/.test(f));
const models = [], skipped = {};
for (const f of files) {
  const m = f.match(/fizica_(tehnologic|teoretic_vocational)_(\d{4})_var_(model|\d+)/);
  const [, prof, year, v] = m;
  const varLines = fs.readFileSync(path.join(dir, f), 'utf8').split(/\r?\n/);
  const barFile = files.length && fs.readdirSync(dir).find(g => g === f.replace('_var_', '_bar_'));
  assert(barFile, 'lipsește baremul pentru ' + f);
  const barLines = fs.readFileSync(path.join(dir, barFile), 'utf8').split(/\r?\n/);
  for (const ch of ['mecanica', 'termo', 'curent', 'optica']) {
    const sec = section(varLines, ch); if (!sec) continue;
    const { ans, res } = barem(barLines, ch);
    assert.equal(ans.length, 5, `răspunsuri lipsă în ${barFile} ${ch}`);
    const its = items(sec);
    const quiz = [];
    its.forEach((it, k) => {
      if (it.ok) quiz.push({ q: it.q, o: it.o, a: ans[it.num - 1], n: it.num }); // după numărul itemului, nu după poziție
      else skipped[it.why] = (skipped[it.why] ?? 0) + 1;
    });
    const problems = ['II', 'III'].map(r => {
      const p = problem(sec, r);
      return { title: `Subiectul ${r === 'II' ? 'al II-lea' : 'al III-lea'}`, ...p, results: res[r] };
    });
    models.push({ year: +year, session: v === 'model' ? 'Model' : `Varianta ${+v}`, profile: prof === 'tehnologic' ? 'tehnologic' : 'real', ch,
      pdf: `bac/${f.replace('.txt', '.pdf')}`, barem: `bac/${barFile.replace('.txt', '.pdf')}`, items: its.length, quiz, problems });
  }
}
fs.writeFileSync(out, JSON.stringify(models, null, 1));
const q = models.reduce((n, m) => n + m.quiz.length, 0), all = models.reduce((n, m) => n + m.items, 0);
console.log(`${models.length} modele, ${q}/${all} itemi în quiz, excluși:`, skipped);
