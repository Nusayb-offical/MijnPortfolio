// Shared by the two galleries. Keep all keys, grants and decoded buffers in memory.
// Access authenticates each host separately. Cookies stay on this origin.
const endpoint='/api/';
const partSeconds=4;
const p256={name:'ECDH',namedCurve:'P-256'};
const hex=b=>Array.from(new Uint8Array(b),v=>v.toString(16).padStart(2,'0')).join('');

async function post(route,body,signal){
  const res=await fetch(endpoint+route,{
    method:'POST',body:JSON.stringify(body),headers:{'Content-Type':'text/plain;charset=UTF-8'},
    credentials:'same-origin',cache:'no-store',mode:'same-origin',redirect:'error',signal,
    referrerPolicy:'strict-origin-when-cross-origin'
  });
  const type=(res.headers.get('Content-Type')||'').split(';')[0].trim();
  const expected=route==='listen'?'application/json':'application/octet-stream';
  if(res.status!==200||res.redirected||type!==expected){
    throw Object.assign(Error('Preview request failed'),{status:res.status});
  }
  return res;
}
async function authorize(track,signal){
  const pair=await crypto.subtle.generateKey(p256,false,['deriveKey']);
  const client=hex(await crypto.subtle.exportKey('raw',pair.publicKey));
  const body={client,slug:track.slug};
  const ticket=await (await post('listen',body,signal)).json();
  if(ticket.seconds!==track.seconds || ![1,2].includes(ticket.scale)) throw Error('Invalid preview');
  const {nonce,expires,mac,scale}=ticket;
  return {key:pair.privateKey,body:{...body,nonce,expires,mac},scale,renew:performance.now()+60000};
}
async function readPart(ctx,session,part,signal){
  const {body,key,scale}=session;
  const response=await post('part',{...body,part},signal);
  const bytes=new Uint8Array(await response.arrayBuffer());
  const peer=await crypto.subtle.importKey('raw',bytes.subarray(0,65),p256,false,[]);
  const aes=await crypto.subtle.deriveKey({name:'ECDH',public:peer},key,{name:'AES-GCM',length:256},false,['decrypt']);
  const additionalData=new TextEncoder().encode([body.slug,body.nonce,part].join(':'));
  const plain=await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes.subarray(65,77),additionalData},aes,bytes.subarray(77));
  const audio=await ctx.decodeAudioData(plain);
  // Restore the extra bit of headroom carried in the 24-bit transport for intersample overs.
  if(scale!==1)for(let c=0;c<audio.numberOfChannels;c++){
    const a=audio.getChannelData(c);
    for(let i=0;i<a.length;i++)a[i]*=scale;
  }
  return audio;
}

