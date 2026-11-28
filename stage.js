(() => {
  'use strict';
  const photo = document.querySelector('.hero-img');
  const canvas = document.querySelector('.ash-field');
  const context = canvas?.getContext('2d');
  const button = document.querySelector('[data-motion-control]');
  if (!photo || !context || !button) return;

  const preferenceKey = 'nusayb-stage-motion';
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let savedChoice = null;
  try { savedChoice = localStorage.getItem(preferenceKey); } catch { /* Storage is optional. */ }
  let paused = reduceMotion.matches || savedChoice === 'paused';
  let width, height, imageBounds, ash = [];
  let frame = 0, clock = 0, lastTime = null;

  function smooth(start, end, value) {
    const amount = Math.min(1, Math.max(0, (value - start) / (end - start)));
    return amount * amount * (3 - 2 * amount);
  }
  function measure() {
    const bounds = canvas.getBoundingClientRect();
    width = bounds.width;
    height = bounds.height;
    if (!width || !height) return;
    const small = width <= 760;
    const ratio = Math.min(window.devicePixelRatio || 1, small ? 1.5 : 2);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    context.setTransform(ratio, 0, 0, ratio, 0, 0);

    // Map either crop to the original stage coordinates for a consistent foreground mask.
    const narrowCrop = photo.currentSrc.endsWith('/keys-portrait.webp');
    const sourceWidth = narrowCrop ? 580 : 1536;
    const sourceHeight = narrowCrop ? 1320 : 1024;
    const scale = Math.max(width / sourceWidth, height / sourceHeight);
    const [alignX, alignY] = getComputedStyle(photo).objectPosition.split(' ').map(v => parseFloat(v) / 100);
    imageBounds = {
      x: (width - sourceWidth * scale) * alignX - (narrowCrop ? 494 * scale : 0),
      y: (height - sourceHeight * scale) * alignY + (narrowCrop ? 296 * scale : 0),
      width: 1536 * scale, height: 1024 * scale
    };
    let seed = 160924;
    function random() {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    }
    ash = Array.from({length: small ? 77 : Math.min(299, Math.round(width * height / 3900))}, () => ({
      x: random(), y: random(), radius: .42 + random() * 1.12,
      speed: 3.5 + random() * 8.5, drift: .7 + random() * 3,
      seed: random() * Math.PI * 2, glint: random() > .9
    }));
    draw();
  }
  function draw() {
    context.clearRect(0, 0, width, height);
    for (const flake of ash) {
      const x = ((flake.x * width + flake.drift * clock + 7 * Math.sin(clock * .18 + flake.seed)) % (width + 12)) - 6;
      const y = ((flake.y * height + flake.speed * clock) % (height + 8)) - 4;
      const u = (x - imageBounds.x) / imageBounds.width;
      const v = (y - imageBounds.y) / imageBounds.height;
      const foreground = smooth(.48,.555,v) * smooth(.30,.365,u) * (1 - smooth(.84,.97,u));
      const opacity = (1 - foreground) * (.55 + .15 * Math.sin(flake.seed + clock * .16));
      if (opacity < .03) continue;
      const warm = flake.glint && Math.abs(u - .52) < .42 && v > .31;
      context.fillStyle = warm ? 'rgba(168,122,83,' + opacity * .8 + ')' : 'rgba(108,102,113,' + opacity + ')';
      context.beginPath();
      context.arc(x, y, flake.radius, 0, 2 * Math.PI);
      context.fill();
    }
  }
  function animate(timestamp) {
    if (lastTime !== null) clock += Math.min(.08, (timestamp - lastTime) / 1000);
    lastTime = timestamp;
    draw();
    frame = requestAnimationFrame(animate);
  }
  function showState() {
    cancelAnimationFrame(frame);
    lastTime = null;
    document.documentElement.dataset.motion = paused ? 'paused' : 'running';
    button.querySelector('[data-motion-label]').textContent = paused ? 'Enable motion' : 'Pause motion';
    button.hidden = false;
    if (!paused && !document.hidden) frame = requestAnimationFrame(animate);
  }
  button.addEventListener('click', () => {
    paused = !paused;
    savedChoice = paused ? 'paused' : 'running';
    try { localStorage.setItem(preferenceKey, savedChoice); } catch { /* Optional preference. */ }
    showState();
  });
  reduceMotion.addEventListener('change', () => {
    paused = reduceMotion.matches || savedChoice === 'paused';
    showState();
  });
  document.addEventListener('visibilitychange', showState);
  window.addEventListener('resize', measure, {passive: true});
  if ('ResizeObserver' in window) new ResizeObserver(measure).observe(photo);
  photo.addEventListener('load', measure);
  measure();
  showState();
})();
