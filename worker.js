// Cloudflare Worker: secure proxy for the AIRSPACE PWA.
// Store API credentials as Worker secrets, never in the browser application.
let tokenValue = null;
let tokenExpiresAt = 0;

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  'Access-Control-Max-Age': '86400'
};

async function getAccessToken(env) {
  if (!env.OPEN_SKY_CLIENT_ID || !env.OPEN_SKY_CLIENT_SECRET) return null;
  if (tokenValue && Date.now() < tokenExpiresAt - 60000) return tokenValue;
  const body = new URLSearchParams({
    grant_type: 'client_credentials',
    client_id: env.OPEN_SKY_CLIENT_ID,
    client_secret: env.OPEN_SKY_CLIENT_SECRET
  });
  const response = await fetch('https://auth.opensky-network.org/auth/realms/opensky-network/protocol/openid-connect/token', {
    method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body
  });
  if (!response.ok) throw new Error(`OpenSky token endpoint returned ${response.status}`);
  const data = await response.json();
  tokenValue = data.access_token;
  tokenExpiresAt = Date.now() + (Number(data.expires_in || 1800) * 1000);
  return tokenValue;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: corsHeaders });
    if (request.method !== 'GET' || url.pathname !== '/api/states/all') {
      return new Response('Not found', { status: 404, headers: corsHeaders });
    }
    const names = ['lamin', 'lamax', 'lomin', 'lomax'];
    const values = {};
    for (const name of names) {
      const value = Number(url.searchParams.get(name));
      if (!Number.isFinite(value)) return new Response(`Missing or invalid ${name}`, { status: 400, headers: corsHeaders });
      values[name] = value;
    }
    if (values.lamin < -90 || values.lamax > 90 || values.lomin < -180 || values.lomax > 180 || values.lamin >= values.lamax || values.lomin >= values.lomax) {
      return new Response('Invalid geographic bounding box', { status: 400, headers: corsHeaders });
    }
    const upstreamUrl = new URL('https://opensky-network.org/api/states/all');
    for (const name of names) upstreamUrl.searchParams.set(name, String(values[name]));
    try {
      const token = await getAccessToken(env);
      const headers = { 'Accept': 'application/json' };
      if (token) headers.Authorization = `Bearer ${token}`;
      const upstream = await fetch(upstreamUrl, { headers, cf: { cacheTtl: 8, cacheEverything: true } });
      const responseHeaders = new Headers(corsHeaders);
      responseHeaders.set('Content-Type', upstream.headers.get('Content-Type') || 'application/json');
      responseHeaders.set('Cache-Control', 'public, max-age=8');
      const remaining = upstream.headers.get('X-Rate-Limit-Remaining');
      if (remaining) responseHeaders.set('X-Rate-Limit-Remaining', remaining);
      return new Response(upstream.body, { status: upstream.status, headers: responseHeaders });
    } catch (error) {
      return new Response(JSON.stringify({ error: error.message }), { status: 502, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }
  }
};
