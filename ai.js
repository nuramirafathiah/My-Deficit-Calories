// OPTIONAL AI integration. The app never holds an AI provider key: it talks to YOUR
// serverless proxy (see /worker), which holds the key as a server-side secret.
// Without a configured endpoint, every AI feature is hidden and labelled "not connected".
import { getKV, setKV } from './db.js';

export async function getConfig() {
  return (await getKV('ai')) || { endpoint: '', token: '' };
}
export async function setConfig(cfg) {
  const endpoint = (cfg.endpoint || '').trim().replace(/\/+$/, '');
  if (endpoint && !/^https:\/\//.test(endpoint)) throw new Error('The proxy URL must start with https://');
  await setKV('ai', { endpoint, token: (cfg.token || '').trim() });
}

const blobToBase64 = (blob) => new Promise((res, rej) => {
  const r = new FileReader();
  r.onload = () => res(String(r.result).split(',')[1]);
  r.onerror = rej;
  r.readAsDataURL(blob);
});

async function call(body) {
  const cfg = await getConfig();
  if (!cfg.endpoint) throw new Error('AI is not connected. Set it up in Profile → AI photo recognition.');
  if (!navigator.onLine) throw new Error('You’re offline. AI estimates need an internet connection. Describe the meal instead, which works offline.');
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 45000);
  let res;
  try {
    res = await fetch(cfg.endpoint + '/estimate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(cfg.token ? { Authorization: `Bearer ${cfg.token}` } : {}) },
      body: JSON.stringify(body),
      signal: ctrl.signal,
    });
  } catch (e) {
    throw new Error(e.name === 'AbortError' ? 'The AI service took too long to respond.' : 'Could not reach your AI proxy. Check the URL in Profile.');
  } finally { clearTimeout(timer); }
  if (res.status === 401) throw new Error('Your AI proxy rejected the access token. Check it in Profile.');
  if (!res.ok) throw new Error(`AI proxy error (${res.status}).`);
  const data = await res.json();
  return sanitize(data);
}

function sanitize(data) {
  const items = Array.isArray(data && data.items) ? data.items : [];
  const n = (x) => { const v = Number(x); return isFinite(v) && v >= 0 ? Math.round(v * 10) / 10 : 0; };
  return {
    items: items.slice(0, 15).map((it) => ({
      name: String(it.name || 'Unknown item').slice(0, 80),
      portion: String(it.portion || '1 serving').slice(0, 60),
      kcal: Math.round(n(it.kcal)),
      protein: n(it.protein), carbs: n(it.carbs), fat: n(it.fat),
      confidence: ['low', 'medium', 'high'].includes(it.confidence) ? it.confidence : 'low',
    })),
    notes: typeof data.notes === 'string' ? data.notes.slice(0, 400) : '',
  };
}

export async function analyzePhoto(blob, hint = '') {
  const image = await blobToBase64(blob);
  return call({ type: 'photo', image, mediaType: blob.type || 'image/jpeg', hint, context: 'Malaysia, halal' });
}
export async function estimateText(text) {
  return call({ type: 'text', text, context: 'Malaysia, halal' });
}
export async function testConnection() {
  const cfg = await getConfig();
  if (!cfg.endpoint) throw new Error('No proxy URL set.');
  const res = await fetch(cfg.endpoint + '/health', { headers: cfg.token ? { Authorization: `Bearer ${cfg.token}` } : {} });
  if (!res.ok) throw new Error(`Proxy responded with ${res.status}.`);
  return res.json();
}