export function previewEngine({button,mute,level,seek,render,error}){
  let track,ctx,gain,active=false,position=0,frame,volume=1,muted=false;
  let controller,sessionPromise,loading=false,nextStart=0,nextPart=0;
  let decoded=new Map(), queue=[];
  const now=()=>{
    if(!queue.length)return position;
    const block=queue[0];
    return Math.max(block.offset,Math.min(block.end,block.offset+ctx.currentTime-block.when));
  };
  function draw(){
    const t=now();
    if(track){
      seek.value=t;
      seek.setAttribute('aria-valuetext',Math.floor(t)+' of '+track.seconds+' seconds');
      render(t,track,active,muted);
    }
    const waiting=active&&!queue.length;
    button.toggleAttribute('data-waiting',waiting);
    button.setAttribute('aria-busy',String(waiting));
    cancelAnimationFrame(frame);
    if(active)frame=requestAnimationFrame(draw);
  }
  function stopSources(){
    for(const {node} of queue){node.onended=null;node.stop();node.disconnect();}
    queue=[];nextStart=0;nextPart=Math.floor(position/partSeconds);
  }
  function pause(){
    if(!active)return;
    position=now();active=false;
    stopSources();draw();
  }
  function select(item){
    pause();
    controller?.abort();
    controller=new AbortController();
    track=item;position=0;nextPart=0;nextStart=0;active=false;
    decoded.clear();sessionPromise=null;loading=false;
    error('');seek.max=track.seconds;
    seek.setAttribute('aria-label','Seek in '+track.title+' preview');
    button.setAttribute('aria-label','Play '+track.title+' preview');
    draw();
  }
  function fail(e){
    pause();sessionPromise=null;
    error(e.status===429?'Too many previews. Please try again later.':'Preview unavailable. Press play to retry.');
  }
  // Request one adjacent buffer ahead of playback. Resuming a paused track can renew
  // a grant, but changing records always stops playback and clears the old buffers.
  async function fill(){
    if(!active || loading || queue.length>=2 || nextPart*partSeconds>=track.seconds)return;
    const token=controller, part=nextPart;
    const end=Math.min(track.seconds,(part+1)*partSeconds);
    const offset=Math.max(position,part*partSeconds);
    if(!decoded.has(part)){
      loading=true;
      try{
        let session=await sessionPromise;
        if(!session||session.renew<=performance.now()){
          if(token.signal.aborted)return;
          session=await(sessionPromise=authorize(track,token.signal));
        }
        let audio;
        try{audio=await readPart(ctx,session,part,token.signal);}
        catch(e){
          if(token.signal.aborted||![403,409].includes(e.status))throw e;
          session=await(sessionPromise=authorize(track,token.signal));
          audio=await readPart(ctx,session,part,token.signal);
        }
        if(token.signal.aborted)return;
        if(Math.abs(audio.duration-(end-part*partSeconds))>.002)throw Error('Incorrect segment duration');
        decoded.set(part,audio);
      }catch(e){if(!token.signal.aborted)fail(e);}
      finally{if(!token.signal.aborted){loading=false;if(active)fill();}}
      return;
    }
    const when=nextStart>=ctx.currentTime?nextStart:ctx.currentTime+.012;
    const node=ctx.createBufferSource();
    node.buffer=decoded.get(part);
    node.connect(gain);
    const block={node,offset,when,end};
    queue.push(block);nextPart++;nextStart=when+end-offset;
    node.onended=()=>{
      if(queue[0]!==block)return;
      node.disconnect();queue.shift();position=end;
      if(end===track.seconds){
        active=false;nextStart=0;
        sessionPromise=null;decoded.clear();
      }else fill();
      draw();
    };
    node.start(when,offset-part*partSeconds,end-offset);
    draw();fill();
  }
  function updateGain(){
    if(gain)gain.gain.setTargetAtTime(muted?0:volume,ctx.currentTime,.006);
    level.value=muted?0:Math.round(volume*100);
    level.setAttribute('aria-valuetext',level.value+'%');
    mute.classList.toggle('muted',muted);
    mute.title=muted?'Unmute':'Mute';mute.setAttribute('aria-label',mute.title);
    draw();
  }
  async function toggle(){
    if(active)return pause();
    if(!track)return;
    const token=controller;
    try{
      if(!ctx){
        ctx=new (window.AudioContext||window.webkitAudioContext)();
        gain=ctx.createGain();gain.gain.value=muted?0:volume;gain.connect(ctx.destination);
      }
      if(position>=track.seconds){position=0;nextPart=0;nextStart=0;}
      active=true;error('');draw();
      await ctx.resume();
      if(token===controller && active)fill();
    }catch(e){if(token===controller)fail(e);}
  }
  button.addEventListener('click',toggle);
  mute.addEventListener('click',()=>{muted=!muted;updateGain();});
  level.addEventListener('input',()=>{
    if(Number(level.value))volume=Number(level.value)/100;
    muted=Number(level.value)===0;updateGain();
  });
  seek.addEventListener('input',()=>{
    position=Math.min(track.seconds,Number(seek.value));
    stopSources();
    if(position===track.seconds)active=false;
    draw();fill();
  });
  document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();});
  addEventListener('pagehide',()=>{pause();controller?.abort();controller=new AbortController();sessionPromise=null;loading=false;decoded.clear();});
  updateGain();
  return {select,pause,toggle};
}
