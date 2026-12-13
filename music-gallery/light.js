// Software projection for browsers without WebGL2. Use a pinhole camera with
// the same focal length as the WebGL scene. Cache lights, grooves and artwork.
import { sleeve } from './sleeve.js';

const tau = Math.PI*2;
function surface(w,h) {
  const c=document.createElement('canvas');
  c.width=w;c.height=h;
  return c.getContext('2d');
}
function ellipse(c,x,y,rx,ry,color) {
  c.beginPath(); c.ellipse(x,y,rx,ry,0,0,tau);
  c.fillStyle=color;c.fill();
}
function pool(c,x,y,rx,ry,color,opacity) {
  c.save();
  c.translate(x,y); c.scale(rx,ry);
  const a=c.createRadialGradient(0,0,0,0,0,1);
  a.addColorStop(0,color); a.addColorStop(1,color+'00');
  c.globalAlpha*=opacity;c.fillStyle=a;c.fillRect(-1,-1,2,2);
  c.restore();
}
function lamp(color) {
  const c=surface(800,800);
  pool(c,400,609,400,164,color,.28);
  pool(c,400,478,286,376,color,.28);
  const shaft=c.createLinearGradient(0,67,0,634);
  shaft.addColorStop(0,color+'00');
  shaft.addColorStop(.58,color+'21');
  shaft.addColorStop(1,color+'02');
  c.fillStyle=shaft;
  for(let i=0;i<32;i++) {
    c.globalAlpha=.05+.035*Math.sin(i*897);
    c.beginPath();
    c.moveTo(361-i,31);c.lineTo(439+i,31);
    c.lineTo(492+i*8,644);c.lineTo(308-i*8,644);c.fill();
  }
  c.globalAlpha=1;
  for(const x of [136,664]){
    pool(c,x,532,28,232,color,.4);
    pool(c,x,609,42,16,color,.75);
    const line=c.createLinearGradient(0,92,0,736);
    line.addColorStop(0,color+'00');
    line.addColorStop(.57,color+'88');
    line.addColorStop(.77,'#fff5ff');
    line.addColorStop(.805,color+'66');
    line.addColorStop(1,color+'00');
    c.fillStyle=line;c.shadowColor=color;c.shadowBlur=8;
    c.fillRect(x-1,80,2.2,660);c.shadowBlur=0;
  }
  return c.canvas;
}

function disc(color) {
  const c=surface(640,640);
  const g=c.createConicGradient(-.36,320,320);
  for(const [a,shade] of [[0,'#090911'],[.11,'#23202c'],[.15,'#696075'],[.182,'#3b374d'],[.23,'#14121e'],[.46,'#0c0914'],[.56,'#30303d'],[.61,'#757688'],[.65,'#343342'],[.74,'#0a0913'],[.89,'#181527'],[1,'#090911']])g.addColorStop(a,shade);
  ellipse(c,320,320,318,318,g);
  c.strokeStyle=color+'b0';c.lineWidth=2;c.stroke();
  c.lineWidth=1.25;
  for(let i=112;i<316;i+=2.45) {
    c.strokeStyle=(i-112)%35<2.45 ? '#070613e0':'#06050c82';
    c.beginPath(); c.arc(320,320,i,0,tau); c.stroke();
  }
  ellipse(c,320,320,99,99,'#1b1127');
  return c.canvas;
}

// Project the textured faces in vertical strips to preserve perspective at
// oblique viewing angles without allocating any geometry per pixel.
function face(c,img,x,y,s,offset,size,yaw,eyeX,horizon,scale) {
  if(!img)return;
  const n=24, width=img.width/n;
  let left;
  for(let i=0;i<=n;i++) {
    const local=offset+size*(i/n-.5);
    const k=1/(1+Math.sin(yaw)*local*scale);
    const right=eyeX+(x-eyeX+s*Math.cos(yaw)*local)*k;
    if(i>0 && right>left) {
      const cy=horizon+(y-horizon)*k;
      const top=cy-size*s*k*.5;
      const h=size*s*k;
      c.drawImage(img,(i-1)*width,0,width,img.height,left,top,right-left+.38,h);
    }
    left=right;
  }
}

