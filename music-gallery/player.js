const duration = 20;
const id = name => document.getElementById(name);
const clock = seconds => '0:' + String(seconds).padStart(2, '0');

export function makePlayer() {
  const button = id('play'), mute = id('volume'), bar = id('seek');
  const canvas = id('peaks'), pen = canvas.getContext('2d');
  let context, output, source, buffer, current, controller;
  let playing = false, paused = true, muted = false, offset = 0, began = 0, finish = 0;
  let readyAt = 0, silenceAt = 0, revision = 0, frame, peaks = [];

  function draw() {
    const {width:w, height:h} = canvas;
    const time = source ? Math.min(duration, Math.max(offset, context.currentTime - began)) : offset;
    const left = Math.ceil(duration - time);
    const step = Math.round(time * 10) / 10;
    if (Number(bar.value) !== step) bar.value = step;
    if (bar.dataset.left !== String(left)) {
      bar.dataset.left = left;
      bar.setAttribute('aria-valuetext', Math.floor(time) + ' seconds, ' + left + ' seconds remaining');
      id('elapsed').textContent = clock(Math.floor(time));
      id('remaining').textContent = '−' + clock(left);
    }
    pen.clearRect(0,0,w,h);
    const count = Math.max(1, Math.floor(canvas.clientWidth / 3.45));
    const dx = w / count;
    for (let i=0; i<count; i++) {
      const amplitude = peaks[Math.floor(i * peaks.length / count)] || 0;
      const height = Math.max(3, h * (.06 + .70 * amplitude));
      pen.fillStyle = i/count <= time/duration ? '#ffd59f' : 'rgba(230,220,241,.62)';
      pen.fillRect(i*dx,(h-height)/2,dx*.54,height);
    }
    pen.fillStyle = '#ffdbab';
    pen.fillRect(Math.min(w-3,time/duration*w),h*.11,3,h*.78);
  }
  new ResizeObserver(() => {
    canvas.width = canvas.clientWidth * 2;
    canvas.height = canvas.clientHeight * 2;
    draw();
  }).observe(canvas);

  function update() {
    button.classList.toggle('playing', playing);
    button.title = playing ? 'Pause preview' : 'Play preview';
    button.setAttribute('aria-label', button.title);
    draw();
  }

  function clockLoop() {
    draw();
    if (source && context.currentTime < finish) frame = requestAnimationFrame(clockLoop);
  }

  // Exactly one source can be audible. Even on a rapid skip, the next Web Audio
  // start is scheduled after the prior stop, on the same hardware clock.
  function fadeOut(seconds) {
    cancelAnimationFrame(frame);
    if (!source) return;
    const now = context.currentTime;
    const gain = source.level.gain;
    source.onended = null;
    if (now < began + offset) {
      source.stop(now);
    } else {
      const value = gain.value;
      gain.cancelScheduledValues(now);
      gain.setValueAtTime(value,now);
      silenceAt = Math.min(finish, now+seconds);
      gain.linearRampToValueAtTime(0, silenceAt);
      source.stop(silenceAt);
    }
    source = null;
  }

  function start() {
    if (!buffer || !playing || source || !context || context.state !== 'running') return;
    if (offset >= duration) offset = 0;
    const when = Math.max(context.currentTime, silenceAt, readyAt);
    const seconds = duration - offset;
    const fade = Math.min(.38, seconds / 3);
    const node = context.createBufferSource();
    node.buffer = buffer;
    node.level = context.createGain();
    node.connect(node.level).connect(output);
    node.level.gain.setValueAtTime(0,when);
    node.level.gain.linearRampToValueAtTime(1,when+Math.min(.12,fade));
    node.level.gain.setValueAtTime(1,when+seconds-fade);
    node.level.gain.linearRampToValueAtTime(0,when+seconds);
    began = when - offset;
    finish = when + seconds;
    source = node;
    node.onended = () => {
      if (node !== source) return;
      source = null;
      offset = duration;
      playing = false;
      update();
    };
    node.start(when, current.previewStart + offset, seconds);
    clockLoop();
  }
  function failed(message) {
    playing = false;
    id('error').textContent = message;
    update();
  }

  async function load() {
    const version = ++revision;
    controller?.abort();
    controller = new AbortController();
    try {
      const response = await fetch(current.audio, {signal:controller.signal});
      if (!response.ok) throw Error('Audio unavailable');
      const data = await response.arrayBuffer();
      if (version !== revision) return;
      // Offline decoding draws real peaks before sound has been enabled.
      const decoder = context || new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(2,1,44100);
      const decoded = await decoder.decodeAudioData(data);
      if (version !== revision) return;
      if (current.previewStart < 0 || decoded.duration < current.previewStart + duration - .015) {
        return failed('This preview needs 20 seconds of audio at the selected start time.');
      }
      buffer = decoded;
      const samples = buffer.getChannelData(0);
      const first = Math.round(current.previewStart * buffer.sampleRate);
      const step = duration * buffer.sampleRate / 256;
      let max = 0;
      for (let i=0; i<256; i++) {
        let power = 0;
        for (let n=Math.floor(first+i*step); n<first+(i+1)*step; n+=5) power += samples[n]**2;
        peaks.push(Math.sqrt(power));
        max = Math.max(max,peaks[i]);
      }
      peaks = peaks.map(v => v/(max || 1));
      draw(); start();
    } catch (e) {
      if (version === revision) failed('Preview unavailable. Press play to retry.');
    }
  }

  function select(track, travelTime) {
    fadeOut(.34);
    current = track;
    readyAt = context ? context.currentTime + travelTime : 0;
    peaks = []; buffer = null; offset = 0;
    id('error').textContent = '';
    // A natural end still permits automatic playback on the next record.
    if (context && !paused) playing = true;
    update();
    load();
  }

  function pause() {
    if (!playing) return;
    if (source) offset = Math.min(duration, Math.max(offset,context.currentTime - began));
    fadeOut(.07);
    playing = false; paused = true;
    update();
  }

  async function toggle() {
    if (playing) return pause();
    try {
      if (!context) {
        context = new (window.AudioContext || window.webkitAudioContext)();
        output = context.createGain();
        output.gain.value = muted ? 0 : 1;
        output.connect(context.destination);
      }
      if (offset >= duration) offset = 0;
      playing = true; paused = false;
      update();
      const retry = !!id('error').textContent;
      id('error').textContent = '';
      await context.resume();
      if (retry && !buffer) load();
      else start();
    } catch {
      failed('Sound is unavailable. Try enabling audio in your browser.');
    }
  }
  button.addEventListener('click',toggle);
  mute.addEventListener('click',() => {
    muted = !muted;
    if (output) output.gain.setTargetAtTime(muted ? 0 : 1, context.currentTime, .015);
    mute.classList.toggle('muted', muted);
    mute.title = muted ? 'Unmute' : 'Mute';
    mute.setAttribute('aria-label',mute.title);
  });
  bar.addEventListener('input', () => {
    offset = Number(bar.value);
    fadeOut(.025);
    if (offset >= duration) playing = false;
    update(); start();
  });
  document.addEventListener('visibilitychange',() => {
    if (document.hidden) pause();
  });
  return {select,toggle,pause};
}
