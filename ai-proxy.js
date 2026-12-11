// My Balance — OPTIONAL AI proxy (Cloudflare Worker).
//
// Why a proxy? An AI provider API key must never be shipped inside a web app, because
// anyone could extract it. This Worker keeps the key as a server-side secret and only
// accepts requests carrying your own ACCESS_TOKEN, from your app's origin.
//
// Secrets / variables (set in the Cloudflare dashboard or with `wrangler secret put`):
//   ANTHROPIC_API_KEY  (secret)   your Anthropic API key
//   ACCESS_TOKEN       (secret)   any long random string; paste the same into My Balance → Profile
//   ALLOWED_ORIGIN     (variable) e.g. https://yourname.github.io  (no trailing slash)
//   MODEL              (variable, optional) defaults to claude-haiku-5-5
//
// Endpoints:  GET /health   POST /estimate  { type: 'photo'|'text', image?, mediaType?, text?, hint? }

const SYSTEM = `You estimate food portions and nutrition for a personal calorie-tracking journal used in Malaysia (halal diet).
Rules:
- Identify each distinct visible or described food/drink item. Use common Malaysian names where appropriate (e.g. nasi lemak, roti canai, teh tarik).
- Estimate a realistic portion in plain words (e.g. "1 plate (~350 g)", "1 cup (~250 ml)").
- Estimate kcal, protein, carbs and fat in grams for that portion. These are approximations; never claim precision.
- confidence: "low", "medium" or "high" reflecting how certain the identification AND portion are. Photos rarely justify "high".
- If you cannot see food, return an empty items array and explain in notes.
- Do not comment on whether the meal is good or bad, and do not give diet advice.
Respond with ONLY a JSON object: {"items":[{"name":"","portion":"","kcal":0,"protein":0,"carbs":0,"fat":0,"confidence":"low"}],"notes":""}`;

function cors(env, extra = {}) {
  return {
    'Access-Control-Allow-Origin': env.ALLOWED_ORIGIN || '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
    ...extra,
  };
}
const json = (env, body, status = 200) => new Response(JSON.stringify(body), { status, headers: cors(env, { 'Content-Type': 'application/json' }) });

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors(env) });

    const origin = request.headers.get('Origin');
    if (env.ALLOWED_ORIGIN && origin && origin !== env.ALLOWED_ORIGIN) return json(env, { error: 'origin not allowed' }, 403);
    const auth = request.headers.get('Authorization') || '';
    if (!env.ACCESS_TOKEN || auth !== `Bearer ${env.ACCESS_TOKEN}`) return json(env, { error: 'unauthorized' }, 401);

    const model = env.MODEL || 'claude-haiku-5-5';
    if (url.pathname === '/health') return json(env, { ok: true, model });
    if (url.pathname !== '/estimate' || request.method !== 'POST') return json(env, { error: 'not found' }, 404);
    if (!env.ANTHROPIC_API_KEY) return json(env, { error: 'server not configured' }, 500);

    let body;
    try { body = await request.json(); } catch { return json(env, { error: 'bad json' }, 400); }

    const content = [];
    if (body.type === 'photo') {
      if (typeof body.image !== 'string' || body.image.length > 7_000_000) return json(env, { error: 'image missing or too large' }, 413);
      const mediaType = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'].includes(body.mediaType) ? body.mediaType : 'image/jpeg';
      content.push({ type: 'image', source: { type: 'base64', media_type: mediaType, data: body.image } });
      content.push({ type: 'text', text: `Estimate the food in this photo.${body.hint ? ` The user adds: "${String(body.hint).slice(0, 300)}"` : ''}` });
    } else if (body.type === 'text') {
      if (typeof body.text !== 'string' || !body.text.trim()) return json(env, { error: 'text missing' }, 400);
      content.push({ type: 'text', text: `Estimate this meal description: "${body.text.slice(0, 800)}"` });
    } else {
      return json(env, { error: 'unknown type' }, 400);
    }

    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-api-key': env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01' },
      body: JSON.stringify({ model, max_tokens: 1024, system: SYSTEM, messages: [{ role: 'user', content }] }),
    });
    if (!r.ok) return json(env, { error: `AI provider error ${r.status}` }, 502);
    const data = await r.json();
    const text = (data.content || []).filter((c) => c.type === 'text').map((c) => c.text).join('');
    const match = text.match(/\{[\s\S]*\}/);
    if (!match) return json(env, { items: [], notes: 'The AI response could not be read. Please estimate manually.' });
    try {
      const parsed = JSON.parse(match[0]);
      return json(env, { items: Array.isArray(parsed.items) ? parsed.items : [], notes: parsed.notes || '' });
    } catch {
      return json(env, { items: [], notes: 'The AI response could not be read. Please estimate manually.' });
    }
  },
};