export function createLightRoom(canvas,get,count,refresh) {
  const c=canvas.getContext('2d',{alpha:false});
  const cache = new Map();
  const assets = item => {
    if (cache.has(item)) return cache.get(item);
    const texture={light:lamp(item.accent),disc:disc(item.accent)};
    cache.set(item,texture);
    const img=new Image();
    img.onload=()=>{texture.cover=sleeve(img,item);texture.label=img;refresh();};
    img.src=item.cover;
    return texture;
  };
  let layout,prev=-1,previousTime=-100,scale;
  const stars=Array.from({length:500},()=>[Math.random(),Math.random(),Math.random()]);
  function resize(next) {
    layout=next;
    scale=Math.min(devicePixelRatio,1.35,Math.sqrt(1750000/(next.w*next.h)));
    canvas.width=next.w*scale; canvas.height=next.h*scale;
    c.setTransform(scale,0,0,scale,0,0);prev=Infinity;
  }
  function draw(position,time,motion,now) {
    if(motion && position===prev && now-previousTime<48)return;
    previousTime=now; prev=position;
    const {w,h,x:eyeX,y,size,spread}=layout;
    const near=6.4+.36*Math.sin(position*Math.PI)**2;
    const focal=size*6.4/2.2, span=spread*9.95/focal;
    const horizon=y+size*.252;
    const floorY=horizon+focal*.925/(near+8.5);
    const group=[];
    const nearest=Math.round(position);
    const active=new Set();
    for(let i=nearest-2;i<=nearest+2;i++) {
      const d=i-position;
      if(Math.abs(d)>1.88 || count===1 && i!==nearest)continue;
      const k=Math.min(1,Math.max(0,(Math.abs(d)-.08)/.97));
      const focus=1-k*k*(3-2*k);
      const z=near+3.55*(1-focus);
      const s=focal*2.2/z;
      const x=eyeX+d*span*focal/z;
      const track=get(i);
      active.add(track);
      group.push({i,d,focus,z,s,x,track,assets:assets(track)});
    }
    for (const track of cache.keys()) if (!active.has(track))cache.delete(track);
    group.sort((a,b)=>b.z-a.z);
    const bg=c.createLinearGradient(0,0,0,h);
    bg.addColorStop(0,'#070611');bg.addColorStop(.53,'#181027');bg.addColorStop(1,'#0a0611');
    c.fillStyle=bg;c.fillRect(0,0,w,h);
    c.fillStyle='#100c1e';c.fillRect(0,floorY,w,h-floorY);
    for(let i=-12;i<=12;i++) {
      const delta=(i-position)*span*.5*focal;
      c.strokeStyle='#9186c021';c.lineWidth=.65;c.beginPath();
      c.moveTo(eyeX+delta/(near+8.5),floorY);c.lineTo(eyeX+delta*(h-horizon)/(focal*.925),h);c.stroke();
    }
    for(let z=near+8.5;z>1;z-=1.4){
      const py=horizon+focal*.925/z;
      c.fillStyle='#a092db14';c.fillRect(0,py,w,.7);
    }
    for(const {s,x,z,track,assets:a} of group) {
      const center=eyeX+(x-eyeX)*z/(z+1.3);
      const width=s*2.7;
      const base=horizon+focal*.925/(z+1.3);
      c.globalCompositeOperation='lighter';
      c.drawImage(a.light,center-width/2,base-width*.76,width,width);
      c.globalCompositeOperation='source-over';
      pool(c,x,base+s*.2,s*.98,s*.74,track.accent,.19);
      c.save();
      c.translate(x,base+.075*s);c.scale(1,-.72);c.globalAlpha=.115;
      c.filter='blur(3px)';
      if(a.cover)c.drawImage(a.cover,-.7*s,-s,s,s);
      c.restore();
    }
    const length=stars.length*(w<650?.44:1);
    for(let i=0;i<length;i++){
      const [a,b,t]=stars[i];
      const px=((a-position*.075*(1+t*2)+Math.sin(time*.4+a*44)*.004)%1+1)%1*w;
      const py=((b+time*.006*(1+t))%1)*floorY;
      c.fillStyle='rgba(254,229,255,'+(.065+.48*t*t)+')';
      c.fillRect(px,py,.5+t*1.3,.5+t*1.3);
    }
    for(const {i,d,focus,s,x,z,track,assets:a} of group) {
      const color=track.accent;
      const base=horizon+s*.386;
      const r=s*Math.min(.82,span/4.55);
      const ry=r*.13*near/z;
      const float=motion ? .013*Math.sin(time*.56+i*1.1):0;
      const cy=horizon-s*(.252+float);
      const yaw=-.062+Math.max(-1,Math.min(1,d))*.29+(motion ? .03*Math.sin(time*.56+i):0);
      pool(c,x,base+ry,r*1.5,ry*1.8,'#020109',.89);
      ellipse(c,x,base+ry*.55,r*1.015,ry,'#07050e');
      c.shadowColor=color;c.shadowBlur=8;
      ellipse(c,x,base,r,ry,color);
      c.shadowBlur=0;
      ellipse(c,x,base,r-1,ry-1,'#161021');
      pool(c,x,base,r,ry,color,.44);
      pool(c,x,base-ry*.25,r,ry,'#05030a',.96);
      face(c,a.disc,x,cy,s,.205,.968,yaw,eyeX,horizon,2.2/z);
      if(a.label) {
        c.save();c.translate(x+s*.205,cy);c.rotate(-time*.32);
        c.beginPath();c.arc(0,0,s*.14,0,tau);c.clip();c.drawImage(a.label,-s*.14,-s*.14,.28*s,.28*s);c.restore();
      }
      face(c,a.cover,x,cy,s,-.185,1,yaw,eyeX,horizon,2.2/z);
    }
  }
  return {resize,draw,dispose(){cache.clear();}};
}
