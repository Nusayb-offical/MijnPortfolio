import { tracks } from './tracks.js';
import { makePlayer } from './player.js';
import { createLightRoom } from './light.js';

const id = key => document.getElementById(key);
const room = id('room'), still = id('still'), gallery = id('gallery');
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const player = makePlayer();
const count = tracks.length;
const get = n => tracks[((n % count) + count) % count];
const two = n => String(n).padStart(2,'0');
const date = new Intl.DateTimeFormat('en-GB',{day:'numeric', month:'short',year:'numeric',timeZone:'UTC'});
let target = 0, position = 0, speed = 0, motion = !reduce.matches;
let layout, world, frame = 0, last = 0, time = 0, visible = true;
let drag, wheelDelta = 0, wheelEnd, lastStep = -1000;

id('total').textContent = two(count);
id('steps').parentElement.setAttribute('role','img');
if (matchMedia('(pointer:coarse)').matches) id('hint').lastElementChild.textContent = 'Swipe to explore';

function services(track) {
  const links = id('services');
  links.replaceChildren();
  for (const [url,host,key,name] of [[track.spotify,'open.spotify.com','spotify','Spotify'],[track.appleMusic,'music.apple.com','apple','Apple Music']]) {
    if (!url) continue;
    try {
      const parsed = new URL(url);
      if (parsed.protocol !== 'https:' || parsed.hostname !== host) continue;
      const link = document.createElement('a');
      link.href = parsed.href;
      link.rel = 'noopener noreferrer';
      link.target = '_blank';
      link.innerHTML = window.icons[key];
      link.append(name);
      links.append(link);
    } catch { /* Leave unpublished links out of the player. */ }
  }
  links.hidden = !links.childElementCount;
}

function show(n, initial = false) {
  if (target === n && !initial) return;
  target = n;
  const item = get(n);
  const number = tracks.indexOf(item)+1;
  gallery.style.setProperty('--lamp',item.accent);
  id('index').textContent = two(number);
  id('steps').style.setProperty('--length',number/count*100+'%');
  id('steps').parentElement.setAttribute('aria-label','Track '+number+' of '+count);
  id('track').textContent = item.title;
  id('artist').textContent = item.artist;
  const issued = Date.parse(item.releaseDate);
  id('release').textContent = Number.isFinite(issued) ? date.format(issued) : 'Release TBA';
  id('demo').hidden = !item.demo;
  services(item);
  player.select(item,motion && world ? .48 : .34);
  if (!motion || !world) { position = target; speed = 0; }
  resize();
}

function resize() {
  const w = room.clientWidth, h = room.clientHeight;
  const top = document.querySelector('.player').offsetTop;
  const landscape = matchMedia('(orientation:landscape) and (max-height:550px)').matches;
  const mobile = w <= 760;
  const gap = Math.min(20,.018*h);
  const header = mobile ? 76 : 92;
  const factor = Math.min(1,Math.max(0,(w/h-.55)/.76));
  const size = landscape ? Math.min(h*.44,w*.255) :
    Math.max(70,Math.min((top-header-gap*2)/1.31,w*(.50-.258*factor),.405*h));
  const x = landscape ? w*.255 : w*.5;
  const y = landscape ? .50*h : Math.min(top-gap-.81*size, h*.372);
  const spread = landscape ? .6*w : w*(.47-.134*factor);
  layout = {w,h,x,y,spread,size,landscape};
  still.style.setProperty('--floor',(y+size*.39)+'px');
  if (!world) {
    still.replaceChildren();
    for (const i of [-1,1,0]) {
      if (i && (count === 1 || landscape)) continue;
      const box = document.createElement('div');
      box.className = 'print'+(i ? ' side' : '');
      box.style.cssText = '--size:'+size+'px;--x:'+(x+i*spread)+'px;--y:'+(y+(i?size*.05:0))+'px';
      const img = document.createElement('img');
      img.alt=''; img.draggable=false; img.src=get(target+i).cover;
      box.append(img); still.append(box);
    }
  } else world.resize(layout);
  requestDraw();
}

function requestDraw() {
  if (!frame && world && visible && !document.hidden) frame = requestAnimationFrame(render);
}
function render(now) {
  frame = 0;
  const dt = Math.min((now-last)/1000, .05);
  last = now;
  if (motion) time += dt;
  if (!drag && motion) {
    // Exact critically damped spring, independent of screen refresh rate.
    const delta = position - target;
    const k = 10.8, f = Math.exp(-dt*k), accel = speed+k*delta;
    position = target + (delta + accel*dt)*f;
    speed = (speed - accel*k*dt)*f;
    if (Math.abs(position-target) < .0003 && Math.abs(speed)<.002) {position=target;speed=0;}
  }
  world.draw(position, time, motion, now);
  if (motion) requestDraw();
}
function setMotion(value) {
  motion = value;
  const btn = id('motion');
  btn.classList.toggle('stopped',!value);
  btn.title = value ? 'Pause gallery motion' : 'Resume gallery motion';
  btn.setAttribute('aria-label',btn.title);
  if (!value) {position=target;speed=0;}
  requestDraw();
}
id('motion').addEventListener('click',() => setMotion(!motion));
reduce.addEventListener('change',() => setMotion(!reduce.matches));
new IntersectionObserver(([entry]) => {visible=entry.isIntersecting;requestDraw();}).observe(gallery);
document.addEventListener('visibilitychange',requestDraw);
function step(direction) {
  if (count > 1) show(target+direction);
}
id('next').addEventListener('click',()=>step(1));
id('prev').addEventListener('click',()=>step(-1));
document.addEventListener('keydown',e => {
  if (!visible || e.altKey || e.ctrlKey || e.metaKey || e.target.matches('input,textarea,select') ||
      document.querySelector('.nav.open') || drag) return;
  if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
    e.preventDefault(); if (!e.repeat || Math.abs(target-position)<.55) step(e.key==='ArrowRight' ? 1 : -1);
  } else if (e.code==='Space' && !e.repeat && e.target===document.body) {
    e.preventDefault(); player.toggle();
  }
});

