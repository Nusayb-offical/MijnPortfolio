import { site, origin, isPreviewBody, durations } from './policy.mjs';

const secureHeaders = {
  'Cache-Control':'private, no-store, max-age=0',
  'CDN-Cache-Control':'no-store',
  'Cloudflare-CDN-Cache-Control':'no-store',
  'Cross-Origin-Resource-Policy':'same-origin',
  'X-Robots-Tag':'noindex, noarchive, nosnippet',
  'X-Content-Type-Options':'nosniff',
  'Accept-Ranges':'none'
};
const deny = status => new Response(null, {status, headers: {
  ...secureHeaders, ...(status===429 ? {'Retry-After':'60'} : {})
}});

async function smallBody(request) {
  if (!request.body || Number(request.headers.get('Content-Length'))>1200) return null;
  const reader=request.body.getReader(), data=new Uint8Array(1200);
  let length=0;
  try {
    for (;;) {
      const {done,value}=await reader.read();
      if (done) break;
      if (length+value.byteLength>data.length) { await reader.cancel(); return null; }
      data.set(value,length);
      length+=value.byteLength;
    }
    return JSON.parse(new TextDecoder().decode(data.subarray(0,length)));
  } catch { return null; }
}

// The account Worker may share a cross-zone egress IP with other visitors.
// Bind upstream grants to a per-session digest derived from the actual visitor
// and the random browser key. Never send the raw IP in a custom header.
async function sessionAgent(ip,agent,client) {
  const b=new TextEncoder().encode(JSON.stringify([ip, agent, client]));
  const hash=new Uint8Array(await crypto.subtle.digest('SHA-256', b));
  return 'Nusayb-Access/1 '+Array.from(hash,x=>x.toString(16).padStart(2,'0')).join('');
}

// The Access edge issues this signed assertion. The Nusayb backend verifies
// it for this application on every request. Never send the browser's Cookie,
// Authorization header, client-supplied proof, or a request to a redirect.
function accessProof(request) {
  const jwt=request.headers.get('Cf-Access-Jwt-Assertion');
  return jwt && jwt.length<=12000 && /^[-\w]+\.[-\w]+\.[-\w]+$/.test(jwt) ? jwt : null;
}

async function audio(request,url,env,send) {
  const {pathname}=url;
  const start=pathname==='/api/listen';
  if (!start && pathname!=='/api/part') return deny(404);
  const h=request.headers, ref=h.get('Referer');
  if (request.method!=='POST' || url.origin!==origin || h.get('Origin')!==origin ||
      url.search || h.has('Range') || (ref && !ref.startsWith(origin+'/')) ||
      (h.get('Sec-Fetch-Site') || 'same-origin')!=='same-origin' ||
      (h.get('Sec-Fetch-Dest') || 'empty')!=='empty' ||
      !['cors','same-origin'].includes(h.get('Sec-Fetch-Mode') || 'cors')) return deny(403);
  if (!/^text\/plain(?:;|$)/i.test(h.get('Content-Type') || '')) return deny(415);

  const proof=accessProof(request);
  if(!proof)return deny(403);
  // Only Cloudflare's header is authoritative. Ignore X-Forwarded-For.
  const ip=h.get('CF-Connecting-IP');
  const limiter=start ? env.STARTS : env.PARTS;
  if (!ip || !limiter) return deny(503);
  const key=origin+':'+ip;
  if (!(await limiter.limit({key})).success) return deny(429);
  const payload=await smallBody(request);
  if (!isPreviewBody(pathname,payload)) return deny(400);
  const ua=await sessionAgent(ip,h.get('User-Agent')||'',payload.client);

  const upstream=await send(site+pathname,{
    method:'POST', redirect:'manual', cache:'no-store',
    headers:{'Content-Type':'text/plain;charset=UTF-8','User-Agent':ua,
             'Origin':origin,'Referer':origin+'/', 'X-Nusayb-Access':proof},
    body:JSON.stringify(payload)
  });
  if (upstream.status!==200) {
    return deny([400,403,405,409,415,429,503].includes(upstream.status) ? upstream.status : 502);
  }
  const type=(upstream.headers.get('Content-Type')||'').split(';')[0].trim();
  if (start) {
    if (type!=='application/json') return deny(502);
    const {nonce,expires,mac,seconds,scale}=await upstream.json();
    if (seconds!==durations[payload.slug] || ![1,2].includes(scale) ||
        !Number.isSafeInteger(expires) || expires<=Date.now()/1000 ||
        expires>Date.now()/1000+80 || !/^[a-f0-9]{32}$/.test(nonce) ||
        !/^[a-f0-9]{64}$/.test(mac)) return deny(502);
    return Response.json({nonce,expires,mac,seconds,scale},{headers:secureHeaders});
  }
  // Forward ciphertext only. The client owns the ephemeral decryption key.
  if (type!=='application/octet-stream') return deny(502);
  const bytes=await upstream.arrayBuffer();
  if (bytes.byteLength<94 || bytes.byteLength>1048576 || new Uint8Array(bytes)[0]!==4) return deny(502);
  return new Response(bytes,{headers:{...secureHeaders,'Content-Type':type}});
}


export async function handle(request,env,send) {
  try {
    const url=new URL(request.url);
    if(url.origin!==origin)return deny(403);
    if(url.pathname.startsWith('/api/'))return await audio(request,url,env,send);
    if(!['GET','HEAD'].includes(request.method))return deny(405);
    return deny(404);
  } catch {
    // Do not log request bodies, listening grants or visitor information.
    return deny(503);
  }
}
export default { fetch(request,env) { return handle(request,env,fetch); } };
