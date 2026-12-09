// Funcție Vercel: primește zona selectată (text cu formule LaTeX și, opțional, o imagine) și cere modelului
// o explicație pe înțelesul unui elev de bac. Cheia stă doar pe server, în variabila GEMINI_API_KEY.
const MODEL = process.env.GEMINI_MODEL || 'gemini-flash-latest';
const DAILY_LIMIT = Number(process.env.EXPLAIN_DAILY_LIMIT || 40);   // explicații pe zi, pe adresă IP
const MAX_TEXT = 8000, MAX_IMAGE = 1_500_000, MAX_Q = 600, MAX_TURNS = 6;

const SYSTEM = `Ești un profesor de fizică răbdător care pregătește elevi din România pentru bacalaureat (Fizică, profil real/tehnologic).
Elevul a selectat o porțiune dintr-o lecție sau dintr-o întrebare și nu o înțelege. Explică-i nuanțat, în limba română, cu diacritice:
- spune pe scurt despre ce e vorba, apoi explică pas cu pas;
- pentru fiecare formulă: ce înseamnă fiecare mărime, unitatea ei în SI și când se aplică;
- dacă e o problemă sau o întrebare grilă, arată raționamentul, nu doar răspunsul;
- folosește notațiile din lecția primită (aceleași ca la bac);
- scrie formulele în LaTeX între \\( și \\), fără $;
- folosește paragrafe scurte, liste cu „- ” și **îngroșat** doar pentru ideile cheie; fără titluri cu #;
- dacă selecția e neclară sau incompletă, spune ce lipsește; dacă nu ești sigur, spune asta, nu inventa.`;

// shortcut: contorul e în memoria instanței (se resetează la fiecare pornire la rece), suficient ca frână; pentru o limită strictă, un KV extern
const hits = new Map();
function allow(ip) {
  const day = new Date().toISOString().slice(0, 10), k = `${day}|${ip}`;
  const n = (hits.get(k) || 0) + 1;
  if (hits.size > 5000) hits.clear();
  hits.set(k, n);
  return n <= DAILY_LIMIT;
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Doar POST.' });
  const key = process.env.GEMINI_API_KEY;
  if (!key) return res.status(503).json({ error: 'Explicațiile cu AI nu sunt configurate încă.' });

  const b = typeof req.body === 'string' ? safeJson(req.body) : req.body || {};
  const text = typeof b.text === 'string' ? b.text.slice(0, MAX_TEXT) : '';
  const lesson = typeof b.lesson === 'string' ? b.lesson.slice(0, MAX_TEXT) : '';
  const question = typeof b.question === 'string' ? b.question.slice(0, MAX_Q) : '';
  const image = typeof b.image === 'string' && /^data:image\/(png|jpeg);base64,/.test(b.image) && b.image.length <= MAX_IMAGE ? b.image : '';
  const history = Array.isArray(b.history) ? b.history.slice(-MAX_TURNS).filter(t => t && typeof t.text === 'string' && (t.role === 'user' || t.role === 'model')) : [];
  if (!text && !image) return res.status(400).json({ error: 'Selecția e goală. Încearcă să prinzi text sau o figură.' });

  const ip = String(req.headers['x-forwarded-for'] || req.socket?.remoteAddress || '?').split(',')[0].trim();
  if (!allow(ip)) return res.status(429).json({ error: `Ai atins limita de ${DAILY_LIMIT} explicații pe zi. Revino mâine.` });

  const first = [
    { text: `${lesson ? `Lecția din care face parte selecția:\n${lesson}\n\n` : ''}Porțiunea selectată de elev:\n${text || '(doar imaginea atașată)'}` },
    ...(image ? [{ inlineData: { mimeType: image.slice(5, image.indexOf(';')), data: image.slice(image.indexOf(',') + 1) } }] : []),
    { text: 'Explică-mi porțiunea selectată.' },
  ];
  const contents = [{ role: 'user', parts: first }, ...history.map(t => ({ role: t.role, parts: [{ text: t.text.slice(0, MAX_TEXT) }] }))];
  if (question) contents.push({ role: 'user', parts: [{ text: question }] });

  try {
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(MODEL)}:generateContent`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-goog-api-key': key },
      body: JSON.stringify({ systemInstruction: { parts: [{ text: SYSTEM }] }, contents, generationConfig: { temperature: 0.3, maxOutputTokens: 1600 } }),
    });
    const data = await r.json().catch(() => ({}));
    if (r.status === 429) return res.status(429).json({ error: 'S-a terminat cota gratuită a AI-ului pentru moment. Încearcă mai târziu.' });
    if (!r.ok) return res.status(502).json({ error: 'AI-ul nu a putut răspunde acum. Încearcă din nou.' });
    const answer = (data.candidates?.[0]?.content?.parts || []).map(p => p.text || '').join('').trim();
    if (!answer) return res.status(502).json({ error: 'AI-ul nu a dat un răspuns. Încearcă o selecție mai clară.' });
    return res.status(200).json({ answer });
  } catch {
    return res.status(502).json({ error: 'Nu am putut contacta AI-ul. Verifică internetul și încearcă din nou.' });
  }
}

function safeJson(s) { try { return JSON.parse(s); } catch { return {}; } }
