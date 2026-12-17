import test from 'node:test';
import assert from 'node:assert/strict';
import {cpSync,readFileSync,writeFileSync,mkdtempSync,mkdirSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
const base=fileURLToPath(new URL('../',import.meta.url));
function fixture(t) {
  const temp=mkdtempSync(join(tmpdir(),'nusayb-test-'));
  t.after(()=>rmSync(temp,{recursive:true,force:true}));
  mkdirSync(join(temp,'scripts'));
  cpSync(join(base,'dist'),join(temp,'dist'),{recursive:true});
  cpSync(join(base,'scripts','verify-previews.mjs'),join(temp,'scripts','verify-previews.mjs'));
  writeFileSync(join(temp,'package.json'),'{"type":"module"}');
  const change=(file,fn)=>{
    const dest=join(temp,'dist',file);
    if(typeof fn==='function') writeFileSync(dest,fn(readFileSync(dest,'utf8')));
    else writeFileSync(dest,fn);
  };
  const verify=()=>spawnSync(process.execPath,['scripts/verify-previews.mjs'],{cwd:temp,encoding:'utf8'});
  return {change,verify};
}
test('The current four previews are the only approved releases',t=>{
  const {verify}=fixture(t);
  const result=verify();
  assert.equal(result.status,0,result.stderr);
});
test('Reject a mislabeled recording even if its extension looks safe',t=>{
  const {change,verify}=fixture(t);
  change('assets/fake.webp','RIFF0000WAVE');
  assert.match(verify().stderr,/Disguised audio/);
});
test('Reject direct music links and embedded audio',t=>{
  const {change,verify}=fixture(t);
  change('music.html',s=>s+'<a href="example.wav">test</a>');
  assert.match(verify().stderr,/Direct audio URL/);
  change('music.html','data:audio/mpeg;base64,');
  assert.match(verify().stderr,/Embedded private material/);
});
test('Reject changes to the agreed preview duration',t=>{
  const {change,verify}=fixture(t);
  change('music-gallery/tracks.js',s=>s.replace('seconds: 27','seconds: 30'));
  assert.match(verify().stderr,/approved preview list/);
});
test('Reject the wrong release status',t=>{
  const {change,verify}=fixture(t);
  change('music-gallery/tracks.js',s=>s.replace('Coming Soon','Released'));
  assert.match(verify().stderr,/approved preview list/);
});
test('Reject outbound streaming searches for unreleased songs',t=>{
  const {change,verify}=fixture(t);
  change('music-gallery/services.js',s=>s+"\nwindow.open('https://example.org/search');");
  assert.match(verify().stderr,/without redirecting/);
});
