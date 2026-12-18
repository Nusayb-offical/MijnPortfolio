import {previewEngine} from './preview.js?v=access1';
const id = name => document.getElementById(name);
const clock = seconds => '0:' + String(Math.floor(seconds)).padStart(2,'0');

export function makePlayer() {
  const button=id('play'), mute=id('volume'), level=id('level'), seek=id('seek');
  const canvas=id('peaks'), pen=canvas.getContext('2d');
  let lastTrack=null, lastPosition=0;
  function paint(time,track) {
    lastTrack=track;lastPosition=time;
    const {width:w, height:h}=canvas;
    const ratio=time/track.seconds;
    pen.clearRect(0,0,w,h);
    const count=Math.max(1,Math.floor(canvas.clientWidth/3.45));
    const dx=w/count;
    for(let i=0;i<count;i++){
      const bar=track.bars[Math.floor(i*track.bars.length/count)];
      const size=Math.max(3, h*(.06+.70*bar/36));
      pen.fillStyle=i/count<=ratio?'#ffd59f':'rgba(230,220,241,.62)';
      pen.fillRect(i*dx,(h-size)/2,dx*.54,size);
    }
    pen.fillStyle='#ffdbab';
    pen.fillRect(Math.min(w-3,ratio*w),h*.11,3,h*.78);
  }
  new ResizeObserver(()=>{
    canvas.width=canvas.clientWidth*2;
    canvas.height=canvas.clientHeight*2;
    if(lastTrack)paint(lastPosition,lastTrack);
  }).observe(canvas);
  return previewEngine({
    button, mute, level, seek,
    error(message){id('error').textContent=message;},
    render(time,track,active) {
      const label=(active?'Pause ':'Play ')+track.title+' preview';
      if(button.title!==label){
        button.title=label;
        button.setAttribute('aria-label',label);
        button.classList.toggle('playing',active);
      }
      if(id('elapsed').textContent!==clock(time))id('elapsed').textContent=clock(time);
      if(id('remaining').textContent!==clock(track.seconds))id('remaining').textContent=clock(track.seconds);
      paint(time,track);
    }
  });
}