// Keep vertical page scrolling available beyond the first and last records,
// over the player and at the edges. Horizontal trackpads can always continue.
room.addEventListener('wheel',e => {
  if (e.ctrlKey || drag || count<2 || !layout) return;
  const horizontal = Math.abs(e.deltaX) > Math.abs(e.deltaY);
  const amount = (horizontal ? e.deltaX : e.deltaY) * (e.deltaMode===1 ? 18 : e.deltaMode===2 ? layout.w : 1);
  const direction = Math.sign(amount);
  const elapsed = performance.now()-lastStep;
  if (!horizontal && (e.clientY > layout.y + .87*layout.size || window.scrollY>2 ||
      (elapsed>460 && (direction<0 && get(target)===tracks[0] || direction>0 && get(target)===tracks[count-1])))) return;
  e.preventDefault();
  clearTimeout(wheelEnd);
  wheelEnd = setTimeout(()=> {wheelDelta=0;},180);
  if (elapsed < 390 || (wheelDelta===Infinity && Math.abs(amount)<18)) return;
  if (wheelDelta===Infinity || Math.sign(wheelDelta)!==direction) wheelDelta=0;
  wheelDelta+=amount;
  if (Math.abs(wheelDelta)>=35) {
    step(direction); lastStep=performance.now(); wheelDelta=Infinity;
  }
},{passive:false});

room.addEventListener('pointerdown', e => {
  if (!e.isPrimary || e.button!==0) return;
  drag = {x:e.clientX, y:e.clientY, start:position, dx:0, moved:false};
  room.setPointerCapture(e.pointerId);
  room.classList.add('dragging');
});
room.addEventListener('pointermove',e => {
  if (!drag || !e.isPrimary) return;
  const dx = drag.x - e.clientX;
  if (Math.abs(dx)<6 && !drag.moved) return;
  drag.moved = true;
  drag.dx = Math.min(1.35,Math.max(-1.35,dx/layout.spread));
  if (world && motion && count>1) {
    position=drag.start+drag.dx; speed=0;
    requestDraw();
  }
});
function release(e) {
  if (!drag || !e.isPrimary) return;
  const action = drag;
  drag = null;
  room.classList.remove('dragging');
  if (e.type==='pointercancel' || e.type==='lostpointercapture') return;
  const {x,y,spread,size,landscape} = layout;
  if (!action.moved && Math.abs(e.clientY-action.y)>10) return;
  if (action.moved && count>1) {
    let n = Math.round(action.start+action.dx);
    if (Math.abs(action.dx)>.27 && n===target) n+=Math.sign(action.dx);
    show(n);
  } else if (Math.abs(e.clientY-room.getBoundingClientRect().top-y)<size*.6) {
    const move = e.clientX-x;
    if (Math.abs(move) <= size*.72) player.toggle();
    else if (!landscape && Math.abs(move)<spread+size*.48) step(Math.sign(move));
  }
}
for (const key of ['pointerup','pointercancel','lostpointercapture']) room.addEventListener(key,release);
new ResizeObserver(resize).observe(gallery);
new ResizeObserver(resize).observe(document.querySelector('.player'));
setMotion(!reduce.matches);
show(0,true);
function fallback() {
  room.classList.remove('ready');
  id('scene').hidden = true;
  world?.dispose(); world = null;
  position = target; speed = 0;
  cancelAnimationFrame(frame); frame = 0;
  try {
    id('software').hidden=false;
    world=createLightRoom(id('software'),get,count,requestDraw);
    resize();
    world.draw(position,time,motion,performance.now());
    room.classList.add('ready');
    still.replaceChildren();
  } catch {
    world=null;id('motion').hidden=true;id('software').hidden=true;resize();
  }
}
async function boot() {
  try {
    const screen = id('scene');
    const gl = screen.getContext('webgl2',{alpha:false, antialias:true, powerPreference:'high-performance'});
    if (!gl) return fallback();
    const {createRoom} = await import('./room.js');
    const scene=await createRoom(screen,gl,get,count,requestDraw);
    world?.dispose();
    world=scene;
    id('software').hidden=true;screen.hidden=false;
    resize();
    world.draw(position,time,motion,performance.now());
    room.classList.add('ready');
    id('motion').hidden=false;
    still.replaceChildren();
  } catch (error) {
    console.warn('Using the lightweight gallery.',error);
    fallback();
  }
}
id('scene').addEventListener('webglcontextlost',event => {event.preventDefault();fallback();});
id('scene').addEventListener('webglcontextrestored',boot);
boot();
