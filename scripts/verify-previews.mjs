// Check the publishable output, never the private studio originals.
import { readFileSync, readdirSync, lstatSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { join } from 'node:path';
import assert from 'node:assert/strict';

const out=fileURLToPath(new URL('../dist/',import.meta.url));
const read=path=>readFileSync(join(out,path),'utf8');
const expected=[
  ['lets-fly','Let’s Fly',27,'Demo'],
  ['here-for-you','Here For You',16,'Coming Soon'],
  ['lock-the-door','Lock the Door',20,'Coming Soon'],
  ['stralen-in-de-ruimte','Stralen in de ruimte',19,'Demo']
];
const assets=readdirSync(out,{recursive:true});
for (const path of assets) {
  const full=join(out,path);
  const info=lstatSync(full);
  assert(!info.isSymbolicLink(),'Unexpected linked file: '+path);
  if (info.isDirectory()) continue;
  assert(!/(?:^|[\\/])(?:\.env|\.dev\.vars)|\.(?:mp[23]|wav[e]?|flac|aif[fc]?|alac|caf|m4[ab]|wma|pcm|aac|ogg|oga|opus|m3u8|m4s|pem|key|zip)$/i.test(path),'Private file: '+path);
  const content=readFileSync(full);
  const header=content.toString('latin1',0,12);
  assert(!/^(?:ID3|fLaC|OggS|RIFF....WAVE|FORM....AIFF|caff|....ftypM4A)/s.test(header) &&
    !(content[0]===255 && (content[1]&224)===224),'Disguised audio: '+path);
  if (/\.(?:m?js|html|css|json|svg)$/i.test(path)) {
    const source=content.toString('utf8');
    assert(!/(?:data:audio\/|-----BEGIN [\w ]*PRIVATE KEY-----|(?:PREVIEW_HMAC|CLOUDFLARE_API_TOKEN)\s*[:=])/i.test(source),'Embedded private material in '+path);
    if (!path.endsWith('three.js')) assert(!/\.(?:mp3|wav|flac|m4a|aac|aif[fc]?|ogg|opus)(?:[?#"'\x60]|$)/i.test(source),'Direct audio URL in '+path);
  }
}
const { tracks }=await import(pathToFileURL(join(out,'music-gallery','tracks.js')).href);
assert.deepEqual(tracks.map(t=>[t.slug,t.title,t.seconds,t.status]),expected,'Check the approved preview list');
for (const t of tracks) {
  assert(t.releaseDate===null && t.demo===(t.status==='Demo') && !t.spotify && !t.appleMusic,'Unexpected release setting for '+t.slug);
  assert.equal(t.cover,'music-gallery/'+t.slug+'.webp');
  assert.equal(readFileSync(join(out,t.cover)).toString('ascii',8,12),'WEBP');
  assert(!t.audio && !t.src && !t.download && t.bars?.length>0,'Check playback for '+t.slug);
}
const html=read('music.html');
assert(!/<audio\b|\bdownload\s*(?:[=>])|autoplay\b/i.test(html),'Unexpected audio controls');
for (const ctrl of ['play','prev','next','seek','elapsed','remaining','level','volume']) {
  assert(html.includes('id="'+ctrl+'"'),'Missing '+ctrl);
}
for (const id of ['spotify','appleMusic']) {
  assert(html.includes('<button id="'+id+'" type="button" aria-controls="service-status"'),'Missing availability button for '+id);
}
const services=read('music-gallery/services.js');
assert(services.includes('Not yet available; coming soon.') && !/https?:|window\.open|location\./.test(services),
  'Unreleased songs must display availability without redirecting listeners');
const engine=read('music-gallery/preview.js');
for (const part of ["const endpoint='/api/'", "credentials:'same-origin'", "mode:'same-origin'", "redirect:'error'"]) {
  assert(engine.includes(part),'Missing same-origin Access protection: '+part);
}
assert(!/credentials:\s*['"](?:omit|include)|https?:\/\//.test(engine));
assert(html.includes("connect-src 'self'"+'"'));
for (const marker of ["post('listen'","post('part'","cache:'no-store'","'AES-GCM'","'ECDH'",'decodeAudioData']) {
  assert(engine.includes(marker),'Check secure preview playback before deployment');
}
console.log('Verified four unreleased previews (27/16/20/19 s), covers, controls and protected playback. No audio files in this build.');
