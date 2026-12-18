import test from 'node:test';
import assert from 'node:assert/strict';
import {handle} from '../src/worker.mjs';
import {site,origin,legacyOrigin,acceptsOrigin,durations,isPreviewBody} from '../src/policy.mjs';


const client='04'+'0'.repeat(128);
const proof=['test','only','assertion'].join('.');
const data={slug:'lets-fly', client};
const grant=()=>({nonce:'b'.repeat(32),mac:'a'.repeat(64),expires:Math.floor(Date.now()/1000)+75});
const pass={limit:async()=>({success:true})};
const env={STARTS:pass,PARTS:pass};
const request=(path='/api/listen',body=data,headers={},where=origin)=>new Request(where+path,{
  method:'POST',headers:{'Cf-Access-Jwt-Assertion':proof,Origin:origin,Referer:origin+'/', 'Content-Type':'text/plain;charset=UTF-8',
    'CF-Connecting-IP':'192.0.2.10','Sec-Fetch-Dest':'empty','Sec-Fetch-Site':'same-origin',...headers},
  body:JSON.stringify(body)
});
const closed=async(req,code,bindings=env)=>{
  let seen=0;
  const response=await handle(req,bindings,async()=>{seen++;return new Response(null,{status:502});});
  assert.equal(response.status,code);
  assert.equal(seen,0);
};

test('Reject hotlinks, unknown hosts, ranges, oversized bodies and missing limits',async()=>{
  for (const headers of [{Origin:'https://example.com'},{Origin:''},{Referer:origin+'.invalid/'},{Range:'bytes=0-'},{'Sec-Fetch-Site':'cross-site'},{'Sec-Fetch-Dest':'audio'}]) await closed(request('/api/listen',data,headers),403);
  await closed(request('/api/listen',data,{},'https://example.org'),403);
  await closed(request('/api/listen?file=master'),403);
  await closed(request('/api/listen',{...data,slug:'master'}),400);
  await closed(request('/api/listen',{...data,pad:'x'.repeat(1300)}),400);
  await closed(request(),503,{});
  await closed(request(),429,{STARTS:{limit:async()=>({success:false})}});
});
test('Four preview durations, 21 possible segments and no additional audio',()=>{
  assert.deepEqual(Object.values(durations),[27,16,20,19]);
  let count=0;
  for (const [slug,seconds] of Object.entries(durations)){
    const msg={slug,client,...grant()};
    for (let part=0;part<Math.ceil(seconds/4);part++){
      assert.equal(isPreviewBody('/api/part',{...msg,part}),true);
      ++count;
    }
    for (const part of [-1,0.5,Math.ceil(seconds/4)]) assert.equal(isPreviewBody('/api/part',{...msg,part}),false);
  }
  assert.equal(count,21);
});
test('Handle only the verified grant fields and encrypted packets, never forward secrets',async()=>{
  const ticket=grant();
  let called=0;
  const send=async(url,init)=>{
    ++called;
    assert.equal(url,site+'/api/listen');
    assert.equal(init.redirect,'manual');
    assert.equal(init.headers.Origin,origin);
    assert.equal(init.headers['X-Nusayb-Access'],proof);
    assert.equal(init.headers.Cookie,undefined);
    assert.equal(init.headers.Authorization,undefined);
    assert.equal(init.headers['User-Agent'].includes('192.0.2.'),false);
    return Response.json({...ticket,seconds:27,scale:2,ignored:true});
  };
  const response=await handle(request('/api/listen',data,{Cookie:'ignore',Authorization:'ignore'}),env,send);
  assert.equal(called,1);
  assert.equal(response.status,200);
  assert.deepEqual(await response.json(),{...ticket,seconds:27,scale:2});
  assert.match(response.headers.get('Cache-Control'),/no-store/);
  const piece=request('/api/part',{...data,...ticket,part:0});
  const encrypted=new Uint8Array(100); encrypted[0]=4;
  const served=await handle(piece,env,async()=>new Response(encrypted,{headers:{'Content-Type':'application/octet-stream'}}));
  assert.equal(served.status,200);
  assert.deepEqual(new Uint8Array(await served.arrayBuffer()),encrypted);
  for (const status of [403,409,429]) {
    const req=request('/api/part',{...data,...ticket,part:1});
    assert.equal((await handle(req,env,async()=>new Response(null,{status}))).status,status);
  }
  const badType=await handle(request('/api/part',{...data,...ticket,part:1}),env,async()=>new Response('no',{headers:{'Content-Type':'audio/mpeg'}}));
  assert.equal(badType.status,502);
});
test('No Access assertion means no upstream call, even with a cookie or custom proof',async()=>{
  await closed(request('/api/listen',data,{'Cf-Access-Jwt-Assertion':'','X-Nusayb-Access':proof,Cookie:'CF_Authorization=test'}),403);
  await closed(request('/api/part',{...data,...grant(),part:0},{'Cf-Access-Jwt-Assertion':''}),403);
  const response=await handle(request(),env,async()=>Response.redirect('https://example.org/',302));
  assert.equal(response.status,502);
  assert.equal(response.headers.has('location'),false);
});

test('Each exact HTTPS host uses its own same-origin session and rejects lookalikes',async()=>{
  for(const here of [origin,legacyOrigin]){
    const other=here===origin?legacyOrigin:origin;
    assert(acceptsOrigin(here));
    for(const bad of [here+'.invalid',here.replace('https:','http:'),here+':8443','https://www.nusayb.com']){
      assert(!acceptsOrigin(bad));
      await closed(request('/api/listen',data,{Origin:bad,Referer:bad+'/'},bad),403);
    }
    await closed(request('/api/listen',data,{Origin:other,Referer:other+'/'},here),403);
    let seen;
    const resp=await handle(request('/api/listen',data,{Origin:here,Referer:here+'/'},here),env,async(url,init)=>{
      seen=init.headers.Origin;
      return Response.json({...grant(),seconds:27,scale:2});
    });
    assert.equal(seen,here);
    assert.equal(resp.status,200);
    assert.equal(resp.headers.get('Access-Control-Allow-Origin'),null);
  }
});
