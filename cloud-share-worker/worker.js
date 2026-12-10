/**
 * Cloudflare Worker backend for Christmas Tree Cloud Photo Sharing (方案②)
 * Stores custom friend cards (greeting, signature, theme, snow, up to 12 compressed photos)
 * in Cloudflare KV with automatic 30-day TTL expiration.
 *
 * Bind a KV namespace named `XMAS_CARDS` in wrangler.toml or Cloudflare Dashboard.
 */

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Access-Control-Max-Age': '86400'
};

const MAX_BODY_BYTES = 6 * 1024 * 1024; // 6 MB max per card
const MAX_PHOTOS = 12;
const CARD_TTL_SECONDS = 60 * 60 * 24 * 30; // 30 days
const ALLOWED_THEMES = new Set(['pinkgold', 'emeraldgold', 'icegalaxy']);

function jsonResponse(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      ...CORS_HEADERS,
      ...extraHeaders
    }
  });
}

function generateCardId() {
  const alphabet = 'abcdefghjkmnpqrstuvwxyz23456789';
  const bytes = new Uint8Array(8);
  crypto.getRandomValues(bytes);
  let id = '';
  for (let i = 0; i < bytes.length; i++) {
    id += alphabet[bytes[i] % alphabet.length];
  }
  return id;
}

function sanitizeCard(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const msg = String(raw.msg || 'Merry Christmas').trim().slice(0, 36) || 'Merry Christmas';
  const from = String(raw.from || '').trim().slice(0, 16);
  const namePos = raw.namePos === 'tl' ? 'tl' : 'tr';
  const theme = ALLOWED_THEMES.has(raw.theme) ? raw.theme : 'pinkgold';
  const snow = raw.snow !== false;
  const inputPhotos = Array.isArray(raw.photos) ? raw.photos.slice(0, MAX_PHOTOS) : [];
  const photos = [];

  for (let i = 0; i < inputPhotos.length; i++) {
    const p = inputPhotos[i];
    if (!p || typeof p.dataUrl !== 'string') continue;
    if (!/^data:image\/(jpeg|jpg|png|webp);base64,/i.test(p.dataUrl)) continue;
    if (p.dataUrl.length > 900 * 1024) continue; // cap single image (~650 KB binary)
    photos.push({
      id: String(p.id || `p_${i}`).slice(0, 40),
      dataUrl: p.dataUrl,
      caption: String(p.caption || '').trim().slice(0, 40)
    });
  }

  return { msg, from, namePos, theme, snow, photos, createdAt: Date.now() };
}

export default {
  async fetch(request, env) {
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }

    const url = new URL(request.url);
    const pathname = url.pathname.replace(/\/+$/, '') || '/';

    if (request.method === 'GET' && pathname === '/health') {
      return jsonResponse({ ok: true, kvBound: Boolean(env && env.XMAS_CARDS) });
    }

    if (!env || !env.XMAS_CARDS) {
      return jsonResponse({ error: 'KV namespace XMAS_CARDS is not bound' }, 500);
    }

    if (request.method === 'POST' && pathname === '/cards') {
      const contentLen = Number(request.headers.get('content-length') || 0);
      if (contentLen > MAX_BODY_BYTES) {
        return jsonResponse({ error: 'Payload too large' }, 413);
      }
      const rawText = await request.text();
      if (rawText.length > MAX_BODY_BYTES) {
        return jsonResponse({ error: 'Payload too large' }, 413);
      }
      let parsed;
      try {
        parsed = JSON.parse(rawText);
      } catch (_) {
        return jsonResponse({ error: 'Invalid JSON' }, 400);
      }
      const card = sanitizeCard(parsed);
      if (!card) {
        return jsonResponse({ error: 'Invalid card payload' }, 400);
      }
      const id = generateCardId();
      await env.XMAS_CARDS.put(`card:${id}`, JSON.stringify(card), {
        expirationTtl: CARD_TTL_SECONDS
      });
      return jsonResponse({ id, photoCount: card.photos.length, expiresInDays: 30 }, 201);
    }

    const match = pathname.match(/^\/cards\/([a-zA-Z0-9_-]{4,32})$/);
    if (request.method === 'GET' && match) {
      const id = match[1];
      const stored = await env.XMAS_CARDS.get(`card:${id}`);
      if (!stored) {
        return jsonResponse(
          { error: 'Card not found or expired' },
          404,
          { 'Cache-Control': 'no-store' }
        );
      }
      return new Response(stored, {
        status: 200,
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          'Cache-Control': 'public, max-age=300',
          ...CORS_HEADERS
        }
      });
    }

    return jsonResponse({ error: 'Not found' }, 404);
  }
};
